# Base de datos · Diccionario

Generado con `node tools/refactor/documentar-bd.mjs --url=…` a partir de una base local con todas las migraciones aplicadas. No se edita a mano.

**103 tablas · 8 vistas · 195 llaves foráneas**

| Módulo | Tablas | Vistas |
|---|---:|---:|
| Propiedades | 28 | 1 |
| Vehículos | 22 | 3 |
| Activos | 15 | 0 |
| Usuarios y permisos | 7 | 1 |
| Caja chica | 9 | 1 |
| Organización | 3 | 1 |
| Comercial | 1 | 0 |
| Inicio | 1 | 0 |
| Telefonía | 4 | 0 |
| Base y sistema | 1 | 0 |
| Recepción | 8 | 1 |
| Trials | 4 | 0 |

## Propiedades

```mermaid
erDiagram
    prop_conteo ||--o{ prop_ajuste : "conteo_id"
    prop_deposito ||--o{ prop_ajuste : "deposito_id"
    prop_item ||--o{ prop_ajuste : "item_id"
    prop_equipo ||--o{ prop_bitacora_equipo : "equipo_id"
    lote ||--o{ prop_bitacora_equipo : "lote_id"
    prop_persona ||--o{ prop_bitacora_equipo : "operador_id"
    prop_deposito ||--o{ prop_carga_combustible : "deposito_id"
    prop_equipo ||--o{ prop_carga_combustible : "equipo_id"
    prop_item ||--o{ prop_carga_combustible : "item_id"
    lote ||--o{ prop_carga_combustible : "lote_id"
    prop_persona ||--o{ prop_carga_combustible : "operador_id"
    prop_deposito ||--o{ prop_conteo : "deposito_id"
    prop_conteo ||--o{ prop_conteo_item : "conteo_id"
    prop_item ||--o{ prop_conteo_item : "item_id"
    prop_deposito ||--o{ prop_entrada : "deposito_id"
    prop_entrada ||--o{ prop_entrada_item : "entrada_id"
    prop_item ||--o{ prop_entrada_item : "item_id"
    prop_item ||--o{ prop_equipo : "combustible_item_id"
    prop_ajuste ||--o{ prop_incidente : "ajuste_id"
    prop_deposito ||--o{ prop_incidente : "deposito_id"
    prop_item ||--o{ prop_incidente : "item_id"
    prop_deposito ||--o{ prop_item : "deposito_habitual_id"
    prop_item ||--o{ prop_item_compat_clase : "item_id"
    prop_equipo ||--o{ prop_item_compat_equipo : "equipo_id"
    prop_item ||--o{ prop_item_compat_equipo : "item_id"
    prop_item ||--o{ prop_item_envase : "item_id"
    prop_equipo ||--o{ prop_mantenimiento : "equipo_id"
    prop_salida ||--o{ prop_mantenimiento : "salida_id"
    prop_mantenimiento ||--o{ prop_mantenimiento_tarea : "mantenimiento_id"
    prop_plan_tarea ||--o{ prop_mantenimiento_tarea : "tarea_id"
    prop_equipo ||--o{ prop_plan_tarea : "equipo_id"
    prop_deposito ||--o{ prop_salida : "deposito_id"
    prop_equipo ||--o{ prop_salida : "equipo_id"
    lote ||--o{ prop_salida : "lote_id"
    prop_persona ||--o{ prop_salida : "persona_id"
    prop_item ||--o{ prop_salida_item : "item_id"
    prop_salida ||--o{ prop_salida_item : "salida_id"
    prop_equipo ||--o{ prop_solicitud_mant : "equipo_id"
    prop_mantenimiento ||--o{ prop_solicitud_mant : "mantenimiento_id"
    prop_solicitud_mant ||--o{ prop_solicitud_mant_evento : "solicitud_id"
    prop_solicitud_mant ||--o{ prop_solicitud_mant_tarea : "solicitud_id"
    prop_plan_tarea ||--o{ prop_solicitud_mant_tarea : "tarea_id"
    prop_deposito ||--o{ prop_traspaso : "destino_id"
    prop_deposito ||--o{ prop_traspaso : "origen_id"
    prop_item ||--o{ prop_traspaso_item : "item_id"
    prop_traspaso ||--o{ prop_traspaso_item : "traspaso_id"
    campana ||--o{ lote_campana : "campana_id"
    lote ||--o{ lote_campana : "lote_id"
```

### propiedades.prop_ajuste

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_ajuste_id_seq'::regclass) |  |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| item_id | bigint | no |  | → propiedades.prop_item |
| fecha | date | no |  |  |
| cantidad | numeric(14,3) | no |  |  |
| motivo_id | bigint | no |  | → listas_valores_unicos |
| nota | text | sí |  |  |
| conteo_id | bigint | sí |  | → propiedades.prop_conteo |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### propiedades.prop_bitacora_equipo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_bitacora_equipo_id_seq'::regclass) |  |
| equipo_id | bigint | no |  | → propiedades.prop_equipo |
| fecha | date | no |  |  |
| operador_id | bigint | sí |  | → propiedades.prop_persona |
| origen | character varying(80) | sí |  |  |
| destino | character varying(80) | sí |  |  |
| lote_id | bigint | sí |  | → lote |
| labor | character varying(80) | sí |  |  |
| lectura_inicial | numeric(12,1) | no |  |  |
| lectura_final | numeric(12,1) | no |  |  |
| nota | text | sí |  |  |
| registrado_por | bigint | no |  | → usuario |

### propiedades.prop_carga_combustible

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_carga_combustible_id_seq'::regclass) |  |
| equipo_id | bigint | no |  | → propiedades.prop_equipo |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| item_id | bigint | no |  | → propiedades.prop_item |
| fecha | date | no |  |  |
| litros | numeric(12,2) | no |  |  |
| lectura | numeric(12,1) | no |  |  |
| tanque_lleno | boolean | no | true |  |
| operador_id | bigint | sí |  | → propiedades.prop_persona |
| lote_id | bigint | sí |  | → lote |
| labor | character varying(80) | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### propiedades.prop_conteo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_conteo_id_seq'::regclass) |  |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| fecha | date | no | CURRENT_DATE |  |
| estado | character varying(8) | no | 'abierta'::character varying |  |
| registrado_por | bigint | no |  | → usuario |

### propiedades.prop_conteo_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 conteo_id | bigint | no |  | → propiedades.prop_conteo |
| 🔑 item_id | bigint | no |  | → propiedades.prop_item |
| sistema | numeric(14,3) | no |  |  |
| contado | numeric(14,3) | sí |  |  |

### propiedades.prop_deposito

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_deposito_id_seq'::regclass) |  |
| lugar_id | bigint | no |  | → lugar |
| codigo | character varying(20) | no |  |  |
| nombre | character varying(80) | no |  |  |
| tipo_id | bigint | no |  | → listas_valores_unicos |
| responsable_id | bigint | sí |  | → personal |
| capacidad_l | numeric(12,2) | sí |  |  |
| activo | boolean | no | true |  |

