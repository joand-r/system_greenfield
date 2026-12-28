import api from '../http/api';
import { CARPETAS_IMAGEN } from '../../config/index';

export interface UploadResponse {
  url: string;
  public_id?: string;
  secure_url?: string;
}

export const uploadService = {
  uploadImage: async (base64: string, folder: string = CARPETAS_IMAGEN.ACTIVOS): Promise<UploadResponse> => {
    const response = await api.post('/upload/image', {
      image: base64,
      folder,
    });
    return response.data?.data || response.data;
  },

  uploadDocumento: async (base64: string, folder: string = CARPETAS_IMAGEN.ACTIVOS): Promise<UploadResponse> => {
    const response = await api.post('/upload/documento', {
      file: base64,
      folder,
    });
    return response.data?.data || response.data;
  },
};

export default uploadService;
