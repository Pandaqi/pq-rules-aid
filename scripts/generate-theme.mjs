import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "src/theme/engine/dress-generated.js");

const text = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

export const stamp = () =>
{
    const vendor = join(root, "vendor/wayward-syntax/src");
    const inputs = readdirSync(vendor, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath ?? entry.path, entry.name))
        .sort();
    const hash = createHash("sha256");
    for(const path of [join(root, "src/theme/engine/dress.js"), ...inputs]) { hash.update(text(path)); }
    return hash.digest("hex").slice(0, 16);
};

export const generated = async () =>
{
    const built = await Bun.build({ entrypoints: [join(root, "src/theme/engine/dress.js")], target: "browser", format: "esm", minify: true });
    if(!built.success) { throw new Error(built.logs.join("\n")); }
    const code = (await built.outputs[0].text()).replaceAll("\r\n", "\n");
    return `${code}export const STAMP = "${stamp()}";\n`;
};

if(process.argv[1] === fileURLToPath(import.meta.url))
{
    const made = await generated();
    if(!process.argv.includes("--check")) { writeFileSync(output, made, "utf8"); }
    else if(text(output) !== made)
    {
        console.error("src/theme/engine/dress-generated.js is out of date. Run `bun run gen:theme`, so the package carries the current theme core.");
        process.exit(1);
    }
}
