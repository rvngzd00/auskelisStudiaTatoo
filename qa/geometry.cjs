const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const { constrain, defaults, regions, maxSize, limits } =
    await import("../src/data/placement.js");
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.goto("http://127.0.0.1:4187/");
    await p.waitForSelector(".art-image img");
    const radii = await p.evaluate(async () => {
      const results = {};
      for (const img of document.querySelectorAll(".art-image img")) {
        img.loading = "eager";
        await img.decode();
        const c = document.createElement("canvas");
        c.width = c.height = 512;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, 512, 512);
        const a = ctx.getImageData(0, 0, 512, 512).data;
        let max = 0;
        for (let i = 3; i < a.length; i += 4)
          if (a[i] > 30)
            max = Math.max(
              max,
              Math.hypot(((i >> 2) % 512) - 255.5, (i >> 11) - 255.5) / 512,
            );
        results[img.src.split("/").pop()] = max;
      }
      return results;
    });
    const radius = Math.max(...Object.values(radii));
    assert.equal(Object.keys(radii).length, 6);
    assert.ok(radius > 0.5 && radius < 0.54);
    let positions = 0;
    for (const [body, { edges }] of Object.entries(regions)) {
      const initial = defaults("moth", body);
      assert.deepEqual(constrain({ ...initial }), initial);
      for (let y = 18; y <= 81; y++) {
        const maximum = maxSize({ ...initial, y });
        for (let size = 8; size <= maximum; size++) {
          const { left, right } = limits({ body, y, size });
          assert.ok(right > left);
          for (const x of [left, right]) {
            for (let deg = 0; deg < 360; deg++) {
              const angle = (deg * Math.PI) / 180;
              const px = x + Math.cos(angle) * radius * size,
                py = y + Math.sin(angle) * radius * size * 0.75;
              const j = edges.findIndex((row) => row[0] >= py);
              const a = edges[j - 1],
                z = edges[j];
              const at = (n) =>
                a[n] + ((z[n] - a[n]) * (py - a[0])) / (z[0] - a[0]);
              assert.ok(
                px >= at(1) && px <= at(2),
                "Clipped " + [body, x, y, size, deg].join(","),
              );
            }
            positions++;
          }
        }
      }
    }
    const colors = [
      ["#f5f1ea", "#171715"],
      ["#e6d3b8", "#262320"],
      ["#5a5a51", "#f5f1ea"],
      ["#4f5247", "#e6dacf"],
      ["#9e2525", "#f5f1ea"],
      ["#f5f1ea", "#262320"],
      ["#171715", "#e6d3b8"],
    ];
    function luminance(hex) {
      const c = hex
        .slice(1)
        .match(/../g)
        .map((n) => parseInt(n, 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    }
    const ratios = colors.map(([a, c]) => {
      const x = luminance(a),
        y = luminance(c);
      const r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      assert.ok(r >= 4.5);
      return [a, c, +r.toFixed(2)];
    });
    const names = [];
    for (const lang of ["lv", "en", "ru"]) {
      await p.locator(".language select").selectOption(lang);
      const controls = await p.locator("button,a,input,select,textarea").all();
      for (const ctrl of controls) {
        if (await ctrl.isVisible()) {
          const snap = await ctrl.ariaSnapshot();
          assert.ok(snap.split("\n")[0].includes('"'), snap);
        }
      }
      names.push({
        lang,
        hero: await p.locator(".lead").ariaSnapshot(),
        fit: await p.locator(".precision").ariaSnapshot(),
      });
    }
    fs.writeFileSync(
      "qa/premium/geometry.json",
      JSON.stringify(
        { radii, positions, edgeSamples: positions * 360, ratios, names },
        null,
        2,
      ) + "\n",
    );
    console.log({ radii, positions, ratios });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
