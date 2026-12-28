import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@/database/database.service';
import { AuditoriaService } from '@/database/auditoria.service';
import { mal, texto } from '../../propiedades/domain/validadores';
import { ContactosRepository, DatosContacto } from '../repositories/contactos.repository';
import type { GuardarContactoDto } from '../dto/contactos.dto';

type Usuario = { id: number };

const CATEGORIAS = ['proveedor', 'cliente', 'institucion', 'otro'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class ContactosService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auditoria: AuditoriaService,
    private readonly repo: ContactosRepository,
  ) {}

  contactos() {
    return this.repo.listar();
  }

  async guardarContacto(u: Usuario, d: GuardarContactoDto, ip?: string | null) {
    const nombre = texto(d?.nombre, 'El nombre', { max: 120, requerido: true });
    const categoria =
      typeof d?.categoria === 'string' && CATEGORIAS.includes(d.categoria)
        ? d.categoria
        : mal('Elige la categoría del contacto');
    const email = texto(d?.email, 'El correo', { max: 120 });
    if (email && !EMAIL.test(email)) mal('El correo no es válido');
    const v: DatosContacto = {
      nombre,
      empresa: texto(d?.empresa, 'La empresa', { max: 120 }),
      cargo: texto(d?.cargo, 'El cargo', { max: 80 }),
      categoria,
      telefono: texto(d?.telefono, 'El teléfono', { max: 30 }),
      telefono2: texto(d?.telefono2, 'El segundo teléfono', { max: 30 }),
      email,
      direccion: texto(d?.direccion, 'La dirección', { max: 200 }),
      nota: texto(d?.nota, 'La nota', { max: 1000 }),
    };
    if (!v.telefono && !v.telefono2 && !v.email) mal('Anota al menos un teléfono o un correo');

    if (d?.id == null) {
      const id = await this.repo.insertar(v, u.id);
      await this.auditoria.registrar(this.db, {
        usuario_id: u.id,
        accion: 'CREAR',
        tabla_afectada: 'rec_contacto',
        registro_id: id,
        datos_nuevos: v,
        ip_usuario: ip ?? null,
        detalle: `Registró el contacto ${v.nombre}`,
      });
      return { id };
    }

    const antes = await this.contacto(Number(d.id));
    await this.repo.actualizar(Number(d.id), v);
    const viejo: Record<string, unknown> = {};
    const nuevo: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      if ((antes[k] ?? null) !== val) {
        viejo[k] = antes[k] ?? null;
        nuevo[k] = val;
      }
    }
    if (Object.keys(nuevo).length) {
      await this.auditoria.registrar(this.db, {
        usuario_id: u.id,
        accion: 'EDITAR',
        tabla_afectada: 'rec_contacto',
        registro_id: antes.id,
        datos_anteriores: viejo,
        datos_nuevos: nuevo,
        ip_usuario: ip ?? null,
        detalle: `Editó el contacto ${v.nombre}`,
      });
    }
    return { id: antes.id };
  }

  async alternarContacto(u: Usuario, id: number, ip?: string | null) {
    const c = await this.contacto(id);
    const activo = !c.activo;
    await this.repo.cambiarActivo(id, activo);
    await this.auditoria.registrar(this.db, {
      usuario_id: u.id,
      accion: 'EDITAR',
      tabla_afectada: 'rec_contacto',
      registro_id: id,
      datos_anteriores: { activo: c.activo },
      datos_nuevos: { activo },
      ip_usuario: ip ?? null,
      detalle: `${activo ? 'Activó' : 'Desactivó'} el contacto ${c.nombre}`,
    });
    return { id };
  }

  private async contacto(id: number) {
    const c = await this.repo.buscar(id);
    if (!c) throw new NotFoundException('El contacto no existe');
    return c;
  }
}
