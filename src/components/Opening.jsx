import React, { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  MapPin,
} from "lucide-react";
import { asset, business } from "../data/content";
export function Languages({ lang, change, t }) {
  return (
    <label className="language">
      {lang.toUpperCase()}
      <ChevronDown size={14} />
      <select
        aria-label={t("language")}
        value={lang}
        onChange={(e) => change(e.target.value)}
      >
        {Object.entries({ lv: "Latviešu", en: "English", ru: "Русский" }).map(
          ([v, n]) => (
            <option lang={v} key={v} value={v}>
              {n}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
export function Mark() {
  return (
    <span className="wordmark">
      <img src="/assets/concepts/star.svg" alt="" />
      <span>
        Auseklis<small>Studija</small>
      </span>
    </span>
  );
}
export function Opening({ app, link }) {
  const { t, state: s } = app,
    [slide, set] = useState(0),
    name = ["peony", "ritual", "tide"][slide];
  const lab = (text, cls) => (
    <a href="/tattoo-lab" className={cls} onClick={app.enter}>
      {text}
      <ArrowUpRight size={cls ? 19 : 15} />
    </a>
  );
  return (
    <>
      <header
        className={"nav" + (s.solid || s.menu ? " solid" : "")}
        onBlur={(e) => {
          if (s.menu && !e.currentTarget.contains(e.relatedTarget))
            app.setState({ menu: false });
        }}
      >
        {link("home", <Mark />, "brand")}
        <nav
          id="navigation"
          className={s.menu ? "nav-links open" : "nav-links"}
          aria-label={t("menu")}
        >
          {["home", "studio", "gallery"].map((k) => link(k, t(k)))}
          {lab("Tattoo Lab")}
          {link("contact", t("contacts"))}
        </nav>
        <div className="nav-tools">
          <Languages
            lang={s.lang}
            change={(lang) => app.setState({ lang, menu: false })}
            t={t}
          />
          {link(
            "contact",
            <>
              {t("contact")}
              <ArrowUpRight size={17} />
            </>,
            "outline nav-contact",
          )}
          <button
            className="menu-toggle"
            ref={(el) => (app.toggle = el)}
            aria-label={t(s.menu ? "close" : "menu")}
            aria-controls="navigation"
            aria-expanded={s.menu}
            onClick={() => app.setState({ menu: !s.menu })}
          >
            {s.menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <section id="home" tabIndex="-1" className="opening">
        <img
          key={name}
          className="cover"
          src={asset(name)}
          srcSet={asset(name + "-sm") + " 760w, " + asset(name) + " 1672w"}
          sizes="(max-width:730px) 140vh, 100vw"
          fetchpriority="high"
          alt={t(name + "Alt")}
        />
        <div className="lead">
          <p className="eyebrow">{t("kicker")}</p>
          <h1>
            {t("heroA")}
            <br />
            <em>{t("heroB")}</em>
          </h1>
          <p className="lede">{t("heroCopy")}</p>
          <div className="button-row">
            {lab(t("create"), "primary")}
            {link(
              "gallery",
              <>
                {t("explore")} <ArrowDown size={17} />
              </>,
              "explore",
            )}
          </div>
        </div>
        <div className="open-foot">
          {link(
            "contact",
            <>
              <MapPin size={17} />
              {business.address.split(", LV")[0]}
            </>,
            "pin",
          )}
          <span className="concept">{t("photoLabel")}</span>
          <div className="slides">
            <span aria-live="polite">0{slide + 1}</span>
            <i style={{ "--progress": ((slide + 1) * 100) / 3 + "%" }} />
            03
            <button aria-label={t("prev")} onClick={() => set((slide + 2) % 3)}>
              <ArrowLeft />
            </button>
            <button aria-label={t("next")} onClick={() => set((slide + 1) % 3)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
