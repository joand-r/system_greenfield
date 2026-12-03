import { Module } from '@nestjs/common';
import { entorno } from '@/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { UserRepository } from './repositories/user.repository';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    // registerAsync: el secreto se lee cuando ya se cargó el .env (ConfigModule),
    // igual que en JwtStrategy. Con register() se leía al importar el archivo y
    // firmaba con el secreto por defecto => tokens inválidos (401) si JWT_SECRET está en .env.
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: entorno.jwtSecret,
        signOptions: { expiresIn: entorno.jwtExpiracion },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, UserRepository, JwtStrategy],
  exports: [AuthService, JwtStrategy, PassportModule],
})
export class AuthModule {}
