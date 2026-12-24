import React, { useMemo, useState, Suspense, lazy } from "react";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
} from "lucide-react";
import { layer, sample, sheet, compose } from "../TattooLab/render";
import { art } from "../data/content";
import { Slider } from "../TattooLab/Controls";
import { clamp, constrain, defaults, maxSize, limits } from "../data/placement";
const Board = lazy(() => import("../TattooLab/Board"));
export function Introduction({ t, design, choose, enter, link, leave }) {
  const [body, setBody] = useState("placement"),
    [changes, set] = useState({});
  const base = useMemo(() => layer(design), [design]);
  const project = useMemo(
    () =>
      sheet(sample(body), [
        {
          ...base,
          ...constrain({ ...defaults(design, body), ...changes }),
        },
      ]),
    [body, design, changes, base],
  );
  const l = project.layers[0],
    bounds = limits(l);
  function edit(id, d) {
    set(constrain({ ...defaults(design, body), ...changes, ...d }));
  }
  async function add() {
    const thumb = (await compose(project, { max: 600 })).toDataURL();
    leave(project, { thumb, body, layers: project.layers });
  }
  return (
    <section className="section intro dark" id="visualizer" tabIndex="-1">
      <div>
        <p className="eyebrow">01 / Auseklis Tattoo Lab</p>
        <h2>{t("formTitle")}</h2>
        <p>{t("intro")}</p>
        {["canvasStep", "artStep", "placeStep"].map((k, i) => (
          <div className="step" key={k}>
            <span>0{i + 1}</span>
            {t(k)}
          </div>
        ))}
        <div className="button-row">
          <a
            href="/tattoo-lab"
            className="primary"
            onClick={(e) => enter(e, project)}
          >
            {t("create")}
            <ArrowUpRight size={18} />
          </a>
          {link(
            "gallery",
            <>
              {t("explore")}
              <ArrowDown size={16} />
            </>,
            "explore",
          )}
        </div>
      </div>
      <div>
        <div className="tryout">
          <Suspense fallback={t("loading")}>
            <Board
              project={project}
              edit={edit}
              select={() => {}}
              label={t("board")}
            />
          </Suspense>
          <div className="sample-bar">
            {[-1, 1].map((n, i) => (
              <React.Fragment key={n}>
                {i === 1 && (
                  <span aria-live="polite">
                    {t(design)}
                    <small>{t("photoLabel")}</small>
                  </span>
                )}
                <button
                  aria-label={t(i ? "next" : "prev")}
                  onClick={() =>
                    choose(
                      art[
                        (art.findIndex((a) => a.id === design) +
                          n +
                          art.length) %
                          art.length
                      ].id,
                    )
                  }
                >
                  {i ? <ArrowRight /> : <ArrowLeft />}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="mini-tools">
          {["placement", "wrist"].map((b) => (
            <button
              key={b}
              aria-pressed={body === b}
              onClick={() => {
                setBody(b);
                set({});
              }}
            >
              {t(b)}
            </button>
          ))}
          <button
            aria-label={t("shrink")}
            onClick={() => edit(null, { size: clamp(l.size - 3, 3, 160) })}
          >
            <Minus size={17} />
          </button>
          <button
            aria-label={t("zoom")}
            onClick={() => edit(null, { size: clamp(l.size + 3, 3, 160) })}
          >
            <Plus size={17} />
          </button>
          <button
            aria-label={t("rotation")}
            onClick={() =>
              edit(null, {
                rotation: l.rotation >= 180 ? -165 : l.rotation + 15,
              })
            }
          >
            <RotateCw size={17} />
          </button>
          <button aria-label={t("reset")} onClick={() => set({})}>
            <RotateCcw size={17} />
          </button>
          <button onClick={add}>{t("add")} ↗</button>
        </div>
        <details className="precision">
          <summary>{t("adjust")}</summary>
          {[
            ["size", "size", 8, maxSize(l)],
            ["rotation", "rotation", -180, 180],
            ["x", "horizontal", bounds.left, bounds.right],
            ["y", "vertical", 18, 81],
            ["opacity", "opacity", 30, 100],
          ].map(([key, title, min, max]) => (
            <Slider
              key={key}
              title={t(title)}
              value={l[key]}
              min={min}
              max={max}
              unit={key === "rotation" ? "°" : "%"}
              set={(v) => edit(null, { [key]: v })}
            />
          ))}
        </details>
      </div>
    </section>
  );
}
