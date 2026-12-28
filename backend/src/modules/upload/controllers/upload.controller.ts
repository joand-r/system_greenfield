import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { UploadService } from '../services/upload.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { SubirDocumentoDto, SubirImagenDto } from '../dto/upload.dto';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @UseGuards(JwtAuthGuard)
  async uploadImage(@Body() body: SubirImagenDto) {
    const data = await this.uploadService.uploadImage(body.image, body.folder);
    return {
      success: true,
      message: 'Imagen subida exitosamente',
      data,
    };
  }

  @Post('documento')
  @UseGuards(JwtAuthGuard)
  async uploadDocumento(@Body() body: SubirDocumentoDto) {
    const data = await this.uploadService.uploadDocumento(body.file, body.folder);
    return {
      success: true,
      message: 'Documento subido exitosamente',
      data,
    };
  }
}
