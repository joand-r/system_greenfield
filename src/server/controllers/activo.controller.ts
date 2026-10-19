import { pool } from '@/lib/db/database';
import { registrarAuditoria } from '@/server/utils/auditoria';


// Obtener todos los activos con sus datos específicos
export const obtenerActivos = async (req, res) => {
  try {
    // vista=servicio (default): excluye bajas | vista=bajas: solo bajas | vista=todos: todos
    const { tipo_activo, lugar_id, vista, clasificacion } = req.query;
    const estadosBaja = ['TRANSFERIR', 'VENDIDO', 'DONADO', 'DANADO'];
    
    let query = `
      SELECT 
        a.*,
        l.nombre as lugar_nombre,
        l.inicial as lugar_inicial,
        m.nombre as marca_nombre,
        p.nombre as proveedor_nombre
      FROM activo a
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor p ON a.proveedor_id = p.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;

    // Filtrar por vista
    if (!vista || vista === 'servicio') {
      query += ` AND a.estado NOT IN ('TRANSFERIR','VENDIDO','DONADO','DANADO')`;
    } else if (vista === 'bajas') {
      query += ` AND a.estado IN ('VENDIDO','DONADO','DANADO')`;
    } else if (vista === 'transferidos') {
      query += ` AND a.estado = 'TRANSFERIR'`;
    }
    // vista=todos → no filtra por estado
    
    if (tipo_activo) {
      query += ` AND a.tipo_activo = $${paramCount}`;
      params.push(tipo_activo);
      paramCount++;
    }
    
    if (lugar_id) {
      query += ` AND a.lugar_id = $${paramCount}`;
      params.push(lugar_id);
      paramCount++;
    }

    if (clasificacion) {
      query += ` AND a.clasificacion = $${paramCount}`;
      params.push(clasificacion);
      paramCount++;
    }
    
    query += ' ORDER BY a.codigo ASC';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error al obtener activos:', error);
    res.status(500).json({ error: 'Error al obtener activos' });
  }
};

// Obtener activo por ID con todos sus datos (padre + hijo)
export const obtenerActivoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener datos del padre
    const activoResult = await pool.query(
      `SELECT 
        a.*,
        l.nombre as lugar_nombre,
        l.inicial as lugar_inicial,
        m.nombre as marca_nombre,
        p.nombre as proveedor_nombre
      FROM activo a
      LEFT JOIN lugar l ON a.lugar_id = l.id
      LEFT JOIN marca m ON a.marca_id = m.id
      LEFT JOIN proveedor p ON a.proveedor_id = p.id
      WHERE a.id = $1`,
      [id]
    );
    
    if (activoResult.rows.length === 0) {
      return res.status(404).json({ error: 'Activo no encontrado' });
    }
    
    const activo = activoResult.rows[0];
    
    // Obtener datos específicos según el tipo
    let datosEspecificos = null;
    
    switch (activo.tipo_activo) {
      case 'EQUIPO_TECNOLOGICO':
        const tecResult = await pool.query(
          'SELECT * FROM equipos_tecnologicos WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = tecResult.rows[0] || null;
        break;
        
      case 'CELULAR':
        const celResult = await pool.query(
          'SELECT * FROM celulares WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = celResult.rows[0] || null;
        break;
        
      case 'VEHICULO':
      case 'MAQUINARIA':
        const motResult = await pool.query(
          'SELECT * FROM motorizados WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = motResult.rows[0] || null;
        break;
        
      case 'TERRENO':
        const terrResult = await pool.query(
          'SELECT * FROM terreno WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = terrResult.rows[0] || null;
        break;

      case 'CONTENEDOR':
        const contResult = await pool.query(
          'SELECT * FROM contenedores WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = contResult.rows[0] || null;
        break;

      case 'EQUIPAMIENTO_ESTACION_SERVICIO':
        const estResult = await pool.query(
          'SELECT * FROM equipamiento_estacion_servicio WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = estResult.rows[0] || null;
        break;

      case 'EQUIPAMIENTO_VEHICULO':
        const eqVehResult = await pool.query(
          'SELECT * FROM equipamiento_vehiculos WHERE activo_id = $1',
          [id]
        );
        datosEspecificos = eqVehResult.rows[0] || null;
        break;
    }
    
    res.json({
      ...activo,
      datos_especificos: datosEspecificos
    });
  } catch (error) {
    console.error('Error al obtener activo:', error);
    res.status(500).json({ error: 'Error al obtener activo' });
  }
};

// Crear activo (transacción con tabla hija según tipo)
export const crearActivo = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      nombre,
      tipo_activo,
      clasificacion = 'FIJO',
      serie,
      imagen,
      estado,
      descripcion,
      fecha_adquision,
      costo_adquision,
      tipo_constancia,
      nro_constancia,
      lugar_id,
      marca_id,
      proveedor_id,
      // Datos específicos por tipo
      datos_especificos
    } = req.body;
    
    // Validaciones
    if (!nombre || !tipo_activo || !lugar_id) {
      return res.status(400).json({ 
        error: 'Nombre, tipo de activo y lugar son requeridos' 
      });
    }

    await client.query('BEGIN');

    // Generar código automático
    const codigoResult = await client.query(
      'SELECT generar_codigo_activo($1) as codigo',
      [lugar_id]
    );
    const codigo = codigoResult.rows[0].codigo;

    // Crear activo padre
    const activoResult = await client.query(
      `INSERT INTO activo (
        nombre, tipo_activo, clasificacion, codigo, serie, imagen, estado, descripcion,
        fecha_adquision, costo_adquision, tipo_constancia, nro_constancia,
        lugar_id, marca_id, proveedor_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        nombre, tipo_activo, clasificacion || 'FIJO', codigo, serie || null, imagen || null,
        estado || null, descripcion || null, fecha_adquision || null,
        costo_adquision || null, tipo_constancia || null, nro_constancia || null,
        lugar_id, marca_id || null, proveedor_id || null
      ]
    );

    const nuevoActivo = activoResult.rows[0];
    const activoId = nuevoActivo.id;

 // Crear registro en tabla hija según tipo
    if (datos_especificos) {
      switch (tipo_activo) {
        case 'EQUIPO_TECNOLOGICO':
          await client.query(
            `INSERT INTO equipos_tecnologicos 
             (activo_id, modelo, procesador, memoria, capacidad_disco)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              activoId,
              datos_especificos.modelo || null,
              datos_especificos.procesador || null,
              datos_especificos.memoria || null,
              datos_especificos.capacidad_disco || null
            ]
          );
          break;

        case 'CELULAR':
          await client.query(
            `INSERT INTO celulares 
             (activo_id, modelo, procesador, memoria, capacidad_disco, imei_1, imei_2)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              activoId,
              datos_especificos.modelo || null,
              datos_especificos.procesador || null,
              datos_especificos.memoria || null,
              datos_especificos.capacidad_disco || null,
              datos_especificos.imei_1 || null,
              datos_especificos.imei_2 || null
            ]
          );
          break;
          
        case 'VEHICULO':
        case 'MAQUINARIA':
          await client.query(
            `INSERT INTO motorizados 
             (activo_id, tipo_vehiculo, modelo, anho, motor, chasis, color, placa)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              activoId,
              datos_especificos.tipo_vehiculo || null,
              datos_especificos.modelo || null,
              datos_especificos.anho || null,
              datos_especificos.motor || null,
              datos_especificos.chasis || null,
              datos_especificos.color || null,
              datos_especificos.placa || null
            ]
          );
          break;
          
        case 'TERRENO':
          await client.query(
            `INSERT INTO terreno 
             (activo_id, folio, nro_registro, area, ubicacion)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              activoId,
              datos_especificos.folio || null,
              datos_especificos.nro_registro || null,
              datos_especificos.area || null,
              datos_especificos.ubicacion || null
            ]
          );
          break;

        case 'CONTENEDOR':
          await client.query(
            `INSERT INTO contenedores 
             (activo_id, tipo_contenedor, dimensiones, codigo_identificador)
             VALUES ($1, $2, $3, $4)`,
            [
              activoId,
              datos_especificos.tipo_contenedor || null,
              datos_especificos.dimensiones || null,
              datos_especificos.codigo_identificador || null
            ]
          );
          break;

        case 'EQUIPAMIENTO_ESTACION_SERVICIO':
          await client.query(
            `INSERT INTO equipamiento_estacion_servicio 
             (activo_id, tipo_equipamiento)
             VALUES ($1, $2)`,
            [
              activoId,
              datos_especificos.tipo_equipamiento || null
            ]
          );
          break;

        case 'EQUIPAMIENTO_VEHICULO':
          await client.query(
            `INSERT INTO equipamiento_vehiculos 
             (activo_id, tipo_equipamiento)
             VALUES ($1, $2)`,
            [
              activoId,
              datos_especificos.tipo_equipamiento || null
            ]
          );
          break;
      }
    }

    // Registrar en auditoría
    await registrarAuditoria(client, {
      usuario_id: req.user.id,
      accion: 'CREAR',
      tabla_afectada: 'activo',
      registro_id: activoId,
      datos_nuevos: { ...nuevoActivo, datos_especificos },
      ip_usuario: req.ip
    });

    await client.query('COMMIT');
    res.status(201).json({ ...nuevoActivo, datos_especificos });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear activo:', error);
    res.status(500).json({ error: 'Error al crear activo' });
  } finally {
    client.release();
  }
};

