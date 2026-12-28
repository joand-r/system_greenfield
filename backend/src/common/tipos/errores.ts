export interface ErrorPg {
  code?: string;
  constraint?: string;
  detail?: string;
  message: string;
  stack?: string;
  status?: number;
  statusCode?: number;
  response?: unknown;
}

export const comoErrorPg = (causa: unknown): ErrorPg => causa as ErrorPg;
