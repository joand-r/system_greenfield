import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  /** Correo electrónico o nombre de usuario (cualquiera de los dos sirve) */
  @IsNotEmpty({ message: 'Escribe tu correo o usuario' })
  @IsString()
  @MaxLength(255)
  identificador: string;

  /** Contraseña (las cuentas antiguas con PIN siguen entrando con él) */
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @IsString()
  @MinLength(4, { message: 'La contraseña debe tener al menos 4 caracteres' })
  password: string;
}
