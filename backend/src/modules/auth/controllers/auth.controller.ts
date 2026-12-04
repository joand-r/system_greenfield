import { Controller, Post, Get, Body, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { IdentificarDto } from '../dto/identificar.dto';
import { RegisterDto } from '../dto/register.dto';
import { CambiarClaveDto } from '../dto/cambiar-clave.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Paso 1 del ingreso: ¿existe ese correo o usuario? y qué clave pide (contraseña o PIN) */
  @Post('identificar')
  @HttpCode(HttpStatus.OK)
  async identificar(@Body() dto: IdentificarDto, @Req() req: any) {
    return this.authService.identificar(dto.identificador, req.ip);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  /** Cambio obligatorio: la persona elige su clave después de entrar con la temporal */
  @Post('cambiar-clave')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cambiarClave(@CurrentUser() user: any, @Body() dto: CambiarClaveDto) {
    return this.authService.cambiarClave(user.id, dto.nueva);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@CurrentUser() user: any) {
    return this.authService.getMe(user.id);
  }
}