### propiedades.prop_entrada

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_entrada_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('EN-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| proveedor_id | bigint | sí |  | → proveedor |
| fecha | date | no |  |  |
| nro_documento | character varying(40) | sí |  |  |
| condicion | character varying(7) | no |  |  |
| pagada | boolean | no | true |  |
| vence | date | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### propiedades.prop_entrada_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_entrada_item_id_seq'::regclass) |  |
| entrada_id | bigint | no |  | → propiedades.prop_entrada |
| item_id | bigint | no |  | → propiedades.prop_item |
| cantidad | numeric(14,3) | no |  |  |
| costo_unit | numeric(14,4) | no | 0 |  |

### propiedades.prop_equipo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_equipo_id_seq'::regclass) |  |
| activo_id | bigint | no |  | → activo |
| lugar_id | bigint | no |  | → lugar |
| clase_id | bigint | sí |  | → listas_valores_unicos |
| tipo_medidor | character varying(5) | no |  |  |
| lectura_inicial | numeric(12,1) | no | 0 |  |
| combustible_item_id | bigint | sí |  | → propiedades.prop_item |
| consumo_ref | numeric(8,2) | sí |  |  |
| responsable_id | bigint | sí |  | → personal |
| estado | character varying(14) | no | 'operativo'::character varying |  |
| codigo | character varying(30) | no |  |  |
| nro_motor | character varying(60) | sí |  |  |

### propiedades.prop_incidente

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_incidente_id_seq'::regclass) |  |
| item_id | bigint | no |  | → propiedades.prop_item |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| fecha | date | no |  |  |
| tipo | character varying(8) | no |  |  |
| cantidad | numeric(14,3) | no |  |  |
| costo | numeric(14,2) | no | 0 |  |
| descripcion | text | no |  |  |
| ajuste_id | bigint | no |  | → propiedades.prop_ajuste |

### propiedades.prop_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_item_id_seq'::regclass) |  |
| codigo | character varying(20) | no |  |  |
| nombre | character varying(120) | no |  |  |
| clase | character varying(12) | no |  |  |
| categoria_id | bigint | no |  | → listas_valores_unicos |
| unidad_id | bigint | no |  | → listas_valores_unicos |
| stock_minimo | numeric(14,3) | no | 0 |  |
| deposito_habitual_id | bigint | sí |  | → propiedades.prop_deposito |
| ubicacion | character varying(80) | sí |  |  |
| descripcion | text | sí |  |  |
| foto_url | character varying(500) | sí |  |  |
| activo | boolean | no | true |  |

### propiedades.prop_item_compat_clase

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 item_id | bigint | no |  | → propiedades.prop_item |
| 🔑 clase_id | bigint | no |  | → listas_valores_unicos |

### propiedades.prop_item_compat_equipo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 item_id | bigint | no |  | → propiedades.prop_item |
| 🔑 equipo_id | bigint | no |  | → propiedades.prop_equipo |

### propiedades.prop_item_envase

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 item_id | bigint | no |  | → propiedades.prop_item |
| unidad_compra_id | bigint | no |  | → listas_valores_unicos |
| contenido | numeric(14,3) | no |  |  |
| seguir_envases | boolean | no | false |  |

### propiedades.prop_mantenimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_mantenimiento_id_seq'::regclass) |  |
| equipo_id | bigint | no |  | → propiedades.prop_equipo |
| fecha | date | no |  |  |
| tipo | character varying(11) | no |  |  |
| lectura | numeric(12,1) | no |  |  |
| taller_id | bigint | sí |  | → taller |
| descripcion | text | sí |  |  |
| salida_id | bigint | sí |  | → propiedades.prop_salida |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### propiedades.prop_mantenimiento_tarea

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 mantenimiento_id | bigint | no |  | → propiedades.prop_mantenimiento |
| 🔑 tarea_id | bigint | no |  | → propiedades.prop_plan_tarea |

### propiedades.prop_persona

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_persona_id_seq'::regclass) |  |
| tipo | character varying(10) | no |  |  |
| nombre | character varying(80) | no |  |  |
| ci | character varying(20) | no |  |  |
| lugar_id | bigint | sí |  | → lugar |
| activo | boolean | no | true |  |
| creado_en | timestamp with time zone | no | now() |  |

### propiedades.prop_plan_tarea

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_plan_tarea_id_seq'::regclass) |  |
| equipo_id | bigint | no |  | → propiedades.prop_equipo |
| nombre | character varying(120) | no |  |  |
| cada_valor | numeric(12,1) | sí |  |  |
| cada_dias | integer | sí |  |  |
| ultima_fecha | date | sí |  |  |
| ultima_lectura | numeric(12,1) | sí |  |  |
| activo | boolean | no | true |  |

### propiedades.prop_salida

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_salida_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('SA-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| deposito_id | bigint | no |  | → propiedades.prop_deposito |
| fecha | date | no |  |  |
| responsable_id | bigint | sí |  | → personal |
| equipo_id | bigint | sí |  | → propiedades.prop_equipo |
| lote_id | bigint | sí |  | → lote |
| labor | character varying(80) | sí |  |  |
| estado | character varying(10) | no | 'emitida'::character varying |  |
| motivo_anulacion | text | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| entregado_a | character varying(80) | sí |  |  |
| destino | character varying(10) | sí |  |  |
| nota | character varying(200) | sí |  |  |
| persona_id | bigint | sí |  | → propiedades.prop_persona |

### propiedades.prop_salida_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_salida_item_id_seq'::regclass) |  |
| salida_id | bigint | no |  | → propiedades.prop_salida |
| item_id | bigint | no |  | → propiedades.prop_item |
| cantidad | numeric(14,3) | no |  |  |
| devuelto | numeric(14,3) | no | 0 |  |

### propiedades.prop_solicitud_mant

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_solicitud_mant_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('SM-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| equipo_id | bigint | no |  | → propiedades.prop_equipo |
| lugar_id | bigint | no |  | → lugar |
| solicitante_id | bigint | no |  | → usuario |
| fecha | date | no | CURRENT_DATE |  |
| tipo | character varying(10) | no |  |  |
| urgencia | character varying(8) | no | 'normal'::character varying |  |
| lectura | numeric(14,2) | no | 0 |  |
| descripcion | character varying(1000) | no |  |  |
| taller_id | bigint | sí |  | → taller |
| monto_estimado | numeric(14,2) | no | 0 |  |
| monto_aprobado | numeric(14,2) | sí |  |  |
| estado | character varying(10) | no | 'enviada'::character varying |  |
| revisado_por | bigint | sí |  | → usuario |
| revisado_en | timestamp with time zone | sí |  |  |
| motivo | character varying(500) | sí |  |  |
| sin_aprobacion_previa | boolean | no | false |  |
| mantenimiento_id | bigint | sí |  | → propiedades.prop_mantenimiento |
| created_at | timestamp with time zone | no | now() |  |

### propiedades.prop_solicitud_mant_evento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_solicitud_mant_evento_id_seq'::regcl |  |
| solicitud_id | bigint | no |  | → propiedades.prop_solicitud_mant |
| estado | character varying(10) | no |  |  |
| usuario_id | bigint | no |  | → usuario |
| nota | character varying(500) | sí |  |  |
| creado_en | timestamp with time zone | no | now() |  |

### propiedades.prop_solicitud_mant_tarea

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 solicitud_id | bigint | no |  | → propiedades.prop_solicitud_mant |
| 🔑 tarea_id | bigint | no |  | → propiedades.prop_plan_tarea |

### propiedades.prop_stock (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| deposito_id | bigint | sí |  |  |
| item_id | bigint | sí |  |  |
| cantidad | numeric(16,3) | sí |  |  |

### propiedades.prop_traspaso

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_traspaso_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('TR-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| origen_id | bigint | no |  | → propiedades.prop_deposito |
| destino_id | bigint | no |  | → propiedades.prop_deposito |
| fecha | date | no |  |  |
| nota | text | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### propiedades.prop_traspaso_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('prop_traspaso_item_id_seq'::regclass) |  |
| traspaso_id | bigint | no |  | → propiedades.prop_traspaso |
| item_id | bigint | no |  | → propiedades.prop_item |
| cantidad | numeric(14,3) | no |  |  |

### campana

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('campana_id_seq'::regclass) |  |
| nombre | character varying(80) | no |  |  |
| tipo | character varying(10) | no |  |  |
| inicio | date | no |  |  |
| fin | date | sí |  |  |
| estado | character varying(10) | no | 'abierta'::character varying |  |

### lote

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('lote_id_seq'::regclass) |  |
| lugar_id | bigint | no |  | → lugar |
| codigo | character varying(30) | no |  |  |
| nombre | character varying(80) | no |  |  |
| superficie_ha | numeric(10,2) | no |  |  |
| uso_id | bigint | sí |  | → listas_valores_unicos |
| activo | boolean | no | true |  |
| padre_id | bigint | sí |  | → lote |

### lote_campana

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('lote_campana_id_seq'::regclass) |  |
| lote_id | bigint | no |  | → lote |
| campana_id | bigint | no |  | → campana |
| cultivo_id | bigint | no |  | → listas_valores_unicos |
| siembra | date | sí |  |  |
| cosecha | date | sí |  |  |

## Vehículos

```mermaid
erDiagram
    actividad_vehicular ||--o{ actividad_baja : "actividad_id"
    actividad_entrega ||--o{ actividad_baja : "entrega_id"
    actividad_vehicular ||--o{ actividad_entrega : "actividad_id"
    actividad_vehicular ||--o{ actividad_foto : "actividad_id"
    actividad_vehicular ||--o{ actividad_incidencia : "actividad_id"
    actividad_vehicular ||--o{ actividad_mantenimiento : "actividad_id"
    taller ||--o{ actividad_mantenimiento : "taller_id"
    actividad_vehicular ||--o{ actividad_prestamo : "actividad_id"
    actividad_vehicular ||--o{ actividad_revision : "actividad_id"
    actividad_vehicular ||--o{ actividad_siniestro : "actividad_id"
    accesorio ||--o{ baja_accesorio : "accesorio_id"
    actividad_baja ||--o{ baja_accesorio : "baja_id"
    actividad_vehicular ||--o{ documento_vehiculo : "actividad_id"
    accesorio ||--o{ entrega_accesorio : "accesorio_id"
    actividad_entrega ||--o{ entrega_accesorio : "entrega_id"
    actividad_mantenimiento ||--o{ mantenimiento_detalle : "mantenimiento_id"
    tipo_mantenimiento ||--o{ mantenimiento_detalle : "tipo_mantenimiento_id"
    tipo_mantenimiento ||--o{ regla_alerta_km : "tipo_mantenimiento_id"
    accesorio ||--o{ revision_accesorio : "accesorio_id"
    actividad_revision ||--o{ revision_accesorio : "revision_id"
    actividad_mantenimiento ||--o{ seguimiento_mantenimiento : "actividad_id"
    solicitud_mantenimiento ||--o{ seguimiento_mantenimiento : "solicitud_id"
    actividad_siniestro ||--o{ siniestro_tercero : "siniestro_id"
    actividad_vehicular ||--o{ solicitud_mantenimiento : "actividad_id"
    taller ||--o{ solicitud_mantenimiento : "taller_id"
    solicitud_mantenimiento ||--o{ solicitud_mantenimiento_detalle : "solicitud_id"
    tipo_mantenimiento ||--o{ solicitud_mantenimiento_detalle : "tipo_mantenimiento_id"
```

### accesorio

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('accesorio_id_seq'::regclass) |  |
| nombre | character varying(100) | no |  |  |
| tipo_vehiculo | character varying(100) | sí |  |  |
| detalle | text | sí |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| en_acta | boolean | no | false |  |
| orden_acta | smallint | sí |  |  |

### actividad_baja

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| entrega_id | bigint | no |  | → actividad_entrega |
| fecha | date | no |  |  |
| hora | time without time zone | no |  |  |
| observaciones | text | sí |  |  |

### actividad_entrega

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha | date | no |  |  |
| hora | time without time zone | no |  |  |
| fecha_fin | date | sí |  |  |
| hora_fin | time without time zone | sí |  |  |
| receptor_nombre | character varying(80) | no |  |  |
| receptor_ci | character varying(20) | sí |  |  |
| receptor_cargo | character varying(80) | sí |  |  |
| receptor_zona | character varying(120) | sí |  |  |
| veh_placa | character varying(15) | no |  |  |
| veh_modelo | character varying(100) | sí |  |  |
| veh_tipo | character varying(100) | sí |  |  |
| veh_anho | integer | sí |  |  |
| veh_chasis | character varying(100) | sí |  |  |
| capacidad_carga_kg | integer | sí |  |  |
| cond_funcionamiento | boolean | no | true |  |
| cond_sin_danos | boolean | no | true |  |
| cond_fotos | boolean | no | true |  |
| observaciones | text | sí |  |  |
| formato_codigo | character varying(12) | no | 'AC-ADM-01'::character varying |  |
| formato_revision | smallint | no | 0 |  |
| firmante_nombre | character varying(80) | no | 'Luis Fernando Arias'::character varying |  |
| firmante_cargo | character varying(80) | no | 'Gerente Administrativo y Financiero'::character v |  |
| origen | character varying(15) | no | 'ACTA'::character varying |  |
| acta_firmada_url | character varying(500) | sí |  |  |

### actividad_foto

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('actividad_foto_id_seq'::regclass) |  |
| actividad_id | bigint | no |  | → actividad_vehicular |
| url | character varying(500) | no |  |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

### actividad_incidencia

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha | date | no |  |  |
| hora | time without time zone | no |  |  |

### actividad_mantenimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha_inicio | date | no |  |  |
| hora_inicio | time without time zone | no |  |  |
| fecha_fin | date | sí |  |  |
| hora_fin | time without time zone | sí |  |  |
| observacion | text | sí |  |  |
| taller_id | bigint | no |  | → taller |
| validacion | validacionmantenimiento | no | 'PENDIENTE'::validacionmantenimiento |  |
| factura_url | character varying(500) | sí |  |  |
| factura_monto | numeric(12,2) | sí |  |  |
| validacion_nota | text | sí |  |  |
| validado_por | bigint | sí |  | → usuario |
| validado_at | timestamp without time zone | sí |  |  |
| detalle_url | character varying(500) | sí |  |  |

### actividad_prestamo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha_inicio | date | no |  |  |
| hora_inicio | time without time zone | no |  |  |
| fecha_fin | date | sí |  |  |
| hora_fin | time without time zone | sí |  |  |
| km_devolucion | integer | sí |  |  |

### actividad_revision

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha | date | no |  |  |
| detalle | text | sí |  |  |

### actividad_siniestro

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 actividad_id | bigint | no |  | → actividad_vehicular |
| fecha | date | no |  |  |
| hora | time without time zone | no |  |  |
| lugar | character varying(255) | no |  |  |
| conductor_es_comercial | boolean | no | true |  |
| conductor_nombre | character varying(150) | no |  |  |
| conductor_licencia | character varying(50) | no |  |  |
| licencia_foto_url | character varying(500) | sí |  |  |
| danio_tercero | boolean | no | false |  |
| danio_tipo | tipodaniotercero | sí |  |  |
| danio_descripcion | text | sí |  |  |

### actividad_vehicular

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('actividad_vehicular_id_seq'::regclass) |  |
| codigo | character varying(20) | no | ('CV-'::text \|\| lpad((nextval('seq_actividad_veh |  |
| tipo | tipoactividadvehicular | no |  |  |
| activo_id | bigint | no |  | → activo |
| kilometraje | integer | no |  |  |
| motivo | text | sí |  |  |
| estado | estadoactividadvehicular | no | 'EN_CURSO'::estadoactividadvehicular |  |
| usuario_id | bigint | sí |  | → usuario |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| personal_id | bigint | sí |  | → personal |

### baja_accesorio

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 baja_id | bigint | no |  | → actividad_baja |
| 🔑 accesorio_id | bigint | no |  | → accesorio |
| tiene | boolean | no |  |  |

### documento_vehiculo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('documento_vehiculo_id_seq'::regclass) |  |
| activo_id | bigint | no |  | → activo |
| nombre | character varying(120) | no |  |  |
| archivo_nombre | character varying(200) | no |  |  |
| tamano_bytes | integer | no |  |  |
| contenido | bytea | no |  |  |
| subido_por | bigint | sí |  | → usuario |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| actividad_id | bigint | sí |  | → actividad_vehicular |

### entrega_accesorio

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 entrega_id | bigint | no |  | → actividad_entrega |
| 🔑 accesorio_id | bigint | no |  | → accesorio |
| tiene | boolean | no |  |  |

### mantenimiento_detalle

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('mantenimiento_detalle_id_seq'::regclass) |  |
| mantenimiento_id | bigint | no |  | → actividad_mantenimiento |
| tipo_mantenimiento_id | bigint | no |  | → tipo_mantenimiento |
| nota | text | sí |  |  |
| realizado | boolean | sí |  |  |
| es_extra | boolean | no | false |  |

### regla_alerta_km

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('regla_alerta_km_id_seq'::regclass) |  |
| tipo_mantenimiento_id | bigint | no |  | → tipo_mantenimiento |
| cada_km | integer | no |  |  |
| activo | boolean | no | true |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

### revision_accesorio

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 revision_id | bigint | no |  | → actividad_revision |
| 🔑 accesorio_id | bigint | no |  | → accesorio |
| tiene | boolean | no |  |  |

### seguimiento_mantenimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('seguimiento_mantenimiento_id_seq'::regcla |  |
| solicitud_id | bigint | sí |  | → solicitud_mantenimiento |
| actividad_id | bigint | sí |  | → actividad_mantenimiento |
| fecha_entrega_estimada | date | sí |  |  |
| observaciones | text | sí |  |  |
| se_quedo_en | text | sí |  |  |
| se_quedo_en_at | timestamp without time zone | sí |  |  |
| actualizado_por | bigint | sí |  | → usuario |
| created_at | timestamp without time zone | no | CURRENT_TIMESTAMP |  |
| updated_at | timestamp without time zone | no | CURRENT_TIMESTAMP |  |

### siniestro_tercero

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('siniestro_tercero_id_seq'::regclass) |  |
| siniestro_id | bigint | no |  | → actividad_siniestro |
| tipo | character varying(20) | no | 'VEHICULO'::character varying |  |
| conductor_nombre | character varying(150) | no |  |  |
| licencia | character varying(50) | no |  |  |
| placa | character varying(15) | no |  |  |

### solicitud_mantenimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('solicitud_mantenimiento_id_seq'::regclass |  |
| codigo | character varying(20) | no | ('SM-'::text \|\| lpad((nextval('seq_solicitud_man |  |
| activo_id | bigint | no |  | → activo |
| estado | estadosolicitudmantenimiento | no | 'PENDIENTE'::estadosolicitudmantenimiento |  |
| kilometraje | integer | no |  |  |
| es_rutinario | boolean | no | false |  |
| es_reparacion | boolean | no | false |  |
| taller_id | bigint | sí |  | → taller |
| observaciones | text | sí |  |  |
| fecha_agenda | date | sí |  |  |
| hora_agenda_inicio | time without time zone | sí |  |  |
| hora_agenda_fin | time without time zone | sí |  |  |
| firmada_at | timestamp without time zone | sí |  |  |
| firmada_por | bigint | sí |  | → usuario |
| firmado_url | character varying(500) | sí |  |  |
| reservada_at | timestamp without time zone | sí |  |  |
| motivo_rechazo | text | sí |  |  |
| actividad_id | bigint | sí |  | → actividad_vehicular |
| created_at | timestamp without time zone | no | CURRENT_TIMESTAMP |  |
| updated_at | timestamp without time zone | no | CURRENT_TIMESTAMP |  |
| comercial_id | bigint | no |  | → usuario |
| origen | character varying(10) | no | 'COMERCIAL'::character varying |  |
| creada_por | bigint | sí |  | → usuario |
| colaborador_nombre | character varying(255) | sí |  |  |
| es_menor | boolean | no | false |  |

### solicitud_mantenimiento_detalle

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('solicitud_mantenimiento_detalle_id_seq':: |  |
| solicitud_id | bigint | no |  | → solicitud_mantenimiento |
| tipo_mantenimiento_id | bigint | no |  | → tipo_mantenimiento |
| nota | character varying(255) | sí |  |  |

### taller

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('taller_id_seq'::regclass) |  |
| nombre | character varying(150) | no |  |  |
| direccion | character varying(255) | no |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

### tipo_mantenimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('tipo_mantenimiento_id_seq'::regclass) |  |
| nombre | character varying(100) | no |  |  |
| detalle | text | sí |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

### v_actividades_vehiculares (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| id | bigint | sí |  |  |
| codigo | character varying(20) | sí |  |  |
| tipo | tipoactividadvehicular | sí |  |  |
| estado | estadoactividadvehicular | sí |  |  |
| activo_id | bigint | sí |  |  |
| placa | character varying(10) | sí |  |  |
| vehiculo | character varying(255) | sí |  |  |
| comercial | text | sí |  |  |
| kilometraje | integer | sí |  |  |
| motivo | text | sí |  |  |
| fecha_inicio | text | sí |  |  |
| hora_inicio | text | sí |  |  |
| fecha_fin | text | sí |  |  |
| hora_fin | text | sí |  |  |
| comercial_nuevo | text | sí |  |  |
| taller | character varying(150) | sí |  |  |
| validacion | validacionmantenimiento | sí |  |  |
| total_fotos | integer | sí |  |  |
| created_at | timestamp without time zone | sí |  |  |
| lugar | character varying(255) | sí |  |  |
| conductor | character varying(150) | sí |  |  |
| personal_id | bigint | sí |  |  |
| entrega_id | bigint | sí |  |  |

### v_alertas_vehiculo (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| activo_id | bigint | sí |  |  |
| tipo | text | sí |  |  |
| servicio | character varying(100) | sí |  |  |
| cada_km | integer | sí |  |  |
| km_base | integer | sí |  |  |
| km_actual | integer | sí |  |  |
| km_recorridos | integer | sí |  |  |
| solicitud_id | bigint | sí |  |  |
| comercial | text | sí |  |  |
| fecha_base | text | sí |  |  |

### v_vehiculos_control (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| id | bigint | sí |  |  |
| codigo | character varying(100) | sí |  |  |
| nombre | character varying(255) | sí |  |  |
| imagen | character varying(500) | sí |  |  |
| placa | character varying(10) | sí |  |  |
| modelo | character varying(100) | sí |  |  |
| color | character varying(50) | sí |  |  |
| anho | integer | sí |  |  |
| tipo_vehiculo | character varying(100) | sí |  |  |
| lugar_id | bigint | sí |  |  |
| lugar | character varying(255) | sí |  |  |
| kilometraje_actual | integer | sí |  |  |
| situacion | text | sí |  |  |
| comercial_actual | character varying(255) | sí |  |  |
| comercial_actual_id | bigint | sí |  |  |
| solicitudes_abiertas | integer | sí |  |  |
| asignado_personal_id | bigint | sí |  |  |
| asignado_cargo | character varying(80) | sí |  |  |
| entrega_actual_id | bigint | sí |  |  |
| asignado_desde | text | sí |  |  |
| disponible_acta | boolean | sí |  |  |

## Activos

```mermaid
erDiagram
    lugar ||--o{ activo : "lugar_id"
    marca ||--o{ activo : "marca_id"
    proveedor ||--o{ activo : "proveedor_id"
    activo ||--o{ celulares : "activo_id"
    lugar ||--o{ center : "lugar_id"
    activo ||--o{ contenedores : "activo_id"
    activo ||--o{ equipamiento_estacion_servicio : "activo_id"
    activo ||--o{ equipamiento_vehiculos : "activo_id"
    activo ||--o{ equipos_tecnologicos : "activo_id"
    lugar ||--o{ lugar_personal : "lugar_id"
    activo ||--o{ motorizados : "activo_id"
    activo ||--o{ movimiento : "activo_id"
    lugar ||--o{ movimiento : "lugar_destino_id"
    lugar ||--o{ movimiento : "lugar_origen_id"
    activo ||--o{ movimiento : "nuevo_activo_id"
    activo ||--o{ terreno : "activo_id"
```

### activo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('activo_id_seq'::regclass) |  |
| nombre | character varying(255) | no |  |  |
| tipo_activo | character varying(50) | no |  |  |
| codigo | character varying(100) | no |  |  |
| serie | character varying(100) | sí |  |  |
| imagen | character varying(500) | sí |  |  |
| estado | estadoactivo | sí | 'DISPONIBLE'::estadoactivo |  |
| descripcion | text | sí |  |  |
| fecha_adquisicion | date | sí |  |  |
| costo_adquisicion | numeric(15,2) | sí |  |  |
| tipo_constancia | tipoconstancia | sí |  |  |
| nro_constancia | character varying(100) | sí |  |  |
| lugar_id | bigint | sí |  | → lugar |
| marca_id | bigint | sí |  | → marca |
| proveedor_id | bigint | sí |  | → proveedor |
| clasificacion | clasificacionactivo | no | 'FIJO'::clasificacionactivo |  |

### celulares

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| modelo | character varying(100) | sí |  |  |
| procesador | character varying(100) | sí |  |  |
| memoria | character varying(50) | sí |  |  |
| capacidad_disco | character varying(50) | sí |  |  |
| imei_1 | character varying(50) | sí |  |  |
| imei_2 | character varying(50) | sí |  |  |
| estado_operativo | character varying(20) | no | 'DISPONIBLE'::character varying |  |
| fecha_baja | date | sí |  |  |
| motivo_baja | text | sí |  |  |
| accesorios | text | sí |  |  |

### center

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 lugar_id | bigint | no |  | → lugar |
| zona | character varying(100) | sí |  |  |
| superficie_ha | numeric(10,2) | sí |  |  |
| suelo | character varying(100) | sí |  |  |
| gps_lat | numeric(9,6) | sí |  |  |
| gps_lng | numeric(9,6) | sí |  |  |
| descripcion | text | sí |  |  |
| responsable_id | bigint | sí |  | → personal |
| imagen_url | character varying(500) | sí |  |  |
| imagen_ancho | integer | sí |  |  |
| imagen_alto | integer | sí |  |  |

### contenedores

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| tipo_contenedor | character varying(100) | sí |  |  |
| dimensiones | character varying(100) | sí |  |  |
| codigo_identificador | character varying(100) | sí |  |  |

### equipamiento_estacion_servicio

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| tipo_equipamiento | character varying(100) | sí |  |  |

### equipamiento_vehiculos

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| tipo_equipamiento | character varying(100) | sí |  |  |

### equipos_tecnologicos

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| modelo | character varying(100) | sí |  |  |
| procesador | character varying(100) | sí |  |  |
| memoria | character varying(50) | sí |  |  |
| capacidad_disco | character varying(50) | sí |  |  |

### listas_valores_unicos

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('listas_valores_unicos_id_seq'::regclass) |  |
| lista | character varying(20) | no |  |  |
| nombre | character varying(80) | no |  |  |
| activo | boolean | no | true |  |
| sistema | boolean | no | false |  |

### lugar

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('lugar_id_seq'::regclass) |  |
| nombre | character varying(255) | no |  |  |
| inicial | character varying(10) | sí |  |  |
| tipo | tipolugar | no |  |  |

### lugar_personal

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 lugar_id | bigint | no |  | → lugar |
| 🔑 personal_id | bigint | no |  | → personal |

### marca

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('marca_id_seq'::regclass) |  |
| nombre | character varying(255) | no |  |  |
| descripcion | text | sí |  |  |

### motorizados

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| tipo_vehiculo | character varying(100) | sí |  |  |
| motor | character varying(100) | sí |  |  |
| chasis | character varying(100) | sí |  |  |
| color | character varying(50) | sí |  |  |
| placa | character varying(10) | sí |  |  |
| modelo | character varying(100) | sí |  |  |
| anho | integer | sí |  |  |

### movimiento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('movimiento_id_seq'::regclass) |  |
| codigo_movimiento | character varying(100) | no |  |  |
| fecha_movimiento | timestamp without time zone | no |  |  |
| responsable | character varying(255) | no |  |  |
| observaciones | text | sí |  |  |
| estado | estadoactivo | no | 'DISPONIBLE'::estadoactivo |  |
| activo_id | bigint | no |  | → activo |
| lugar_origen_id | bigint | sí |  | → lugar |
| lugar_destino_id | bigint | sí |  | → lugar |
| nuevo_activo_id | bigint | sí |  | → activo |

### proveedor

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('proveedor_id_seq'::regclass) |  |
| nombre | character varying(255) | no |  |  |
| nit | character varying(50) | sí |  |  |
| es_fabricante | boolean | no | false |  |
| es_comercializador | boolean | no | false |  |

### terreno

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 activo_id | bigint | no |  | → activo |
| folio | character varying(100) | sí |  |  |
| nro_registro | character varying(100) | sí |  |  |
| area | numeric(15,2) | sí |  |  |
| ubicacion | character varying(255) | sí |  |  |

## Usuarios y permisos

```mermaid
erDiagram
    usuario ||--o{ bitacora_auditoria : "usuario_id"
    usuario ||--o{ push_suscripcion : "usuario_id"
    modulo ||--o{ rol_modulo : "modulo_id"
    roles ||--o{ rol_modulo : "rol_id"
    roles ||--o{ usuario : "rol_id"
    modulo ||--o{ usuario_modulo : "modulo_id"
    usuario ||--o{ usuario_modulo : "updated_by"
    usuario ||--o{ usuario_modulo : "usuario_id"
```

### bitacora_auditoria

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('bitacora_auditoria_id_seq'::regclass) |  |
| usuario_id | bigint | no |  | → usuario |
| accion | character varying(20) | no |  |  |
| tabla_afectada | character varying(100) | no |  |  |
| registro_id | bigint | no |  |  |
| datos_anteriores | jsonb | sí |  |  |
| datos_nuevos | jsonb | sí |  |  |
| fecha | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| ip_usuario | character varying(50) | sí |  |  |
| lugar_id | bigint | sí |  |  |
| detalle | character varying(240) | sí |  |  |

### modulo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('modulo_id_seq'::regclass) |  |
| clave | character varying(40) | no |  |  |
| nombre | character varying(80) | no |  |  |
| descripcion | text | sí |  |  |
| ruta | character varying(120) | no |  |  |
| grupo | character varying(40) | no | 'General'::character varying |  |
| orden | integer | no | 0 |  |
| activo | boolean | no | true |  |

### push_suscripcion

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('push_suscripcion_id_seq'::regclass) |  |
| usuario_id | bigint | no |  | → usuario |
| endpoint | text | no |  |  |
| p256dh | text | no |  |  |
| auth | text | no |  |  |
| dispositivo | character varying(200) | sí |  |  |
| created_at | timestamp with time zone | no | now() |  |
| updated_at | timestamp with time zone | no | now() |  |

### rol_modulo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 rol_id | bigint | no |  | → roles |
| 🔑 modulo_id | bigint | no |  | → modulo |
| acceso | boolean | no | false |  |

### roles

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('roles_id_seq'::regclass) |  |
| nombre | character varying(50) | no |  |  |
| descripcion | text | sí |  |  |
| es_sistema | boolean | no | false |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

### usuario

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('usuario_id_seq'::regclass) |  |
| email | character varying(255) | sí |  |  |
| password | character varying(255) | no |  |  |
| nombre | character varying(255) | no |  |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |
| rol_id | bigint | sí |  | → roles |
| usuario | character varying(40) | sí |  |  |
| intentos_fallidos | smallint | no | 0 |  |
| bloqueado_hasta | timestamp with time zone | sí |  |  |
| personal_id | bigint | sí |  | → personal |
| debe_cambiar_clave | boolean | no | false |  |

### usuario_modulo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 usuario_id | bigint | no |  | → usuario |
| 🔑 modulo_id | bigint | no |  | → modulo |
| acceso | boolean | no |  |  |
| updated_by | bigint | sí |  | → usuario |

### v_permisos_efectivos (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| usuario_id | bigint | sí |  |  |
| usuario | character varying(255) | sí |  |  |
| email | character varying(255) | sí |  |  |
| rol | character varying(50) | sí |  |  |
| modulo_id | bigint | sí |  |  |
| clave | character varying(40) | sí |  |  |
| modulo | character varying(80) | sí |  |  |
| grupo | character varying(40) | sí |  |  |
| orden | integer | sí |  |  |
| acceso | boolean | sí |  |  |
| origen | text | sí |  |  |

## Caja chica

```mermaid
erDiagram
    caja_aprobador ||--o{ caja_aprobacion : "aprobador_id"
    caja_gasto ||--o{ caja_aprobacion : "gasto_id"
    caja_chica ||--o{ caja_aprobador : "caja_id"
    caja_chica ||--o{ caja_gasto : "caja_id"
    caja_reposicion ||--o{ caja_gasto : "reposicion_id"
    tipo_gasto ||--o{ caja_gasto : "tipo_gasto_id"
    caja_gasto ||--o{ caja_recibo_comprobante : "gasto_id"
    caja_chica ||--o{ caja_reposicion : "caja_id"
```

### caja_aprobacion

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_aprobacion_id_seq'::regclass) |  |
| gasto_id | bigint | no |  | → caja_gasto |
| aprobador_id | bigint | no |  | → caja_aprobador |
| fecha | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| registrado_por | bigint | no |  | → usuario |

### caja_aprobador

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_aprobador_id_seq'::regclass) |  |
| caja_id | bigint | no |  | → caja_chica |
| personal_id | bigint | no |  | → personal |
| activo | boolean | no | true |  |

### caja_chica

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_chica_id_seq'::regclass) |  |
| nombre | character varying(80) | no |  |  |
| lugar_id | bigint | no |  | → lugar |
| responsable_id | bigint | no |  | → personal |
| fondo | numeric(12,2) | no |  |  |
| activa | boolean | no | true |  |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### caja_gasto

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_gasto_id_seq'::regclass) |  |
| caja_id | bigint | no |  | → caja_chica |
| fecha | date | no |  |  |
| tipo_gasto_id | bigint | no |  | → tipo_gasto |
| origen | character varying(120) | sí |  |  |
| destino | character varying(120) | sí |  |  |
| detalle | text | no |  |  |
| monto | numeric(12,2) | no |  |  |
| estado | character varying(10) | no | 'VIGENTE'::character varying |  |
| reposicion_id | bigint | sí |  | → caja_reposicion |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| motivo_anulacion | text | sí |  |  |
| anulado_por | bigint | sí |  | → usuario |
| anulado_at | timestamp with time zone | sí |  |  |

### caja_parametro

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 clave | character varying(40) | no |  |  |
| valor | numeric(12,2) | no |  |  |
| descripcion | text | sí |  |  |

### caja_recibo_comprobante

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_recibo_comprobante_id_seq'::regclass |  |
| gasto_id | bigint | no |  | → caja_gasto |
| tipo | character varying(10) | no |  |  |
| numero | character varying(40) | sí |  |  |
| es_generado | boolean | no | false |  |
| concepto | character varying(200) | sí |  |  |
| serie | integer | sí |  |  |
| pago | jsonb | sí |  |  |

### caja_rendicion_config

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 clave | character varying(40) | no |  |  |
| valor | text | no |  |  |

### caja_reposicion

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('caja_reposicion_id_seq'::regclass) |  |
| caja_id | bigint | no |  | → caja_chica |
| periodo | character(7) | no |  |  |
| fecha | date | no | CURRENT_DATE |  |
| monto | numeric(12,2) | no |  |  |
| nota | text | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### tipo_gasto

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('tipo_gasto_id_seq'::regclass) |  |
| nombre | character varying(80) | no |  |  |
| pide_origen_destino | boolean | no | false |  |
| activo | boolean | no | true |  |
| orden | smallint | no | 0 |  |

### v_caja_saldo (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| caja_id | bigint | sí |  |  |
| fondo | numeric(12,2) | sí |  |  |
| gastado | numeric | sí |  |  |
| pendiente_reponer | numeric | sí |  |  |
| repuesto | numeric | sí |  |  |
| saldo | numeric | sí |  |  |

## Organización

```mermaid
erDiagram
    departamento ||--o{ cargo : "departamento_id"
    cargo ||--o{ personal : "cargo_id"
```

### cargo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('cargo_id_seq'::regclass) |  |
| departamento_id | bigint | no |  | → departamento |
| nombre | character varying(100) | no |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |

### departamento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('departamento_id_seq'::regclass) |  |
| nombre | character varying(60) | no |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |

### personal

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('personal_id_seq'::regclass) |  |
| nombre | character varying(80) | no |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |
| created_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| ci | character varying(20) | sí |  |  |
| zona | character varying(120) | sí |  |  |
| cargo_id | bigint | no |  | → cargo |
| fecha_nacimiento | date | sí |  |  |
| celular_personal | character varying(30) | sí |  |  |
| celular_corporativo | character varying(30) | sí |  |  |
| emergencia_nombre | character varying(120) | sí |  |  |
| emergencia_telefono | character varying(30) | sí |  |  |
| licencia_vence | date | sí |  |  |
| carnet_pdf_id | character varying(255) | sí |  |  |
| licencia_pdf_id | character varying(255) | sí |  |  |

### v_personal (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| id | bigint | sí |  |  |
| nombre | character varying(80) | sí |  |  |
| departamento | character varying(60) | sí |  |  |
| cargo | character varying(100) | sí |  |  |
| estado | character varying(10) | sí |  |  |
| ci | character varying(20) | sí |  |  |
| zona | character varying(120) | sí |  |  |
| cargo_id | bigint | sí |  |  |
| departamento_id | bigint | sí |  |  |
| created_at | timestamp with time zone | sí |  |  |
| updated_at | timestamp with time zone | sí |  |  |

## Comercial

### cliente

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('cliente_id_seq'::regclass) |  |
| nombre | character varying(255) | no |  |  |
| documento | character varying(50) | sí |  |  |
| telefono | character varying(30) | sí |  |  |
| email | character varying(255) | sí |  |  |
| direccion | character varying(255) | sí |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |

## Inicio

### comentario

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('comentario_id_seq'::regclass) |  |
| nombre | character varying(100) | sí |  |  |
| email | character varying(150) | sí |  |  |
| mensaje | text | no |  |  |
| ip | character varying(64) | sí |  |  |
| leido | boolean | no | false |  |
| created_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

## Telefonía

```mermaid
erDiagram
    linea ||--o{ historial_linea : "linea_id"
    plan_telefonia ||--o{ historial_linea : "plan_anterior_id"
    plan_telefonia ||--o{ historial_linea : "plan_nuevo_id"
    plan_telefonia ||--o{ linea : "plan_id"
    telefonia ||--o{ plan_telefonia : "telefonia_id"
```

### historial_linea

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('historial_linea_id_seq'::regclass) |  |
| linea_id | bigint | no |  | → linea |
| personal_anterior_id | bigint | sí |  | → personal |
| personal_nuevo_id | bigint | sí |  | → personal |
| plan_anterior_id | bigint | sí |  | → plan_telefonia |
| plan_nuevo_id | bigint | sí |  | → plan_telefonia |
| tipo_evento | character varying(50) | no |  |  |
| motivo | text | sí |  |  |
| usuario_id | bigint | sí |  | → usuario |
| fecha | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| activo_anterior_id | bigint | sí |  | → activo |
| activo_nuevo_id | bigint | sí |  | → activo |

### linea

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('linea_id_seq'::regclass) |  |
| numero | character varying(10) | no |  |  |
| plan_id | bigint | no |  | → plan_telefonia |
| personal_id | bigint | sí |  | → personal |
| estado | character varying(10) | no | 'ACTIVA'::character varying |  |
| fecha_asignacion | date | sí | CURRENT_DATE |  |
| fecha_baja | date | sí |  |  |
| motivo_baja | text | sí |  |  |
| observaciones | text | sí |  |  |
| created_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| activo_id | bigint | sí |  | → activo |

### plan_telefonia

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('plan_telefonia_id_seq'::regclass) |  |
| telefonia_id | bigint | no |  | → telefonia |
| nombre | character varying(30) | no |  |  |
| costo | numeric(10,2) | no | 0.00 |  |
| estado | character varying(20) | no | 'DISPONIBLE'::character varying |  |
| descripcion | text | sí |  |  |
| created_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |

### telefonia

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('telefonia_id_seq'::regclass) |  |
| nombre | character varying(30) | no |  |  |
| created_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | sí | CURRENT_TIMESTAMP |  |

## Base y sistema

### schema_migrations

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | integer | no | nextval('schema_migrations_id_seq'::regclass) |  |
| version | character varying(255) | no |  |  |
| executed_at | timestamp without time zone | sí | CURRENT_TIMESTAMP |  |

## Recepción

```mermaid
erDiagram
    rec_documento ||--o{ rec_documento_adjunto : "documento_id"
    rec_contacto ||--o{ rec_entrada : "contacto_id"
    rec_entrada ||--o{ rec_entrada_item : "entrada_id"
    rec_item ||--o{ rec_entrada_item : "item_id"
    rec_item ||--o{ rec_salida_item : "item_id"
    rec_salida ||--o{ rec_salida_item : "salida_id"
```

### recepcion.rec_contacto

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_contacto_id_seq'::regclass) |  |
| nombre | character varying(120) | no |  |  |
| empresa | character varying(120) | sí |  |  |
| cargo | character varying(80) | sí |  |  |
| categoria | character varying(12) | no | 'otro'::character varying |  |
| telefono | character varying(30) | sí |  |  |
| telefono2 | character varying(30) | sí |  |  |
| email | character varying(120) | sí |  |  |
| direccion | character varying(200) | sí |  |  |
| nota | text | sí |  |  |
| activo | boolean | no | true |  |
| creado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_documento

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_documento_id_seq'::regclass) |  |
| direccion | character varying(8) | no |  |  |
| fecha | date | no | CURRENT_DATE |  |
| hora | time without time zone | no | CURRENT_TIME |  |
| ubicacion | character varying(200) | sí |  |  |
| destinatario | character varying(120) | sí |  |  |
| remitente | character varying(120) | sí |  |  |
| recibido_por_id | bigint | sí |  | → personal |
| dirigido_a_id | bigint | sí |  | → personal |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_documento_adjunto

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_documento_adjunto_id_seq'::regclass) |  |
| documento_id | bigint | no |  | → recepcion.rec_documento |
| url | character varying(500) | no |  |  |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_entrada

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_entrada_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('EN-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| fecha | date | no | CURRENT_DATE |  |
| contacto_id | bigint | sí |  | → recepcion.rec_contacto |
| referencia | character varying(80) | sí |  |  |
| nota | text | sí |  |  |
| anulada | boolean | no | false |  |
| motivo_anulacion | text | sí |  |  |
| anulada_por | bigint | sí |  | → usuario |
| anulada_en | timestamp with time zone | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_entrada_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 entrada_id | bigint | no |  | → recepcion.rec_entrada |
| 🔑 item_id | bigint | no |  | → recepcion.rec_item |
| cantidad | numeric(14,3) | no |  |  |

### recepcion.rec_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_item_id_seq'::regclass) |  |
| codigo | character varying(12) | sí | ('MO-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| nombre | character varying(120) | no |  |  |
| categoria | character varying(60) | sí |  |  |
| unidad | character varying(20) | no | 'unidad'::character varying |  |
| stock_minimo | numeric(14,3) | no | 0 |  |
| activo | boolean | no | true |  |
| creado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |
| updated_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_salida

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('rec_salida_id_seq'::regclass) |  |
| numero | character varying(12) | sí | ('SA-'::text \|\| lpad((id)::text, 4, '0'::text)) |  |
| fecha | date | no | CURRENT_DATE |  |
| personal_id | bigint | no |  | → personal |
| motivo | character varying(200) | sí |  |  |
| anulada | boolean | no | false |  |
| motivo_anulacion | text | sí |  |  |
| anulada_por | bigint | sí |  | → usuario |
| anulada_en | timestamp with time zone | sí |  |  |
| registrado_por | bigint | no |  | → usuario |
| created_at | timestamp with time zone | no | CURRENT_TIMESTAMP |  |

### recepcion.rec_salida_item

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 salida_id | bigint | no |  | → recepcion.rec_salida |
| 🔑 item_id | bigint | no |  | → recepcion.rec_item |
| cantidad | numeric(14,3) | no |  |  |

### recepcion.rec_stock (vista)

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| item_id | bigint | sí |  |  |
| stock | numeric | sí |  |  |

## Trials

```mermaid
erDiagram
    campania ||--o{ lote_fase : "campania_id"
    lote ||--o{ lote_fase : "lote_id"
    lote ||--o{ parcela_campo : "lote_id"
```

### trials.campania

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('trials.campania_id_seq'::regclass) |  |
| nombre | character varying(100) | no |  |  |
| ciclo | character(1) | no |  |  |
| anio | smallint | no |  |  |
| fecha_inicio | date | sí |  |  |
| fecha_fin | date | sí |  |  |
| estado | character varying(10) | no | 'CERRADA'::character varying |  |

### trials.lote

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('trials.lote_id_seq'::regclass) |  |
| center_id | bigint | no |  | → center |
| numero | smallint | no |  |  |
| nombre | character varying(100) | sí |  |  |
| n_franjas | smallint | no |  |  |
| n_columnas | smallint | no | 4 |  |
| eje_franjas | character(1) | no | 'X'::bpchar |  |
| contorno | jsonb | no |  |  |
| superficie_ha | numeric(10,2) | sí |  |  |
| estado | character varying(10) | no | 'ACTIVO'::character varying |  |

### trials.lote_fase

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('trials.lote_fase_id_seq'::regclass) |  |
| campania_id | bigint | no |  | → trials.campania |
| lote_id | bigint | no |  | → trials.lote |
| nombre | character varying(100) | no |  |  |
| franja_desde | smallint | no |  |  |
| franja_hasta | smallint | no |  |  |
| uso | character varying(10) | no | 'ENSAYO'::character varying |  |
| nota | character varying(255) | sí |  |  |

### trials.parcela_campo

| Columna | Tipo | Nulo | Defecto | Referencia |
|---|---|:-:|---|---|
| 🔑 id | bigint | no | nextval('trials.parcela_campo_id_seq'::regclass) |  |
| lote_id | bigint | no |  | → trials.lote |
| franja | smallint | no |  |  |
| columna | smallint | no |  |  |

