import React from "react";
import {
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  FlipHorizontal2,
  Crop,
  RotateCcw,
} from "lucide-react";
import { Icon, Slider } from "./Controls";
import { UploadButton } from "./Import";
import { layer, uid } from "./render";
export default function Properties({
  t,
  p,
  select,
  l,
  edit,
  commit,
  show,
  add,
}) {
  const idx = p.layers.indexOf(l);
  function update(d, k) {
    edit(l.id, d, k);
  }
  function reorder(d) {
    const layers = p.layers.slice();
    layers.splice(idx, 1);
    layers.splice(idx + d, 0, l);
    commit({ ...p, layers });
  }
  function remove() {
    const layers = p.layers.filter((a) => a !== l);
    commit({ ...p, layers, selected: layers.at(-1)?.id });
  }
  return (
    <>
      <h3>
        {t("layers")} · {p.layers.length}
      </h3>
      {!l ? (
        <>
          <p>{t("empty")}</p>
          <button className="secondary" onClick={() => show("catalogue")}>
            {t("catalogue")} ↗
          </button>
        </>
      ) : (
        <>
          <div className="layer-list">
            {p.layers
              .map((a, i) => (
                <div key={a.id} className="row" data-active={a === l}>
                  <button aria-pressed={a === l} onClick={() => select(a.id)}>
                    <small>{String(i + 1).padStart(2, "0")}</small> {t(a.name)}
                  </button>
                  <Icon
                    title={t(a.locked ? "unlock" : "lock") + " · " + t(a.name)}
                    icon={a.locked ? Lock : Unlock}
                    onClick={() => edit(a.id, { locked: !a.locked })}
                  />
                </div>
              ))
              .reverse()}
          </div>
          <div className="row tools">
            <Icon
              title={t("raise")}
              disabled={l.locked || idx >= p.layers.length - 1}
              icon={ArrowUp}
              onClick={() => reorder(1)}
            />
            <Icon
              title={t("lower")}
              disabled={l.locked || !idx}
              icon={ArrowDown}
              onClick={() => reorder(-1)}
            />
            <Icon
              title={t("duplicate")}
              icon={Copy}
              onClick={() =>
                add({
                  ...l,
                  id: uid(),
                  locked: false,
                  x: l.x > 93 ? l.x - 5 : l.x + 5,
                })
              }
            />
            <Icon
              title={t("remove")}
              icon={Trash2}
              disabled={l.locked}
              onClick={remove}
            />
          </div>
          <h3>
            {t("adjust")} · {t(l.name)}
          </h3>
          {l.locked ? (
            <button
              className="secondary"
              onClick={() => update({ locked: false })}
            >
              {t("unlock")}
            </button>
          ) : (
            <>
              <label className="finish">
                {t("blend")}
                <select
                  value={l.blend}
                  onChange={(e) => update({ blend: e.target.value })}
                >
                  {["natural", "deep", "soft", "colour"].map((k) => (
                    <option key={k} value={k}>
                      {t(k)}
                    </option>
                  ))}
                </select>
              </label>
              {[
                ["size", "size", 3, 160],
                ["rotation", "rotation", -180, 180],
                ["opacity", "opacity"],
                ["curve", "curve", -100, 100],
                ["x", "horizontal"],
                ["y", "vertical"],
              ].map(([key, title, min, max]) => (
                <Slider
                  key={key}
                  title={t(title)}
                  min={min}
                  max={max}
                  value={l[key]}
                  unit={key === "rotation" ? "°" : "%"}
                  set={(v) => update({ [key]: v }, key)}
                />
              ))}
              <div className="row tools">
                <Icon
                  title={t("flip")}
                  icon={FlipHorizontal2}
                  aria-pressed={l.flip}
                  onClick={() => update({ flip: !l.flip })}
                />
                <Icon
                  title={t("reset")}
                  icon={RotateCcw}
                  onClick={() => {
                    const { id, name, src, ...defaults } = layer(l.name);
                    update(defaults);
                  }}
                />
                {l.name === "artwork" && (
                  <Icon
                    icon={Crop}
                    title={t("crop")}
                    onClick={() => show("replace", l)}
                  />
                )}
                {l.strokes && (
                  <button onClick={() => show("edit")}>{t("edit")}</button>
                )}
              </div>
              <UploadButton
                t={t}
                replace
                art
                accept={(o) => show("replace", o)}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
