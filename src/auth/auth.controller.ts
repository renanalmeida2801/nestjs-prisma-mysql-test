import { BadRequestException, Body, Controller, FileTypeValidator, Headers, MaxFileSizeValidator, ParseFilePipe, Post, Req, UploadedFile, UploadedFiles, UseGuards, UseInterceptors } from "@nestjs/common";
import { AuthLoginDTO } from "./dto/auth-login.dto";
import { AuthRegisterDTO } from "./dto/auth-register.dto";
import { AuthForgetDTO } from "./dto/auth-forget.dto";
import { AuthResetDTO } from "./dto/auth-reset.dto";
import { UserService } from "src/user/user.service";
import { AuthService } from "./auth.service";
import { AuthGuard } from "src/guards/auth.guard";
import { User } from "src/decorators/user.decorator";
import { FileFieldsInterceptor, FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { join } from "path";
import { FileService } from "src/file/file.service";

@Controller('auth')
export class AuthController{

    constructor(private readonly userService: UserService, private readonly authService: AuthService, private readonly fileService: FileService){}

    @Post('login')
    async login(@Body() {email, password}: AuthLoginDTO){
        return this.authService.login(email, password);
    }

    @Post('register')
    async register(@Body() body: AuthRegisterDTO){
        return this.authService.register(body);
    }

    @Post('forget')
    async forget(@Body() body: AuthForgetDTO){
        this.authService.forget(body.email);
    }

    @Post('reset')
    async reset(@Body() body: AuthResetDTO){
        this.authService.reset(body.password, body.token);
    }

    @UseGuards(AuthGuard)
    @Post('me')
    async me(@User("email") user) {
        return {user};

    }

    @UseInterceptors(FileInterceptor('file'))
    @UseGuards(AuthGuard)
    @Post('photo')
    async uploadPhoto(
        @User() user, 
        @UploadedFile(new ParseFilePipe({
            validators: [
                new FileTypeValidator({fileType: 'image/*'}),
                new MaxFileSizeValidator({maxSize: 1024 * 1024})
            ]
    }) ) photo 
    ) {

        const path = join(__dirname, '..', '..', 'storage', `photo-${user.id}.jpg`);
        try {
            await this.fileService.upload(path, photo);
        } catch (error) {
            console.log(error);
            throw new BadRequestException();
        }
        
        return {success: true} 
    }

    @UseInterceptors(FilesInterceptor('files'))
    @UseGuards(AuthGuard)
    @Post('files')
    async uploadFiles(@User() user, @UploadedFiles() files ) {

        return files;
        
    }

    @UseInterceptors(FileFieldsInterceptor([{
        name: 'photo',
        maxCount: 1
    }, {
        name: 'documents',
        maxCount: 10
    }]))
    @UseGuards(AuthGuard)
    @Post('files-field')
    async uploadFilesFields(@User() user, @UploadedFiles() files ) {

        return files;
        
    }
}