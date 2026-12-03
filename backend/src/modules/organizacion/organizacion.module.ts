import { Module } from '@nestjs/common';
import { OrganizacionController } from './controllers/organizacion.controller';
import { OrganizacionService } from './services/organizacion.service';
import { OrganizacionRepository } from './repositories/organizacion.repository';

@Module({
  controllers: [OrganizacionController],
  providers: [OrganizacionService, OrganizacionRepository],
  exports: [OrganizacionService],
})
export class OrganizacionModule {}