// Actualizar activo
export const actualizarActivo = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const {
      nombre,
      clasificacion,
      serie,
      imagen,
      estado,
      descripcion,
      fecha_adquision,
      costo_adquision,
      tipo_constancia,
      nro_constancia,
      lugar_id,
      marca_id,
      proveedor_id,
      datos_especificos
    } = req.body;

    await client.query('BEGIN');

    // Obtener datos anteriores
    const anteriorResult = await client.query(
      'SELECT * FROM activo WHERE id = $1',
      [id]
    );

    if (anteriorResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Activo no encontrado' });
    }

    const datosAnteriores = anteriorResult.rows[0];
    const tipo_activo = datosAnteriores.tipo_activo;

    // Actualizar activo padre
    const activoResult = await client.query(
      `UPDATE activo SET
        nombre = $1, clasificacion = COALESCE($2, clasificacion), serie = $3, imagen = $4, estado = $5, descripcion = $6,
        fecha_adquision = $7, costo_adquision = $8, tipo_constancia = $9,
        nro_constancia = $10, lugar_id = $11, marca_id = $12, proveedor_id = $13
      WHERE id = $14 RETURNING *`,
      [
        nombre, clasificacion || null, serie, imagen, estado, descripcion,
        fecha_adquision, costo_adquision, tipo_constancia, nro_constancia,
        lugar_id, marca_id, proveedor_id, id
      ]
    );

    const activoActualizado = activoResult.rows[0];

    // Actualizar tabla hija si hay datos específicos
    if (datos_especificos) {
      switch (tipo_activo) {
        case 'EQUIPO_TECNOLOGICO':
          await client.query(
            `UPDATE equipos_tecnologicos 
             SET modelo = $1, procesador = $2, memoria = $3, capacidad_disco = $4
             WHERE activo_id = $5`,
            [
              datos_especificos.modelo,
              datos_especificos.procesador,
              datos_especificos.memoria,
              datos_especificos.capacidad_disco,
              id
            ]
          );
          break;

        case 'CELULAR':
          await client.query(
            `INSERT INTO celulares (activo_id, modelo, procesador, memoria, capacidad_disco, imei_1, imei_2)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (activo_id) DO UPDATE 
             SET modelo = $2, procesador = $3, memoria = $4, capacidad_disco = $5, imei_1 = $6, imei_2 = $7`,
            [
              id,
              datos_especificos.modelo || null,
              datos_especificos.procesador || null,
              datos_especificos.memoria || null,
              datos_especificos.capacidad_disco || null,
              datos_especificos.imei_1 || null,
              datos_especificos.imei_2 || null
            ]
          );
          break;
          
        case 'VEHICULO':
        case 'MAQUINARIA':
          await client.query(
            `INSERT INTO motorizados (activo_id, tipo_vehiculo, modelo, anho, motor, chasis, color, placa)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (activo_id) DO UPDATE
             SET tipo_vehiculo = $2, modelo = $3, anho = $4, motor = $5, chasis = $6, color = $7, placa = $8`,
            [
              id,
              datos_especificos.tipo_vehiculo || null,
              datos_especificos.modelo || null,
              datos_especificos.anho || null,
              datos_especificos.motor || null,
              datos_especificos.chasis || null,
              datos_especificos.color || null,
              datos_especificos.placa || null
            ]
          );
          break;
          
        case 'TERRENO':
          await client.query(
            `UPDATE terreno 
             SET folio = $1, nro_registro = $2, area = $3, ubicacion = $4
             WHERE activo_id = $5`,
            [
              datos_especificos.folio,
              datos_especificos.nro_registro,
              datos_especificos.area,
              datos_especificos.ubicacion,
              id
            ]
          );
          break;

        case 'CONTENEDOR':
          await client.query(
            `INSERT INTO contenedores (activo_id, tipo_contenedor, dimensiones, codigo_identificador)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (activo_id) DO UPDATE SET
               tipo_contenedor = EXCLUDED.tipo_contenedor,
               dimensiones = EXCLUDED.dimensiones,
               codigo_identificador = EXCLUDED.codigo_identificador`,
            [
              id,
              datos_especificos.tipo_contenedor || null,
              datos_especificos.dimensiones || null,
              datos_especificos.codigo_identificador || null
            ]
          );
          break;

        case 'EQUIPAMIENTO_ESTACION_SERVICIO':
          await client.query(
            `INSERT INTO equipamiento_estacion_servicio (activo_id, tipo_equipamiento)
             VALUES ($1, $2)
             ON CONFLICT (activo_id) DO UPDATE SET
               tipo_equipamiento = EXCLUDED.tipo_equipamiento`,
            [
              id,
              datos_especificos.tipo_equipamiento || null
            ]
          );
          break;

        case 'EQUIPAMIENTO_VEHICULO':
          await client.query(
            `INSERT INTO equipamiento_vehiculos (activo_id, tipo_equipamiento)
             VALUES ($1, $2)
             ON CONFLICT (activo_id) DO UPDATE SET
               tipo_equipamiento = EXCLUDED.tipo_equipamiento`,
            [
              id,
              datos_especificos.tipo_equipamiento || null
            ]
          );
          break;
      }
    }

    // Registrar en auditoría
    await registrarAuditoria(client, {
      usuario_id: req.user.id,
      accion: 'EDITAR',
      tabla_afectada: 'activo',
      registro_id: parseInt(id),
      datos_anteriores: datosAnteriores,
      datos_nuevos: { ...activoActualizado, datos_especificos },
      ip_usuario: req.ip
    });

    await client.query('COMMIT');
    res.json({ ...activoActualizado, datos_especificos });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al actualizar activo:', error);
    res.status(500).json({ error: 'Error al actualizar activo' });
  } finally {
    client.release();
  }
};

