import { test } from "node:test";
import * as assert from "node:assert/strict";
import { NotFoundException } from "@nestjs/common";
import { InformacionVehicularService } from "@/modules/vehiculos/informacion-vehicular/services/informacion-vehicular.service";
import { esRutaPrivada } from "@/modules/upload/services/formatos";

interface Llamadas {
  subidos: {
    archivo: string;
    carpeta: string;
    permitidos?: readonly string[];
  }[];
  borrados: (string | null | undefined)[];
  creados: Record<string, unknown>[];
}

const crear = (
  opciones: {
    documento?: Record<string, unknown> | null;
    eliminado?: Record<string, unknown> | null;
    falla?: boolean;
  } = {},
) => {
  const llamadas: Llamadas = { subidos: [], borrados: [], creados: [] };
  const repo = {
    documento: async () => opciones.documento ?? null,
    eliminar: async () => opciones.eliminado ?? null,
    crear: async (datos: Record<string, unknown>) => {
      if (opciones.falla) throw new Error("falla la base");
      llamadas.creados.push(datos);
      return 41;
    },
  };
  const archivos = {
    subirArchivoPrivado: async (
      archivo: string,
      carpeta: string,
      permitidos?: readonly string[],
    ) => {
      llamadas.subidos.push({ archivo, carpeta, permitidos });
      return {
        publicId: "greenfield/vehiculos/documentos/abc",
        formato: "pdf",
      };
    },
    descargarArchivoPrivado: async (publicId: string) =>
      Buffer.from(`desde nube ${publicId}`),
    eliminarArchivoPrivado: async (publicId: string | null | undefined) => {
      llamadas.borrados.push(publicId);
      return true;
    },
  };
  const servicio = new InformacionVehicularService(
    repo as never,
    archivos as never,
  );
  return { servicio, llamadas };
};

type ConGuardar = { guardar: (...args: unknown[]) => Promise<number> };

const conNube = async (
  valor: string | undefined,
  prueba: () => Promise<void>,
) => {
  const antes = process.env.PDF_VEHICULOS_EN_NUBE;
  if (valor === undefined) delete process.env.PDF_VEHICULOS_EN_NUBE;
  else process.env.PDF_VEHICULOS_EN_NUBE = valor;
  try {
    await prueba();
  } finally {
    if (antes === undefined) delete process.env.PDF_VEHICULOS_EN_NUBE;
    else process.env.PDF_VEHICULOS_EN_NUBE = antes;
  }
};

test("sin PDF_VEHICULOS_EN_NUBE el PDF nuevo se guarda en la base y no toca Cloudinary", () =>
  conNube(undefined, async () => {
    const { servicio, llamadas } = crear();
    const pdf = Buffer.from("%PDF-1.4 ficticio");
    const id = await (servicio as unknown as ConGuardar).guardar(
      5,
      "SOAT",
      "soat.pdf",
      pdf,
      undefined,
      9,
      "1.1.1.1",
    );
    assert.equal(id, 41);
    assert.equal(llamadas.subidos.length, 0);
    assert.equal(llamadas.creados[0].archivo_public_id, null);
    assert.deepEqual(llamadas.creados[0].contenido, pdf);
    assert.equal(llamadas.creados[0].tamano_bytes, pdf.length);
  }));

test("un PDF nuevo se sube a Cloudinary privado y la fila guarda solo su referencia", () =>
  conNube("true", async () => {
    const { servicio, llamadas } = crear();
    const pdf = Buffer.from("%PDF-1.4 ficticio");
    const id = await (servicio as unknown as ConGuardar).guardar(
      5,
      "SOAT",
      "soat.pdf",
      pdf,
      undefined,
      9,
      "1.1.1.1",
    );
    assert.equal(id, 41);
    assert.equal(
      llamadas.subidos[0].carpeta,
      "greenfield/vehiculos/documentos",
    );
    assert.deepEqual(llamadas.subidos[0].permitidos, ["pdf"]);
    assert.equal(
      llamadas.subidos[0].archivo,
      `data:application/pdf;base64,${pdf.toString("base64")}`,
    );
    assert.equal(
      llamadas.creados[0].archivo_public_id,
      "greenfield/vehiculos/documentos/abc",
    );
    assert.equal(llamadas.creados[0].tamano_bytes, pdf.length);
    assert.equal(llamadas.creados[0].contenido, null);
  }));

test("si falla el guardado en la base, el PDF subido se borra de Cloudinary", () =>
  conNube("true", async () => {
    const { servicio, llamadas } = crear({ falla: true });
    await assert.rejects(
      (servicio as unknown as ConGuardar).guardar(
        5,
        "SOAT",
        "soat.pdf",
        Buffer.from("%PDF-1.4"),
        undefined,
      ),
      /falla la base/,
    );
    assert.deepEqual(llamadas.borrados, [
      "greenfield/vehiculos/documentos/abc",
    ]);
  }));

test("un documento con referencia se lee desde Cloudinary", async () => {
  const { servicio } = crear({
    documento: {
      archivo_public_id: "greenfield/vehiculos/documentos/x",
      contenido: null,
      archivo_nombre: "x.pdf",
    },
  });
  const r = await servicio.archivo(1);
  assert.equal(
    r.contenido.toString(),
    "desde nube greenfield/vehiculos/documentos/x",
  );
  assert.equal(r.nombre, "x.pdf");
});

test("un documento antiguo sin referencia se sigue leyendo de la base", async () => {
  const { servicio } = crear({
    documento: {
      archivo_public_id: null,
      contenido: Buffer.from("%PDF guardado"),
      archivo_nombre: "viejo.pdf",
    },
  });
  assert.equal(
    (await servicio.archivo(1)).contenido.toString(),
    "%PDF guardado",
  );
});

test("un documento que no existe da 404", async () => {
  await assert.rejects(crear().servicio.archivo(99), NotFoundException);
  await assert.rejects(crear().servicio.eliminar(99), NotFoundException);
});

test("al eliminar un documento también se borra su archivo de Cloudinary", async () => {
  const { servicio, llamadas } = crear({
    eliminado: {
      id: 3,
      archivo_public_id: "greenfield/vehiculos/documentos/z",
    },
  });
  assert.deepEqual(await servicio.eliminar(3), { ok: true });
  assert.deepEqual(llamadas.borrados, ["greenfield/vehiculos/documentos/z"]);
});

test("eliminar un documento antiguo (sin referencia) no falla", async () => {
  const { servicio, llamadas } = crear({
    eliminado: { id: 3, archivo_public_id: null },
  });
  assert.deepEqual(await servicio.eliminar(3), { ok: true });
  assert.deepEqual(llamadas.borrados, [null]);
});

test("esRutaPrivada admite Recepción y documentos de vehículos, y nada más", () => {
  assert.equal(esRutaPrivada("greenfield/recepcion/personal/a"), true);
  assert.equal(esRutaPrivada("greenfield/vehiculos/documentos/a"), true);
  assert.equal(esRutaPrivada("greenfield/activos/a"), false);
  assert.equal(esRutaPrivada("greenfield/vehiculos/documentosX"), false);
});
