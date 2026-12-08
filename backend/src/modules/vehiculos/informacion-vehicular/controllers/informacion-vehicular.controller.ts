import {
  Controller, Get, Post, Delete, Body, Param, Query, Req, Res, ParseIntPipe, UseGuards, UseInterceptors, UploadedFile, UploadedFiles, HttpCode, HttpStatus, StreamableFile,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { InformacionVehicularService, MAX_BYTES_SUBIDA, MAX_BYTES_FOTO, MAX_FOTOS, ArchivoSubido } from '../services/informacion-vehicular.service';
import { SubirDocumentoDto } from '../dto/documento.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@Controller('informacion-vehicular')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('vehiculos_info')
export class InformacionVehicularController {
  constructor(private readonly servicio: InformacionVehicularService) {}

  @Get('vehiculos')
  vehiculos(@Query('q') q?: string) {
    return this.servicio.vehiculos(q);
  }

  /** Actas de entrega guardadas (PDF), con la persona y la camioneta */
  @Get('actas')
  actas() {
    return this.servicio.actas();
  }

  /** Vehículo con sus documentos */
  @Get('vehiculos/:id')
  detalle(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.detalle(id);
  }

  @Post('vehiculos/:id/documentos')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('archivo', { limits: { fileSize: MAX_BYTES_SUBIDA, files: 1 } }))
  subir(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubirDocumentoDto,
    @UploadedFile() archivo: ArchivoSubido,
    @CurrentUser() u: any,
    @Req() req: any,
  ) {
    return this.servicio.subir(id, dto, archivo, u?.id, req.ip);
  }

  /** Varias fotos → un solo PDF (una por página, en el orden en que llegan) */
  @Post('vehiculos/:id/documentos/fotos')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FilesInterceptor('fotos', MAX_FOTOS, { limits: { fileSize: MAX_BYTES_FOTO, files: MAX_FOTOS } }))
  subirFotos(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubirDocumentoDto,
    @UploadedFiles() fotos: ArchivoSubido[],
    @CurrentUser() u: any,
    @Req() req: any,
  ) {
    return this.servicio.subirFotos(id, dto, fotos, u?.id, req.ip);
  }

  /** Entrega el PDF (con la sesión del usuario; los archivos no son públicos). `?descargar=1` lo baja en vez de mostrarlo. */
  @Get('documentos/:id/archivo')
  async archivo(@Param('id', ParseIntPipe) id: number, @Query('descargar') descargar: string | undefined, @Res({ passthrough: true }) res: any) {
    const { contenido, nombre } = await this.servicio.archivo(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${descargar ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(nombre)}`,
    });
    return new StreamableFile(contenido);
  }

  @Delete('documentos/:id')
  eliminar(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: any, @Req() req: any) {
    return this.servicio.eliminar(id, u?.id, req.ip);
  }
}
