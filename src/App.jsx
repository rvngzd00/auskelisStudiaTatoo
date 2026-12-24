import React from "react";
import lv from "./localization/lv.json";
import en from "./localization/en.json";
import ru from "./localization/ru.json";
import { Opening } from "./components/Opening";
import { Introduction } from "./components/Introduction";
const Lab = React.lazy(() => import("./TattooLab/Lab"));

import { Gallery, Comparison, Inspection } from "./components/Experiences.jsx";
import { Studio } from "./components/Studio.jsx";
import { Consultation, validate, details } from "./components/Consultation.jsx";

const langs = { lv, en, ru };
const initialForm = {
  name: "",
  email: "",
  style: "other",
  body: "placement",
  approx: "other",
  color: "other",
  idea: "",
};
const nav = ["home", "visualizer", "gallery", "studio", "contact"];
export default class App extends React.Component {
  constructor(props) {
    super(props);
    let lang = "lv";
    try {
      const stored = localStorage.getItem("auseklis-lang");
      if (Object.hasOwn(langs, stored)) lang = stored;
    } catch {}
    this.state = {
      lang,
      menu: false,
      filter: "all",
      modal: null,
      design: "moth",
      lab: location.pathname.replace(/\/$/, "") === "/tattoo-lab",
      reveal: 50,
      selected: null,
      form: { ...initialForm },
      summary: null,
      errors: {},
      copied: false,
      active: "home",
    };
  }
  t = (k) => langs[this.state.lang][k] || k;
  componentDidMount() {
    this.updateMeta();
    window.addEventListener("popstate", this.route);
    document.addEventListener("keydown", this.key);
    window.addEventListener("scroll", this.scroll, { passive: true });
    window.addEventListener("hashchange", this.scroll);
    window.addEventListener("resize", this.resize);
    const id = location.hash.slice(1);
    if (nav.includes(id))
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    this.scroll();
  }
  componentDidUpdate(prev, s) {
    if (s.lang !== this.state.lang || s.lab !== this.state.lab) {
      this.updateMeta();
      this.scroll();
    }
    if (!s.menu && this.state.menu)
      document.querySelector(".nav-links a")?.focus();
  }
  componentWillUnmount() {
    window.removeEventListener("popstate", this.route);
    document.removeEventListener("keydown", this.key);
    window.removeEventListener("scroll", this.scroll);
    window.removeEventListener("hashchange", this.scroll);
    window.removeEventListener("resize", this.resize);
  }
  updateMeta() {
    document.documentElement.lang = this.state.lang;
    document.title = (this.state.lab ? "Tattoo Lab · " : "") + this.t("meta");
    document
      .querySelector("meta[name=description]")
      ?.setAttribute("content", this.t("heroCopy"));
    try {
      localStorage.setItem("auseklis-lang", this.state.lang);
    } catch {}
  }
  resize = () => {
    if (innerWidth > 940 && this.state.menu) this.setState({ menu: false });
    this.scroll();
  };
  key = (e) => {
    if (e.key === "Escape" && this.state.menu)
      this.setState({ menu: false }, () => this.toggle.focus());
  };
  scroll = () => {
    let active = "home";
    for (const id of nav) {
      if (document.getElementById(id)?.getBoundingClientRect().top <= 145)
        active = id;
    }
    const solid = scrollY > 45;
    if (active !== this.state.active || solid !== this.state.solid)
      this.setState({ active, solid });
  };
  go = (id) => {
    this.setState({ menu: false, modal: null, active: id }, () => {
      const node = document.getElementById(id);
      if (location.hash !== "#" + id) location.hash = id;
      node.focus({ preventScroll: true });
      node.scrollIntoView();
    });
  };