// Eliminar activo
export const eliminarActivo = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    const result = await client.query(
      'SELECT * FROM activo WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Activo no encontrado' });
    }

    const activoEliminado = result.rows[0];

    // Las tablas hijas se eliminan automáticamente por ON DELETE CASCADE
    await client.query('DELETE FROM activo WHERE id = $1', [id]);

    await registrarAuditoria(client, {
      usuario_id: req.user.id,
      accion: 'ELIMINAR',
      tabla_afectada: 'activo',
      registro_id: parseInt(id),
      datos_anteriores: activoEliminado,
      ip_usuario: req.ip
    });

    await client.query('COMMIT');
    res.json({ message: 'Activo eliminado exitosamente' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al eliminar activo:', error);
    res.status(500).json({ error: 'Error al eliminar activo' });
  } finally {
    client.release();
  }
};

// Obtener el próximo código que se generaría para un lugar
export const obtenerProximoCodigo = async (req, res) => {
  try {
    const { lugar_id } = req.params;
    
    if (!lugar_id) {
      return res.status(400).json({ error: 'lugar_id es requerido' });
    }

    const result = await pool.query(
      'SELECT generar_codigo_activo($1) as codigo',
      [lugar_id]
    );

    res.json({ codigo: result.rows[0].codigo });
  } catch (error) {
    console.error('Error al obtener próximo código:', error);
    res.status(500).json({ error: 'Error al obtener próximo código' });
  }
};
