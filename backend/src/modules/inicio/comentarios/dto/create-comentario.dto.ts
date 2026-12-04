import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateComentarioDto {
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'El nombre no puede superar 100 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  @MaxLength(150)
  email?: string;

  @IsNotEmpty({ message: 'El comentario es obligatorio' })
  @IsString()
  @MinLength(5, { message: 'El comentario es muy corto' })
  @MaxLength(1000, { message: 'El comentario no puede superar 1000 caracteres' })
  mensaje: string;

  // Campo trampa anti-spam: las personas no lo ven ni lo llenan
  @IsOptional()
  @IsString()
  sitio?: string;
}
