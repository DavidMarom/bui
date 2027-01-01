"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchNotepadProps = Omit<
  ComponentProps<"textarea">,
  "color" | "children"
> & {
  /** The name of the field. Without it, pass an aria-label. */
  label?: ReactNode;
  /** Help below the field. */
  hint?: ReactNode;
  /** What is wrong and how to fix it. It replaces the hint. */
  error?: ReactNode;
  onValueChange?: (value: string) => void;
  /** The height at first, in lines of text. */
  rows?: number;
  /** The notepad grows with the text up to this many lines, and then it scrolls. */
  maxRows?: number;
  size?: "md" | "lg";
  /** Shows the lines under the text. */
  ruled?: boolean;
  /** Any CSS color for the ruled lines, and for the line around the field that has focus. */
  color?: string;
  /** How far a letter or a passing cursor bends the lines, in pixels. 0 keeps them still. */
  wobble?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
};

/** `className` and `style` go to the root; other props go to the textarea. */
export function SketchNotepad({
  label,
  hint,
  error,
  onValueChange,
  rows = 4,
  maxRows = 10,
  size = "md",
  ruled = true,
  color = "oklch(0.65 0.19 40)",
  wobble = 9,
  speed = 1,
  className,
  style,
  onChange,
  ref,
  ...props
}: SketchNotepadProps) {
  const generated = useId();
  const id = props.id ?? generated;
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const paper = useRef<Paper>(null);
  const wrong = error != null && error !== "" && error !== false;
  const note = wrong ? error : hint;
  const hasNote = note != null && note !== "" && note !== false;

  useImperativeHandle(ref, () => field.current!);

  useLayoutEffect(() => {
    const instance = createPaper(box.current!, generated);
    paper.current = instance;
    return () => instance.destroy();
  }, [generated]);

  // The text or the size may have changed with any render.
  useLayoutEffect(() => {
    paper.current?.set({ rows, maxRows, ruled, wobble, speed });
  });

  useEffect(() => {
    paper.current?.setWrong(wrong);
  }, [wrong, generated]);

  const text =
    size === "lg" ? "px-5 py-3 text-lg leading-9" : "px-3.5 py-2 text-base leading-8";

  return (
    <div
      className={join(
        "flex w-full min-w-24 flex-col gap-1.5 text-start text-zinc-900",
        // The ink draws the lines. It is the chosen color, darkened when needed
        // so that a pale color still has 3:1 contrast on white (WCAG 1.4.11).
        "[--sketch-ink:var(--sketch)] supports-[color:oklch(from_red_l_c_h)]:[--sketch-ink:oklch(from_var(--sketch)_min(l,0.6)_min(c,0.2)_h/1)]",
        className,
      )}
      style={{ "--sketch": color, ...style } as CSSProperties}
    >
      {label != null && label !== "" && (
        <label
          htmlFor={id}
          className={join("self-start font-medium", size === "lg" && "text-lg")}
        >
          {label}
        </label>
      )}
      <div ref={box} className="group/line relative isolate">
        <textarea
          {...props}
          ref={field}
          id={id}
          rows={rows}
          aria-invalid={wrong || props["aria-invalid"]}
          aria-describedby={
            join(props["aria-describedby"], hasNote && `${generated}-note`) ||
            undefined
          }
          onChange={(event) => {
            onChange?.(event);
            onValueChange?.(event.target.value);
          }}
          className={join(
            "peer/input block w-full resize-none appearance-none rounded-xl border bg-white text-zinc-900 caret-(--sketch-ink) placeholder:text-zinc-500",
            text,
            wrong ? "border-red-700" : "border-zinc-500 hover:border-zinc-800",
            "disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-50 disabled:text-zinc-500",
            // The plain border and outline show until the script draws the lines.
            // After that, high contrast mode still gives them the system color.
            "outline-2 outline-offset-0 outline-transparent focus:outline-(--sketch-ink)",
            "group-data-drawn/line:border-transparent! group-data-drawn/line:bg-transparent group-data-drawn/line:outline-transparent!",
          )}
        />
        {/* The ruled lines are under the text. */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 hidden size-full rounded-xl bg-white group-data-drawn/line:block peer-disabled/input:bg-zinc-50 forced-colors:hidden!"
          fill="none"
          stroke="color-mix(in oklab, var(--sketch-ink) 45%, white)"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path />
        </svg>
        <svg
          aria-hidden="true"
          className={join(
            "pointer-events-none absolute inset-0 hidden size-full overflow-visible group-data-drawn/line:block forced-colors:hidden!",
            wrong
              ? "stroke-red-700"
              : "stroke-zinc-500 peer-hover/input:stroke-zinc-800",
            "peer-disabled/input:stroke-zinc-300",
            // The pen draws the second line when the field gets focus.
            "[--left:1] peer-focus/input:[--left:0]",
          )}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path strokeWidth="1.6" />
          <path
            pathLength="1"
            strokeWidth="3"
            strokeDasharray="1 1"
            style={{
              stroke: wrong ? "var(--color-red-700)" : "var(--sketch-ink)",
              strokeDashoffset: "var(--left)",
              opacity: "calc(1 - var(--left))",
              transitionDuration: `${0.5 / Math.max(speed, 0.05)}s, ${0.1 / Math.max(speed, 0.05)}s`,
            }}
            className="transition-[stroke-dashoffset,opacity] ease-out motion-reduce:transition-none"
          />
        </svg>
        {/* A copy of the text, to find the height and the place of the caret. */}
        <div className="invisible absolute inset-x-0 top-0 -z-10 h-0 overflow-hidden">
          <div
            aria-hidden="true"
            className={join("relative wrap-break-word whitespace-pre-wrap", text)}
          />
        </div>
      </div>
      {/* It is always there, so that screen readers notice a new error. */}
      <div
        id={`${generated}-note`}
        aria-live="polite"
        className={join(
          "text-sm wrap-anywhere empty:hidden",
          wrong ? "font-medium text-red-700" : "text-zinc-600",
        )}
      >
        {hasNote && note}
      </div>
    </div>
  );
}

type Paper = ReturnType<typeof createPaper>;
type Point = { x: number; y: number };

const STEP = 1 / 480;
/** Pixels between two points of a ruled line. */
const SPACE = 7;
/** Pixels between the edge of the paper and a ruled line. */
const INSET = 12;
/** How far from the border the cursor still bends it, in pixels. */
const REACH = 30;

/**
 * Points at equal distances along a rounded box, clockwise from the left end of
 * the top edge, each with the direction that faces out. The box starts at 0.
 */
function outline(width: number, height: number, corner: number, count: number) {
  const radius = Math.max(0, Math.min(corner, width / 2, height / 2));
  const flatX = width - 2 * radius;
  const flatY = height - 2 * radius;
  const bend = (Math.PI / 2) * radius;
  const length = 2 * (flatX + flatY) + 4 * bend;
  return Array.from({ length: count }, (_, index) => {
    let rest = (index / count) * length;
    // Each quarter is one straight side and the corner after it.
    for (let quarter = 0; ; quarter++) {
      const side = quarter % 2 ? flatY : flatX;
      if (rest > side + bend && quarter < 3) {
        rest -= side + bend;
        continue;
      }
      const angle =
        ((quarter - 1) * Math.PI) / 2 +
        (radius ? Math.max(0, rest - side) / radius : 0);
      const along = Math.min(rest, side);
      const [x, y] = [
        [radius + along, radius],
        [width - radius, radius + along],
        [width - radius - along, height - radius],
        [radius, height - radius - along],
      ][quarter];
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return { x: x + radius * nx, y: y + radius * ny, nx, ny };
    }
  });
}


/** A line of points that pull on their neighbors. It is a loop, or has fixed ends. */
function createString(count: number, loop: boolean) {
  /** How far each point is bent, and how fast it moves. */
  const bend = new Float32Array(count);
  const velocity = new Float32Array(count);
  return {
    bend,
    velocity,
    step(dt: number) {
      for (let index = 0; index < count; index++) {
        const edge = index === 0 || index === count - 1;
        if (!loop && edge) continue;
        const before = (index || count) - 1;
        const after = (index + 1) % count;
        velocity[index] +=
          (12000 * (bend[before] + bend[after] - 2 * bend[index]) +
            20 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
            420 * bend[index] -
            7 * velocity[index]) *
          dt;
      }
      for (let index = 0; index < count; index++) bend[index] += velocity[index] * dt;
    },
    resting() {
      return (
        bend.every((value) => Math.abs(value) < 0.05) &&
        velocity.every((value) => Math.abs(value) < 1)
      );
    },
  };
}

/**
 * A sheet of paper whose ruled lines are strings. Each letter drops on the line
 * that it is written on, and each deleted letter plucks it. A passing cursor
 * strums the lines and bends the border, and a new line of text knocks the
 * bottom of the sheet down. A new error shakes the whole sheet.
 */
function createPaper(root: HTMLElement, seed: string) {
  const [field, ruling, svg, holder] = root.children as unknown as [
    HTMLTextAreaElement,
    SVGSVGElement,
    SVGSVGElement,
    HTMLElement,
  ];
  const copy = holder.firstElementChild as HTMLElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  let edge: ReturnType<typeof outline> = [];
  let border = createString(0, true);
  /** The ruled lines that move, by the number of their line of text. */
  const strings = new Map<number, ReturnType<typeof createString>>();
  const shake = { value: 0, velocity: 0 };
  let options = { rows: 4, maxRows: 10, ruled: true, wobble: 0, speed: 1 };
  /** The size of the sheet, and of its lines of text. */
  let width = 0;
  let height = 0;
  let line = 32;
  let space = 8;
  let wrong: boolean | null = null;
  let text = field.value;
  let cursor: (Point & { time: number }) | null = null;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Makes the sheet as high as its text, between the two limits. */
  function fit() {
    if (!field.offsetWidth) return;
    const style = getComputedStyle(field);
    line = parseFloat(style.lineHeight) || 32;
    space = parseFloat(style.paddingTop) || 0;
    holder.style.width = `${field.clientWidth}px`;
    copy.style.font = style.font;
    copy.style.letterSpacing = style.letterSpacing;
    // A last empty line only counts with something on it.
    copy.textContent = `${field.value || field.placeholder}\u200b`;
    const lines = Math.round((copy.offsetHeight - 2 * space) / line);
    const least = Math.max(1, options.rows);
    const most = Math.max(least, options.maxRows);
    const shown = Math.min(Math.max(lines, least), most);
    field.style.height = `${shown * line + 2 * space + 2}px`;
    field.style.overflowY = lines > most ? "auto" : "hidden";
    measure();
  }

  function measure() {
    const { offsetWidth, offsetHeight } = field;
    if (!offsetWidth || !offsetHeight) return;
    if (offsetWidth === width && offsetHeight === height && edge.length) return;
    const grown = width === offsetWidth && height ? offsetHeight - height : 0;
    if (offsetWidth !== width) strings.clear();
    width = offsetWidth;
    height = offsetHeight;
    const corner = parseFloat(getComputedStyle(field).borderTopLeftRadius) || 0;
    const count = Math.max(40, Math.round((2 * (width + height)) / 5));
    edge = outline(width, height, corner, count);
    border = createString(count, true);
    if (grown && options.wobble > 0) {
      // The bottom keeps going for a moment, most of all in the middle.
      edge.forEach(({ x, ny }, index) => {
        if (ny < 0.5) return;
        border.velocity[index] =
          Math.sign(grown) * options.wobble * 60 * Math.sin((Math.PI * x) / width);
      });
      start();
    }
    draw();
    root.dataset.drawn = "";
  }

  function getString(row: number) {
    const count = Math.max(4, Math.round((width - 2 * INSET) / SPACE) + 1);
    const string = strings.get(row) ?? createString(count, false);
    strings.set(row, string);
    return string;
  }

  /** Where the ruled line under a line of text is, from the top of the sheet. */
  function getHeight(row: number) {
    return 1 + space + (row + 1) * line - line * 0.15 - field.scrollTop;
  }

  function draw() {
    const count = edge.length;
    if (!count) return;
    const limit = Math.max(options.wobble, 0.01);
    const points = Array.from({ length: count + 6 }, (_, index) => {
      const at = (3 + (hash % 5) + index) % count;
      const { x, y, nx, ny } = edge[at];
      const out =
        0.9 * Math.sin((index * 5) / 41 + hash) +
        0.5 * Math.sin((index * 5) / 17 + hash * 2) +
        3.4 * (index / count - 0.5) +
        limit * Math.tanh(border.bend[at] / limit);
      return `${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
    });
    for (const path of svg.children) path.setAttribute("d", `M${points.join("L")}`);
    root.style.transform = shake.value
      ? `translateX(${shake.value.toFixed(2)}px)`
      : "";
    drawLines(limit);
  }

  function drawLines(limit: number) {
    let path = "";
    const first = Math.max(0, Math.floor((field.scrollTop - space) / line) - 1);
    for (let row = first; options.ruled; row++) {
      const y = getHeight(row);
      if (y > height - 5) break;
      if (y < 6) continue;
      const string = strings.get(row);
      const count = string?.bend.length ?? Math.ceil((width - 2 * INSET) / 14) + 1;
      const length = width - 2 * INSET;
      for (let index = 0; index < count; index++) {
        const x = (index / (count - 1)) * length;
        const bent = string ? limit * Math.tanh(string.bend[index] / limit) : 0;
        const uneven =
          0.6 * Math.sin(x / 47 + hash + row * 2.3) +
          0.35 * Math.sin(x / 19 + hash * 2 + row);
        path += `${index ? "L" : "M"}${(INSET + x).toFixed(1)} ${(y + uneven + bent).toFixed(2)}`;
      }
    }
    ruling.firstElementChild!.setAttribute("d", path);
  }

  function simulate(dt: number) {
    border.step(dt);
    strings.forEach((string) => string.step(dt));
    shake.velocity += (-46 * 46 * shake.value - 11 * shake.velocity) * dt;
    shake.value += shake.velocity * dt;
  }

  function tick(now: number) {
    frame = 0;
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    strings.forEach((string, row) => {
      if (string.resting()) strings.delete(row);
    });
    if (
      reducedMotion.matches ||
      (Math.abs(shake.value) < 0.05 &&
        Math.abs(shake.velocity) < 2 &&
        !strings.size &&
        border.resting())
    ) {
      strings.clear();
      border.bend.fill(0);
      border.velocity.fill(0);
      shake.value = shake.velocity = 0;
      last = pending = 0;
    } else {
      frame = requestAnimationFrame(tick);
    }
    draw();
  }

  function start() {
    if (!edge.length || reducedMotion.matches) return;
    frame ||= requestAnimationFrame(tick);
  }

  /** Hits a ruled line at this place. Above 0 it goes down. */
  function pluck(row: number, x: number, strength: number, spread: number) {
    if (!options.ruled || row < 0) return;
    const { velocity } = getString(row);
    const last = velocity.length - 1;
    for (let index = 1; index < last; index++) {
      const at = INSET + (index / last) * (width - 2 * INSET);
      velocity[index] += strength * Math.exp(-(((at - x) / spread) ** 2));
    }
    start();
  }

  /** The line of text and the distance from the left of the caret. */
  function findCaret() {
    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    const before = field.value.slice(0, field.selectionEnd);
    copy.replaceChildren(before, marker, field.value.slice(field.selectionEnd));
    return {
      row: Math.round((marker.offsetTop - space) / line),
      x: Math.min(Math.max(marker.offsetLeft, INSET + 10), width - INSET - 10),
    };
  }

  function type() {
    const grown = field.value.length - text.length;
    text = field.value;
    fit();
    if (options.wobble <= 0 || reducedMotion.matches || !edge.length) return;
    const { row, x } = findCaret();
    // Pasted text lands harder than one letter.
    const force =
      (grown < 0 ? -1 : 1) * options.wobble * (Math.abs(grown) > 1 ? 130 : 85);
    pluck(row, x, force, 15);
    if (options.ruled) return;
    // Without ruled lines, the letters land on the border.
    edge.forEach((point, index) => {
      if (point.ny < 0.5) return;
      border.velocity[index] += force * Math.exp(-(((point.x - x) / 13) ** 2));
    });
    start();
  }

  function follow(event: PointerEvent) {
    // Hold still for touch, and while someone selects text.
    if (event.pointerType === "touch" || event.buttons || field.disabled) {
      cursor = null;
      return;
    }
    const box = root.getBoundingClientRect();
    const from = cursor;
    const to = {
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      time: event.timeStamp,
    };
    cursor = to;
    if (!from || options.wobble <= 0 || reducedMotion.matches) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const seconds = Math.max(to.time - from.time, 4) / 1000;
    // A faster cursor bends the lines further, up to the limit.
    const force = Math.tanh(distance / seconds / 900);

    const first = Math.floor((Math.min(from.y, to.y) + field.scrollTop - space) / line) - 1;
    const end = Math.ceil((Math.max(from.y, to.y) + field.scrollTop - space) / line);
    for (let row = Math.max(0, first); row <= end; row++) {
      const y = getHeight(row);
      if (y > height - 5 || from.y < y === to.y < y) continue;
      const x = from.x + (dx * (y - from.y)) / dy;
      pluck(row, x, Math.sign(dy) * options.wobble * 75 * force, 18);
    }

    const strength = (options.wobble * 50 * force) / distance;
    let touched = false;
    edge.forEach((point, index) => {
      // The nearest place on the way from the last position to this one.
      const along =
        ((point.x - from.x) * dx + (point.y - from.y) * dy) / distance ** 2;
      const at = Math.min(1, Math.max(0, along));
      const gap = Math.hypot(
        from.x + dx * at - point.x,
        from.y + dy * at - point.y,
      );
      const near = 1 - gap / REACH;
      if (near <= 0) return;
      const wanted = strength * (dx * point.nx + dy * point.ny);
      border.velocity[index] += (wanted - border.velocity[index]) * near * 0.7;
      touched = true;
    });
    if (touched) start();
  }

  function leave() {
    cursor = null;
  }

  function scroll() {
    if (!frame) draw();
  }

  /** The browser empties the field after this event. */
  function reset(event: Event) {
    if (event.target === field.form) setTimeout(update);
  }

  function update() {
    text = field.value;
    fit();
    draw();
  }

  const resize = new ResizeObserver(fit);
  resize.observe(root, { box: "border-box" });
  field.addEventListener("input", type);
  field.addEventListener("scroll", scroll, { passive: true });
  root.addEventListener("pointermove", follow, { passive: true });
  root.addEventListener("pointerleave", leave);
  document.addEventListener("reset", reset);
  // The text gets wider or narrower when its font arrives.
  document.fonts?.addEventListener("loadingdone", fit);

  return {
    set(next: typeof options) {
      options = { ...next, speed: Math.max(next.speed, 0.05) };
      // While someone types, the letters come from type().
      if (field.value !== text || !frame) update();
    },
    setWrong(next: boolean) {
      // An error that is there from the start does not shake.
      if (next && wrong === false && options.wobble > 0) {
        shake.velocity = options.wobble * 75;
        start();
      }
      wrong = next;
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      field.removeEventListener("input", type);
      field.removeEventListener("scroll", scroll);
      root.removeEventListener("pointermove", follow);
      root.removeEventListener("pointerleave", leave);
      document.removeEventListener("reset", reset);
      document.fonts?.removeEventListener("loadingdone", fit);
      root.style.transform = "";
      field.style.height = field.style.overflowY = "";
      delete root.dataset.drawn;
    },
  };
}
