#!/usr/bin/env node
/**
 * Reorganiza el código por módulo (frontend y backend) y corrige TODOS los imports.
 *
 * Uso (desde la raíz del proyecto, con el repositorio limpio):
 *   node scripts/reorganizar.mjs --dry-run     ← solo muestra qué haría
 *   node scripts/reorganizar.mjs               ← mueve los archivos y corrige los imports
 *   opciones: --solo=frontend | --solo=backend | --raiz=<carpeta>
 *
 * No borra nada: mueve (git lo detecta como renombrado) y reescribe solo las líneas import/export.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const args = process.argv.slice(2);
const flag = (n) => args.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const val = (n) => flag(n)?.split('=')[1];
const DRY = !!flag('dry-run');
const SOLO = val('solo');
const ROOT = path.resolve(val('raiz') || process.cwd());

// ───────────────────────────── 1. Qué va a dónde ─────────────────────────────
const lista = (s) => s.trim().split(/\s+/);

// FRONTEND (relativo a frontend/src)
const PAGINAS = {
  vehiculos: lista(`ActividadVehicularDetallePage CatalogoVehiculoPage ControlVehicularPage DashboardVehiculosPage InformacionVehicularPage
    MiVehiculoDetallePage MiVehiculoPage PoliticasVehiculosPage RegistrarActividadVehicularPage RegistrarEntregaPage RegistrarIncidenciaPage
    ReporteDetalleCamionetasPage SolicitudDetallePage SolicitudesVehicularPage SolicitudMantenimientoPage VehiculoControlPage
    VehiculoInformacionPage VehiculosHubPage`),
  activos: lista('ActivosPage RegistrarActivoPage RegistrarBajaPage RegistrarMovimientoPage MovimientosPage LugaresPage MarcasPage ProveedoresPage'),
  telefonia: lista('LineasPage CelularesPage PlanesPage TelefoniasPage RegistrarLineaPage'),
  organizacion: lista('PersonalPage DepartamentosPage'),
  administracion: lista('SuperadminPage UsuariosComercialesPage'),
  inicio: lista('DashboardPage PanelPage PanelModuloPage'),
};
const SERVICIOS = {
  activos: lista('activo lugar marca proveedor movimiento'),
  telefonia: lista('linea'),
  vehiculos: lista('vehiculos solicitudes catalogoVehiculo informacionVehicular reportes dashboard'),
  organizacion: lista('organizacion'),
  administracion: lista('catalogos superadmin usuariosComerciales'),
  trials: lista('trials'),
  inicio: lista('comentario'),
};

/** Mover archivos sueltos */
const FE_ARCHIVOS = {};
for (const [m, ps] of Object.entries(PAGINAS)) for (const p of ps) FE_ARCHIVOS[`pages/admin/${p}.tsx`] = `pages/${m}/${p}.tsx`;
FE_ARCHIVOS['pages/catalogos/CatalogoPage.tsx'] = 'pages/administracion/CatalogoPage.tsx';
FE_ARCHIVOS['pages/home/HomePage.tsx'] = 'pages/inicio/HomePage.tsx';
for (const [m, ss] of Object.entries(SERVICIOS)) for (const s of ss) FE_ARCHIVOS[`services/${s}.service.ts`] = `services/${m}/${s}.service.ts`;

/** Mover carpetas completas (varias carpetas pueden ir a la misma) */
const FE_CARPETAS = [
  ['components/acta', 'components/vehiculos/acta'],
  ['components/informacion', 'components/vehiculos/informacion'],
  ['components/solicitudes', 'components/vehiculos/solicitudes'],
  ['components/dashboard', 'components/vehiculos/dashboard'],
  ['components/catalogos', 'components/administracion/catalogos'],
  ['components/superadmin', 'components/administracion/superadmin'],
  ['components/home', 'components/inicio/home'],
  ['components/lineas', 'components/telefonia/lineas'],
  ['components/modals/activos', 'components/activos/modals'],
  ['components/modals/catalogos', 'components/activos/modals'],
  ['components/modals/movimientos', 'components/activos/modals'],
  ['components/modals/celulares', 'components/telefonia/modals'],
  ['components/modals/lineas', 'components/telefonia/modals'],
  ['components/modals/personal', 'components/organizacion/modals'],
];
/** Barriles que se disuelven: sus imports se reparten en un barril por módulo (se crean index.ts nuevos) */
const FE_DISOLVER = ['components/modals/index.ts'];

