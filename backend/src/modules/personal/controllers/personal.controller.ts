import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { PersonalService } from '../services/personal.service';
import { CreatePersonalDto } from '../dto/create-personal.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ModuloGuard } from '@/common/guards/modulo.guard';
import { Modulo } from '@/common/decorators/modulo.decorator';

@Controller('personal')
@UseGuards(JwtAuthGuard, ModuloGuard)
@Modulo('lineas')
export class PersonalController {
  constructor(private readonly personalService: PersonalService) {}

  @Get()
  async findAll() {
    const data = await this.personalService.findAll();
    return { success: true, data };
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.personalService.findById(id);
    return { success: true, data };
  }

  @Post()
  async create(
    @Body() createPersonalDto: CreatePersonalDto,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const data = await this.personalService.create(createPersonalDto, user?.id, req.ip);
    return { success: true, data };
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePersonalDto: any,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    const data = await this.personalService.update(id, updatePersonalDto, user?.id, req.ip);
    return { success: true, data };
  }

  @Delete(':id')
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
    @Req() req: any,
  ) {
    return this.personalService.delete(id, user?.id, req.ip);
  }
}
