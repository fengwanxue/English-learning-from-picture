export type PersonalMatch = {
  class: string;
  score: number;
  bbox: [number, number, number, number];
};

// The transformers pipeline package does not expose a stable callable detector type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let detector: any = null;

async function getDetector() {
  if (detector) return detector;
  const { pipeline } = await import("@huggingface/transformers");
  detector = await pipeline(
    "zero-shot-object-detection",
    "Xenova/owlvit-base-patch32",
    { dtype: "uint8" },
  );
  return detector;
}

export async function findNamedObjects(
  imageUrl: string,
  labels: string[],
): Promise<PersonalMatch[]> {
  const candidates = [...new Set(labels.map((label) => label.trim().toLowerCase()).filter(Boolean))].slice(-16);
  if (!candidates.length) return [];
  const model = await getDetector();
  const results = await model(imageUrl, candidates, {
    threshold: 0.045,
    top_k: Math.max(8, candidates.length * 2),
  });
  const best = new Map<string, PersonalMatch>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const result of results as any[]) {
    const box = result.box;
    const match: PersonalMatch = {
      class: result.label,
      score: result.score,
      bbox: [
        Math.max(0, box.xmin),
        Math.max(0, box.ymin),
        Math.max(1, box.xmax - box.xmin),
        Math.max(1, box.ymax - box.ymin),
      ],
    };
    const previous = best.get(match.class);
    if (!previous || match.score > previous.score) best.set(match.class, match);
  }
  return [...best.values()].sort((left, right) => right.score - left.score).slice(0, 2);
}
