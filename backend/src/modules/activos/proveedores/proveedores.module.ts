import { Module } from '@nestjs/common';
import { ProveedorController } from './controllers/proveedor.controller';
import { ProveedorService } from './services/proveedor.service';
import { ProveedorRepository } from './repositories/proveedor.repository';

@Module({
  controllers: [ProveedorController],
  providers: [ProveedorService, ProveedorRepository],
  exports: [ProveedorService, ProveedorRepository],
})
export class ProveedoresModule {}
