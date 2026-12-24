import React from "react";
import { business } from "../data/content.js";
import { Heading } from "./Experiences.jsx";
export const choices = {
  style: ["other", "line", "realism", "cover"],
  body: ["placement", "upper", "wrist", "shoulder", "leg", "back", "custom"],
  approx: ["other", "small", "medium", "large"],
  color: ["other", "mono", "colourful"],
};
export function validate(f, emailValid) {
  const errors = {};
  if (!f.name.trim()) errors.name = "nameError";
  if (
    !emailValid ||
    f.email.includes("..") ||
    /^[.]|[.]@/.test(f.email) ||
    !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(f.email.trim())
  )
    errors.email = "emailError";
  if (!f.idea.trim()) errors.idea = "ideaError";
  for (const [key, options] of Object.entries(choices))
    if (!options.includes(f[key])) errors[key] = "other";
  return errors;
}
export function details(v, t) {
  return v.layers
    .map(
      (l) =>
        t(l.name) +
        " · " +
        t("size") +
        " " +
        Math.round(l.size) +
        "% · " +
        Math.round(l.rotation) +
        "° · X " +
        Math.round(l.x) +
        "% · Y " +
        Math.round(l.y) +
        "% · " +
        t("opacity") +
        " " +
        l.opacity +
        "% · " +
        t(l.blend),
    )
    .join(" / ");
}
export function Consultation({
  t,
  state,
  field,
  remove,
  submit,
  summary,
  copy,
}) {
  const { form, errors, selected, copied } = state;
  function control(key) {
    const props = {
      name: key,
      id: key,
      value: form[key],
      onChange: (e) => field(key, e.target.value),
      "aria-invalid": !!errors[key],
      "aria-describedby": errors[key] ? key + "-error" : undefined,
    };
    return (
      <div key={key} className="field">
        <label htmlFor={key}>{t(key)}</label>
        {choices[key] ? (
          <select {...props}>
            {choices[key].map((x) => (
              <option key={x} value={x}>
                {t(x)}
              </option>
            ))}
          </select>
        ) : key === "idea" ? (
          <textarea {...props} required rows="4" maxLength="2000" />
        ) : (
          <input
            {...props}
            type={key === "email" ? "email" : "text"}
            maxLength={key === "email" ? 254 : 100}
            required
          />
        )}
        {errors[key] && (
          <span className="error" id={key + "-error"}>
            {t(errors[key])}
          </span>
        )}
      </div>
    );
  }
  return (
    <section id="contact" className="paper section contact" tabIndex="-1">
      <Heading
        number="05"
        label={t("contact")}
        title={t("contactTitle")}
        copy={t("formCopy")}
      />
      <div className="contact-grid">
        <form onSubmit={submit} noValidate autoComplete="off">
          <div className="selected">
            {selected && (
              <div className="thumb">
                <img src={selected.thumb} alt={t("selected")} />
              </div>
            )}
            <div>
              <span>{t("selected")}</span>
              <strong>
                {selected
                  ? selected.layers.map((l) => t(l.name)).join(", ")
                  : t("none")}
              </strong>
              {selected && <small>{details(selected, t)}</small>}
            </div>
            {selected ? (
              <button type="button" className="text-button" onClick={remove}>
                {t("remove")}
              </button>
            ) : (
              <a className="text-button" href="#visualizer">
                {"Tattoo Lab"} ↑
              </a>
            )}
          </div>
          <div className="form-grid">
            {["name", "email", ...Object.keys(choices)].map(control)}
          </div>
          {control("idea")}
          {Object.keys(errors).length > 0 && (
            <p role="alert" className="error">
              {t("error")}
            </p>
          )}
          <button type="submit" className="primary">
            {t("submit")} ↓
          </button>
          {summary && (
            <div role="status" tabIndex="-1" className="summary">
              <strong>{t("success")}</strong>
              <pre>{summary}</pre>
              <button type="button" className="outline" onClick={copy}>
                {t(copied === true ? "copied" : "copy")}
              </button>
              {copied === "manual" && <p>{t("manual")}</p>}
            </div>
          )}
        </form>
        <aside className="visit">
          <p className="eyebrow">RĪGA / LV</p>
          <h3>{t("visit")}</h3>
          <address>{business.address}</address>
          <a
            href={"tel:" + business.tel}
            className="phone"
            aria-label={t("call") + " " + business.phone}
          >
            {business.phone}
          </a>
          <p>{t("hours")}</p>
          <div className="visit-links">
            <a
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(business.address)
              }
              target="_blank"
              rel="noreferrer"
            >
              {t("directions")} ↗
            </a>
            <a href={business.instagram} target="_blank" rel="noreferrer">
              @studija.auseklis ↗ <small>{t("unconfirmed")}</small>
            </a>
            <a href={business.gift} target="_blank" rel="noreferrer">
              {t("gift")} ↗
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
