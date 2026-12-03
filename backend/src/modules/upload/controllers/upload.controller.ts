import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { UploadService } from '../services/upload.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @UseGuards(JwtAuthGuard)
  async uploadImage(@Body() body: { image: string; folder?: string }) {
    const data = await this.uploadService.uploadImage(body.image, body.folder);
    return {
      success: true,
      message: 'Imagen subida exitosamente',
      data,
    };
  }
}
