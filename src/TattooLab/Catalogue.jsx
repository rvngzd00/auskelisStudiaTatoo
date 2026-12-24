import React, { useState } from "react";
import { Heart, Plus, Search } from "lucide-react";
import { drawing } from "../data/content";
import { layer } from "./render";
import { Icon, Dialog } from "./Controls";
const categories = {
  plants: "botanical fern lotus rose iris laurel thorn",
  wild: "moth swallow dragonfly whale fox crane",
  sky: "orbit luna eclipse saturn comet phases sun",
  ornament: "mandala lace compass knot pendant rosette",
  land: "wave peaks pine dunes cascade shell",
  symbol: "eye heart key blade flame anchor",
};
const black = "thorn fern swallow crane luna mandala pine flame",
  geo =
    "orbit fox sun mandala compass knot pendant rosette peaks phases cascade";
export const collection = Object.entries(categories).flatMap(
  ([category, ids]) =>
    ids.split(" ").map((id) => ({
      id,
      category,
      style: black.split(" ").includes(id)
        ? "black"
        : geo.split(" ").includes(id)
          ? "geo"
          : "line",
    })),
);
export function Catalogue({ t, add, favs, favorite }) {
  const [search, q] = useState(""),
    [category, cat] = useState("all"),
    [style, filter] = useState("all"),
    [only, toggle] = useState(false),
    [focus, inspect] = useState();
  const results = collection.filter(
    (a) =>
      (!only || favs.includes(a.id)) &&
      (category === "all" || category === a.category) &&
      (style === "all" || style === a.style) &&
      [a.id, a.category, a.style].some((k) =>
        t(k).toLowerCase().includes(search.toLowerCase().trim()),
      ),
  );
  const pick = (k, val, change, options) => (
    <select
      aria-label={t(k)}
      value={val}
      onChange={(e) => change(e.target.value)}
    >
      <option value="all">{t(k)}</option>
      {options.map((x) => (
        <option key={x} value={x}>
          {t(x)}
        </option>
      ))}
    </select>
  );
  function heart(id) {
    return (
      <Icon
        title={t("favorite") + " · " + t(id)}
        icon={Heart}
        aria-pressed={favs.includes(id)}
        onClick={() => favorite(id)}
      />
    );
  }
  return (
    <>
      <div className="row search">
        <Search size={17} />
        <input
          type="search"
          aria-label={t("search")}
          placeholder={t("search")}
          value={search}
          onChange={(e) => q(e.target.value)}
        />
        <Icon
          title={t("favorite")}
          icon={Heart}
          aria-pressed={only}
          onClick={() => toggle(!only)}
        />
      </div>
      <div className="row choices">
        {pick("category", category, cat, Object.keys(categories))}
        {pick("style", style, filter, ["line", "geo", "black"])}
      </div>
      <p className="fine">{t("artNote")}</p>
      <div className="library">
        {results.map((a) => (
          <div key={a.id}>
            <button
              className="inspect"
              onClick={() => inspect(a)}
              aria-label={t("inspect") + " · " + t(a.id)}
            >
              <img loading="lazy" src={drawing(a.id)} alt="" />
              {t(a.id)}
            </button>
            {heart(a.id)}
            <Icon
              icon={Plus}
              title={t("addLayer") + " · " + t(a.id)}
              onClick={() => add(layer(a.id))}
            />
          </div>
        ))}
      </div>
      {!results.length && <p role="status">{t("noResults")}</p>}
      {focus && (
        <Dialog t={t} close={() => inspect(null)} title={t(focus.id)}>
          <div className="inspect-big">
            <img src={drawing(focus.id)} alt={t(focus.id)} />
            {heart(focus.id)}
          </div>
          <p>
            {t(focus.category)} · {t(focus.style)} · SVG
          </p>
          <p className="fine">{t("artNote")}</p>
          <button
            className="action"
            onClick={() => {
              add(layer(focus.id));
              inspect(null);
            }}
          >
            {t("addLayer")} <Plus size={18} />
          </button>
          <h3>{t("related")}</h3>
          <div className="row related">
            {collection
              .filter((a) => a.category === focus.category && a.id !== focus.id)
              .slice(0, 4)
              .map((a) => (
                <button key={a.id} onClick={() => inspect(a)}>
                  <img src={drawing(a.id)} alt={t(a.id)} />
                </button>
              ))}
          </div>
        </Dialog>
      )}
    </>
  );
}
