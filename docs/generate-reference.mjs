// Regenera únicamente el inventario documental a partir de llamadas literales.
// No carga la aplicación, variables de entorno ni conexiones a Supabase.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const docsDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(docsDir);
const scanRoot = path.join(root, 'src', 'features');

function filesIn(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(target) : /\.tsx?$/.test(entry.name) ? [target] : [];
  });
}

const calls = [];
for (const file of filesIn(scanRoot).sort()) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const relative = path.relative(root, file).split(path.sep).join('/');
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const argument = node.arguments[0];
      if (['rpc', 'from'].includes(method) && argument && ts.isStringLiteral(argument) && argument.text.startsWith('wc_')) {
        const input = node.arguments[1];
        const parameters = input && ts.isObjectLiteralExpression(input)
          ? input.properties.flatMap(property => property.name ? [property.name.getText(source)] : [])
          : [];
        const line = source.getLineAndCharacterOfPosition(node.expression.name.getStart(source)).line + 1;
        calls.push({ method, name: argument.text, relative, line, parameters });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

const rpcs = calls.filter(call => call.method === 'rpc');
const tables = calls.filter(call => call.method === 'from');
const unique = methodCalls => [...new Set(methodCalls.map(call => call.name))].sort();
const link = call => `[${call.relative}:${call.line}](../${call.relative}#L${call.line})`;
const rows = unique(rpcs).map(name => {
  const consumers = rpcs.filter(call => call.name === name);
  const parameters = [...new Set(consumers.flatMap(call => call.parameters))];
  return `| \`${name}\` | ${parameters.map(value => `\`${value}\``).join(', ') || 'Sin objeto literal de argumentos'} | ${consumers.map(link).join('<br>')} |`;
});
const tableRows = unique(tables).map(name => `| \`${name}\` | ${tables.filter(call => call.name === name).map(link).join('<br>')} |`);

const output = [
  '# Referencia de integraciones del cliente',
  '',
  'Inventario generado desde el checkout local con `node docs/generate-reference.mjs`. Incluye llamadas literales `.rpc("wc_…")` y `.from("wc_…")` en `src/features/`. El generador usa el parser de TypeScript; no lee archivos de entorno ni consulta la BD.',
  '',
  '## Límites del inventario',
  '',
  '- Los parámetros son las claves del objeto enviado por el cliente, **no** los tipos/defaults ni la firma verificada de PostgreSQL.',
  '- Los enlaces señalan consumidores y líneas del código al regenerar. Regenerar después de mover llamadas o cambiar contratos.',
  '- No incluye nombres dinámicos, Auth, consultas SQL dentro de funciones ni tablas relacionadas solo dentro de un `select` anidado.',
  '- Una llamada presente no demuestra instalación de la RPC, permisos correctos ni éxito del flujo remoto.',
  '- Para semántica, seguridad e instalación leer [BD y contratos](05-base-datos.md), [Flujos](03-flujos-mygm.md) y [Recursos](06-recursos-y-resultados.md).',
  '',
  '## RPC consumidas',
  '',
  `**${unique(rpcs).length} nombres únicos**, ${rpcs.length} llamadas literales.`,
  '',
  '| RPC | Claves enviadas | Consumidores |',
  '| --- | --- | --- |',
  ...rows,
  '',
  '## Tablas consultadas directamente',
  '',
  `**${unique(tables).length} nombres únicos**.`,
  'Esto no es una lista completa de tablas. La biblioteca también lee `wc_game_brands` y `wc_game_managers` mediante relaciones embebidas del select de `wc_games`.',
  '',
  '| Tabla | Consumidores |',
  '| --- | --- |',
  ...tableRows,
  '',
  '## Dónde encontrar los tipos de respuesta',
  '',
  'Los servicios importan sus tipos desde `src/features/mygm/types/` por área: booking, career-setup, championships, market, news, record-book, resources, rivalries, roster, season-draft, settings y show-history. Encabezado/dashboard y rutas tienen tipos propios. Recursos reexporta el contrato de `supabase/contracts/mygm-resources.types.ts`.',
  '',
  'Leer la función consumidora completa para verificar identidad, coherencia, arrays vacíos, paginación y errores. Una anotación `as Tipo` no es validación runtime.',
  '',
].join('\n');

fs.writeFileSync(path.join(docsDir, '09-referencia-integraciones.md'), output, 'utf8');
console.log(`Referencia generada: ${unique(rpcs).length} RPC y ${unique(tables).length} tablas directas.`);
