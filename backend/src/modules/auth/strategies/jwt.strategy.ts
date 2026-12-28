import type { Request } from 'express';
import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { entorno } from '@/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRepository } from '../repositories/user.repository';
import { sesionRevocada } from '../sesion';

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

  async validate(req: Request, payload: { id: number; email: string; rol: string; iat?: number }) {
    const user = await this.userRepository.findById(payload.id);
    if (!user) {
      throw new UnauthorizedException('Token inválido o usuario no existe');
    }
    if (sesionRevocada(payload.iat, user.sesion_valida_desde)) {
      throw new UnauthorizedException('La sesión ya no es válida, vuelve a ingresar');
    }
    if (user.debe_cambiar_clave) {
      const ruta = String(req?.originalUrl || req?.url || '')
        .split('?')[0]
        .replace(/\/+$/, '');
      if (!/^(\/api)?\/auth\/(me|cambiar-clave)$/.test(ruta)) {
        throw new ForbiddenException({
          message: 'Debes cambiar tu clave temporal para continuar',
          code: 'CLAVE_TEMPORAL',
        });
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
