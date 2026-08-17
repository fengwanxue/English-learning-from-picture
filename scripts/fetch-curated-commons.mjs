import { mkdir, writeFile } from "node:fs/promises";

const files = {
  prawn: "Shrimp.jpg", bucket: "Plastic bucket.jpg", ferry: "Ferry.jpg", shorts: "Shorts.jpg",
  "fire extinguisher": "Fire extinguisher.jpg", "post office": "Post office.jpg", backpack: "Backpack.jpg",
  toothbrush: "Toothbrush.jpg", slippers: "Slippers.jpg", "ice cube": "Ice cube.jpg", cucumber: "Cucumber.jpg",
  clamp: "Clamp.jpg", aubergine: "Eggplant.jpg", "baseball cap": "Baseball cap.jpg", clipboard: "Clipboard.jpg",
  label: "Tag.jpg", wrench: "Adjustable wrench.jpg", jar: "Mason jar.jpg", butter: "Butter.jpg", pear: "Pear.jpg",
  receipt: "Receipt.jpg", screwdriver: "Screwdriver.jpg", "folding fan": "Japanese folding fan.jpg", ladder: "Ladder.jpg",
  goggles: "Swimming goggles.jpg", pill: "Aspirin.jpg", key: "Key.jpg", razor: "Razor.jpg", sofa: "Couch.jpg",
  blueberries: "Blueberries.jpg", scooter: "Kick scooter.jpg", road: "Road.jpg", tram: "Tram.jpg",
  "petrol station": "Filling station.jpg", "alarm clock": "Alarm clock.jpg", garlic: "Garlic.jpg",
  broccoli: "Broccoli.jpg", shower: "Shower.jpg", squid: "Squid.jpg", sunglasses: "Sunglasses.jpg",
  "safety pin": "Safety pin.jpg", sponge: "Sponge.jpg", overcoat: "Overcoat.jpg", dumpling: "Jiaozi.jpg",
  umbrella: "Umbrella.jpg", blouse: "Blouse.jpg", paperclip: "Paper clip.jpg", postbox: "Post box.jpg",
  "kiwi fruit": "Kiwifruit.jpg", "laundry basket": "Plastic laundry basket.jpg",
};
const slug = (word) => word.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const output = new URL("../public/word-images/", import.meta.url);
await mkdir(output, { recursive: true });
let saved = 0;
for (const [word, filename] of Object.entries(files)) {
  try {
    const url = `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(filename)}?width=700`;
    const response = await fetch(url, { headers: { "user-agent": "PictureEnglish/1.0 (local educational project)" } });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) throw new Error(`${response.status}`);
    await writeFile(new URL(`${slug(word)}.img`, output), Buffer.from(await response.arrayBuffer()));
    saved++;
    console.log(`✓ ${word}`);
  } catch (error) {
    console.log(`✗ ${word}: ${error.message}`);
  }
}
console.log(`Saved ${saved}/${Object.keys(files).length} manually named Commons photos.`);
