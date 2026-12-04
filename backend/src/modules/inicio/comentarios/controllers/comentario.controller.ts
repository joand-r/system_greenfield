import { Controller, Get, Post, Body, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ComentarioService } from '../services/comentario.service';
import { CreateComentarioDto } from '../dto/create-comentario.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';

@Controller('comentarios')
export class ComentarioController {
  constructor(private readonly comentarioService: ComentarioService) {}

  // Público: lo usa el formulario de la página de inicio
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crear(@Body() dto: CreateComentarioDto, @Req() req: any) {
    return this.comentarioService.crear(dto, req.ip);
  }

  // Solo administradores
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Administrador')
  async listar() {
    return this.comentarioService.listar();
  }
}
