import { Module } from '@nestjs/common';
import { SuperadminController } from './controllers/superadmin.controller';
import { SuperadminService } from './services/superadmin.service';
import { SuperadminRepository } from './repositories/superadmin.repository';

@Module({
  controllers: [SuperadminController],
  providers: [SuperadminService, SuperadminRepository],
  exports: [SuperadminService, SuperadminRepository],
})
export class SuperadminModule {}
