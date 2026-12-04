import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CambiarClaveDto {
  /** Clave nueva: PIN de 4 a 6 dígitos (quien entra con usuario) o contraseña de 8 o más caracteres (quien entra con correo) */
  @IsNotEmpty({ message: 'Escribe tu clave nueva' })
  @IsString()
  @MaxLength(72)
  nueva: string;
}
