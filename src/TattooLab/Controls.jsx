import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
export function Icon({ title, icon: I, ...props }) {
  return (
    <button className="icon" title={title} aria-label={title} {...props}>
      <I size={18} />
    </button>
  );
}
export function Slider({
  title,
  value,
  min = 0,
  max = 100,
  unit = "%",
  set,
  step = 1,
}) {
  return (
    <label className="slider">
      <span>
        {title}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        aria-label={title}
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Dialog({ t, close, title, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={"lab-dialog" + (wide ? " wide" : "")}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <Icon icon={X} title={t("close")} onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
