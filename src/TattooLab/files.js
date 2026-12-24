import { inspectHeader, validateDimensions } from "./dimensions";
import { decode, canvas } from "./render";
const fail = (k) => {
  throw new Error(k);
};
async function svg(file) {
  if (file.size > 500000) fail("safeSVG");
  const text = await file.text();
  if (/<!|<\?(?!xml )/i.test(text)) fail("safeSVG");
  const root = new DOMParser().parseFromString(
    text,
    "image/svg+xml",
  ).documentElement;
  if (
    root.tagName !== "svg" ||
    root.namespaceURI !== "http://www.w3.org/2000/svg"
  )
    fail("safeSVG");
  const tags = "svg g path circle ellipse rect polygon polyline line".split(
    " ",
  );
  const attrs =
    "xmlns viewBox width height x y x1 y1 x2 y2 r rx ry cx cy d points stroke fill stroke-width stroke-linecap stroke-linejoin fill-rule opacity transform color stroke-opacity fill-opacity".split(
      " ",
    );
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (!tags.includes(el.tagName) || el.namespaceURI !== root.namespaceURI)
      fail("safeSVG");
    for (const a of el.attributes)
      if (!attrs.includes(a.name) || /url|[\\@&]/i.test(a.value))
        fail("safeSVG");
  }
  const vb = root.viewBox.baseVal;
  const w = vb.width || parseFloat(root.getAttribute("width")),
    h = vb.height || parseFloat(root.getAttribute("height"));
  if (!(w > 0 && h > 0 && w / h < 64 && h / w < 64)) fail("safeSVG");
  if (!vb.width) root.setAttribute("viewBox", "0 0 " + w + " " + h);
  const c = canvas((2400 * w) / Math.max(w, h), (2400 * h) / Math.max(w, h));
  root.setAttribute("width", c.width);
  root.setAttribute("height", c.height);
  const im = await decode(
    new Blob([new XMLSerializer().serializeToString(root)], {
      type: "image/svg+xml",
    }),
  );
  c.getContext("2d").drawImage(im, 0, 0);
  return new Promise((resolve) => c.toBlob(resolve));
}
export async function read(file, art) {
  if (!file.size || file.size > 20000000) fail("fileSize");
  if (art && file.type === "image/svg+xml") file = await svg(file);
  if (!["image/png", "image/webp", "image/jpeg"].includes(file.type))
    fail("badFile");
  await inspectHeader(file);
  const im = await decode(file),
    w = im.naturalWidth,
    h = im.naturalHeight;
  validateDimensions(w, h);
  return { w, h, src: file, name: art ? "artwork" : "custom" };
}
export function storage(action, project) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("auseklis-lab", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("projects");
    req.onerror = req.onblocked = () => reject();
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction(
          "projects",
          action === "restore" ? "readonly" : "readwrite",
        ),
        store = tx.objectStore("projects");
      const result =
        action === "save"
          ? store.put(project, "draft")
          : action === "restore"
            ? store.get("draft")
            : store.delete("draft");
      tx.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      tx.onabort = () => {
        db.close();
        reject();
      };
    };
  });
}
