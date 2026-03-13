import { forwardRef, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MailerModule,  } from '@nestjs-modules/mailer';
import { PugAdapter } from '@nestjs-modules/mailer/dist/adapters/pug.adapter';
import { strict } from 'assert';

@Module({
  imports: [
    ConfigModule.forRoot(),
    ThrottlerModule.forRoot({
      ttl: 60,
      limit:10,
    }),
    forwardRef(() => UserModule ), 
    forwardRef(() =>AuthModule ),
    MailerModule.forRoot({
      transport: {
         host: 'smtp.ethereal.email',
          port: 587,
          auth: {
            user: 'bart.cummerata72@ethereal.email',
            pass: 'YvYunK9nnCk57n2vjz'
          }
      },
      defaults: {
        from: '"Rcode" <bart.cummerata72@ethereal.email',
      },
      template: {
        dir: __dirname + '/templates',
        adapter: new PugAdapter(),
        options: {
          strict: true,
        }
      }
    })
  ],
  controllers: [AppController],
  providers: [AppService, {
    provide: APP_GUARD,
    useClass: ThrottlerGuard
  }],
  exports: [AppService]
})
export class AppModule {}
