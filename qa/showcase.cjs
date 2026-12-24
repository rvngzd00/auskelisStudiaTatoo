const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
const url = process.env.QA_URL || "http://127.0.0.1:4187/";
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const width of [1440, 390]) {
        const mobile = width < 500;
        const p = await b.newPage({
          viewport: { width, height: mobile ? 844 : 900 },
          isMobile: mobile,
          hasTouch: mobile,
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(5000);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const L = (s) => p.locator(s),
          click = (s) => L(s).first().click(),
          shot = async (name) => {
            await p.waitForTimeout(300);
            if (engine === chromium)
              await p.screenshot({
                path: "qa/premium/after/" + width + "-" + name + ".png",
              });
          };
        await p.goto(url);
        await L(".language select").selectOption("ru");
        await p.evaluate(() => document.fonts.ready);
        await shot("ru");
        await L(".language select").selectOption("lv");
        await click(".opening .primary");
        await click(".samples button:nth-child(4)");
        await click(".choices");
        await L(".choices select").first().selectOption("ornament");
        await click(".library .icon:last-child");
        await L(".workspace .board[data-ready=shoulder]").waitFor();
        if (mobile) await click("[data-tab=layers]");
        await shot("editor");
        await click(".export-btn");
        await L(".export-preview").waitFor();
        await p.keyboard.press("Escape");
        await click(".lab-head button");
        await L(".opening").waitFor();
        await p.goBack();
        await L(".layer-list:visible, .library").first().waitFor();
        await click(".export-btn");
        await L(".export-preview").waitFor();
        assert.equal(errors.length, 0, errors.join(" "));
        console.log(
          engine.name(),
          width,
          "hero, shoulder, library, export, history OK",
        );
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
