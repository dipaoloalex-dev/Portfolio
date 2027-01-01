/**
 * One-off icon extraction tool: keeps only the icons actually used by the
 * site, so the build can inline them without shipping the full Lucide bundle
 * or calling the Iconify API at runtime.
 *
 * Usage: node scripts/extract-icons.mjs
 * Output: src/icons/lucide.json and src/icons/iconify.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

function walk(dir, files = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(p, files);
        else if (entry.name.endsWith(".njk")) files.push(p);
    }
    return files;
}

const files = walk(path.join(ROOT, "src", "pages")).concat(walk(path.join(ROOT, "src", "templates")));
const lucideUsed = new Set();
const iconifyUsed = new Set();
for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(/data-lucide="([^"]+)"/g)) lucideUsed.add(m[1]);
    for (const m of text.matchAll(/<iconify-icon[^>]*\bicon="([^"]+)"/g)) iconifyUsed.add(m[1]);
    // Multiline iconify tags: catch icon="..." when the opening tag spans lines.
    for (const m of text.matchAll(/<iconify-icon\b[\s\S]*?>/g)) {
        const icon = m[0].match(/\bicon="([^"]+)"/);
        if (icon) iconifyUsed.add(icon[1]);
    }
}

// Lucide: extract nodes from the local pinned bundle.
const lucide = require(path.join(ROOT, "scripts", "vendor", "lucide.min.js"));
const toPascal = (name) => name.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
const lucideOut = {};
const missingLucide = [];
for (const name of [...lucideUsed].sort()) {
    const nodes = lucide.icons[toPascal(name)];
    if (!nodes) missingLucide.push(name);
    else lucideOut[name] = nodes;
}
if (missingLucide.length) {
    console.error("Missing Lucide icons:", missingLucide);
    process.exit(1);
}

// Iconify (Solar + Simple Icons): fetch each icon once and store its SVG body.
const iconifyOut = {};
for (const key of [...iconifyUsed].sort()) {
    const [prefix, name] = key.split(":");
    const res = await fetch(`https://api.iconify.design/${prefix}/${name}.svg`);
    if (!res.ok) throw new Error(`Iconify ${key}: HTTP ${res.status}`);
    const svg = await res.text();
    const viewBox = (svg.match(/viewBox="([^"]+)"/) || [])[1] || "0 0 24 24";
    const body = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    iconifyOut[key] = { viewBox, body };
}

const outDir = path.join(ROOT, "src", "icons");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "lucide.json"), JSON.stringify(lucideOut) + "\n");
fs.writeFileSync(path.join(outDir, "iconify.json"), JSON.stringify(iconifyOut) + "\n");
console.log(`Lucide icons: ${Object.keys(lucideOut).length}; Iconify icons: ${Object.keys(iconifyOut).length}`);
