const NOMBRE = 'greenfield-offline';

const abrir = (): Promise<IDBDatabase> =>
  new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(NOMBRE, 1);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'clave' });
      if (!db.objectStoreNames.contains('cola')) db.createObjectStore('cola', { keyPath: 'id' });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });

const operar = async <T>(
  tienda: 'kv' | 'cola',
  modo: IDBTransactionMode,
  accion: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await abrir();
  return new Promise<T>((resolver, rechazar) => {
    const tx = db.transaction(tienda, modo);
    const pedido = accion(tx.objectStore(tienda));
    tx.oncomplete = () => {
      db.close();
      resolver(pedido.result);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      rechazar(tx.error);
    };
  });
};

interface Registro<T> {
  clave: string;
  valor: T;
  guardadoEn: string;
}

export const kvGuardar = async <T>(clave: string, valor: T): Promise<void> => {
  const registro: Registro<T> = { clave, valor, guardadoEn: new Date().toISOString() };
  await operar('kv', 'readwrite', (s) => s.put(registro));
};

export const kvLeer = async <T>(clave: string): Promise<Registro<T> | null> =>
  (await operar<Registro<T> | undefined>('kv', 'readonly', (s) => s.get(clave))) ?? null;

export const kvBorrar = async (clave: string): Promise<void> => {
  await operar('kv', 'readwrite', (s) => s.delete(clave));
};

export const kvVaciar = async (): Promise<void> => {
  await operar('kv', 'readwrite', (s) => s.clear());
};

export const colaGuardar = async <T extends { id: string }>(item: T): Promise<void> => {
  await operar('cola', 'readwrite', (s) => s.put(item));
};

export const colaTodos = async <T>(): Promise<T[]> => operar<T[]>('cola', 'readonly', (s) => s.getAll());

export const colaBorrar = async (id: string): Promise<void> => {
  await operar('cola', 'readwrite', (s) => s.delete(id));
};
