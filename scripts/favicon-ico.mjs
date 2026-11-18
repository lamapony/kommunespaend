// Packs the approved favicon PNGs (public/favicon-32.png, favicon-64.png) unchanged into public/favicon.ico for
// clients that ask for /favicon.ico regardless of <link rel="icon">. Run by hand: `node scripts/favicon-ico.mjs`.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const pngs = [32, 64].map((s) => ({ s, data: readFileSync(path.join(pub, `favicon-${s}.png`)) }));
const head = Buffer.alloc(6 + 16 * pngs.length);
head.writeUInt16LE(0, 0); // reserved
head.writeUInt16LE(1, 2); // type: icon
head.writeUInt16LE(pngs.length, 4);
let offset = head.length;
pngs.forEach(({ s, data }, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s % 256, e); // width (0 means 256)
  head.writeUInt8(s % 256, e + 1);
  head.writeUInt16LE(1, e + 4); // colour planes
  head.writeUInt16LE(32, e + 6); // bits per pixel
  head.writeUInt32LE(data.length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += data.length;
});
writeFileSync(path.join(pub, "favicon.ico"), Buffer.concat([head, ...pngs.map((p) => p.data)]));
console.log("wrote public/favicon.ico");
