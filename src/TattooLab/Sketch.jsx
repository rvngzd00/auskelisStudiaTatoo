import React, { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Redo2,
  PenTool,
  Brush,
  Eraser,
  Hand,
  Minus,
  Plus,
} from "lucide-react";
import { Dialog, Icon, Slider } from "./Controls";
import { drawStroke, strokesToCanvas } from "./render";
export function Sketch({ t, close, apply, initial = [] }) {
  const [past, history] = useState([initial]),
    [future, redo] = useState([]),
    [tool, choose] = useState("pen"),
    [width, size] = useState(9),
    [alpha, opacity] = useState(100),
    [color, ink] = useState("#191716"),
    [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(false),
    drag = useRef();
  const ref = useRef(),
    active = useRef(),
    base = useRef(),
    frame = useRef();
  const strokes = past.at(-1);
  useEffect(() => {
    base.current = strokesToCanvas(strokes, 1200);
    paint();
    return () => cancelAnimationFrame(frame.current);
  }, [strokes]);
  function update(next) {
    history([...past.slice(-59), next]);
    redo([]);
  }
  function paint() {
    const ctx = ref.current.getContext("2d");
    ctx.clearRect(0, 0, 1200, 1200);
    ctx.drawImage(base.current, 0, 0);
    if (active.current) drawStroke(ctx, active.current, 1200);
  }
  function move(e) {
    if (drag.current && e.isPrimary) {
      const d = drag.current;
      ref.current.parentElement.scrollTo(d.x - e.clientX, d.y - e.clientY);
      return;
    }
    if (!active.current || !e.isPrimary) return;
    const r = ref.current.getBoundingClientRect();
    active.current.points.push({
      x: ((e.clientX - r.left) * 1000) / r.width,
      y: ((e.clientY - r.top) * 1000) / r.height,
      pressure: e.pointerType === "pen" ? Math.max(0.15, e.pressure * 1.6) : 1,
    });
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
  }
  function end(e) {
    if (e.isPrimary) drag.current = null;
    if (!active.current || !e.isPrimary) return;
    update([...strokes, active.current]);
    active.current = null;
  }
  return (
    <Dialog t={t} close={close} title={t("draw")} wide>
      <div className="sketch">
        <div className="drawing-scroll">
          <canvas
            width="1200"
            height="1200"
            ref={ref}
            aria-label={t("drawing")}
            style={{ width: zoom * 100 + "%" }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              if (pan && zoom > 1) {
                const el = ref.current.parentElement;
                drag.current = {
                  x: el.scrollLeft + e.clientX,
                  y: el.scrollTop + e.clientY,
                };
                return;
              }
              active.current = {
                tool,
                width,
                alpha,
                color,
                pressure: e.pointerType === "pen",
                points: [],
              };
              move(e);
            }}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          />
        </div>
        <div>
          <div className="row tools">
            {Object.entries({ pen: PenTool, brush: Brush, eraser: Eraser }).map(
              ([k, I]) => (
                <Icon
                  key={k}
                  icon={I}
                  title={t(k)}
                  aria-pressed={tool === k && (!pan || zoom === 1)}
                  onClick={() => {
                    setPan(false);
                    choose(k);
                  }}
                />
              ),
            )}
            <input
              type="color"
              aria-label={t("color")}
              value={color}
              onChange={(e) => ink(e.target.value)}
            />
          </div>
          <div className="crop-sliders">
            <Slider
              title={t("width")}
              min={1}
              max={90}
              unit=""
              value={width}
              set={size}
            />
            <Slider title={t("opacity")} min={1} value={alpha} set={opacity} />
          </div>
          <div className="row">
            <Icon
              title={t("undo")}
              icon={Undo2}
              disabled={past.length < 2}
              onClick={() => {
                redo([...future, strokes]);
                history(past.slice(0, -1));
              }}
            />
            <Icon
              title={t("redo")}
              icon={Redo2}
              disabled={!future.length}
              onClick={() => {
                history([...past, future.at(-1)]);
                redo(future.slice(0, -1));
              }}
            />
            <button disabled={!strokes.length} onClick={() => update([])}>
              {t("clear")}
            </button>
          </div>
          <div className="row">
            <Icon
              title={t("shrink")}
              icon={Minus}
              disabled={zoom === 1}
              onClick={() => setZoom(zoom - 0.5)}
            />
            <Icon
              title={t("pan")}
              icon={Hand}
              disabled={zoom === 1}
              aria-pressed={zoom > 1 && pan}
              onClick={() => setPan(!pan)}
            />
            <button
              title={t("fit")}
              onClick={() => {
                setZoom(1);
                setPan(false);
              }}
            >
              {zoom * 100}%
            </button>
            <Icon
              title={t("zoom")}
              icon={Plus}
              disabled={zoom === 3}
              onClick={() => setZoom(zoom + 0.5)}
            />
          </div>
          <button
            className="action"
            disabled={!strokes.some((s) => s.tool !== "eraser")}
            onClick={() => apply(strokes)}
          >
            {t(initial.length ? "apply" : "addLayer")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
