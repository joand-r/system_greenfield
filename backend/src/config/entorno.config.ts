const SECRETO_JWT_DESARROLLO = 'activos_jwt_secret_solo_desarrollo';

export const entorno = {
  get esProduccion(): boolean {
    return process.env.NODE_ENV === 'production';
  },
  get puerto(): number {
    return Number(process.env.PORT || 3000);
  },
  get frontendUrl(): string {
    return process.env.FRONTEND_URL || 'http://localhost:5173';
  },
  get jwtSecret(): string {
    const secreto = process.env.JWT_SECRET;
    if (!secreto && this.esProduccion) {
      throw new Error('Falta JWT_SECRET en las variables de entorno (obligatorio en producción)');
    }
    return secreto || SECRETO_JWT_DESARROLLO;
  },
  get limitesActivos(): boolean {
    return process.env.LIMITE_PETICIONES_DESACTIVADO !== 'true';
  },
  get saltosProxy(): number {
    const n = Number(process.env.TRUST_PROXY ?? 1);
    return Number.isInteger(n) && n >= 0 ? n : 1;
  },
  get jwtExpiracion(): string {
    return process.env.JWT_EXPIRES_IN || '30d';
  },
  vapid: {
    get clavePublica(): string | undefined {
      return process.env.VAPID_PUBLIC_KEY;
    },
    get clavePrivada(): string | undefined {
      return process.env.VAPID_PRIVATE_KEY;
    },
    get contacto(): string {
      return process.env.VAPID_SUBJECT || 'mailto:admin@greenfield.local';
    },
  },
  hojaKilometraje: {
    get hojaId(): string | undefined {
      return process.env.KM_HOJA_ID || undefined;
    },
    get pestana(): string {
      return process.env.KM_HOJA_PESTANA || 'RENDICIONES';
    },
    get cuentaEmail(): string | undefined {
      return process.env.GOOGLE_CUENTA_EMAIL || undefined;
    },
    get cuentaClave(): string | undefined {
      return process.env.GOOGLE_CUENTA_CLAVE || undefined;
    },
    get minutosEntreLecturas(): number {
      const n = Number(process.env.KM_SINCRONIZAR_CADA_MINUTOS ?? 60);
      return Number.isFinite(n) && n >= 0 ? n : 60;
    },
    get configurada(): boolean {
      return !!(this.hojaId && this.cuentaEmail && this.cuentaClave);
    },
  },
  cloudinary: {
    get cloudName(): string | undefined {
      return process.env.CLOUDINARY_CLOUD_NAME;
    },
    get apiKey(): string | undefined {
      return process.env.CLOUDINARY_API_KEY;
    },
    get apiSecret(): string | undefined {
      return process.env.CLOUDINARY_API_SECRET;
    },
  },
};
