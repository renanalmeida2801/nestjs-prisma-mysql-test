import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { User } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthRegisterDTO } from "./dto/auth-register.dto";
import { UserService } from "src/user/user.service";
import * as bcrypt from 'bcrypt';
import { MailerService } from "@nestjs-modules/mailer/dist";

@Injectable()
export class AuthService{
    constructor(
        private readonly JWTService: JwtService, 
        private readonly prisma: PrismaService, 
        private readonly userService: UserService,
        private readonly mailer: MailerService
    ){}

    private issuer = "login";
    private audience = "users";

    createToken(user: User){
        return {
            acessToken: this.JWTService.sign({
                sub: user.id,
                name: user.name,
                email: user.email
            }, {
                expiresIn: "7 days",
                issuer: this.issuer,
                audience: this.audience,
            })
        }
    }

    checkToken(token: string){

        try{
            const data = this.JWTService.verify(token, {
                issuer: this.issuer,
                audience: this.audience,
            });

            return data;
        } catch(e){
            throw new BadRequestException(e)
        }
        
    }

    isValidToken(token: string){
        try {
            this.checkToken(token);
            return true
        } catch (error) {
            return false
        }
    }

    async login(email:string, password:string){

        const user = await this.prisma.user.findFirst({
            where: {
                email,
                
            }
        });

        if(!user){
            throw new UnauthorizedException('E-mail e/ou senha incorretos.');
        }

        if(!await bcrypt.compare(password, user.password)){
            throw new UnauthorizedException("E-mail e/ou senha incorretos.")
        }

        return this.createToken(user);
    }
    async forget(email: string){
        const user = await this.prisma.user.findFirst({
            where: {
                email
            }
        });

        if(!user) throw new UnauthorizedException('E-mail incorreto.');

        const token = this.JWTService.sign({
            id: user.id
        }, {
            expiresIn: '30 minutes',
            subject: String(user.id),
            issuer: 'forget',
            audience: 'users'
        })

        await this.mailer.sendMail({
            subject: 'Recuperação de senha',
            to: 'felipe@email.com',
            template: 'forget',
            context: {
                name: user.name,
                token
            }
        })

        return true;

    }
    async reset(password: string, token: string ){
        
        try {
            const data:any = this.JWTService.verify(token, {
                issuer: 'forget',
                audience: 'users'
            })

            if(isNaN(Number(data.id))){
                throw new BadRequestException("Token inválido.");
            }

            password = await bcrypt.hash(password, await bcrypt.genSalt());

            const user = await this.prisma.user.update({
                where:{
                    id: data.id
                },
                data: {
                    password,
                }
            });

            return this.createToken(user);
        } catch (e) {
            throw new BadRequestException(e);
        }
    }

    async register(data: AuthRegisterDTO){
        const user = await this.userService.create(data)

        return this.createToken(user);
    }
}