import sharp from "sharp";
import { mkdir, readdir, rename } from "node:fs/promises";

const folder = new URL("../public/word-images-v2/", import.meta.url);
const archive = new URL("../tmp/image-sources/", import.meta.url);
await mkdir(archive, { recursive: true });
const files = await readdir(folder);
for (const file of files) {
  if (file.endsWith("-source.png")) {
    await rename(new URL(file, folder), new URL(file, archive));
    continue;
  }
  if (!file.endsWith(".png")) continue;
  await sharp(decodeURIComponent(new URL(file, folder).pathname))
    .resize(512, 512, { fit: "contain" })
    .webp({ quality: 90, alphaQuality: 100, smartSubsample: true })
    .toFile(decodeURIComponent(new URL(file.replace(".png", ".webp"), folder).pathname));
  await rename(new URL(file, folder), new URL(file, archive));
}
console.log("Optimized final images and archived generation sources outside public assets.");
