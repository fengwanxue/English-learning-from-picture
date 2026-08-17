import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";

const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const block = source.slice(source.indexOf("const vocabulary"), source.indexOf("].map", source.indexOf("const vocabulary")));
const items = [...block.matchAll(/\["([^"]+)","([^"]+)","([^"]+)"\]/g)].map((match) => ({ word: match[1], emoji: match[2] }));
const unicode = (emoji) => Array.from(emoji).map((character) => character.codePointAt(0).toString(16)).join("-");
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const output = new URL("../tmp/image-audit/", import.meta.url);
await mkdir(output, { recursive: true });

for (let page = 0; page < 5; page++) {
  const slice = items.slice(page * 20, page * 20 + 20);
  const width = 1200, height = 960, cellWidth = 240, cellHeight = 240;
  const composites = [];
  for (let index = 0; index < slice.length; index++) {
    const item = slice[index], column = index % 5, row = Math.floor(index / 5);
    const image = await sharp(decodeURIComponent(new URL(`../public/fluent-3d/${unicode(item.emoji)}.webp`, import.meta.url).pathname)).resize(160, 160, { fit: "contain" }).png().toBuffer();
    composites.push({ input: image, left: column * cellWidth + 40, top: row * cellHeight + 18 });
    const label = Buffer.from(`<svg width="240" height="55"><rect width="240" height="55" fill="#fffafd"/><text x="120" y="32" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#49343f">${page * 20 + index + 1}. ${escape(item.word)}</text></svg>`);
    composites.push({ input: label, left: column * cellWidth, top: row * cellHeight + 180 });
  }
  await sharp({ create: { width, height, channels: 4, background: "#f8eaf0" } }).composite(composites).png().toFile(decodeURIComponent(new URL(`audit-${page + 1}.png`, output).pathname));
}
console.log("Created five 20-item audit sheets.");
