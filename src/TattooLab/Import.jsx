import React, { useEffect, useRef, useState } from "react";
import { RotateCw, Upload, Camera, Crop, Trash2 } from "lucide-react";
import { Dialog, Icon, Slider } from "./Controls";
import { sample, bodies, geometry, raster } from "./render";
import { read } from "./files";
import { asset } from "../data/content";

export function UploadButton({
  t,
  accept,
  camera = false,
  art = false,
  replace = false,
}) {
  const file = useRef(),
    [msg, status] = useState("");
  async function pick(e) {
    const f = e.target.files[0];
    if (!f) return;
    e.target.value = "";
    status("loading");
    try {
      const data = await read(f, art);
      status("");
      accept(data);
    } catch (err) {
      status(
        ["dimensions", "fileSize", "safeSVG"].includes(err.message)
          ? err.message
          : "badFile",
      );
    }
  }
  return (
    <div>
      <input
        hidden
        ref={file}
        type="file"
        accept={
          "image/png,image/jpeg,image/webp" + (art ? ",image/svg+xml" : "")
        }
        capture={camera ? "environment" : undefined}
        onChange={pick}
      />
      <button
        className={camera || replace ? "secondary" : "action"}
        disabled={msg === "loading"}
        onClick={() => file.current.click()}
      >
        {camera ? <Camera size={18} /> : <Upload size={18} />}
        {t(
          camera
            ? "camera"
            : replace
              ? "replace"
              : art
                ? "importArt"
                : "upload",
        )}
      </button>
      {msg && <p role="alert">{t(msg)}</p>}
    </div>
  );
}
export function Photo({ t, photo, setPhoto, crop }) {
  return (
    <>
      <p className="fine">{t("privacy")}</p>
      <div className="capture-row">
        <UploadButton t={t} accept={crop} />
        {("capture" in document.createElement("input") ||
          navigator.maxTouchPoints > 0) && (
          <UploadButton t={t} accept={crop} camera />
        )}
      </div>
      <p className="fine">JPEG · PNG · WebP · 20 MB</p>
      {photo && (
        <div className="row current">
          <span>{t(photo.name)}</span>
          <Icon title={t("crop")} icon={Crop} onClick={() => crop(photo)} />
          <Icon
            title={t("remove")}
            icon={Trash2}
            onClick={() => setPhoto(null)}
          />
        </div>
      )}
      <h3>{t("samples")}</h3>
      <div className="samples">
        {bodies.map((b) => (
          <button
            key={b}
            aria-pressed={photo?.name === b}
            onClick={() => setPhoto(sample(b))}
          >
            <img src={asset(b + "-thumb")} alt="" />
            {t(b)}
          </button>
        ))}
      </div>
      <p className="fine">{t("conceptPhoto")}</p>
    </>
  );
}
export function Cropper({ t, data, close, apply }) {
  const [o, set] = useState({ ...data, crop: data.crop || [0, 0, 0, 0] }),
    ref = useRef(),
    [error, fail] = useState(false);
  const g = geometry(o);
  useEffect(() => {
    let active = true;
    raster(o, 850, true)
      .then((im) => {
        if (active) ref.current.replaceChildren(im);
      })
      .catch(() => fail(true));
    return () => (active = false);
  }, [o]);
  return (
    <Dialog t={t} close={close} title={t("crop")}>
      <div className="crop-img" ref={ref} />
      <div className="row">
        {g.width} × {g.height} px
        <Icon
          title={t("rotation")}
          icon={RotateCw}
          onClick={() =>
            set({ ...o, turn: ((o.turn || 0) + 1) % 4, crop: [0, 0, 0, 0] })
          }
        />
      </div>
      <div className="crop-sliders">
        {["leftEdge", "topEdge", "rightEdge", "bottomEdge"].map((k, i) => (
          <Slider
            key={k}
            title={t(k)}
            value={o.crop[i]}
            max={95 - o.crop[(i + 2) % 4]}
            set={(v) =>
              set({ ...o, crop: o.crop.map((n, j) => (j === i ? v : n)) })
            }
          />
        ))}
      </div>
      {o.name === "artwork" && (
        <label>
          <input
            type="checkbox"
            checked={!!o.mask}
            onChange={(e) => set({ ...o, mask: e.target.checked })}
          />
          {t("mask")}
        </label>
      )}
      {error && <p role="alert">{t("badFile")}</p>}
      <button className="action" disabled={error} onClick={() => apply(o)}>
        {t("apply")}
      </button>
    </Dialog>
  );
}
