// Conservative horizontal skin boundaries for the two guided sample photos.
// Y is in portrait height percent. Circular bounds use width for both axes.
export const regions = {
  placement: {
    y: 46,
    size: 28,
    edges: [
      [0, 28, 66],
      [14, 28, 68],
      [32, 29, 68],
      [50, 31, 66],
      [71, 34, 64],
      [90, 37, 63],
      [100, 37, 63],
    ],
  },
  wrist: {
    y: 58,
    size: 25,
    edges: [
      [0, 29, 70],
      [25, 32, 68],
      [48, 34, 65],
      [65, 34, 65],
      [77, 32, 65],
      [90, 32, 61],
      [100, 32, 60],
    ],
  },
};
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function span(edges, y) {
  if (y <= 0) return edges[0].slice(1);
  const i = edges.findIndex((row) => row[0] >= y);
  const a = edges[i - 1],
    b = edges[i];
  return [1, 2].map((n) => a[n] + ((b[n] - a[n]) * (y - a[0])) / (b[0] - a[0]));
}
export function limits(v) {
  // All six drawings fit this circumscribed circle at every angle.
  const r = v.size * 0.54;
  const rows = regions[v.body].edges;
  let left = 0,
    right = 100;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const [l, h] = span(rows, v.y + dy * 0.75);
    const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
    left = Math.max(left, l + dx);
    right = Math.min(right, h - dx);
  }
  return { left: Math.ceil(left), right: Math.floor(right) };
}
export function maxSize(v) {
  let size = 38;
  while (size > 8) {
    const { left, right } = limits({ ...v, size });
    if (right - left >= 1) break;
    size--;
  }
  return size;
}
export function constrain(v) {
  v.y = clamp(Math.round(v.y), 18, 81);
  v.size = clamp(v.size, 8, maxSize(v));
  const b = limits(v);
  v.x = clamp(Math.round(v.x), b.left, b.right);
  return v;
}
export function defaults(design = "botanical", body = "placement") {
  const { size, y } = regions[body];
  return { design, body, size, rotation: 0, x: 50, y, opacity: 88 };
}
