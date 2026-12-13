import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const banner = `/*! @pandaqi/pq-gametrees v${pkg.version} — MIT — gametrees.pandaqi.com */`;

rmSync(join(root, "dist"), { recursive: true, force: true });
mkdirSync(join(root, "dist"), { recursive: true });

const common = {
  target: "browser",
  minify: true,
  sourcemap: "linked",
  banner,
};

/** @param {string[]} entrypoints @param {object} extra */
async function bundle(entrypoints, extra) {
  const result = await Bun.build({
    entrypoints,
    outdir: "dist",
    root: "src",
    format: "esm",
    ...common,
    ...extra,
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }
  return result;
}

await bundle(
  [
    "src/index.ts",
    "src/core.ts",
    "src/parser/index.ts",
    "src/auto.ts",
    "src/editor.ts",
    "src/rulebook.ts",
    "src/global.ts",
  ],
  // One chunk per lazy message table, so a page ships only the languages it loads.
  { splitting: true },
);

// The script-tag bundle: one global object, no module loader needed. It ships
// no language; one small script per language registers its table.
const codeOnlyLocales = {
  name: "code-only-locales",
  setup(build) {
    build.onResolve({ filter: /(^|\/)registry$/ }, () => ({
      path: join(root, "src/i18n/registry.global.ts"),
    }));
  },
};

await bundle(["src/global.ts"], {
  naming: "pq-gametrees.global.[ext]",
  format: "iife",
  globalName: "PQ_GAMETREES",
  plugins: [codeOnlyLocales],
});

const localeCodes = readdirSync(join(root, "src/i18n/messages"))
  .filter((file) => /^[a-z]{2}\.ts$/.test(file))
  .map((file) => file.slice(0, 2));
for (const code of localeCodes) {
  await bundle([`src/i18n/global/${code}.ts`], {
    naming: `pq-gametrees.${code}.global.[ext]`,
    format: "iife",
  });
}

cpSync(join(root, "src/theme/style.css"), join(root, "dist/style.css"));
if (existsSync(join(root, "hugo"))) {
  cpSync(join(root, "hugo"), join(root, "dist/hugo"), { recursive: true });
}

const tsc = Bun.spawnSync([process.execPath, "x", "tsc", "-p", "tsconfig.build.json"], {
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
});
if (tsc.exitCode !== 0) {
  console.error("Declaration build failed.");
  process.exit(tsc.exitCode ?? 1);
}

const locales = readdirSync(join(root, "src/i18n/messages"))
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.slice(0, -3));
const required = [
  "dist/index.js",
  "dist/core.js",
  "dist/parser/index.js",
  "dist/index.d.ts",
  "dist/style.css",
  "dist/pq-gametrees.global.js",
  ...locales.map((code) => `dist/pq-gametrees.${code}.global.js`),
  "dist/hugo/_shortcodes/gametree.html",
];
const missing = required.filter((file) => !existsSync(join(root, file)));
if (missing.length) {
  console.error(`Build is missing: ${missing.join(", ")}`);
  process.exit(1);
}

console.log(`Built @pandaqi/pq-gametrees v${pkg.version}`);
console.log(required.map((file) => `  ${file}`).join("\n"));
for (const file of ["dist/core.js", "dist/index.js", "dist/pq-gametrees.global.js"]) {
  const gzipped = gzipSync(readFileSync(join(root, file))).byteLength / 1024;
  console.log(`  ${file}: ${gzipped.toFixed(1)} KB gzipped`);
}