// BACKEND (relativo a backend/src)
const BE_DOMINIOS = {
  vehiculos: lista('control-vehicular informacion-vehicular solicitudes-mantenimiento catalogos-vehiculo'),
  activos: lista('activos movimientos lugares marcas proveedores'),
  telefonia: lista('lineas planes telefonia'),
  organizacion: lista('personal organizacion'),
  administracion: lista('superadmin permisos usuarios-comerciales catalogos'),
  inicio: lista('dashboard comentarios notificaciones'),
};
const BE_CARPETAS = [];
for (const [d, ms] of Object.entries(BE_DOMINIOS)) for (const m of ms) BE_CARPETAS.push([`modules/${m}`, `modules/${d}/${m}`]);

const PLAN = {
  frontend: { src: 'frontend/src', archivos: FE_ARCHIVOS, carpetas: FE_CARPETAS, disolver: FE_DISOLVER },
  backend: { src: 'backend/src', archivos: {}, carpetas: BE_CARPETAS, disolver: [] },
};

// ───────────────────────────── 2. Utilidades ─────────────────────────────
const requireTs = createRequire(path.join(ROOT, 'package.json'));
let ts;
for (const p of [ROOT, path.join(ROOT, 'frontend'), path.join(ROOT, 'backend')]) {
  try { ts = createRequire(path.join(p, 'package.json'))('typescript'); break; } catch { /* siguiente */ }
}
if (!ts) { console.error('No encuentro "typescript". Corre "npm install" en la raíz del proyecto y vuelve a intentar.'); process.exit(1); }

const posix = (p) => p.split(path.sep).join('/');
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)])) : []);
const EXT = ['.ts', '.tsx', '.d.ts'];

function nuevaRuta(rel, plan) {
  if (plan.archivos[rel]) return plan.archivos[rel];
  let mejor = null;
  for (const [de, a] of plan.carpetas) if ((rel === de || rel.startsWith(de + '/')) && (!mejor || de.length > mejor[0].length)) mejor = [de, a];
  return mejor ? mejor[1] + rel.slice(mejor[0].length) : rel;
}

// ───────────────────────────── 3. Procesar cada lado ─────────────────────────────
const resumen = [];
const errores = [];
const aplicaciones = [];

