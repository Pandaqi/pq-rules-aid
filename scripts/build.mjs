import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { writeCss } from "./css.mjs";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const banner = `/*! @pandaqi/pq-rules-aid v${pkg.version} — MIT — rulesaid.pandaqi.com */`;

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
    "src/entries/index.ts",
    "src/entries/core.ts",
    "src/parser/index.ts",
    "src/entries/auto.ts",
    "src/entries/editor.ts",
    "src/entries/rulebook.ts",
    "src/entries/global.ts",
  ],
  // One chunk per lazy message table, so a page ships only the languages it loads.
  { splitting: true },
);

// The two-language rulebook build: the same entry with only English and Dutch
// message tables. A bundler that inlines dynamic imports then ships no other
// language at all.
const enNlLocales = {
  name: "en-nl-locales",
  setup(build) {
    build.onResolve({ filter: /(^|\/)registry$/ }, () => ({
      path: join(root, "src/i18n/registry.en-nl.ts"),
    }));
  },
};

await bundle(["src/entries/rulebook-en-nl.ts"], {
  splitting: true,
  plugins: [enNlLocales],
});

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

await bundle(["src/entries/global.ts"], {
  naming: "pq-rules-aid.global.[ext]",
  format: "iife",
  globalName: "PQ_RULES_AID",
  plugins: [codeOnlyLocales],
});

const localeCodes = readdirSync(join(root, "src/i18n/messages"))
  .filter((file) => /^[a-z]{2}\.ts$/.test(file))
  .map((file) => file.slice(0, 2));
for (const code of localeCodes) {
  await bundle([`src/i18n/global/${code}.ts`], {
    naming: `pq-rules-aid.${code}.global.[ext]`,
    format: "iife",
  });
}

writeCss(join(root, "src/theme/style.css"), join(root, "dist/style.css"));
mkdirSync(join(root, "dist/theme/engine"), { recursive: true });
cpSync(join(root, "src/theme/engine/dress-generated.d.ts"), join(root, "dist/theme/engine/dress-generated.d.ts"));
// Lets a strict TypeScript project `import "@pandaqi/pq-rules-aid/style.css"`.
writeFileSync(join(root, "dist/style.css.d.ts"), "export {};\n");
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

const cli = await Bun.build({ entrypoints: ["src/cli/main.ts"], outdir: "dist/cli", target: "node", minify: true });
if (!cli.success) {
  for (const log of cli.logs) console.error(log);
  process.exit(1);
}
cpSync(join(root, "src/core/schema.json"), join(root, "dist/schema.json"));

const locales = readdirSync(join(root, "src/i18n/messages"))
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.slice(0, -3));
const required = [
  "dist/entries/index.js",
  "dist/entries/core.js",
  "dist/parser/index.js",
  "dist/entries/rulebook-en-nl.js",
  "dist/entries/index.d.ts",
  "dist/entries/core.d.ts",
  "dist/entries/rulebook-en-nl.d.ts",
  "dist/style.css",
  "dist/pq-rules-aid.global.js",
  ...locales.map((code) => `dist/pq-rules-aid.${code}.global.js`),
  "dist/hugo/_shortcodes/ruletree.html",
];
const missing = required.filter((file) => !existsSync(join(root, file)));
if (missing.length) {
  console.error(`Build is missing: ${missing.join(", ")}`);
  process.exit(1);
}

console.log(`Built @pandaqi/pq-rules-aid v${pkg.version}`);
console.log(required.map((file) => `  ${file}`).join("\n"));
for (const file of ["dist/entries/core.js", "dist/entries/index.js", "dist/entries/rulebook-en-nl.js", "dist/pq-rules-aid.global.js"]) {
  const gzipped = gzipSync(readFileSync(join(root, file))).byteLength / 1024;
  console.log(`  ${file}: ${gzipped.toFixed(1)} KB gzipped`);
}
