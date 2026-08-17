import { mkdir, readFile, writeFile } from "node:fs/promises";

const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const vocabularyBlock = source.slice(source.indexOf("const vocabulary"), source.indexOf("].map", source.indexOf("const vocabulary")));
const words = [...vocabularyBlock.matchAll(/\["([^"]+)","([^"]+)","([^"]+)"\]/g)].map((match) => match[1]);
const aliases = {
  "sports vest": "Tank top",
  trainers: "Sneakers",
  "flat shoe": "Ballet flat",
  "high heel": "High-heeled shoe",
  goggles: "Swimming goggles",
  key: "Key (lock)",
  label: "Label",
  clamp: "Clamp (tool)",
  plunger: "Plunger",
  sofa: "Couch",
  "folding fan": "Hand fan",
  "shopping trolley": "Shopping cart",
  wastebasket: "Waste container",
  "shopping bag": "Shopping bag",
  jar: "Jar",
  "takeaway box": "Foam food container",
  "canned food": "Canning",
  aubergine: "Eggplant",
  sweetcorn: "Corn on the cob",
  prawn: "Shrimp",
  underground: "Rapid transit",
  postbox: "Post box",
  "petrol station": "Filling station",
};
const slug = (word) => word.toLowerCase().replaceAll("’", "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const output = new URL("../public/word-images/", import.meta.url);
await mkdir(output, { recursive: true });

const credits = {};
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
for (const word of words) {
  const requested = aliases[word] || word;
  try {
    await wait(220);
    const searchResponse = await fetch(`https://api.wikimedia.org/core/v1/wikipedia/en/search/page?q=${encodeURIComponent(requested)}&limit=1`, { headers: { "user-agent": "PictureEnglish/1.0 (local educational project)" } });
    if (!searchResponse.ok) throw new Error(`search ${searchResponse.status}`);
    const page = (await searchResponse.json()).pages?.[0];
    if (!page?.thumbnail?.url) throw new Error("no representative photo");
    const imageUrl = `https:${page.thumbnail.url}`.replace(/\/\d+px-/, "/700px-");
    await wait(220);
    const imageResponse = await fetch(imageUrl, { headers: { "user-agent": "PictureEnglish/1.0 (local educational project)" } });
    if (!imageResponse.ok) throw new Error(`image ${imageResponse.status}`);
    await writeFile(new URL(`${slug(word)}.img`, output), Buffer.from(await imageResponse.arrayBuffer()));
    credits[word] = { article: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.key)}`, image: imageUrl, title: page.title };
    process.stdout.write(`✓ ${word}\n`);
  } catch (error) {
    process.stdout.write(`✗ ${word}: ${error.message}\n`);
  }
}
await writeFile(new URL("credits.json", output), JSON.stringify(credits, null, 2));
console.log(`Saved ${Object.keys(credits).length}/${words.length} realistic images.`);
