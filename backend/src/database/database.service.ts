import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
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

  async query<T extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
      const res = await this.pool.query<T>(text, params);
      const duration = Date.now() - start;
      if (!entorno.esProduccion) {
        this.logger.debug(`Query ejecutado (${duration}ms) - Filas: ${res.rowCount}`);
      }
      return res;
    } catch (error) {
      this.logger.error(`Error en query SQL: ${text}`, (error as Error).stack);
      throw error;
    }
  }

  getPool(): Pool {
    return this.pool;
  }

  async transaccion<T>(fn: (c: PoolClient) => Promise<T>, candado?: number): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      if (candado !== undefined) await c.query('SELECT pg_advisory_xact_lock($1)', [candado]);
      const r = await fn(c);
      await c.query('COMMIT');
      return r;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
    this.logger.log('Pool de PostgreSQL cerrado correctamente');
  }
}
