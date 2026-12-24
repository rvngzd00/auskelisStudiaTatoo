import { asset, drawing } from "../data/content";
export const bodies = [
  "placement",
  "upper",
  "wrist",
  "shoulder",
  "leg",
  "back",
];
export const sample = (name) => ({ name, src: asset(name), w: 1086, h: 1448 });
export const uid = () =>
  crypto.randomUUID?.() || Math.random().toString(36).slice(2);
export const layer = (name, src = drawing(name)) => ({
  id: uid(),
  name,
  src,
  x: 50,
  y: 46,
  size: 34,
  rotation: 0,
  opacity: 86,
  blend: "natural",
  curve: 0,
  flip: false,
  locked: false,
});
export const sheet = (photo, layers = []) => ({
  photo,
  layers,
  selected: layers.at(-1)?.id,
});
export const canvas = (w, h) =>
  Object.assign(document.createElement("canvas"), {
    width: Math.max(1, Math.round(w)),
    height: Math.max(1, Math.round(h)),
  });
const context = (c) => c.getContext("2d");
export async function decode(src) {
  const object = typeof src !== "string",
    url = object ? URL.createObjectURL(src) : src;
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  } finally {
    if (object) URL.revokeObjectURL(url);
  }
}
export function geometry(o) {
  const swap = (o.turn || 0) % 2;
  const w = swap ? o.h : o.w,
    h = swap ? o.w : o.h;
  const [l, t, r, b] = o.crop || [0, 0, 0, 0];
  return {
    w,
    h,
    x: Math.round((w * l) / 100),
    y: Math.round((h * t) / 100),
    width: Math.round((w * (100 - l - r)) / 100),
    height: Math.round((h * (100 - t - b)) / 100),
  };
}
export function cropImage(im, o, max = Infinity) {
  const g = geometry(o),
    ratio = Math.min(1, max / Math.max(g.width, g.height)),
    c = canvas(g.width * ratio, g.height * ratio),
    ctx = context(c);
  ctx.imageSmoothingQuality = "high";
  ctx.scale(c.width / g.width, c.height / g.height);
  ctx.translate(g.w / 2 - g.x, g.h / 2 - g.y);
  ctx.rotate(((o.turn || 0) * Math.PI) / 2);
  ctx.drawImage(im, -o.w / 2, -o.h / 2, o.w, o.h);
  ctx.resetTransform();
  return c;
}
// Resample each column into the curved silhouette. The undistorted source stays available.
function bend(im, amount) {
  if (!amount) return im;
  const { width: w, height: h } = im,
    c = canvas(w, h),
    ctx = context(c);
  // Inverse cylindrical projection. Destination columns near the silhouette
  // cover more source pixels, keeping the centre less compressed.
  const angle = (Math.abs(amount) * Math.PI) / 300;
  const sourceX = (x) =>
    w * 0.5 * (1 + Math.asin(((2 * x) / w - 1) * Math.sin(angle)) / angle);
  for (let x = 0; x < w; x++) {
    const u = (2 * x + 1) / w - 1,
      delta = (amount / 100) * u * u * h * 0.2;
    ctx.drawImage(
      im,
      sourceX(x),
      0,
      sourceX(x + 1) - sourceX(x),
      h,
      x,
      Math.max(0, delta),
      1,
      h - Math.abs(delta),
    );
  }
  return c;
}
export function strokesToCanvas(strokes, n) {
  const c = canvas(n, n),
    ctx = context(c);
  for (const s of strokes) drawStroke(ctx, s, n);
  return c;
}
export function drawStroke(ctx, s, n) {
  ctx.save();
  ctx.scale(n / 1000, n / 1000);
  ctx.globalCompositeOperation =
    s.tool === "eraser" ? "destination-out" : "source-over";
  ctx.globalAlpha = s.alpha / 100;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = s.color;
  let prev = s.points[0];
  ctx.beginPath();
  ctx.moveTo(prev.x, prev.y);
  for (let i = 0; i < s.points.length; i++) {
    const p = s.points[i],
      next = s.points[i + 1] || p,
      x = (p.x + next.x) / 2,
      y = (p.y + next.y) / 2;
    ctx.lineWidth = s.width * (s.tool === "brush" ? 1.7 : 1) * p.pressure;
    ctx.quadraticCurveTo(p.x, p.y, x + 0.001, y);
    if (s.pressure) {
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  }
  ctx.stroke();
  ctx.restore();
}
export async function raster(o, max = Infinity, ink = false) {
  if (o.strokes)
    return finish(strokesToCanvas(o.strokes, Math.min(max, 4096)), o);
  const vector = typeof o.src === "string" && o.src.endsWith(".svg");
  const resolution = Math.round(Math.min(max, 4096));
  const source = vector
    ? await fetch(o.src)
        .then((r) => r.text())
        .then(
          (s) =>
            new Blob(
              [
                s.replace(
                  "<svg ",
                  '<svg width="' +
                    resolution +
                    '" height="' +
                    resolution +
                    '" ',
                ),
              ],
              { type: "image/svg+xml" },
            ),
        )
    : o.src;
  const im = await decode(source);
  const out = cropImage(
    im,
    { w: im.naturalWidth, h: im.naturalHeight, ...o },
    max,
  );
  return ink ? finish(out, o) : out;
}
function finish(out, o) {
  if (o.mask || o.blend === "deep") {
    const ctx = context(out),
      data = ctx.getImageData(0, 0, out.width, out.height),
      d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.min(d[i], d[i + 1], d[i + 2]);
      if (o.mask) d[i + 3] *= Math.min(1, (255 - v) / 52);
      if (o.blend === "deep") {
        const grey = (d[i] + d[i + 1] + d[i + 2]) / 3;
        d[i] = d[i + 1] = d[i + 2] = Math.max(0, ((grey - 80) * 255) / 175);
      }
    }
    ctx.putImageData(data, 0, 0);
  }
  return bend(out, o.curve);
}
export const blend = (k) =>
  ({
    natural: "multiply",
    deep: "multiply",
    soft: "soft-light",
    colour: "source-over",
  })[k];
export function metrics(l, im, w, h) {
  const f = ((l.size / 100) * Math.min(w, h)) / Math.max(im.width, im.height);
  return {
    x: (w * l.x) / 100,
    y: (h * l.y) / 100,
    width: im.width * f,
    height: im.height * f,
  };
}
export async function compose(
  project,
  { transparent = false, max = Infinity } = {},
) {
  const { photo, layers } = project,
    g = geometry(photo);
  const c = transparent ? canvas(g.width, g.height) : await raster(photo, max);
  const ctx = context(c);
  ctx.imageSmoothingQuality = "high";
  for (const l of layers) {
    const im = await raster(
      l,
      Math.min(
        max,
        Math.max(1024, ((Math.min(c.width, c.height) * l.size) / 100) * 1.5),
      ),
      true,
    );
    const { x, y, width, height } = metrics(l, im, c.width, c.height);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((l.rotation * Math.PI) / 180);
    ctx.scale(l.flip ? -1 : 1, 1);
    if (!transparent) ctx.globalCompositeOperation = blend(l.blend);
    ctx.globalAlpha = l.opacity / 100;
    ctx.drawImage(im, -width / 2, -height / 2, width, height);
    ctx.restore();
  }
  return c;
}
export async function download(c, name) {
  const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
  if (!blob) throw Error("exportError");
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), {
    href: url,
    download: "auseklis-" + name + ".png",
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
