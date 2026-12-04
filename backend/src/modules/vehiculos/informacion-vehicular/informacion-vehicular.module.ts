import { Module } from '@nestjs/common';
import { InformacionVehicularController } from './controllers/informacion-vehicular.controller';
import { InformacionVehicularService } from './services/informacion-vehicular.service';
import { InformacionVehicularRepository } from './repositories/informacion-vehicular.repository';

@Module({
  controllers: [InformacionVehicularController],
  providers: [InformacionVehicularService, InformacionVehicularRepository],
})
export class InformacionVehicularModule {}
