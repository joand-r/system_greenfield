import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CambiarClaveDto {
  @IsNotEmpty({ message: 'Escribe tu clave nueva' })
  @IsString()
  @MaxLength(72)
  nueva: string;
}
