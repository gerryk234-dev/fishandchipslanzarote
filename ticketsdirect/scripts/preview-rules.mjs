// Keep cPanel's own settings byte-for-byte outside our marked preview block.
import fs from "node:fs";
const [source, destination] = process.argv.slice(2);
const start = "# BEGIN Tickets Direct preview";
const end = "# END Tickets Direct preview";
const original = fs.readFileSync(source, "latin1");
const parts = original.split(start);
if (parts.length > 2 || parts.length !== original.split(end).length || (parts.length === 2 && !parts[1].includes(end))) throw Error("Unexpected preview markers");
const base = original.replace(/# BEGIN Tickets Direct preview[\s\S]*?# END Tickets Direct preview\r?\n?/, "");
const rules = fs.readFileSync("dist/.htaccess", "utf8").match(/^  RewriteRule "\^.*$/gm);
if (!rules?.length) throw Error("Missing migration rules");
if (rules.some(rule => !/^  RewriteRule "\^[^"]+" "\/(?!\/)[^"]*" \[R=301,L,NE\]$/.test(rule))) {
  throw Error("Preview redirects must stay on the preview host");
}
const block = [
  start, "<IfModule mod_headers.c>", 'Header always set X-Robots-Tag "noindex, follow"', "</IfModule>",
  "<IfModule mod_rewrite.c>", "RewriteEngine On", ...rules, "</IfModule>", end, "",
].join("\n");
fs.writeFileSync(destination, Buffer.concat([Buffer.from(block), Buffer.from(base, "latin1")]));
