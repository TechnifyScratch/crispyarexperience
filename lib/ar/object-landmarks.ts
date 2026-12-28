import type { Detection } from "./object-tracking";

type Position = { x: number; y: number; z: number };
export type ObjectLandmark = { label: string; position: Position };
export type ProjectedFeature = { x: number; y: number; depth: number; position: Position };

const maxShiftM = 0.3048;
const roomLabels = new Set(["chair", "couch", "potted plant", "dining table", "tv", "refrigerator", "oven", "microwave", "sink"]);
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function locateObjects(detections: Detection[], features: ProjectedFeature[]): ObjectLandmark[] {
  return detections.flatMap(({ label, box, score }) => {
    if (!roomLabels.has(label) || score < 0.6) return [];
    const samples = features.filter(({ x, y }) =>
      Math.abs(x - (box.x + box.width / 2)) < box.width * 0.3 &&
      Math.abs(y - (box.y + box.height / 2)) < box.height * 0.3
    ).sort((a, b) => a.depth - b.depth);
    if (samples.length < 5) return [];
    const middle = samples[Math.floor(samples.length / 2)];
    const nearby = samples.filter((sample) => Math.abs(sample.depth - middle.depth) <= 0.12);
    if (nearby.length < 5 || nearby.length / samples.length < 0.7) return [];
    const position = nearby.reduce(
      (sum, sample) => ({ x: sum.x + sample.position.x, y: sum.y + sample.position.y, z: sum.z + sample.position.z }),
      { x: 0, y: 0, z: 0 },
    );
    return [{ label, position: { x: position.x / nearby.length, y: position.y / nearby.length, z: position.z / nearby.length } }];
  });
}

export function objectsAgree(expected: ObjectLandmark[], observed: ObjectLandmark[]) {
  const pairs = expected.flatMap((item) => {
    const matches = observed.filter((other) => other.label === item.label);
    if (matches.length !== 1 || expected.filter((other) => other.label === item.label).length !== 1) return [];
    return [{ expected: item.position, observed: matches[0].position }];
  });
  if (pairs.length < 3 || pairs.some((pair) => distance(pair.expected, pair.observed) > maxShiftM)) return false;
  return pairs.every((a, index) => pairs.slice(index + 1).every((b) => {
    const savedDistance = distance(a.expected, b.expected);
    return savedDistance >= 0.35 && Math.abs(savedDistance - distance(a.observed, b.observed)) <= maxShiftM;
  }));
}
