import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTelefoniaDto {
  @IsNotEmpty({ message: 'El nombre es requerido' })
  @IsString()
  nombre: string;
}
