const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict"),
  sharp = require("sharp");
const base = process.env.QA_URL || "http://127.0.0.1:4187/",
  dir = "qa/premium/",
  out = dir + "after/",
  report = { errors: [], matrix: [], journeys: [], axe: [] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(b, width) {
  const mobile = width <= 930;
  const p = await b.newPage({
    viewport: { width, height: width >= 1000 ? 900 : width <= 360 ? 720 : 844 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) report.errors.push(m.text());
  });
  p.on("request", (r) => {
    if (
      (!r.url().startsWith(base) && !r.url().match(/^(data|blob):/)) ||
      r.method() !== "GET"
    )
      report.errors.push(r.url().slice(0, 120));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) report.errors.push([r.status(), r.url()]);
  });
  await p.goto(base + "tattoo-lab");
  await p.locator(".board canvas").waitFor();
  return p;
}
async function scan(p, name) {
  if (!(await p.evaluate(() => !!window.axe)))
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const data = await p.evaluate(async () => {
    const r = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return r.violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => n.target),
    ]);
  });
  report.axe.push({ name, data });
}
async function journey(b, width) {
  const mobile = width < 931,
    p = await open(b, width),
    L = (s) => p.locator(s),
    click = (s) => L(s).first().click(),
    tab = (k) => click("[data-tab=" + k + "]"),
    shot = async (name) => {
      await sleep(250);
      await p.screenshot({ path: out + width + "-" + name + ".png" });
    };
  const btn = (k) => p.getByRole("button", { name: k, exact: true }).first(),
    sl = (k) => p.getByRole("slider", { name: k, exact: true }).first(),
    set = async (k, v) => {
      await sl(k).evaluate((el, val) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(el, val);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, v);
      assert.equal(+(await sl(k).inputValue()), v);
    };
  const cdp = await p.context().newCDPSession(p);
  async function drag(s, x, y, xx, yy) {
    let rect = await L(s).boundingBox(),
      at = (x, y) => ({
        x: rect.x + rect.width * x,
        y: rect.y + rect.height * y,
      }),
      a = at(x, y),
      z = at(xx, yy);
    if (mobile) {
      const touch = (type, ...touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", a);
      for (let i = 1; i <= 9; i++)
        await touch(
          "touchMove",
          at(x + ((xx - x) * i) / 9, y + ((yy - y) * i) / 9),
        );
      await touch("touchEnd");
    } else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      await p.mouse.move(z.x, z.y, { steps: 10 });
      await p.mouse.up();
    }
    await sleep(120);
  }
  await shot("lab");
  await L(".language select").selectOption("en");
  await scan(p, width + " photo");
  await btn("Shoulder").click();
  await tab("photo");
  const file = () => L(".creation input[type=file]").first();
  await file().setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad"),
  });
  await L("[role=alert]").waitFor();
  await file().setInputFiles("public/assets/atelier/upper.webp");
  await L(".crop-img canvas").waitFor();
  await btn("Rotation").click();
  await set("Left", 10);
  await shot("upload");
  await btn("Apply").click();
  await tab("photo");
  await btn("Remove").click();
  await L(".blank").waitFor();
  const body = "asset-management/masters/back.png";
  await file().setInputFiles(body);
  await btn("Apply").click();
  await tab("draw");
  const pad = ".sketch canvas";
  await set("Thickness", 24);
  await drag(pad, 0.2, 0.3, 0.75, 0.7);
  await btn("Brush").click();
  await drag(pad, 0.7, 0.25, 0.25, 0.72);
  await btn("Eraser").click();
  await drag(pad, 0.5, 0.3, 0.5, 0.65);
  await click("dialog button[title=Undo]");
  await click("dialog button[title=Redo]");
  await shot("drawing");
  await btn("Add design").click();
  await L(".layer-list:visible").waitFor();
  await click(".history .icon:first-child");
  await L(".layer-list:visible").waitFor({ state: "hidden" });
  await click(".history .icon:last-child");
  await tab("importArt");
  await file().setInputFiles({
    name: "reject.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    ),
  });
  await L("[role=alert]").waitFor();
  const ext = await sharp({
    create: { width: 720, height: 410, channels: 3, background: "white" },
  })
    .composite([
      {
        input: Buffer.from(
          '<svg width="720" height="410"><circle cx="360" cy="205" r="115" fill="#222"/></svg>',
        ),
      },
    ])
    .jpeg()
    .toBuffer();
  await file().setInputFiles({
    name: "art.jpg",
    mimeType: "image/jpeg",
    buffer: ext,
  });
  await L("dialog input[type=checkbox]").check();
  await set("Top", 6);
  await btn("Apply").click();
  await btn("Flip").click();
  await btn("Move down").click();
  await btn("Duplicate").click();
  await btn("Remove").click();
  await tab("catalogue");
  await L(".search input").fill("fox");
  assert.equal(await L(".inspect").count(), 1);
  await btn("Favourites · Fox").click();
  await L(".search input").fill("");
  await btn("Favourites").click();
  assert.equal(await L(".inspect").count(), 1);
  await btn("Favourites").click();
  await L(".choices select").first().selectOption("wild");
  await L(".choices select").last().selectOption("geo");
  assert.equal(await L(".inspect").count(), 1);
  await L(".choices select").last().selectOption("all");
  await shot("catalogue");
  await scan(p, width + " catalogue");
  await btn("Inspect · Fox").click();
  await L("dialog .action").click();
  await sleep(300);
  await drag(".board", 0.5, 0.46, 0.59, 0.56);
  assert.ok(
    +(await sl("Horizontal").inputValue()) > 53,
    "drag failed " + width + " " + (await sl("Horizontal").inputValue()),
  );
  await set("Size", 29);
  await set("Rotation", 24);
  await set("Ink opacity", 76);
  await set("Curvature", 42);
  await L(".finish:visible select").selectOption("deep");
  await set("Horizontal", 62);
  await set("Vertical", 61);
  await btn("Lock · Fox").click();
  await btn("Unlock · Fox").click();
  await btn("Project").click();
  await btn("Save on this device").click();
  await L(".toast").waitFor();
  await p.reload();
  await btn("Project").click();
  await btn("Restore saved project").click();
  await L(".layer-list:visible").waitFor();
  assert.equal(+(await sl("Horizontal").inputValue()), 62);
  await btn("Project").click();
  await btn("Delete saved copy").click();
  await L(".toast").waitFor();
  await L(".toast").waitFor({ state: "hidden", timeout: 6000 });
  await shot("placement");
  await scan(p, width + " layers");
  await click(".export-btn");
  await L(".export-preview").waitFor();
  await shot("export");
  async function png(s) {
    const event = p.waitForEvent("download");
    await btn(s).click();
    const file = await event;
    return sharp(await file.path())
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  }
  let composite = await png("Download PNG"),
    ink = await png("Transparent artwork · PNG"),
    original = await sharp(body).ensureAlpha().raw().toBuffer();
  assert.deepEqual([composite.info.width, composite.info.height], [1086, 1448]);
  let changed = 0,
    unexpected = 0,
    fox = 0;
  for (let i = 0; i < original.length; i += 4) {
    let diff = Math.abs(composite.data[i] - original[i]);
    if (diff > 3) {
      changed++;
      if (!ink.data[i + 3]) unexpected++;
      if ((i / 4) % 1086 > 720 && Math.floor(i / 4 / 1086) > 780) fox++;
    }
  }
  console.log({ changed, unexpected, fox });
  assert.ok(changed > 5000 && unexpected < 100 && fox > 100);
  const single = await png("Original selected layer · PNG · Fox");
  assert.equal(single.info.height, 3000);
  assert.equal(single.data[3], 0);
  await btn("Add to consultation ↗").click();
  await L(".thumb img").waitFor();
  assert.match(await L(".selected").innerText(), /Fox/);
  report.journeys.push({
    width,
    changed,
    unexpected,
    fox,
    dimensions: [1086, 1448],
  });
  await p.close();
}
async function matrix(b) {
  for (const width of [
    320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440, 1920,
  ]) {
    const p = await open(b, width);
    for (const lang of ["lv", "en", "ru"]) {
      await p.locator(".language select").selectOption(lang);
      await p.evaluate(() => document.fonts.ready);
      let issues = [];
      for (const k of ["photo", "catalogue", "layers"]) {
        if (k === "catalogue") await p.locator("[data-tab=catalogue]").click();
        if (k === "layers") {
          await p.locator(".library .icon:last-child").first().click();
          await p.locator(".layer-list:visible").waitFor();
        }
        issues.push(
          ...(await p.evaluate(() =>
            [
              ...document.querySelectorAll(
                "main, .pane, .inspector, button, .board, .rail, .lab-head",
              ),
            ]
              .filter(
                (el) =>
                  el.clientWidth &&
                  (el.scrollWidth > el.clientWidth + 1 ||
                    el.getBoundingClientRect().right > innerWidth + 1 ||
                    el.getBoundingClientRect().x < -1),
              )
              .map((el) => [
                el.className,
                el.textContent.slice(0, 18),
                el.scrollWidth - el.clientWidth,
              ]),
          )),
        );
      }
      report.matrix.push({ width, lang, issues });
      await p.locator("[data-tab=photo]").click();
    }
    await p.close();
  }
}
(async () => {
  const b = await chromium.launch();
  try {
    if (process.argv[2] === "matrix") await matrix(b);
    else for (let w of [1440, 390]) await journey(b, w);
  } finally {
    await b.close();
    fs.writeFileSync(
      dir + (process.argv[2] === "matrix" ? "lab-matrix" : "lab") + ".json",
      JSON.stringify(report, null, 2),
    );
  }
  assert.equal(report.errors.length, 0);
  assert.ok(report.matrix.every((x) => !x.issues.length));
  assert.ok(report.axe.every((x) => !x.data.length));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
