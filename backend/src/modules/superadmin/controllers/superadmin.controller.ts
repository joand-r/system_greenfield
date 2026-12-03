import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { SuperadminService } from '../services/superadmin.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@Controller('superadmin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Administrador')
export class SuperadminController {
  constructor(private readonly superadminService: SuperadminService) {}

  @Get('bitacora')
  async obtenerBitacora(
    @Query('tabla') tabla?: string,
    @Query('accion') accion?: string,
    @Query('usuario_id') usuario_id?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.superadminService.obtenerBitacora({
      tabla,
      accion,
      usuario_id: usuario_id ? Number(usuario_id) : undefined,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get('bitacora/tablas')
  async obtenerBitacoraTablas() {
    return this.superadminService.obtenerBitacoraTablas();
  }

  @Get('bitacora/stats')
  async obtenerBitacoraStats() {
    return this.superadminService.obtenerBitacoraStats();
  }

  @Get('usuarios')
  async obtenerUsuarios() {
    return this.superadminService.obtenerUsuarios();
  }

  /** Personal que se puede vincular a un usuario */
  @Get('personal')
  async obtenerPersonal() {
    return this.superadminService.obtenerPersonal();
  }

  @Get('roles')
  async obtenerRoles() {
    return this.superadminService.obtenerRoles();
  }

  @Post('usuarios')
  @HttpCode(HttpStatus.CREATED)
  async crearUsuario(
    @Body() body: { nombre: string; email?: string | null; usuario?: string | null; password: string; rol_id: number; personal_id?: number | null },
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.superadminService.crearUsuario(body, user?.id, req.ip);
  }

  @Put('usuarios/:id')
  async actualizarUsuario(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { nombre: string; email?: string | null; usuario?: string | null; password?: string; rol_id: number; personal_id?: number | null },
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.superadminService.actualizarUsuario(id, body, user?.id, req.ip);
  }

  @Delete('usuarios/:id')
  async eliminarUsuario(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.superadminService.eliminarUsuario(id, user?.id);
  }

  @Get('backups/info')
  async obtenerBackupsInfo() {
    return this.superadminService.obtenerBackupsInfo();
  }
}