  route = () => {
    const lab = location.pathname.replace(/\/$/, "") === "/tattoo-lab";
    this.setState({ lab, menu: false, modal: null }, () => {
      if (lab) window.scrollTo({ top: 0, behavior: "instant" });
      else {
        const node = document.getElementById(location.hash.slice(1) || "home");
        node?.focus({ preventScroll: true });
        node?.scrollIntoView({ behavior: "instant" });
      }
    });
  };
  enter = (e, seed) => {
    e?.preventDefault();
    if (seed) this.seed = seed;
    history.pushState(null, "", "/tattoo-lab");
    this.route();
  };
  leave = (project, selected) => {
    if (this.state.lab || !this.draft) this.draft = project;
    this.seed = null;
    if (selected)
      this.setState((s) => ({
        selected,
        form: { ...s.form, body: selected.body },
        errors: {},
        summary: null,
        copied: false,
      }));
    history.pushState(null, "", selected ? "/#contact" : "/");
    this.route();
  };
  choose = (design) => {
    this.setState({ design, modal: null });
    this.go("visualizer");
  };
  field = (k, val) =>
    this.setState((s) => {
      const errors = { ...s.errors };
      delete errors[k];
      return {
        form: { ...s.form, [k]: val },
        summary: null,
        errors,
        copied: false,
      };
    });
  submit = (e) => {
    e.preventDefault();
    const f = this.state.form,
      errors = validate(f, e.currentTarget.elements.email.validity.valid),
      first = Object.keys(errors)[0];
    if (first) {
      this.setState({ errors, summary: null }, () =>
        document.getElementById(first).focus(),
      );
      return;
    }
    this.setState(
      {
        errors: {},
        summary: { ...f, selected: this.state.selected },
        copied: false,
      },
      () => {
        const el = document.querySelector(".summary");
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "center" });
      },
    );
  };
  summary() {
    const t = this.t,
      s = this.state.summary;
    if (!s) return "";
    const motif = s.selected ? details(s.selected, t) : t("none");
    return [
      t("name") + ": " + s.name.trim(),
      t("email") + ": " + s.email.trim(),
      ...["style", "body", "approx", "color"].map((k) => t(k) + ": " + t(s[k])),
      t("selected") + ": " + motif,
      t("idea") + ": " + s.idea.trim(),
    ].join("\n");
  }
  copy = async () => {
    try {
      await navigator.clipboard.writeText(this.summary());
      this.setState({ copied: true });
    } catch {
      const sel = window.getSelection();
      sel.selectAllChildren(document.querySelector(".summary pre"));
      this.setState({ copied: "manual" });
    }
  };
  render() {
    const t = this.t,
      s = this.state;
    const link = (id, label, cls = "") => (
      <a
        href={"#" + id}
        className={cls}
        key={id}
        aria-current={s.active === id ? "location" : undefined}
        onClick={(e) => {
          e.preventDefault();
          this.go(id);
        }}
      >
        {label}
      </a>
    );

    if (s.lab)
      return (
        <React.Suspense fallback={<p role="status">{t("loading")}</p>}>
          <Lab
            t={t}
            lang={s.lang}
            change={(lang) => this.setState({ lang })}
            initial={this.draft}
            seed={this.seed}
            remember={(draft) => {
              this.draft = draft;
              this.seed = null;
            }}
            leave={this.leave}
            forget={() => this.setState({ selected: null, summary: null })}
          />
        </React.Suspense>
      );
    return (
      <div className="site-shell">
        <main>
          <Opening app={this} link={link} />
          <Introduction
            t={t}
            design={s.design}
            choose={(design) => this.setState({ design })}
            enter={this.enter}
            link={link}
            leave={this.leave}
          />
          <Gallery
            t={t}
            filter={s.filter}
            setFilter={(filter) => this.setState({ filter })}
            inspect={(modal, el) => {
              this.previousFocus = el;
              this.setState({ modal });
            }}
            choose={this.choose}
          />
          <Comparison
            t={t}
            value={s.reveal}
            design={s.design}
            set={(reveal) => this.setState({ reveal })}
          />
          <Studio
            t={t}
            onStyle={(k) => {
              this.field("style", k);
              this.go("contact");
            }}
          />
          <Consultation
            t={t}
            state={s}
            field={this.field}
            remove={() => this.setState({ selected: null, summary: null })}
            submit={this.submit}
            summary={this.summary()}
            copy={this.copy}
          />
        </main>
        <footer>
          <div className="footer-brand">Auseklis Studija</div>
          <strong className="site-signature">CRAFTED BY RVNGZD®</strong>
          <a href="#home" aria-label={t("home")}>
            ↑
          </a>
        </footer>
        {s.modal && (
          <Inspection
            id={s.modal}
            t={t}
            choose={this.choose}
            close={() =>
              this.setState({ modal: null }, () =>
                this.previousFocus?.focus({ preventScroll: true }),
              )
            }
          />
        )}
      </div>
    );
  }
}
