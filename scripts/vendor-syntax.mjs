import { existsSync, readdirSync, readFileSync } from "node:fs";
import { cp, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "../../ecosystem/wayward-syntax");
const target = join(root, "vendor/wayward-syntax");
const what = ["src", "package.json", "README.md"];

const files = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath ?? entry.path, entry.name).slice(folder.length).replaceAll("\\", "/"))
    .filter((file) => /^\/(src\/|package\.json|README\.md)/.test(file))
    .sort();

const contents = (folder) => files(folder)
    .map((file) => `${file}\n${readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n")}`)
    .join("\n");

export const isInStep = async () => !existsSync(source) || (existsSync(target) && contents(source) === contents(target));

if(process.argv[1] === fileURLToPath(import.meta.url))
{
    if(process.argv.includes("--check")) { process.exit(await isInStep() ? 0 : 1); }
    if(existsSync(source))
    {
        await rm(target, { recursive: true, force: true });
        for(const name of what) { await cp(join(source, name), join(target, name), { recursive: true }); }
    }
}
