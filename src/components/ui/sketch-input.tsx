"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchInputProps = Omit<ComponentProps<"input">, "size" | "color"> & {
  /** The name of the field. Without it, pass an aria-label. */
  label?: ReactNode;
  /** Help below the field. */
  hint?: ReactNode;
  /** What is wrong and how to fix it. It replaces the hint. */
  error?: ReactNode;
  onValueChange?: (value: string) => void;
  size?: "md" | "lg";
  /** Any CSS color for the line that goes around the field that has focus. */
  color?: string;
  /** How far a key press bends the line, in pixels. 0 keeps it still. */
  wobble?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
};

/** `className` and `style` go to the root; other props go to the input. */
export function SketchInput({
  label,
  hint,
  error,
  onValueChange,
  size = "md",
  color = "oklch(0.65 0.19 40)",
  wobble = 9,
  speed = 1,
  className,
  style,
  onChange,
  ...props
}: SketchInputProps) {
  const generated = useId();
  const id = props.id ?? generated;
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<Line>(null);
  const wrong = error != null && error !== "" && error !== false;
  const note = wrong ? error : hint;
  const hasNote = note != null && note !== "" && note !== false;

  useLayoutEffect(() => {
    const instance = createLine(box.current!, generated);
    line.current = instance;
    return () => instance.destroy();
  }, [generated]);

  useEffect(() => line.current?.set({ wobble, speed }), [wobble, speed, generated]);

  useEffect(() => {
    line.current?.setWrong(wrong);
  }, [wrong, generated]);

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
      <div ref={box} className="group/line relative">
        <input
          {...props}
          id={id}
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
            "peer/input block w-full appearance-none rounded-xl border bg-white text-zinc-900 caret-(--sketch-ink) placeholder:text-zinc-500",
            size === "lg" ? "h-14 px-5 text-lg" : "h-11 px-3.5 text-base",
            wrong ? "border-red-700" : "border-zinc-500 hover:border-zinc-800",
            "disabled:cursor-not-allowed disabled:border-zinc-300 disabled:bg-zinc-50 disabled:text-zinc-500",
            // The plain border and outline show until the script draws the lines.
            // After that, high contrast mode still gives them the system color.
            "outline-2 outline-offset-0 outline-transparent focus:outline-(--sketch-ink)",
            "group-data-drawn/line:border-transparent! group-data-drawn/line:outline-transparent!",
          )}
        />
        <svg
          aria-hidden="true"
          className={join(
            "pointer-events-none absolute inset-0 hidden size-full overflow-visible group-data-drawn/line:block forced-colors:hidden",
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
              transitionDuration: `${0.38 / Math.max(speed, 0.05)}s, ${0.1 / Math.max(speed, 0.05)}s`,
            }}
            className="transition-[stroke-dashoffset,opacity] ease-out motion-reduce:transition-none"
          />
        </svg>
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

type Line = ReturnType<typeof createLine>;

const STEP = 1 / 480;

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

/**
 * Draws the border as one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The line is a loop of jelly. Each letter drops on it
 * below the caret and sends waves around the corners, and each deleted letter
 * pulls it up. A new error shakes the whole box, like a head that says no.
 */
function createLine(root: HTMLElement, seed: string) {
  const [input, svg] = root.children as unknown as [HTMLInputElement, SVGSVGElement];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pen = document.createElement("canvas").getContext("2d");
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  let edge: ReturnType<typeof outline> = [];
  /** How far each point is bent outwards, and how fast it moves. */
  let bend = new Float32Array();
  let velocity = new Float32Array();
  const shake = { value: 0, velocity: 0 };
  let options = { wobble: 0, speed: 1 };
  let wrong: boolean | null = null;
  let text = input.value;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    const { offsetWidth: width, offsetHeight: height } = input;
    if (!width || !height) return;
    const corner = parseFloat(getComputedStyle(input).borderTopLeftRadius) || 0;
    const count = Math.max(40, Math.round((2 * (width + height)) / 5));
    edge = outline(width, height, corner, count);
    if (bend.length !== count) {
      bend = new Float32Array(count);
      velocity = new Float32Array(count);
    }
    draw();
    root.dataset.drawn = "";
  }

  function draw() {
    const count = edge.length;
    const limit = Math.max(options.wobble, 0.01);
    const points = Array.from({ length: count + 6 }, (_, index) => {
      const at = (3 + (hash % 5) + index) % count;
      const { x, y, nx, ny } = edge[at];
      const out =
        0.9 * Math.sin((index * 5) / 41 + hash) +
        0.5 * Math.sin((index * 5) / 17 + hash * 2) +
        3.4 * (index / count - 0.5) +
        limit * Math.tanh(bend[at] / limit);
      return `${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
    });
    for (const path of svg.children) path.setAttribute("d", `M${points.join("L")}`);
    root.style.transform = shake.value
      ? `translateX(${shake.value.toFixed(2)}px)`
      : "";
  }

  function simulate(dt: number) {
    const count = bend.length;
    for (let index = 0; index < count; index++) {
      // Each point pulls on the two next to it, which carries the wave along.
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
    shake.velocity += (-46 * 46 * shake.value - 11 * shake.velocity) * dt;
    shake.value += shake.velocity * dt;
  }

  function tick(now: number) {
    frame = 0;
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      reducedMotion.matches ||
      (Math.abs(shake.value) < 0.05 &&
        Math.abs(shake.velocity) < 2 &&
        bend.every((value) => Math.abs(value) < 0.05) &&
        velocity.every((value) => Math.abs(value) < 1))
    ) {
      bend.fill(0);
      velocity.fill(0);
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

  /** How far the caret is from the left of the box. */
  function findCaret() {
    const style = getComputedStyle(input);
    // Some types, such as email, don't say where the caret is.
    const before = input.value.slice(0, input.selectionStart ?? undefined);
    let length = 0;
    if (pen) {
      pen.font = style.font;
      length = pen.measureText(
        input.type === "password" ? "•".repeat(before.length) : before,
      ).width;
    }
    const along = parseFloat(style.paddingInlineStart) + length;
    const x =
      style.direction === "rtl"
        ? input.offsetWidth - along - input.scrollLeft
        : along - input.scrollLeft;
    return Math.min(Math.max(x, 14), input.offsetWidth - 14);
  }

  function type() {
    const grown = input.value.length - text.length;
    text = input.value;
    if (options.wobble <= 0 || reducedMotion.matches || !edge.length) return;
    const caret = findCaret();
    // Pasted text lands harder than one letter.
    const force =
      (grown < 0 ? -1 : 1) * options.wobble * (Math.abs(grown) > 1 ? 130 : 85);
    edge.forEach(({ x, ny }, index) => {
      if (ny < 0.5) return;
      velocity[index] += force * Math.exp(-(((x - caret) / 13) ** 2));
    });
    start();
  }

  const resize = new ResizeObserver(measure);
  resize.observe(input, { box: "border-box" });
  input.addEventListener("input", type);
  measure();

  return {
    set({ wobble, speed }: typeof options) {
      options = { wobble, speed: Math.max(speed, 0.05) };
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
      input.removeEventListener("input", type);
      root.style.transform = "";
      delete root.dataset.drawn;
    },
  };
}
