import { Injectable, UnauthorizedException, BadRequestException, NotFoundException, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRepository, UserRecord } from '../repositories/user.repository';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { PermisosService } from '@/modules/administracion/permisos/services/permisos.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
    private readonly permisosService: PermisosService,
  ) {}

  /** Consultas de "identificar" por IP (para que no sirva para recorrer la lista de usuarios) */
  private consultas = new Map<string, number[]>();

  async identificar(identificador: string, ip = 'desconocida') {
    const ahora = Date.now();
    const recientes = (this.consultas.get(ip) || []).filter((t) => ahora - t < 10 * 60 * 1000);
    if (recientes.length >= 20) throw new HttpException('Demasiados intentos. Espera unos minutos.', HttpStatus.TOO_MANY_REQUESTS);
    this.consultas.set(ip, [...recientes, ahora]);

    const user = await this.userRepository.findByLogin(identificador);
    if (!user) throw new NotFoundException('No encontramos ese correo o usuario');
    // Quien no tiene correo entra con PIN; el resto, con contraseña
    return { tipo: user.email ? 'PASSWORD' : 'PIN', nombre: user.nombre };
  }

  async login(loginDto: LoginDto) {
    const { identificador, password } = loginDto;

    const user = await this.userRepository.findByLogin(identificador);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta).getTime() > Date.now()) {
      const min = Math.ceil((new Date(user.bloqueado_hasta).getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(`Acceso bloqueado por intentos fallidos. Intenta de nuevo en ${min} min o pide a un administrador que lo restablezca.`);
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

    this.logger.log(`Usuario autenticado: ${user.email || user.usuario} (Rol: ${user.rol || 'Sin Rol'})`);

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

  async register(registerDto: RegisterDto) {
    const { nombre, email, password, rol } = registerDto;

    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new BadRequestException('El correo electrónico ya está registrado');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const rolNombre =
      rol === 'superadmin' || rol === 'admin' || rol === 'Administrador'
        ? 'Administrador'
        : 'Operadora';

    const rolId = await this.userRepository.getRoleIdByName(rolNombre);
    const newUser = await this.userRepository.create(nombre, email, hashedPassword, rolId);
    newUser.rol = rolNombre;

    const payload = { id: newUser.id, email: newUser.email, rol: newUser.rol };
    const token = this.jwtService.sign(payload);

    this.logger.log(`Nuevo usuario registrado: ${newUser.email}`);

    return {
      user: {
        id: newUser.id,
        nombre: newUser.nombre,
        email: newUser.email,
        rol: newUser.rol,
        created_at: newUser.created_at,
        permisos: await this.permisosService.clavesDeUsuario(newUser.id),
      },
      token,
    };
  }

  /**
   * Cambio obligatorio de la clave temporal. Solo se permite mientras la cuenta tenga la marca
   * (la pone "Restablecer clave"); la clave nueva no puede ser igual a la temporal.
   */
  async cambiarClave(userId: number, nueva: string) {
    const u = await this.userRepository.findForClave(userId);
    if (!u) throw new UnauthorizedException('Usuario no encontrado');
    if (!u.debe_cambiar_clave) throw new BadRequestException('No tienes un cambio de clave pendiente');

    const clave = nueva.trim();
    if (u.email) {
      if (clave.length < 8) throw new BadRequestException('La contraseña debe tener al menos 8 caracteres');
    } else {
      if (!/^\d{4,6}$/.test(clave)) throw new BadRequestException('El PIN debe tener de 4 a 6 dígitos');
      if (/^(\d)\1+$/.test(clave)) throw new BadRequestException('El PIN no puede tener todos los dígitos iguales');
    }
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
    return { ...user, permisos: await this.permisosService.clavesDeUsuario(user.id) };
  }
}
