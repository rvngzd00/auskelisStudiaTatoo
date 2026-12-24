import React, { useEffect, useRef } from "react";
import Konva from "konva/lib/Core";
import { Image as Picture } from "konva/lib/shapes/Image";
import { Transformer } from "konva/lib/shapes/Transformer";
import { clamp } from "../data/placement";
import { geometry, raster, metrics, blend } from "./render";

function mount(el, latest) {
  const stage = new Konva.Stage({ container: el }),
    scene = new Konva.Layer();
  stage.add(scene);
  const base = new Picture({ listening: false }),
    tr = new Transformer({
      enabledAnchors: ["top-left", "top-right", "bottom-left", "bottom-right"],
      anchorSize: 14,
      anchorCornerRadius: 8,
      anchorFill: "#fff9f0",
      anchorStroke: "#54272b",
      borderStroke: "#fff9f0",
      borderDash: [5, 4],
      rotateAnchorOffset: 28,
      flipEnabled: false,
      keepRatio: true,
      padding: 3,
      ignoreStroke: true,
      centeredScaling: true,
    });
  scene.add(base, tr);
  const nodes = new Map(),
    cache = new Map();
  let revision = 0,
    dead = false,
    pan = { x: 0, y: 0 },
    gesture,
    scale = 1;
  function fit() {
    const { photo } = latest.current.project;
    if (!photo) return;
    const { width, height } = geometry(photo),
      w = el.clientWidth,
      h = el.clientHeight,
      k = Math.min(w / width, h / height);
    if (!k) return;
    stage.size({ width: w, height: h });
    base.size({ width: width * k, height: height * k });
    position(latest.current.zoom || 1);
    for (const [id, n] of nodes) {
      const l = latest.current.project.layers.find((a) => a.id === id);
      if (!l) continue;
      const m = metrics(l, n.image(), base.width(), base.height());
      n.setAttrs({
        ...m,
        offsetX: m.width / 2,
        offsetY: m.height / 2,
        scaleX: l.flip ? -1 : 1,
        scaleY: 1,
        rotation: l.rotation,
        opacity: l.opacity / 100,
        globalCompositeOperation: blend(l.blend),
        draggable: !l.locked,
        listening: !l.locked,
      });
    }
    const current = nodes.get(latest.current.project.selected);
    tr.nodes(current?.draggable() ? [current] : []);
    tr.moveToTop();
    tr.forceUpdate();
  }
  function position(z) {
    scale = z;
    const w = stage.width(),
      h = stage.height(),
      bw = base.width() * z,
      bh = base.height() * z;
    pan.x = clamp(pan.x, -Math.max(0, (bw - w) / 2), Math.max(0, (bw - w) / 2));
    pan.y = clamp(pan.y, -Math.max(0, (bh - h) / 2), Math.max(0, (bh - h) / 2));
    scene.position({ x: (w - bw) / 2 + pan.x, y: (h - bh) / 2 + pan.y });
    scene.scale({ x: z, y: z });
    scene.clip({ x: 0, y: 0, width: base.width(), height: base.height() });
    tr.anchorSize((matchMedia("(pointer:coarse)").matches ? 21 : 15) / z);
    tr.rotateAnchorOffset(30 / z);
  }
  function node(id) {
    let n = nodes.get(id);
    if (n) return n;
    n = new Picture();
    scene.add(n);
    nodes.set(id, n);
    n.on("mousedown touchstart", () => latest.current.select(id));
    n.on("dragend transformend", () => {
      if (gesture) return;
      const round = (v) => Math.round(v * 10) / 10;
      latest.current.edit(id, {
        x: clamp(round((100 * n.x()) / base.width()), 0, 100),
        y: clamp(round((100 * n.y()) / base.height()), 0, 100),
        size: clamp(
          round(
            (100 * Math.max(n.width(), n.height()) * Math.abs(n.scaleX())) /
              Math.min(base.width(), base.height()),
          ),
          3,
          160,
        ),
        rotation: round(n.rotation()),
      });
    });
    return n;
  }
  async function refresh() {
    const rev = ++revision,
      { photo, layers } = latest.current.project;
    if (!photo) return;
    const jobs = [photo, ...layers],
      ids = jobs.map((o) => o.id);
    for (const id of cache.keys()) if (!ids.includes(id)) cache.delete(id);
    try {
      const pics = await Promise.all(
        jobs.map((o, i) => {
          const old = cache.get(o.id);
          if (
            old &&
            ["src", "strokes", "crop", "turn", "mask", "curve", "blend"].every(
              (k) => old.data[k] === o[k],
            )
          )
            return old.task;
          const task = raster(o, i ? 900 : 1550, i > 0).catch((e) => {
            if (cache.get(o.id)?.task === task) cache.delete(o.id);
            throw e;
          });
          cache.set(o.id, { data: o, task });
          return task;
        }),
      );
      if (dead || rev !== revision) return;
      base.image(pics[0]);
      el.dataset.ready = photo.name;
      for (const [id, n] of nodes)
        if (!ids.includes(id)) {
          n.destroy();
          nodes.delete(id);
        }
      layers.forEach((l, i) =>
        node(l.id)
          .image(pics[i + 1])
          .moveToTop(),
      );
      fit();
    } catch {
      if (!dead) latest.current.error?.("badFile");
    }
  }
  const center = (touches) => ({
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
    d: Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY,
    ),
  });
  stage.on("touchstart mousedown", (e) => {
    const ts = e.evt.touches;
    if (ts?.length === 2) {
      gesture = { ...center(ts), pan: { ...pan }, scale };
      for (const n of nodes.values()) n.stopDrag();
      tr.stopTransform();
    } else if (e.target === stage && scale > 1)
      gesture = { ...stage.getPointerPosition(), pan: { ...pan } };
  });
  stage.on("touchmove mousemove", (e) => {
    if (!gesture) return;
    const ts = e.evt.touches,
      p = ts?.length === 2 ? center(ts) : stage.getPointerPosition();
    if (!p) return;
    pan = {
      x: gesture.pan.x + p.x - gesture.x,
      y: gesture.pan.y + p.y - gesture.y,
    };
    const z =
      p.d && gesture.d ? clamp((gesture.scale * p.d) / gesture.d, 1, 4) : scale;
    position(z);
    latest.current.setZoom?.(z);
  });
  stage.on("touchend touchcancel mouseup mouseleave", () => (gesture = null));
  const observer = new ResizeObserver(fit);
  observer.observe(el);
  return {
    refresh,
    dispose() {
      dead = true;
      observer.disconnect();
      stage.destroy();
      cache.clear();
    },
  };
}
export default function Board(props) {
  const host = useRef(),
    board = useRef(),
    latest = useRef();
  latest.current = props;
  useEffect(() => {
    board.current = mount(host.current, latest);
    return () => board.current.dispose();
  }, []);
  useEffect(() => {
    board.current.refresh();
  }, [props.project, props.zoom]);
  return (
    <div
      className="board"
      tabIndex={0}
      role="group"
      aria-label={props.label}
      ref={host}
      onKeyDown={(e) => {
        const l = props.project.layers.find(
          (o) => o.id === props.project.selected,
        );
        if (!l || l.locked) return;
        const d = {
          ArrowLeft: ["x", -1],
          ArrowRight: ["x", 1],
          ArrowUp: ["y", -1],
          ArrowDown: ["y", 1],
        }[e.key];
        if (d) {
          e.preventDefault();
          props.edit(l.id, { [d[0]]: clamp(l[d[0]] + d[1], 0, 100) });
        }
      }}
    />
  );
}
