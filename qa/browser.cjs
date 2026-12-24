// Run from the project root against Vite preview. Playwright and axe-core are QA-only.
const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const url = process.env.QA_URL || "http://127.0.0.1:4187/";
const path = "qa/premium/after/";
const locales = ["lv", "en", "ru"];
const widths = [1440, 390, 320, 360, 375, 414, 480, 768, 820, 1024, 1280, 1920];
const report = {
  url,
  matrix: [],
  errors: [],
  accessibility: [],
  actions: [],
  performance: [],
};
async function open(b, width, opts = {}) {
  const height =
    width === 320 ? 720 : width < 600 ? 844 : width === 1024 ? 768 : 900;
  const p = await b.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
    ...opts,
  });
  p.setDefaultTimeout(4500);
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) report.errors.push(m.text());
  });
  p.on("pageerror", (e) => report.errors.push(e.message));
  p.on("requestfailed", (r) => report.errors.push([r.url(), r.failure()]));
  p.on("response", (r) => {
    if (r.status() >= 400) report.errors.push(r.url());
  });
  p.on("request", (r) => {
    if (
      !["GET", "HEAD"].includes(r.method()) ||
      (!r.url().startsWith(url.replace("http", "ws")) &&
        !r.url().startsWith(url) &&
        !r.url().startsWith("blob:") &&
        !r.url().startsWith("data:"))
    )
      report.errors.push(r.method() + " " + r.url());
  });
  await p.goto(url);
  await p.waitForSelector("h1");
  return p;
}
async function scan(p, label) {
  if (!(await p.evaluate(() => !!window.axe)))
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const data = await p.evaluate(async () => {
    const r = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return {
      passes: r.passes.length,
      incomplete: r.incomplete.map((x) => x.id),
      violations: r.violations.map((x) => [
        x.id,
        x.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
    };
  });
  report.accessibility.push({ label, ...data });
}
async function matrix(b) {
  for (const lang of locales) {
    const labels = require("../src/localization/" + lang + ".json");
    assert.deepEqual(
      Object.keys(labels).sort(),
      Object.keys(require("../src/localization/lv.json")).sort(),
    );
    for (const width of widths) {
      const p = await open(b, width, {
        hasTouch: width < 941,
        isMobile: width < 600,
      });
      const get = (s) => p.locator(s);
      assert.equal(await get("html").getAttribute("lang"), "lv");
      await get(".language select").selectOption(lang);
      await p.evaluate(() => document.fonts.ready);
      await p.reload();
      await p.waitForSelector("h1");
      assert.equal(await get("html").getAttribute("lang"), lang);
      assert.equal(await p.title(), labels.meta);
      assert.ok(
        (await get("meta[name=description]").getAttribute("content")).includes(
          labels.heroCopy,
        ),
      );
      assert.equal(
        await get("meta[name=robots]").getAttribute("content"),
        "noindex,nofollow",
      );
      await p.evaluate(async () => {
        for (const i of document.images) i.loading = "eager";
        await Promise.all(Array.from(document.images, (i) => i.decode()));
      });
      const layout = await p.evaluate(() => {
        const issues = [],
          visible = (s) =>
            Array.from(document.querySelectorAll(s)).filter(
              (x) => x.getBoundingClientRect().width,
            );
        for (const x of visible(
          "h1,h2,h3,.nav a,button,.selected,.visit,select,input,textarea,.lede,.primary,.explore,.flash-bottom strong,.stage-caption,.studio-image figcaption",
        )) {
          const r = x.getBoundingClientRect();
          if (
            r.x < -0.5 ||
            r.right > innerWidth + 0.5 ||
            (x.scrollWidth > x.clientWidth + 1 &&
              x.clientWidth &&
              x.tagName !== "TEXTAREA")
          )
            issues.push([
              x.tagName,
              x.className,
              x.textContent.slice(0, 40),
              r.x,
              r.right,
              x.scrollWidth,
              x.clientWidth,
            ]);
        }
        const h = document.querySelector("h1"),
          a = document.querySelector(".opening .primary"),
          z = document.querySelector(".explore");
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          issues,
          heroLines: Math.round(
            h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight),
          ),
          buttonRows: Math.abs(a.offsetTop - z.offsetTop) > 12 ? 2 : 1,
          images: document.images.length,
        };
      });
      const mobile = width <= 940;
      if (mobile) {
        await get(".menu-toggle").tap();
        await get(".nav-links.open").waitFor();
        const rect = await get(".nav-links").boundingBox();
        assert.ok(rect.y + rect.height <= p.viewportSize().height + 1);
        await get('.nav-links a[href="#gallery"]').tap();
        assert.ok(!(await get(".nav-links").isVisible()));
      } else await get('.nav-links a[href="#gallery"]').click();
      await p.waitForSelector('.nav-links a[href="#gallery"][aria-current]', {
        state: "attached",
      });
      await get(".art-image").nth(2).click();
      const rect = await get("dialog").boundingBox();
      assert.ok(
        rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x + rect.width <= width + 1 &&
          rect.y + rect.height <= p.viewportSize().height + 1,
      );
      assert.ok(
        await get("dialog").evaluate((n) => n.scrollWidth <= n.clientWidth),
      );
      if ([1440, 390].includes(width) && lang === "lv")
        await scan(p, width + " modal");
      await p.keyboard.press("Escape");
      assert.equal(await get("dialog").count(), 0);
      if ([1440, 390].includes(width)) await scan(p, width + " " + lang);
      assert.equal(
        await p.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
        "auto",
      );
      report.matrix.push({ width, lang, ...layout });
      if (
        layout.issues.length ||
        layout.overflow ||
        layout.buttonRows !== 1 ||
        layout.heroLines !== 2
      )
        console.log(width, lang, layout);
      await p.close();
    }
  }
}
async function capture(b) {
  for (const width of [1440, 390]) {
    const p = await open(b, width, {
      hasTouch: width < 600,
      isMobile: width < 600,
    });
    const get = (s) => p.locator(s);
    await p.evaluate(async () => {
      for (const i of document.images) i.loading = "eager";
      await Promise.all(Array.from(document.images, (i) => i.decode()));
    });
    const shot = (name) =>
      p.screenshot({ path: path + width + "-" + name + ".png" });
    await shot("hero");
    for (const [selector, name] of [
      ["#gallery", "gallery"],
      ["#visualizer", "fit"],
      [".comparison", "comparison"],
      ["#studio", "styles"],
      ["#contact", "form"],
    ]) {
      const el = get(selector);
      await el.evaluate((n) => n.scrollIntoView({ block: "start" }));
      await p.waitForTimeout(100);
      await el.screenshot({
        path: path + width + "-" + name + ".png",
        animations: "disabled",
      });
    }
    await get(".art-image").nth(2).click();
    await shot("modal");
    await get("dialog .primary").click();
    await get(".mini-tools button[aria-pressed]").last().click();
    await p.waitForTimeout(300);
    await get(".tryout").screenshot({ path: path + width + "-wrist.png" });
    await get(".mini-tools button:last-child").click();
    await get("#name").fill("Demo");
    await get("#email").fill("demo@example.test");
    await get("#idea").fill("A / 03");
    await get("form .primary").click();
    await get(".summary").screenshot({ path: path + width + "-summary.png" });
    await p.close();
  }
}
async function main() {
  const b = await chromium.launch();
  report.chromium = b.version();
  try {
    if (process.argv[2] === "capture") await capture(b);
    else if (process.argv[2] === "actions") await actions(b);
    else await matrix(b);
  } finally {
    await b.close();
    fs.writeFileSync(
      "qa/premium/" + (process.argv[2] || "matrix") + ".json",
      JSON.stringify(report, null, 2) + "\n",
    );
  }
  console.log(
    report.matrix.length + " layouts",
    report.actions,
    report.errors,
    report.accessibility.filter((x) => x.violations.length),
  );
  assert.equal(report.errors.length, 0);
  assert.ok(
    report.matrix.every(
      (x) =>
        !x.issues.length &&
        !x.overflow &&
        x.heroLines === 2 &&
        x.buttonRows === 1,
    ),
  );
  assert.ok(report.accessibility.every((x) => !x.violations.length));
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
async function actions(b) {
  for (const width of [1440, 390]) {
    const p = await open(b, width, {
      hasTouch: width === 390,
      isMobile: width === 390,
      reducedMotion: "no-preference",
    });
    await p.evaluate(() => {
      window.cls = 0;
      window.lcp = 0;
      new PerformanceObserver((e) => {
        for (const r of e.getEntries())
          if (!r.hadRecentInput) window.cls += r.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((e) => {
        window.lcp = e.getEntries().at(-1).startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await p.waitForTimeout(1000);
    report.performance.push({
      width,
      ...(await p.evaluate(() => ({
        lcp: Math.round(window.lcp),
        cls: window.cls,
        bytes: performance
          .getEntriesByType("resource")
          .reduce((n, r) => n + r.transferSize, 0),
        resources: performance.getEntriesByType("resource").length,
      }))),
    });
    if (width === 1440) {
      const transform = () =>
        p.locator(".cover").evaluate((n) => getComputedStyle(n).transform);
      const before = await transform();
      await p.locator(".slides button").last().click();
      await p.waitForTimeout(430);
      assert.notEqual(before, await transform());
      await p.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await transform(), "none");
      report.actions.push("Slide transition and reduced motion");
    }
    await p.close();
  }
  for (const [width, lang] of [
    [1440, "lv"],
    [390, "en"],
    [320, "ru"],
  ]) {
    const mobile = width < 600;
    const p = await open(b, width, {
      isMobile: mobile,
      hasTouch: mobile,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const L = (s) => p.locator(s),
      key = (s) => p.keyboard.press(s);
    const active = (s) =>
      p.waitForFunction((s) => document.activeElement.matches(s), s);
    const labels = require("../src/localization/" + lang + ".json");
    const cdp = await p.context().newCDPSession(p);
    await key("Tab");
    await active(".brand");
    if (mobile) {
      await L(".menu-toggle").tap();
      await active(".nav-links a:first-child");
      await key("Escape");
      await active(".menu-toggle");
    }
    await L(".language select").selectOption(lang);
    await L(".opening .explore").click();
    await active("#gallery");
    for (const [k, count] of [
      [1, 3],
      [2, 2],
      [3, 1],
      [0, 6],
    ]) {
      await L(".filters button").nth(k).click();
      assert.equal(await L(".art-image").count(), count);
    }
    const card = L(".moth .art-image");
    await card.focus();
    await key("Enter");
    await active(".modal-close");
    await key("Shift+Tab");
    await active("dialog .primary");
    await key("Tab");
    await active(".modal-close");
    await key("Tab");
    await active(".zoom");
    await key("Enter");
    assert.equal(await L(".zoom").getAttribute("aria-pressed"), "true");
    await key("Escape");
    await active(".moth .art-image");
    await card.click();
    await p.mouse.click(2, 2);
    await active(".moth .art-image");
    await card.click();
    await L("dialog .primary").click();
    await active("#visualizer");
    await L(".precision summary").click();
    assert.ok(
      (await L(".compare-ink").getAttribute("src")).endsWith("moth.svg"),
    );
    const ranges = L(".precision input");
    for (let i = 0; i < 5; i++) {
      const r = ranges.nth(i),
        old = await r.inputValue();
      await r.focus();
      await key(i === 2 ? "ArrowLeft" : "ArrowRight");
      assert.notEqual(await r.inputValue(), old);
      assert.ok(await r.getAttribute("aria-label"));
    }
    await L(".mini-tools button:nth-child(6)").click();
    const values = () =>
      ranges.evaluateAll((nodes) => nodes.map((x) => +x.value));
    assert.deepEqual(await values(), [28, 0, 50, 46, 88]);
    for (let i = 0; i < 6; i++) {
      await L(".sample-bar button").last().click();
      const same = await p.evaluate(() => {
        const a = document.querySelector(".compare-paper img"),
          b = document.querySelector(".compare-ink"),
          c = document.querySelector(".sample-bar span");
        return (
          a.src === b.src &&
          c.textContent.length > 0 &&
          ["x", "y", "width", "height"].every(
            (n) =>
              Math.abs(
                a.getBoundingClientRect()[n] - b.getBoundingClientRect()[n],
              ) < 0.1,
          )
        );
      });
      assert.ok(same);
    }

    await p.evaluate(() => {
      window.captures = [];
      document.addEventListener("gotpointercapture", (e) =>
        window.captures.push(e.pointerType + ":" + e.target.className),
      );
    });
    async function drag(sel, x, y, x2, y2) {
      const el = L(sel);
      await el.evaluate((n) => n.scrollIntoView({ block: "center" }));
      const r = await el.boundingBox(),
        point = (x, y) => ({ x: r.x + r.width * x, y: r.y + r.height * y });
      const start = point(x, y),
        end = point(x2, y2);
      if (!mobile) {
        await p.mouse.move(start.x, start.y);
        await p.mouse.down();
        await p.mouse.move(end.x, end.y, { steps: 6 });
        await p.mouse.up();
      } else {
        const touch = (type, pt) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: pt ? [pt] : [],
          });
        await touch("touchStart", start);
        for (let i = 1; i <= 5; i++)
          await touch(
            "touchMove",
            point(x + ((x2 - x) * i) / 5, y + ((y2 - y) * i) / 5),
          );
        await touch("touchEnd");
      }
      await p.waitForTimeout(95);
    }
    await drag(".tryout", 0.5, 0.46, 0.95, 0.73);
    let v = await values();
    assert.ok(v[2] < 66 && Math.abs(v[3] - 73) <= 1, JSON.stringify(v));
    await L(".mini-tools button[aria-pressed]").last().click();
    assert.deepEqual(await values(), [25, 0, 50, 58, 88]);
    await L(".board[data-ready=wrist]").waitFor();
    await drag(".tryout", 0.5, 0.58, 0.45, 0.44);
    v = await values();
    assert.ok(Math.abs(v[3] - 44) <= 1 && v[2] < 51, JSON.stringify(v));
    await ranges.nth(1).press("ArrowRight");
    await ranges.last().press("ArrowLeft");
    await drag(".reveal-input", 0.5, 0.5, 0.81, 0.5);
    const reveal = L(".reveal-input");
    assert.ok(
      Math.abs(+(await reveal.inputValue()) - 81) <= 2,
      await reveal.inputValue(),
    );
    const captures = await p.evaluate(() => window.captures);
    const type = mobile ? "touch" : "mouse";
    for (const target of ["reveal-input"])
      assert.ok(
        captures.includes(type + ":" + target),
        JSON.stringify(captures),
      );
    for (const [k, val] of [
      ["Home", "0"],
      ["End", "100"],
      ["ArrowLeft", "99"],
    ]) {
      await reveal.press(k);
      assert.equal(await reveal.inputValue(), val);
    }
    await L(".mini-tools button:last-child").click();
    await L(".thumb img").waitFor();
    await active("#contact");
    assert.equal(await L("#body").inputValue(), "wrist");
    await L(".thumb img").evaluate((im) => im.decode());
    for (let i = 1; i < 3; i++) {
      await L(".styles h3 button").nth(i).click();
      await L(".studio-image img")
        .first()
        .evaluate((n) => n.decode());
    }
    await L(".styles button.text-button:visible").click();
    await active("#contact");
    assert.equal(await L("#style").inputValue(), "cover");
    const links = await L(".visit a").evaluateAll((nodes) =>
      nodes.map((x) => x.href),
    );
    assert.deepEqual(links, [
      "tel:+37120225072",
      "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent("Riharda Vāgnera iela 8, Rīga, LV-1050"),
      "https://instagram.com/studija.auseklis",
      "https://www.davanuserviss.lv/davana/tetovesanas-studijas-auseklis-davanu-karte/",
    ]);
    const req = [];
    p.on("request", (r) => req.push(r.url()));
    const submit = () => L("form .primary").click();
    await submit();
    await active("#name");
    assert.equal(await L("[aria-invalid=true]").count(), 3);
    await L("#name").fill("Demo");
    await L("#idea").fill("   ");
    await L("#email").fill("bad@@example.test");
    await submit();
    await active("#email");
    assert.equal(await L("[aria-invalid=true]").count(), 2);
    await L("#email").fill("demo@example.test");
    await L("#idea").fill("Test 123");
    await L("#color").selectOption("mono");
    await L("#approx").selectOption("medium");
    await submit();
    await active(".summary");
    const summary = await L(".summary pre").innerText();
    for (const x of ["moth", "wrist", "cover", "medium", "mono", "opacity"])
      assert.ok(summary.includes(labels[x]), x);
    assert.ok(summary.includes("1°") && summary.includes("87%"));
    await L(".summary button").click();
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      summary,
    );
    assert.deepEqual(req, []);
    const formRequests = [...req];
    assert.deepEqual(
      await p.evaluate(() => [
        Object.keys(localStorage),
        Object.keys(sessionStorage),
      ]),
      [["auseklis-lang"], []],
    );
    await L("#idea").fill("Changed");
    assert.equal(await L(".summary").count(), 0);
    await L(".selected button").click();
    assert.equal(await L(".thumb").count(), 0);
    await p.reload();
    await L("#name").waitFor();
    assert.equal(await L("#name").inputValue(), "");
    report.actions.push({
      width,
      lang,
      captures,
      links,
      formRequests,
      checks:
        "Tab, mobile Escape where applicable, filters, dialog focus loop/zoom/Escape/backdrop/return, selection, 5 ranges, reset, 6 matched layers, bounded drag, wrist, reveal, handoff, styles, links, validation, summary, clipboard, edit, remove, reload",
    });
    await p.close();
  }
}
