const fs = require("node:fs"),
  sharp = require("sharp"),
  fontkit = require("fontkit"),
  assert = require("node:assert/strict");
const files = [],
  evidence = [],
  folder = "public/assets/",
  old = require("../asset-management/asset-manifest.json");
const rights =
  "Private design demonstration. Artist and studio approval required before publication.";
function add(
  filename,
  source,
  resolution,
  format,
  status,
  section,
  optimization,
  license = rights,
) {
  files.push({
    filename,
    source,
    resolution,
    format,
    rights: license,
    status,
    section,
    optimization,
    bytes: fs.statSync(filename).size,
  });
}
async function inspect() {
  for (const file of fs
    .readdirSync("asset-management/masters")
    .filter((n) => n.endsWith(".png"))) {
    const name = file.split(".")[0],
      section = ["ritual", "tide", "peony"].includes(name)
        ? "Homepage slide"
        : ["etching", "atelier"].includes(name)
          ? "Studio style study"
          : "Lab sample · " + name,
      master = "asset-management/masters/" + file;
    for (const path of [
      master,
      ...["", "-sm", "-thumb"].map(
        (x) => folder + "atelier/" + name + x + ".webp",
      ),
    ]) {
      const m = await sharp(path).metadata();
      add(
        path,
        path === master
          ? "OpenAI ImageGen · Auseklis concept series · 18 December 2026"
          : master,
        [m.width, m.height],
        m.format.toUpperCase(),
        "Generated concept, no verified artist or client",
        section,
        path === master
          ? "Native master outside public root"
          : path.includes("thumb")
            ? "240px thumbnail, WebP 84"
            : path.includes("-sm")
              ? "760px responsive, WebP 88"
              : "Native dimensions, WebP 93",
      );
    }
  }
  for (const f of fs
    .readdirSync(folder + "flash-art")
    .filter((f) => f.endsWith(".svg"))) {
    const path = folder + "flash-art/" + f,
      original = old.find((o) => o.filename === path);
    const viewBox = fs.readFileSync(path, "utf8").match(/viewBox="([^"]+)"/)[1];
    add(
      path,
      original
        ? "Supplied project · " + original.source
        : "Original illustration · scripts/illustrate.mjs",
      "viewBox " + viewBox,
      "SVG",
      "Concept drawing",
      original ? "Gallery, preview and Lab" : "Lab catalogue",
      "Standalone scalable paths",
    );
  }
  for (const f of old.filter((o) => o.filename.includes("concepts/"))) {
    const used = /star.svg|grain.svg/.test(f.filename);
    add(
      f.filename,
      f.source,
      f.dimensions,
      f.format,
      "Supplied concept",
      used ? "Identity or paper texture" : "Retired · preserved legacy asset",
      "Supplied file",
      f.rights,
    );
  }
  const chars =
    "ĀČĒĢĪĶĻŅŠŪŽāčēģīķļņšūžЁё" +
    Array.from({ length: 64 }, (_, i) => String.fromCodePoint(1040 + i)).join(
      "",
    );
  for (const [family, style] of [
    ["cormorant-garamond", "500-normal"],
    ["cormorant-garamond", "500-italic"],
    ["manrope", "wght-normal"],
  ]) {
    const covered = new Set();
    for (const subset of ["latin", "latin-ext", "cyrillic"]) {
      const path =
        folder + "fonts/" + family + "-" + subset + "-" + style + ".woff2";
      fontkit.openSync(path).characterSet.forEach((c) => covered.add(c));
      add(
        path,
        family === "manrope"
          ? "@fontsource-variable/manrope 5.3.2"
          : "@fontsource/cormorant-garamond 5.3.1",
        "Scalable",
        "WOFF2",
        "Licensed font",
        family === "manrope" ? "Interface and copy" : "Display type",
        subset + " subset",
        "SIL Open Font License 1.1 · " +
          folder +
          "fonts/" +
          family +
          "-LICENSE.txt",
      );
    }
    const missing = [...chars].filter((c) => !covered.has(c.codePointAt(0)));
    evidence.push({ family, style, checked: chars, missing });
    assert.equal(missing.length, 0);
  }
  fs.writeFileSync(
    "ASSET_MANIFEST.json",
    JSON.stringify(files, null, 2) + "\n",
  );
  fs.writeFileSync(
    "qa/premium/fonts.json",
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log(files.length + " assets checked");
}
inspect().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
