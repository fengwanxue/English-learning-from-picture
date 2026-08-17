import sharp from "sharp";
import { readdir } from "node:fs/promises";

const folder = new URL("../public/word-images-v2/", import.meta.url);
const files = (await readdir(folder)).filter((file) => file.endsWith(".webp")).sort();
const width = 1200, height = 960, cellWidth = 240, cellHeight = 240;
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
for (let page = 0; page < 5; page++) {
  const composites = [];
  for (let local = 0; local < 20; local++) {
    const index = page * 20 + local;
    const file = files[index], column = local % 5, row = Math.floor(local / 5);
    const image = await sharp(decodeURIComponent(new URL(file, folder).pathname)).resize(180, 180, { fit: "contain" }).png().toBuffer();
    composites.push({ input: image, left: column * cellWidth + 30, top: row * cellHeight + 8 });
    const word = file.replace(".webp", "").replaceAll("-", " ");
    const label = Buffer.from(`<svg width="240" height="50"><rect width="240" height="50" fill="#fffafd"/><text x="120" y="30" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#49343f">${index + 1}. ${escape(word)}</text></svg>`);
    composites.push({ input: label, left: column * cellWidth, top: row * cellHeight + 186 });
  }
  const target = decodeURIComponent(new URL(`../tmp/image-audit/v2-audit-${page + 1}.png`, import.meta.url).pathname);
  await sharp({ create: { width, height, channels: 4, background: "#f8eaf0" } }).composite(composites).png().toFile(target);
}
console.log(`Created five audit sheets for ${files.length} replacements.`);
