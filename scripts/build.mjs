// Concatena y minifica de forma sencilla (sin dependencias) el CSS y JS de /src
// hacia /assets. Uso:  node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

const cssFiles = ["tokens", "base", "components", "sections"].map((n) => `src/css/${n}.css`);
const jsFiles = ["nav", "reveal", "contact-config", "form"].map((n) => `src/js/${n}.js`);

function minCss(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,>])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .replace(/;}/g, "}")
    .trim();
}

function minJs(src) {
  // Solo elimina comentarios de bloque y líneas de comentario completas; conserva el resto intacto.
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !/^\s*\/\//.test(l))
    .map((l) => l.replace(/^\s+/, ""))
    .filter(Boolean)
    .join("\n");
}

mkdirSync(join(root, "public/assets/css"), { recursive: true });
mkdirSync(join(root, "public/assets/js"), { recursive: true });

const css = minCss(cssFiles.map(read).join("\n"));
writeFileSync(join(root, "public/assets/css/main.css"), css + "\n");

const js = jsFiles.map((f) => minJs(read(f))).join("\n");
writeFileSync(join(root, "public/assets/js/main.js"), js + "\n");

console.log(`CSS: ${(css.length / 1024).toFixed(1)} KB · JS: ${(js.length / 1024).toFixed(1)} KB`);