function procesar(nombre, plan) {
  const SRC = path.join(ROOT, plan.src);
  if (!fs.existsSync(SRC)) { console.log(`(se omite ${nombre}: no existe ${plan.src})`); return; }
  const todos = walk(SRC).map((f) => posix(path.relative(SRC, f)));
  const existe = new Set(todos);
  const codigo = todos.filter((f) => /\.(ts|tsx)$/.test(f));

  // Guardas contra ejecutarlo dos veces
  const hayOrigen = [...Object.keys(plan.archivos), ...plan.carpetas.map((c) => c[0])].some((o) => todos.some((f) => f === o || f.startsWith(o + '/')));
  if (!hayOrigen) { console.log(`${nombre}: no hay nada que mover (¿ya está reorganizado?)`); return; }
  if (nombre === 'backend' && todos.some((f) => f.startsWith('modules/vehiculos/control-vehicular/'))) { console.log('backend: ya está reorganizado'); return; }
  if (nombre === 'frontend' && todos.some((f) => f.startsWith('components/vehiculos/acta/'))) { console.log('frontend: ya está reorganizado'); return; }

  const nueva = new Map(); // viejo → nuevo
  const dis = new Set(plan.disolver);
  for (const f of todos) if (!dis.has(f)) nueva.set(f, nuevaRuta(f, plan));
  // colisiones
  const destinos = new Map();
  for (const [v, n] of nueva) { if (destinos.has(n)) errores.push(`Colisión: ${v} y ${destinos.get(n)} van al mismo lugar (${n})`); destinos.set(n, v); }
  for (const [v, n] of nueva) if (v !== n && existe.has(n) && nueva.get(n) === n) errores.push(`Colisión: ${n} ya existe`);

  const resolver = (desde, spec) => {
    let base;
    if (spec.startsWith('@/')) base = spec.slice(2);
    else if (spec.startsWith('.')) base = posix(path.posix.normalize(path.posix.join(path.posix.dirname(desde), spec)));
    else return null;
    const cand = [base, ...EXT.map((e) => base + e), ...EXT.map((e) => `${base}/index${e}`)];
    for (let i = 0; i < cand.length; i++) if (existe.has(cand[i])) return { archivo: cand[i], directorio: i >= 1 + EXT.length };
    return undefined;
  };

  // Barriles a disolver: nombre exportado → archivo
  const nombreAArchivo = new Map();
  const barriles = {};
  for (const b of plan.disolver) {
    if (!existe.has(b)) continue;
    const txt = fs.readFileSync(path.join(SRC, b), 'utf8');
    for (const m of txt.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
      const r = resolver(b, m[1]);
      if (!r) continue;
      const sf = ts.createSourceFile(r.archivo, fs.readFileSync(path.join(SRC, r.archivo), 'utf8'), ts.ScriptTarget.Latest, true);
      sf.forEachChild((n) => {
        const mods = ts.canHaveModifiers(n) ? ts.getModifiers(n) : undefined;
        if (!mods?.some((x) => x.kind === ts.SyntaxKind.ExportKeyword)) return;
        if (ts.isVariableStatement(n)) n.declarationList.declarations.forEach((d) => ts.isIdentifier(d.name) && nombreAArchivo.set(d.name.text, r.archivo));
        else if (n.name && ts.isIdentifier(n.name)) nombreAArchivo.set(n.name.text, r.archivo);
      });
    }
    barriles[b] = true;
  }

  let reescritos = 0, archivosTocados = 0;
  const salidas = new Map(); // nuevaRuta → contenido

  for (const f of codigo) {
    if (dis.has(f)) continue;
    const abs = path.join(SRC, f);
    const texto = fs.readFileSync(abs, 'utf8');
    const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const cambios = []; // {ini, fin, texto}
    const miNuevo = nueva.get(f);

    const reescribirLiteral = (lit) => {
      const spec = lit.text;
      if (!spec.startsWith('.') && !spec.startsWith('@/')) return;
      const r = resolver(f, spec);
      if (r === undefined) {
        // ¿es un recurso (css, imagen) que existe en disco?
        if (spec.startsWith('.')) {
          const rel = posix(path.posix.normalize(path.posix.join(path.posix.dirname(f), spec.replace(/\?.*$/, ''))));
          if (existe.has(rel)) { const n = nueva.get(rel); return reescribirA(lit, spec, n, false, rel); }
        }
        errores.push(`${nombre}: ${f}: no pude resolver "${spec}"`);
        return;
      }
      if (r === null) return;
      return reescribirA(lit, spec, nueva.get(r.archivo), r.directorio, r.archivo);
    };
    const reescribirA = (lit, spec, destinoNuevo, eraDirectorio, destinoViejo) => {
      if (destinoNuevo === undefined) return;
      if (destinoNuevo === destinoViejo && miNuevo === f) return; // nada se movió
      let objetivo = destinoNuevo;
      const terminaIndex = /\/index$/.test(spec);
      let nuevoSpec;
      const esAlias = spec.startsWith('@/');
      const sinExt = (p) => p.replace(/\.d\.ts$/, '').replace(/\.(tsx?)$/, '');
      const conExt = /\.(tsx?|css|svg|png|jpe?g|webp|json)(\?.*)?$/.test(spec);
      let alvo = conExt ? objetivo : sinExt(objetivo);
      if (eraDirectorio && !terminaIndex) alvo = path.posix.dirname(objetivo);
      if (esAlias) nuevoSpec = '@/' + alvo;
      else {
        let rel = path.posix.relative(path.posix.dirname(miNuevo), alvo);
        if (!rel.startsWith('.')) rel = './' + rel;
        nuevoSpec = rel;
      }
      const sufijo = (spec.match(/\?.*$/) || [''])[0];
      if (nuevoSpec + sufijo === spec) return;
      const q = texto[lit.getStart()];
      cambios.push({ ini: lit.getStart(), fin: lit.getEnd(), texto: q + nuevoSpec + sufijo + q });
      reescritos++;
    };

    const visitar = (n) => {
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        const spec = n.moduleSpecifier.text;
        const r = spec.startsWith('.') || spec.startsWith('@/') ? resolver(f, spec) : null;
        if (r && dis.has(r.archivo) && ts.isImportDeclaration(n)) {
          // repartir el import del barril disuelto
          const nb = n.importClause?.namedBindings;
          if (!nb || !ts.isNamedImports(nb) || n.importClause.name) { errores.push(`${nombre}: ${f}: import de barril disuelto con forma no soportada`); return; }
          const grupos = new Map();
          for (const el of nb.elements) {
            const orig = (el.propertyName || el.name).text;
            const archivoDef = nombreAArchivo.get(orig);
            if (!archivoDef) { errores.push(`${nombre}: ${f}: no encuentro de dónde sale "${orig}"`); continue; }
            const dirNueva = path.posix.dirname(nueva.get(archivoDef));
            if (!grupos.has(dirNueva)) grupos.set(dirNueva, []);
            grupos.get(dirNueva).push(el.getText());
          }
          const esAlias = spec.startsWith('@/');
          const tipo = n.importClause.isTypeOnly ? 'type ' : '';
          const q = texto[n.moduleSpecifier.getStart()];
          const eol = texto.includes('\r\n') ? '\r\n' : '\n';
          const lineas = [...grupos].map(([dir, nombres]) => {
            let s;
            if (esAlias) s = '@/' + dir;
            else { s = path.posix.relative(path.posix.dirname(miNuevo), dir); if (!s.startsWith('.')) s = './' + s; }
            return `import ${tipo}{${eol}  ${nombres.join(',' + eol + '  ')},${eol}} from ${q}${s}${q};`;
          });
          cambios.push({ ini: n.getStart(), fin: n.getEnd(), texto: lineas.join(eol) });
          reescritos++;
          return;
        }
        reescribirLiteral(n.moduleSpecifier);
      } else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
        reescribirLiteral(n.arguments[0]);
      } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) {
        reescribirLiteral(n.argument.literal);
      } else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference) && ts.isStringLiteral(n.moduleReference.expression)) {
        reescribirLiteral(n.moduleReference.expression);
      }
      ts.forEachChild(n, visitar);
    };
    visitar(sf);

    // referencias a rutas dentro de import.meta.glob / new URL con rutas relativas de un archivo que se mueve
    if (miNuevo !== f && /import\.meta\.glob|new URL\(/.test(texto)) errores.push(`${nombre}: ${f}: usa import.meta.glob/new URL con ruta relativa y se mueve: revisar a mano`);

    let nuevoTexto = texto;
    if (cambios.length) {
      cambios.sort((a, b) => b.ini - a.ini);
      for (const c of cambios) nuevoTexto = nuevoTexto.slice(0, c.ini) + c.texto + nuevoTexto.slice(c.fin);
      archivosTocados++;
    }
    salidas.set(f, nuevoTexto);
  }

  // barriles nuevos por carpeta destino de los modales
  const nuevosBarriles = new Map();
  for (const b of plan.disolver) {
    for (const [v, n] of nueva) {
      if (!v.startsWith(path.posix.dirname(b) + '/') || !/\.(tsx?)$/.test(n)) continue;
      const dir = path.posix.dirname(n);
      if (!nuevosBarriles.has(dir)) nuevosBarriles.set(dir, []);
      nuevosBarriles.get(dir).push(path.posix.basename(n).replace(/\.(tsx?)$/, ''));
    }
  }

  // ── Informe
  const movidos = [...nueva].filter(([v, n]) => v !== n);
  resumen.push({ nombre, movidos: movidos.length, reescritos, archivosTocados, barriles: [...nuevosBarriles.keys()] });
  console.log(`\n[${nombre}] ${movidos.length} archivos a mover · ${reescritos} imports corregidos en ${archivosTocados} archivos`);
  if (DRY) {
    const porCarpeta = {};
    for (const [v, n] of movidos) { const k = path.posix.dirname(v) + '  →  ' + path.posix.dirname(n); porCarpeta[k] = (porCarpeta[k] || 0) + 1; }
    for (const [k, c] of Object.entries(porCarpeta).sort()) console.log(`   ${String(c).padStart(3)}  ${k}`);
    for (const [d, ns] of nuevosBarriles) console.log(`   + barril nuevo: ${d}/index.ts (${ns.length} modales)`);
    return;
  }

  // ── Aplicar (después de comprobar que NINGÚN lado tiene problemas): escribir en el lugar nuevo y quitar lo viejo
  aplicaciones.push(() => {
    for (const [v, n] of nueva) {
      const origen = path.join(SRC, v);
      const destino = path.join(SRC, n);
      const contenido = salidas.get(v);
      if (v !== n) { fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.renameSync(origen, destino); }
      if (contenido !== undefined && fs.readFileSync(destino, 'utf8') !== contenido) fs.writeFileSync(destino, contenido);
    }
    for (const b of plan.disolver) if (existe.has(b)) fs.rmSync(path.join(SRC, b));
    for (const [dir, ns] of nuevosBarriles) {
      const muestra = [...nueva.values()].find((x) => x.startsWith(dir + '/'));
      const eol = fs.readFileSync(path.join(SRC, muestra), 'utf8').includes('\r\n') ? '\r\n' : '\n';
      fs.writeFileSync(path.join(SRC, dir, 'index.ts'), ns.sort().map((x) => `export * from './${x}';`).join(eol) + eol);
    }
    const limpiar = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) limpiar(path.join(d, e.name)); if (fs.readdirSync(d).length === 0) fs.rmdirSync(d); };
    limpiar(SRC);
  });
}

for (const [nombre, plan] of Object.entries(PLAN)) if (!SOLO || SOLO === nombre) procesar(nombre, plan);

if (errores.length) {
  console.error('\n✖ Hay problemas y NO se movió nada:');
  [...new Set(errores)].forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
if (!DRY) aplicaciones.forEach((a) => a());
console.log(DRY ? '\n(simulación: no se cambió nada)' : '\n✔ Listo. Ahora corre la compilación (tsc) de frontend y backend.');
