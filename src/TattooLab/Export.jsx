import React, { useEffect, useState } from "react";
import { Dialog } from "./Controls";
import { compose, download, geometry, raster } from "./render";
import { details } from "../components/Consultation";
export function Export({ t, p, close, leave }) {
  const [thumb, set] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const selected = p.layers.find((a) => a.id === p.selected);
  const { width, height } = geometry(p.photo);
  useEffect(() => {
    let active = true;
    compose(p, { max: 900 })
      .then((c) => {
        if (active) set(c.toDataURL());
      })
      .catch(() => fail(true));
    return () => (active = false);
  }, [p]);
  async function save(transparent) {
    wait(true);
    fail(false);
    try {
      if (transparent === "original") {
        const { src, strokes } = selected;
        const im = await raster(
          { src, strokes },
          strokes || typeof src === "string" ? 3000 : Infinity,
        );
        await download(im, "original");
      } else
        await download(
          await compose(p, { transparent }),
          transparent ? "ink" : "preview",
        );
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog t={t} title={t("export")} close={close}>
      {thumb && (
        <img className="export-preview" src={thumb} alt={t("selected")} />
      )}
      <p>
        {t(p.photo.name)} · {width} × {height} px
      </p>
      <p className="fine">{details(p, t)}</p>
      {(busy || !thumb) && !error && <p role="status">{t("loading")}</p>}
      {error && <p role="alert">{t("exportError")}</p>}
      <button
        className="action"
        disabled={!thumb || busy}
        onClick={() => save(false)}
      >
        {t("png")}
      </button>
      <button
        className="secondary"
        disabled={!thumb || busy}
        onClick={() => save(true)}
      >
        {t("transparent")}
      </button>
      <button
        className="secondary"
        disabled={!thumb || busy}
        onClick={() => save("original")}
      >
        {t("originalLayer")} · {t(selected.name)}
      </button>
      <p className="fine">
        {t("notice")} {t("handoff")}
      </p>
      <button
        className="secondary"
        disabled={!thumb || busy}
        onClick={() =>
          leave(p, {
            thumb,
            body: p.photo.name,
            layers: p.layers.map(
              ({ name, x, y, size, opacity, rotation, blend }) => ({
                name,
                x,
                y,
                size,
                opacity,
                rotation,
                blend,
              }),
            ),
          })
        }
      >
        {t("add")} ↗
      </button>
    </Dialog>
  );
}
