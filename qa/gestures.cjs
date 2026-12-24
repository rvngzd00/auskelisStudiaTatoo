const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  sharp = require("sharp"),
  fs = require("fs");
(async () => {
  let b = await chromium.launch(),
    checks = [];
  try {
    for (const width of [1440, 390]) {
      const mobile = width === 390;
      const p = await b.newPage({
        viewport: { width, height: mobile ? 844 : 900 },
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(4000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const L = (s) => p.locator(s),
        click = (s) => L(s).first().click(),
        tab = (k) => click("[data-tab=" + k + "]"),
        range = (k) =>
          p
            .getByRole("slider", { name: k, exact: true })
            .first()
            .inputValue()
            .then(Number);
      await p.goto(process.env.QA_URL || "http://127.0.0.1:4187/");
      await L(".language select").selectOption("en");
      await click(".intro .primary");
      await L(".workspace .board[data-ready]").waitFor();
      if (mobile) await tab("layers");
      await p.waitForTimeout(300);
      const r = await L(".workspace .board").boundingBox(),
        w = Math.min(r.width, r.height * 0.75),
        h = w / 0.75,
        x = r.x + r.width / 2,
        y = r.y + r.height / 2 - h * 0.04;
      const cdp = await p.context().newCDPSession(p);
      const touch = (type, ...touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      async function gesture(ax, ay, bx, by) {
        if (mobile) {
          await touch("touchStart", { x: ax, y: ay });
          for (let i = 1; i <= 8; i++)
            await touch("touchMove", {
              x: ax + ((bx - ax) * i) / 8,
              y: ay + ((by - ay) * i) / 8,
            });
          await touch("touchEnd");
        } else {
          await p.mouse.move(ax, ay);
          await p.mouse.down();
          await p.mouse.move(bx, by, { steps: 10 });
          await p.mouse.up();
        }
        await p.waitForTimeout(180);
      }
      const corner = w * 0.14 + 3;
      await gesture(x + corner, y + corner, x + corner + 26, y + corner + 26);
      const size = await range("Size");
      assert.ok(size > 30, "resize " + size);
      await gesture(x, y - (w * size) / 200 - 33, x + w * 0.22, y - w * 0.15);
      const angle = await range("Rotation");
      assert.ok(angle > 10, "rotate " + angle);
      let zoom;
      if (mobile) {
        await touch(
          "touchStart",
          { x: x - 40, y: y + 100 },
          { x: x + 40, y: y + 100 },
        );
        for (let i = 1; i <= 6; i++)
          await touch(
            "touchMove",
            { x: x - 40 - 7 * i, y: y + 95 },
            { x: x + 40 + 7 * i, y: y + 95 },
          );
        await touch("touchEnd");
        await p.waitForTimeout(120);
        zoom = await L(".view button").nth(1).innerText();
        assert.ok(parseInt(zoom) > 125, "zoom " + zoom);
        await L(".view button").nth(1).click();
      }
      await tab("photo");
      const file = L(".creation input[type=file]").first();
      const invalid = async (buffer, msg) => {
        await file.setInputFiles({
          name: "invalid.png",
          mimeType: "image/png",
          buffer,
        });
        await p.getByText(msg, { exact: false }).first().waitFor();
      };
      await invalid(Buffer.alloc(20000001), "Choose a file up to");
      await invalid(
        await sharp({
          create: { width: 24, height: 30, channels: 3, background: "white" },
        })
          .png()
          .toBuffer(),
        "Each side",
      );
      const jpg = await sharp(
        await sharp("asset-management/masters/placement.png")
          .resize(900, 1200)
          .png()
          .toBuffer(),
      )
        .rotate(90)
        .withMetadata({ orientation: 8 })
        .jpeg()
        .toBuffer();
      await file.setInputFiles({
        name: "test.jpg",
        mimeType: "image/jpeg",
        buffer: jpg,
      });
      await L(".crop-img canvas").waitFor();
      const exif = await L("dialog").innerText();
      assert.match(exif, /900 × 1200 px/);
      await click("dialog .action");
      await tab("importArt");
      await file.setInputFiles("public/assets/flash-art/fox.svg");
      await L(".crop-img canvas").waitFor();
      await click("dialog .action");
      await p.waitForTimeout(200);
      assert.equal(await L(".layer-list:visible .row").count(), 2);
      if (!mobile) {
        await tab("photo");
        let buffer = await sharp({
          create: {
            width: 4032,
            height: 3024,
            channels: 3,
            background: "#d2ab92",
          },
        })
          .jpeg()
          .toBuffer();
        await file.setInputFiles({
          name: "sensor.jpg",
          mimeType: "image/jpeg",
          buffer,
        });
        await click("dialog .action");
        await click(".export-btn");
        await L(".export-preview").waitFor();
        const pending = p.waitForEvent("download");
        await click("dialog .action");
        const info = await sharp(await (await pending).path()).metadata();
        assert.deepEqual([info.width, info.height], [4032, 3024]);
      }
      checks.push({
        width,
        size,
        angle,
        zoom,
        exif: "900x1200",
        validSVG: true,
        fileValidation: true,
        largeExport: !mobile ? "4032x3024" : undefined,
        errors,
      });
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
    fs.writeFileSync(
      "qa/premium/gestures.json",
      JSON.stringify(checks, null, 2),
    );
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
