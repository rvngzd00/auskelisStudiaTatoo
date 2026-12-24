const { webkit, firefox, chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const result = [];
  for (const engine of process.env.QA_FIREFOX
    ? [chromium, webkit, firefox]
    : [chromium, webkit]) {
    const b = await engine.launch();
    try {
      const errors = [];
      for (const width of [390, 1440]) {
        const mobile = width === 390;
        const p = await b.newPage({
          viewport: { width, height: 844 },
          hasTouch: mobile,
          reducedMotion: "reduce",
        });
        p.on("console", (m) => {
          if (["warning", "error"].includes(m.type())) errors.push(m.text());
        });
        p.on("pageerror", (m) => errors.push(m.message));
        p.setDefaultTimeout(3500);
        const target =
          engine === chromium
            ? "http://127.0.0.1:5175/"
            : "http://127.0.0.1:4187/";
        await p.goto(target);
        const L = (x) => p.locator(x);
        await L("h1").waitFor();
        for (const lang of ["en", "lv", "ru"]) {
          await L(".language select").selectOption(lang);
          assert.equal(await L("html").getAttribute("lang"), lang);
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            width,
          );
        }
        if (mobile) await L(".menu-toggle").tap();
        await L('.nav-links a[href="#gallery"]').click();
        await L(".art-image").first().click();
        await p.keyboard.press("Escape");
        await L(".art-image").last().click();
        await L("dialog .primary").click();
        await L(".mini-tools button[aria-pressed]").last().click();
        await L(".mini-tools button:last-child").click();
        await L(".thumb img").waitFor();
        assert.equal(await L("#body").inputValue(), "wrist");
        await L("form .primary").click();
        assert.equal(await L("[aria-invalid=true]").count(), 3);
        await L("#name").fill("Demo");
        await L("#email").fill("demo@example.test");
        await L("#idea").fill("Example");
        await L("form .primary").click();
        await L(".summary").waitFor();
        result.push({
          name: engine.name(),
          version: b.version(),
          target,
          width,
          errors: [...errors],
          checks:
            "locale switches, width, navigation, modal, selection, wrist handoff, invalid and valid form",
        });
        await p.close();
      }
    } finally {
      await b.close();
      fs.writeFileSync(
        "qa/premium/engines.json",
        JSON.stringify(result, null, 2) + "\n",
      );
    }
  }
  console.log(result);
  assert.ok(result.every((x) => !x.errors.length));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
