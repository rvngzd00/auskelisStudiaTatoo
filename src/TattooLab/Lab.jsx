import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Images,
  PenLine,
  Upload,
  Layers,
  BookOpen,
  Folder,
  Download,
  Minus,
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Board from "./Board";
import { Languages } from "../components/Opening";
import { layer, sample, sheet, geometry } from "./render";
import { storage } from "./files";
import { Photo, UploadButton, Cropper } from "./Import";
import { Catalogue } from "./Catalogue";
import { Sketch } from "./Sketch";
import Properties from "./Properties";
import { Export } from "./Export";
import { Icon, Dialog } from "./Controls";
import "./lab.css";
const fresh = () => sheet(sample("placement"));
export default function Lab({
  t,
  lang,
  change,
  initial,
  seed,
  remember,
  leave,
  forget,
}) {
  const [p, set] = useState(() =>
    seed && initial?.photo
      ? sheet(initial.photo, [...initial.layers, ...seed.layers])
      : seed || initial || fresh(),
  );
  const [history, record] = useState([]),
    [future, queue] = useState([]),
    [zoom, setZoom] = useState(1),
    [tab, open] = useState(p.layers.length ? "catalogue" : "photo"),
    [collapsed, fold] = useState(false),
    [modal, dialog] = useState(null),
    [msg, notify] = useState(""),
    [favs, favorites] = useState([]);
  const l = p.layers.find((a) => a.id === p.selected),
    range = useRef({}),
    last = useRef("photo"),
    box = useRef();
  useEffect(() => {
    remember(p);
  }, [p]);
  useEffect(() => {
    if (box.current) box.current.scrollTop = 0;
  }, [tab]);
  useEffect(() => {
    if (!msg) return;
    const timeout = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(timeout);
  }, [msg]);
  function commit(next, key) {
    const now = performance.now();
    if (!key || key !== range.current.key || now - range.current.time > 550)
      record([...history.slice(-39), p]);
    range.current = { key, time: now };
    queue([]);
    set(next);
  }
  function replaceProject(next) {
    record([]);
    queue([]);
    set(next);
    setZoom(1);
    forget();
    range.current = {};
  }
  function undo() {
    if (history.length) {
      queue([...future, p]);
      set(history.at(-1));
      record(history.slice(0, -1));
      range.current = {};
    }
  }
  function redo() {
    if (future.length) {
      record([...history, p]);
      set(future.at(-1));
      queue(future.slice(0, -1));
      range.current = {};
    }
  }
  function select(id) {
    if (id !== p.selected) set({ ...p, selected: id });
  }
  function edit(id, d, key) {
    commit(
      { ...p, layers: p.layers.map((a) => (a.id === id ? { ...a, ...d } : a)) },
      key && id + key,
    );
  }
  function show(k, data) {
    if (["catalogue", "photo", "layers", "importArt"].includes(k)) {
      if (k !== "layers") last.current = k;
      open(k);
      fold(false);
    } else dialog({ k, data });
  }
  function close() {
    dialog(null);
  }
  function add(a) {
    commit(sheet(p.photo, [...p.layers, a]));
    close();
    if (!p.photo) show("photo");
    else if (matchMedia("(max-width: 930px)").matches) show("layers");
  }
  function setPhoto(photo) {
    if (!photo || (p.photo?.name === "custom" && photo.src !== p.photo.src))
      replaceProject({ ...p, photo });
    else commit({ ...p, photo });
    setZoom(1);
    close();
    show(photo ? "catalogue" : "photo");
  }
  function apply(o) {
    if (modal.k === "bodyCrop") setPhoto(o);
    else if (modal.k === "replace") {
      edit(l.id, { ...o, strokes: undefined });
      close();
    } else add({ ...layer(o.name), ...o });
  }
  async function projectAction(k) {
    try {
      const value = await storage(k, p);
      if (k === "restore") {
        if (!value) {
          notify("noDraft");
          return;
        }
        if (p.layers.length && !confirm(t("restoreConfirm"))) return;
        replaceProject(value);
        show(
          value.photo
            ? matchMedia("(max-width:930px)").matches
              ? "layers"
              : "catalogue"
            : "photo",
        );
      } else notify(k === "save" ? "saved" : "forgot");
      close();
    } catch {
      notify("saveError");
    }
  }
  function keys(e) {
    if (
      modal ||
      ["INPUT", "SELECT"].includes(e.target.tagName) ||
      !(e.ctrlKey || e.metaKey)
    )
      return;
    if (e.key.toLowerCase() === "z") {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
    }
  }
  const panel = tab === "layers" ? last.current : tab;
  const properties = (
    <Properties {...{ t, p, l, select, edit, commit, show, add }} />
  );
  const g = p.photo && geometry(p.photo);
  const closeTitle = t("home");
  return (
    <main className="lab" onKeyDown={keys}>
      <header className="lab-head">
        <button
          onClick={() => leave(p)}
          aria-label={closeTitle}
          title={closeTitle}
        >
          <ArrowLeft size={19} />
          <img src="/assets/concepts/star.svg" alt="" />
        </button>
        <h1>
          <span>Auseklis </span>Tattoo Lab
        </h1>
        <div className="history">
          <Icon
            title={t("undo")}
            icon={Undo2}
            disabled={!history.length}
            onClick={undo}
          />
          <Icon
            title={t("redo")}
            icon={Redo2}
            disabled={!future.length}
            onClick={redo}
          />
        </div>
        <small className="local-status">{t("localProject")}</small>
        <Languages {...{ lang, change, t }} />
        <button
          className="folder"
          title={t("project")}
          aria-label={t("project")}
          onClick={() => show("project")}
        >
          <Folder size={18} />
          <span>{t("project")}</span>
        </button>
        <button
          className="export-btn"
          disabled={!p.photo || !l}
          aria-label={t("export")}
          onClick={() => show("export")}
        >
          <span>{t("export")}</span>
          <Download size={18} />
        </button>
      </header>
      <nav className="rail" aria-label="Tattoo Lab">
        {Object.entries({
          photo: Images,
          catalogue: BookOpen,
          draw: PenLine,
          importArt: Upload,
          layers: Layers,
        }).map(([k, I]) => (
          <button
            key={k}
            data-tab={k}
            aria-pressed={tab === k && !collapsed}
            onClick={() =>
              k === tab && !collapsed && matchMedia("(max-width:930px)").matches
                ? fold(true)
                : show(k)
            }
          >
            <I size={21} />
            {t(k)}
          </button>
        ))}
      </nav>
      <aside
        ref={box}
        className={
          "pane" +
          (collapsed ? " collapsed" : "") +
          (tab === "layers" ? " displaying-layers" : "")
        }
      >
        <div className="pane-inner">
          <div className="row">
            <h2>
              <span className="desktop-label">{t(panel)}</span>
              <span className="mobile-label">{t(tab)}</span>
            </h2>
            <Icon
              title={t("close")}
              icon={ChevronDown}
              onClick={() => fold(true)}
            />
          </div>
          <div className="creation">
            {panel === "photo" && (
              <Photo
                t={t}
                photo={p.photo}
                setPhoto={setPhoto}
                crop={(o) => show("bodyCrop", o)}
              />
            )}
            {panel === "catalogue" && (
              <Catalogue
                t={t}
                add={add}
                favs={favs}
                favorite={(id) =>
                  favorites(
                    favs.includes(id)
                      ? favs.filter((x) => x !== id)
                      : [...favs, id],
                  )
                }
              />
            )}
            {panel === "importArt" && (
              <>
                <p className="fine">JPEG · PNG · WebP · SVG · 20 MB</p>
                <UploadButton t={t} accept={(o) => show("artCrop", o)} art />
                <p className="fine">
                  {t("safeSVG")} {t("privacy")}
                </p>
              </>
            )}
          </div>
          {tab === "layers" && (
            <div className="mobile-properties">{properties}</div>
          )}
        </div>
      </aside>
      <div className="workspace">
        <div className="stage-head">
          {p.photo && (
            <span>
              {t(p.photo.name)} · {g.width} × {g.height}
            </span>
          )}
          <div className="view">
            <Icon
              title={t("shrink")}
              icon={Minus}
              disabled={zoom <= 1}
              onClick={() => setZoom(Math.max(1, zoom - 0.25))}
            />
            <button
              title={t("fit")}
              aria-label={Math.round(zoom * 100) + "% · " + t("fit")}
              onClick={() => setZoom(1)}
            >
              {Math.round(zoom * 100)}%
            </button>
            <Icon
              title={t("zoom")}
              icon={Plus}
              disabled={zoom >= 4}
              onClick={() => setZoom(Math.min(4, zoom + 0.25))}
            />
          </div>
        </div>
        {p.photo ? (
          <Board
            project={p}
            {...{ edit, select, zoom, setZoom }}
            label={t("board") + " · " + (l ? t(l.name) : t("empty"))}
            error={notify}
          />
        ) : (
          <button className="blank" onClick={() => show("photo")}>
            {t("canvasStep")} <ChevronUp />
          </button>
        )}
        <p>
          {l && <span className="desktop-tip">{t("tip")} </span>}
          {t("notice")}
        </p>
      </div>
      <aside className="inspector">{properties}</aside>
      {modal?.k === "project" && (
        <Dialog t={t} close={close} title={t("project")}>
          <p>{t("saveInfo")}</p>
          {["save", "restore", "forget"].map((k) => (
            <button
              key={k}
              className={k === "save" ? "action" : "secondary"}
              onClick={() => projectAction(k)}
            >
              {t(k)}
            </button>
          ))}
          <button
            className="secondary"
            onClick={() => {
              if (confirm(t("resetConfirm"))) {
                replaceProject(fresh());
                show("photo");
                close();
              }
            }}
          >
            {t("resetProject")}
          </button>
          {msg && <p role="status">{t(msg)}</p>}
        </Dialog>
      )}
      {modal?.k === "export" && <Export {...{ t, p, close, leave }} />}
      {["bodyCrop", "artCrop", "replace"].includes(modal?.k) && (
        <Cropper {...{ t, close, apply }} data={modal.data} />
      )}
      {["draw", "edit"].includes(modal?.k) && (
        <Sketch
          {...{ t, close }}
          initial={modal.k === "edit" ? l.strokes : []}
          apply={(strokes) => {
            if (modal.k === "edit") edit(l.id, { strokes });
            else add({ ...layer("drawing", null), strokes });
            close();
          }}
        />
      )}
      {msg && !modal && (
        <div className="toast" role="status">
          {t(msg)}
        </div>
      )}
    </main>
  );
}
