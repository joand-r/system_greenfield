import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { SuperadminController } from './controllers/superadmin.controller';
import { SuperadminService } from './services/superadmin.service';
import { SuperadminRepository } from './repositories/superadmin.repository';

@Module({
  imports: [AuthModule],
  controllers: [SuperadminController],
  providers: [SuperadminService, SuperadminRepository],
  exports: [SuperadminService, SuperadminRepository],
})
export class SuperadminModule {}
