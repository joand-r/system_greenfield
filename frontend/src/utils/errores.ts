export interface ErrorApp {
  message?: string;
  response?: { data?: { message?: string } };
}

export const comoErrorApp = (causa: unknown): ErrorApp => causa as ErrorApp;

export const mensajeError = (causa: unknown, porDefecto: string): string => {
  const e = comoErrorApp(causa);
  return e?.response?.data?.message || e?.message || porDefecto;
};
