import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreatePlanDto {
  @IsNotEmpty({ message: 'La telefonía es requerida' })
  @IsNumber()
  telefonia_id: number;

  @IsNotEmpty({ message: 'El nombre del plan es requerido' })
  @IsString()
  nombre: string;

  @IsOptional()
  @IsNumber()
  costo?: number;

  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class QueryPlanDto {
  @IsOptional()
  telefonia_id?: string;

  @IsOptional()
  estado?: string;
}
