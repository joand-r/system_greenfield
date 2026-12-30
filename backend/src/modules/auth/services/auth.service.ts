import { Injectable, UnauthorizedException, BadRequestException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRepository, UserRecord } from '../repositories/user.repository';
import { LoginDto } from '../dto/login.dto';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

const HASH_SIN_USUARIO = '$2a$10$wgOfVRbruSqCBbMvGNod9uCHA7UvBwrDkhIQh5Jo77brzSf7GThxK';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
    private readonly permisosService: PermisosService,
  ) {}

  async login(loginDto: LoginDto) {
    const { identificador, password } = loginDto;

    const user = await this.userRepository.findByLogin(identificador);
    if (!user) {
      await bcrypt.compare(password, HASH_SIN_USUARIO);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta).getTime() > Date.now()) {
      const min = Math.ceil((new Date(user.bloqueado_hasta).getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(
        `Acceso bloqueado por intentos fallidos. Intenta de nuevo en ${min} min o pide a un administrador que lo restablezca.`,
      );
    }

    const isMatch = await bcrypt.compare(password, user.password || '');
    if (!isMatch) {
      const bloqueo = await this.userRepository.registrarFallo(user.id);
      if (bloqueo) throw new UnauthorizedException('Acceso bloqueado 15 minutos tras 5 intentos fallidos');
      throw new UnauthorizedException('Credenciales inválidas');
    }
    await this.userRepository.limpiarFallos(user.id);

    const payload = { id: user.id, email: user.email, usuario: user.usuario, rol: user.rol };
    const token = this.jwtService.sign(payload);

    this.logger.log(`Usuario ${user.id} autenticado (Rol: ${user.rol || 'Sin Rol'})`);

    return {
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        usuario: user.usuario,
        rol: user.rol,
        created_at: user.created_at,
        debe_cambiar_clave: !!user.debe_cambiar_clave,
        permisos: await this.permisosService.clavesDeUsuario(user.id),
      },
      token,
    };
  }

  async renovarToken(userId: number) {
    const u = await this.userRepository.findById(userId);
    if (!u) throw new UnauthorizedException('Usuario no encontrado');
    const desde = u.sesion_valida_desde ? Math.floor(new Date(u.sesion_valida_desde).getTime() / 1000) : 0;
    const iat = Math.max(Math.floor(Date.now() / 1000), desde);
    return this.jwtService.sign({ id: u.id, email: u.email, usuario: u.usuario, rol: u.rol, iat });
  }

  async cambiarClave(userId: number, nueva: string) {
    const u = await this.userRepository.findForClave(userId);
    if (!u) throw new UnauthorizedException('Usuario no encontrado');
    if (!u.debe_cambiar_clave) throw new BadRequestException('No tienes un cambio de clave pendiente');

    const clave = nueva.trim();
    if (clave.length < 8) throw new BadRequestException('La contraseña debe tener al menos 8 caracteres');
    if (await bcrypt.compare(clave, u.password || '')) {
      throw new BadRequestException('La clave nueva debe ser distinta de la temporal');
    }

    await this.userRepository.guardarClavePropia(userId, await bcrypt.hash(clave, 10));
    this.logger.log(`Cambio de clave temporal completado (usuario id ${userId})`);
    return { ok: true };
  }

  async getMe(userId: number): Promise<Omit<UserRecord, 'password'> & { permisos: string[] }> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }
    delete user.password;
    delete user.sesion_valida_desde;
    return { ...user, permisos: await this.permisosService.clavesDeUsuario(user.id) };
  }
}
