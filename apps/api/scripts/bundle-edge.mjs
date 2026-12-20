/* global Bun */
// Bundles src/edge.ts for the Supabase Edge Function `api` (run with bun: `bun edge:bundle`).
// Our code (api + @calories-diary/shared) goes into one file: Deno does not resolve `./x.js` to
// `./x.ts` nor the workspace. npm dependencies stay external and the function's deno.json maps
// them to `npm:` specifiers with the exact versions of package.json.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const radiceApi = join(import.meta.dirname, "..");
const cartellaFunzione = join(radiceApi, "../../supabase/functions/api");
const leggiPacchetto = async (percorso) => JSON.parse(await readFile(percorso, "utf8"));

const api = await leggiPacchetto(join(radiceApi, "package.json"));
const shared = await leggiPacchetto(join(radiceApi, "../../packages/shared/package.json"));
const dipendenze = { ...shared.dependencies, ...api.dependencies };
delete dipendenze["@calories-diary/shared"];

await rm(join(cartellaFunzione, "dist"), { recursive: true, force: true });
const risultato = await Bun.build({
  entrypoints: [join(radiceApi, "src/edge.ts")],
  outdir: join(cartellaFunzione, "dist"),
  naming: "api.js",
  target: "node",
  format: "esm",
  external: Object.keys(dipendenze).flatMap((nome) => [nome, `${nome}/*`]),
});
if (!risultato.success) {
  for (const log of risultato.logs) console.error(log);
  process.exit(1);
}

const imports = Object.fromEntries(
  Object.entries(dipendenze).flatMap(([nome, versione]) => [
    [nome, `npm:${nome}@${versione}`],
    [`${nome}/`, `npm:/${nome}@${versione}/`],
  ]),
);
await mkdir(cartellaFunzione, { recursive: true });
await writeFile(join(cartellaFunzione, "deno.json"), JSON.stringify({ imports }, null, 2) + "\n");
const kb = Math.round((await Bun.file(join(cartellaFunzione, "dist/api.js")).size) / 1024);
console.log(`supabase/functions/api/dist/api.js (${kb} KB) e deno.json pronti`);
