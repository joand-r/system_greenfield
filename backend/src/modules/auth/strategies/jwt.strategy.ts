import { Injectable, UnauthorizedException } from '@nestjs/common';
import { entorno } from '@/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly userRepository: UserRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: entorno.jwtSecret,
    });
  }

  async validate(payload: { id: number; email: string; rol: string }) {
    const user = await this.userRepository.findById(payload.id);
    if (!user) {
      throw new UnauthorizedException('Token inválido o usuario no existe');
    }
    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
    };
  }
}
