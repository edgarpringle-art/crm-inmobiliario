// Compares the sitemap with the robots tag, canonical and og:url of every URL in it. Must report 0 problems.
// Usage: node scripts/check-sitemap.mjs [base=https://panamainmo.com] [every=1]
//   Local build:  node scripts/check-sitemap.mjs http://localhost:3001     (every=10 checks one in ten)
import http from "node:http";
import https from "node:https";

const SITE = "https://panamainmo.com";
const base = new URL(process.argv[2] || SITE);
const every = Number(process.argv[3] || 1);
const lib = base.protocol === "http:" ? http : https;
const agent = new lib.Agent({ keepAlive: true, maxSockets: 8 });

const get = (path) => new Promise((resolve, reject) => {
  // The site picks its public pages by host, so a local server must be asked as panamainmo.com.
  lib.get({ hostname: base.hostname, port: base.port, path, agent, headers: { host: "panamainmo.com" }, timeout: 30_000 }, (res) => {
    let body = "";
    res.setEncoding("utf8");
    res.on("data", (c) => (body += c));
    res.on("end", () => resolve({ status: res.statusCode, body }));
  }).on("error", reject).on("timeout", function () { this.destroy(new Error("timeout")); });
});

const xml = (await get("/sitemap.xml")).body;
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const sample = urls.filter((_, i) => i % every === 0);
const problems = [];
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < sample.length) {
    const url = sample[next++];
    try {
      const { status, body } = await get(url.slice(SITE.length) || "/");
      const canonical = body.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const og = body.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
      if (status !== 200) problems.push(`${status} ${url}`);
      else if (/<meta name="robots" content="[^"]*noindex/.test(body)) problems.push(`noindex ${url}`);
      else if (canonical !== url) problems.push(`canonical ${canonical} on ${url}`);
      else if (og && og !== canonical) problems.push(`og:url ${og} on ${url}`);
    } catch (e) { problems.push(`${e.message} ${url}`); }
  }
}));
console.log(`${urls.length} URLs in the sitemap, ${sample.length} checked, ${problems.length} problems`);
for (const p of problems.slice(0, 30)) console.log(" -", p);
process.exit(problems.length ? 1 : 0);
