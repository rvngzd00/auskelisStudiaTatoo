import React, { useEffect, useRef, useState } from "react";
import { art, asset, drawing } from "../data/content.js";
import { clamp } from "../data/placement.js";

export function Heading({ number, label, title, copy }) {
  return (
    <div className="section-head">
      <span className="index">
        {number} / {label}
      </span>
      <div>
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
    </div>
  );
}
export function Gallery({ t, filter, setFilter, inspect, choose }) {
  return (
    <section id="gallery" className="paper section" tabIndex="-1">
      <Heading
        number="02"
        label={t("gallery")}
        title={t("archiveTitle")}
        copy={t("archiveCopy")}
      />
      <div className="filters" role="group" aria-label={t("filter")}>
        {["all", "line", "geo", "black"].map((k) => (
          <button
            key={k}
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
          >
            {t(k)}
          </button>
        ))}
      </div>
      <div className="flash-grid">
        {art
          .filter((a) => filter === "all" || a.type === filter)
          .map((a) => (
            <article key={a.id} className={"flash " + a.id}>
              <button
                className="art-image"
                onClick={(e) => inspect(a.id, e.currentTarget)}
                aria-haspopup="dialog"
                aria-label={
                  "A / 0" +
                  (art.indexOf(a) + 1) +
                  " · " +
                  t("inspect") +
                  " · " +
                  t(a.id)
                }
              >
                <span className="folio">A / 0{art.indexOf(a) + 1}</span>
                <img loading="lazy" src={drawing(a.id)} alt="" />
                <span className="expand" aria-hidden="true">
                  ＋
                </span>
              </button>
              <div className="flash-bottom">
                <div>
                  <strong>{t(a.id)}</strong>
                  <small>{t(a.type)}</small>
                </div>
                <button
                  className="text-button"
                  onClick={() => choose(a.id)}
                  aria-label={t("try") + " · " + t(a.id)}
                >
                  {t("try")} ↗
                </button>
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}
export function Inspection({ t, id, close, choose }) {
  const ref = useRef(null);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
    };
  }, []);
  function focusPoint(e) {
    const b = e.currentTarget.getBoundingClientRect();
    setOrigin(
      ((e.clientX - b.left) / b.width) * 100 +
        "% " +
        ((e.clientY - b.top) / b.height) * 100 +
        "%",
    );
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="art-title"
      aria-describedby="art-info"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const buttons = ref.current.querySelectorAll("button"),
          first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey && e.target === first) {
          e.preventDefault();
          last.focus();
        }
        if (!e.shiftKey && e.target === last) {
          e.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="modal-panel">
        <button className="modal-close" aria-label={t("close")} onClick={close}>
          ×
        </button>
        <p className="index">
          A / 0{art.findIndex((a) => a.id === id) + 1} ·{" "}
          {t(art.find((a) => a.id === id).type)}
        </p>
        <button
          className="zoom"
          aria-label={t(zoom ? "shrink" : "zoom")}
          aria-pressed={zoom}
          onPointerMove={(e) => {
            if (zoom) focusPoint(e);
          }}
          onClick={(e) => {
            if (e.detail) focusPoint(e);
            else setOrigin("50% 50%");
            setZoom(!zoom);
          }}
        >
          <img
            src={drawing(id)}
            alt={t(id)}
            style={{ transformOrigin: origin }}
          />
          <span aria-hidden="true">{zoom ? "−" : "＋"}</span>
        </button>
        <h2 id="art-title">{t(id)}</h2>
        <p id="art-info">{t("artNote")}</p>
        <button className="primary" onClick={() => choose(id)}>
          {t("try")} ↗
        </button>
      </div>
    </dialog>
  );
}
export function Comparison({ t, value, set, design }) {
  const ink = drawing(design);
  function drag(e) {
    if (!e.isPrimary || (e.type === "pointerdown" && e.button !== 0)) return;
    if (e.type === "pointerdown") {
      e.preventDefault();
      e.currentTarget.focus({ preventScroll: true });
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    set(clamp(Math.round((100 * (e.clientX - r.left)) / r.width), 0, 100));
  }
  return (
    <section className="paper section comparison">
      <Heading
        number="03"
        label={t("reveal")}
        title={t("revealTitle")}
        copy={t("revealCopy")}
      />
      <div className="compare-stage">
        <div className="compare-paper">
          <img src={ink} loading="lazy" alt={t(design)} />
        </div>
        <div
          className="compare-skin"
          style={{ clipPath: "inset(0 0 0 " + value + "%)" }}
        >
          <img
            src={asset("placement")}
            srcSet={
              asset("placement-sm") + " 760w, " + asset("placement") + " 1086w"
            }
            sizes="90vw"
            alt={t("placement")}
            loading="lazy"
            className="compare-arm"
          />
          <img src={ink} loading="lazy" alt="" className="compare-ink" />
        </div>
        <span className="compare-label left">{t("paper")}</span>
        <span className="compare-label right">{t("skin")}</span>
        <div className="divider-line" style={{ left: value + "%" }} />
        <span
          className="handle"
          aria-hidden="true"
          style={{ left: "clamp(24px, " + value + "%, 100% - 24px)" }}
        >
          ↔
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={value}
          onChange={(e) => set(+e.target.value)}
          onPointerDown={drag}
          onPointerMove={drag}
          aria-label={t("reveal") + " · " + t(design)}
          aria-valuetext={
            t("paper") +
            " " +
            value +
            "%, " +
            t("skin") +
            " " +
            (100 - value) +
            "%"
          }
          className="reveal-input"
        />
      </div>
      <div className="compare-note">
        <span>{t("conceptPhoto")}</span>
        <output>{value}%</output>
      </div>
    </section>
  );
}
