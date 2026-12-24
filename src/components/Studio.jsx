import React, { useState } from "react";
import { asset, business, drawing } from "../data/content.js";

export function Studio({ t, onStyle }) {
  const [style, setStyle] = useState("line");
  const photo = style === "line" ? "etching" : "atelier";
  return (
    <section id="studio" className="studio section" tabIndex="-1">
      <div className="studio-copy">
        <span className="index">04 / {t("studio")}</span>
        <h2>{t("studioTitle")}</h2>
        <h3>{business.artist}</h3>
        <p>{t("studioCopy")}</p>
        <a
          href={business.gift}
          target="_blank"
          rel="noreferrer"
          className="source"
        >
          {t("source")} ↗
        </a>
      </div>
      <figure className={"studio-image " + style}>
        {style === "cover" ? (
          <div className="study">
            <img src={drawing("orbit")} alt="" />
            <img src={drawing("thorn")} alt="" />
          </div>
        ) : (
          <img
            src={asset(photo)}
            srcSet={asset(photo + "-sm") + " 760w, " + asset(photo) + " 1122w"}
            sizes="(max-width:730px) 90vw, 43vw"
            alt={t(style + "Alt")}
            loading="lazy"
          />
        )}
        <figcaption>
          {style === "cover" ? t("artNote") : t("conceptPhoto")}
        </figcaption>
      </figure>
      <div className="styles">
        {["line", "realism", "cover"].map((k) => (
          <div key={k}>
            <h3>
              <button
                aria-expanded={style === k}
                aria-controls={"style-" + k}
                onClick={() => setStyle(k)}
              >
                {t(k)}
                <span aria-hidden="true">{k === style ? "−" : "+"}</span>
              </button>
            </h3>
            <div id={"style-" + k} hidden={style !== k}>
              <p>{t(k + "Info")}</p>
              <button className="text-button" onClick={() => onStyle(k)}>
                {t("useStyle")} ↗
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="journey">
        <h3>{t("journey")}</h3>
        {["step1", "step2", "step3"].map((k, i) => (
          <div key={k}>
            <span>0{i + 1}</span>
            <div>
              <strong>{t(k)}</strong>
              <p>{t(k + "copy")}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
