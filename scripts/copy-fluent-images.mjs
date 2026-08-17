import { copyFile, mkdir, readFile } from "node:fs/promises";

const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const vocabularyBlock = source.slice(source.indexOf("const vocabulary"), source.indexOf("].map", source.indexOf("const vocabulary")));
const emojis = [...new Set([...vocabularyBlock.matchAll(/\["[^"]+","([^"]+)","[^"]+"\]/g)].map((match) => match[1]))];
const unicode = (emoji) => Array.from(emoji).map((character) => character.codePointAt(0).toString(16)).join("-");
const sourceFolder = new URL("../node_modules/@lobehub/fluent-emoji-3d/assets/", import.meta.url);
const outputFolder = new URL("../public/fluent-3d/", import.meta.url);
await mkdir(outputFolder, { recursive: true });

let copied = 0;
for (const emoji of emojis) {
  const filename = `${unicode(emoji)}.webp`;
  try {
    await copyFile(new URL(filename, sourceFolder), new URL(filename, outputFolder));
    copied++;
  } catch {
    console.warn(`Missing 3D asset for ${emoji} (${filename})`);
  }
}
console.log(`Copied ${copied}/${emojis.length} local 3D images.`);
