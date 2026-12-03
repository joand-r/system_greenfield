import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { Pool, QueryResult, QueryResultRow } from 'pg';
import { crearConfigPool, entorno } from '@/config';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool;

  onModuleInit() {
    this.pool = new Pool(crearConfigPool());

    this.pool.on('error', (err) => {
      this.logger.error('❌ Error inesperado en el pool de PostgreSQL:', err);
    });

    this.logger.log('✅ Pool persistente de PostgreSQL inicializado correctamente');
  }

  async query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
      const res = await this.pool.query<T>(text, params);
      const duration = Date.now() - start;
      if (!entorno.esProduccion) {
        this.logger.debug(`Query ejecutado (${duration}ms) - Filas: ${res.rowCount}`);
      }
      return res;
    } catch (error) {
      this.logger.error(`Error en query SQL: ${text}`, error.stack);
      throw error;
    }
  }

  getPool(): Pool {
    return this.pool;
  }

  async onModuleDestroy() {
    await this.pool.end();
    this.logger.log('Pool de PostgreSQL cerrado correctamente');
  }
}
