import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  /** Correo electrónico (administrativos) o usuario (comerciales) */
  @IsNotEmpty({ message: 'Escribe tu correo o usuario' })
  @IsString()
  @MaxLength(255)
  identificador: string;

  /** Contraseña (o PIN de 4 a 6 dígitos para quien entra con usuario) */
  @IsNotEmpty({ message: 'La contraseña o PIN es obligatoria' })
  @IsString()
  @MinLength(4, { message: 'La contraseña o PIN debe tener al menos 4 caracteres' })
  password: string;
}
