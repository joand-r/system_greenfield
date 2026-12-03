import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class IdentificarDto {
  /** Correo electrónico (administrativos) o usuario (comerciales) */
  @IsNotEmpty({ message: 'Escribe tu correo o usuario' })
  @IsString()
  @MaxLength(255)
  identificador: string;
}
