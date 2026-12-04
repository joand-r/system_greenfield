import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateLineaDto {
  @IsNotEmpty({ message: 'El número de línea es obligatorio' })
  @IsString()
  numero: string;

  @IsNotEmpty({ message: 'El plan_id es obligatorio' })
  @IsNumber()
  plan_id: number;

  @IsOptional()
  @IsNumber()
  personal_id?: number;

  @IsOptional()
  @IsNumber()
  activo_id?: number;

  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;
}

export class UpdateLineaDto extends CreateLineaDto {}
