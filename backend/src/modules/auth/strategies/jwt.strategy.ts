import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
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
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: { id: number; email: string; rol: string }) {
    const user = await this.userRepository.findById(payload.id);
    if (!user) {
      throw new UnauthorizedException('Token inválido o usuario no existe');
    }
    // Con clave temporal solo puede ver quién es y cambiarla; todo lo demás queda bloqueado en el servidor
    if (user.debe_cambiar_clave) {
      const ruta = String(req?.originalUrl || req?.url || '').split('?')[0].replace(/\/+$/, '');
      if (!/^(\/api)?\/auth\/(me|cambiar-clave)$/.test(ruta)) {
        throw new ForbiddenException({ message: 'Debes cambiar tu clave temporal para continuar', code: 'CLAVE_TEMPORAL' });
      }
    }
    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
    };
  }
}
