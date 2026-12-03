/**
 * Variables de entorno de la aplicación (backend/.env), en un solo lugar.
 * Se leen al usarlas (getters), así no dependen del orden en que se carga el .env.
 */
const SECRETO_JWT_DESARROLLO = 'activos_jwt_secret_solo_desarrollo';

export const entorno = {
  get esProduccion(): boolean {
    return process.env.NODE_ENV === 'production';
  },
  get puerto(): number {
    return Number(process.env.PORT || 3000);
  },
  /** Origen del frontend permitido por CORS */
  get frontendUrl(): string {
    return process.env.FRONTEND_URL || 'http://localhost:5173';
  },
  /** Secreto para firmar tokens. En producción es obligatorio definirlo. */
  get jwtSecret(): string {
    const secreto = process.env.JWT_SECRET;
    if (!secreto && this.esProduccion) {
      throw new Error('Falta JWT_SECRET en las variables de entorno (obligatorio en producción)');
    }
    return secreto || SECRETO_JWT_DESARROLLO;
  },
  get jwtExpiracion(): string {
    return process.env.JWT_EXPIRES_IN || '30d';
  },
  cloudinary: {
    get cloudName(): string | undefined { return process.env.CLOUDINARY_CLOUD_NAME; },
    get apiKey(): string | undefined { return process.env.CLOUDINARY_API_KEY; },
    get apiSecret(): string | undefined { return process.env.CLOUDINARY_API_SECRET; },
  },
};
