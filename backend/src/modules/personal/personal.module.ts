import { Module } from '@nestjs/common';
import { PersonalController } from './controllers/personal.controller';
import { PersonalService } from './services/personal.service';
import { PersonalRepository } from './repositories/personal.repository';

@Module({
  controllers: [PersonalController],
  providers: [PersonalService, PersonalRepository],
  exports: [PersonalService, PersonalRepository],
})
export class PersonalModule {}
