import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';

export interface ComentarioEntity {
  id: number;
  nombre: string | null;
  email: string | null;
  mensaje: string;
  ip: string | null;
  leido: boolean;
  created_at: Date;
}

@Injectable()
export class ComentarioRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(nombre: string | null, email: string | null, mensaje: string, ip: string | null) {
    const result = await this.db.query<ComentarioEntity>(
      `INSERT INTO comentario (nombre, email, mensaje, ip)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at`,
      [nombre, email, mensaje, ip],
    );
    return result.rows[0];
  }

  async findAll(): Promise<ComentarioEntity[]> {
    const result = await this.db.query<ComentarioEntity>(
      'SELECT * FROM comentario ORDER BY created_at DESC LIMIT 500',
    );
    return result.rows;
  }
}
