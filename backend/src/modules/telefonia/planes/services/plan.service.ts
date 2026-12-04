import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PlanRepository } from '../repositories/plan.repository';
import { CreatePlanDto, QueryPlanDto } from '../dto/create-plan.dto';
import { PlanEntity } from '../entities/plan.entity';

@Injectable()
export class PlanService {
  constructor(private readonly planRepo: PlanRepository) {}

  async findAll(query: QueryPlanDto): Promise<PlanEntity[]> {
    return this.planRepo.findAll(query);
  }

  async findById(id: number): Promise<PlanEntity> {
    const plan = await this.planRepo.findById(id);
    if (!plan) {
      throw new NotFoundException('Plan no encontrado');
    }
    return plan;
  }

  async create(dto: CreatePlanDto, usuarioId?: number, ip?: string): Promise<PlanEntity> {
    return this.planRepo.create(dto, usuarioId, ip);
  }

  async update(id: number, dto: CreatePlanDto, usuarioId?: number, ip?: string): Promise<PlanEntity> {
    const updated = await this.planRepo.update(id, dto, usuarioId, ip);
    if (!updated) {
      throw new NotFoundException('Plan no encontrado');
    }
    return updated;
  }

  async delete(id: number, usuarioId?: number, ip?: string): Promise<{ success: boolean; message: string }> {
    const lineasCount = await this.planRepo.countLineasByPlanId(id);
    if (lineasCount > 0) {
      throw new BadRequestException(
        'No se puede eliminar el plan porque tiene líneas asociadas. En su lugar, puedes cambiar su estado a No Disponible.',
      );
    }

    const deleted = await this.planRepo.delete(id, usuarioId, ip);
    if (!deleted) {
      throw new NotFoundException('Plan no encontrado');
    }
    return { success: true, message: 'Plan eliminado exitosamente' };
  }
}
