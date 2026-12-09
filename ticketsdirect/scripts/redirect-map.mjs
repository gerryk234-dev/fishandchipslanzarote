// Builds the 301 redirect map for Vercel from every old WordPress URL to its new page.
// Usage: npm run build && npm run redirects
// The redirect LOGIC lives in src/lib/redirects.mjs (shared with build.mjs, which writes the
// Apache .htaccess for cPanel). This script only renders the Vercel + CSV views of it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../src/lib/catalog.mjs";
import { buildRedirectRows } from "../src/lib/redirects.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("Run npm run build first.");
const BOOK = (process.env.BOOKING_ORIGIN || "https://book.excursionsticketsdirect.com").replace(/\/$/, "");
const { catBy } = loadCatalog(path.join(root, "src/data"));
const oldPaths = JSON.parse(fs.readFileSync(path.join(root, "src/data/migration/old-urls.json"), "utf8")).paths;
const exists = (p) => fs.existsSync(path.join(dist, p, p.endsWith("/") ? "index.html" : ""));

const { rows, unmatched } = buildRedirectRows({ oldPaths, catBy, exists, BOOK });

const broken = rows.filter(([, to]) => to.startsWith("/") && !exists(to));
if (broken.length) throw new Error(`Redirect targets missing from dist:\n${broken.map((r) => r.join(" → ")).join("\n")}`);

const vercelPath = path.join(root, "vercel.json");
const vercel = JSON.parse(fs.readFileSync(vercelPath, "utf8"));
vercel.redirects = [
  { source: "/wp-content/:path*", destination: `${BOOK}/wp-content/:path*`, permanent: true },
  { source: "/es/wp-content/:path*", destination: `${BOOK}/wp-content/:path*`, permanent: true },
  ...rows.map(([from, to]) => ({ source: from, destination: to, permanent: true })),
];
fs.writeFileSync(vercelPath, JSON.stringify(vercel, null, 2) + "\n");

fs.mkdirSync(path.join(root, "docs/migration"), { recursive: true });
const csv = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
fs.writeFileSync(path.join(root, "docs/migration/redirect-map.csv"), ["from,to,rule", ...rows.map((r) => r.map(csv).join(","))].join("\n") + "\n");

const byRule = rows.reduce((o, [, , r]) => ((o[r] = (o[r] || 0) + 1), o), {});
console.log(`${oldPaths.length} old paths: ${rows.length} redirects, ${unmatched.length} unmatched`, byRule);
if (unmatched.length) console.log("unmatched:\n" + unmatched.join("\n"));
