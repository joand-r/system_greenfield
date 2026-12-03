import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDepartamentoDto {
  @IsNotEmpty({ message: 'El nombre del departamento es obligatorio' })
  @IsString()
  @MaxLength(60)
  nombre: string;
}

export class UpdateDepartamentoDto extends CreateDepartamentoDto {
  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'], { message: 'Estado inválido' })
  estado?: string;
}

export class CreateCargoDto {
  @IsInt({ message: 'Selecciona el departamento' })
  departamento_id: number;

  @IsNotEmpty({ message: 'El nombre del cargo es obligatorio' })
  @IsString()
  @MaxLength(100)
  nombre: string;
}

export class UpdateCargoDto {
  @IsNotEmpty({ message: 'El nombre del cargo es obligatorio' })
  @IsString()
  @MaxLength(100)
  nombre: string;

  @IsOptional()
  @IsInt()
  departamento_id?: number;

  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'], { message: 'Estado inválido' })
  estado?: string;
}
