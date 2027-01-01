"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type JellySelectOption = {
  value: string;
  /** What people read. The value when it is not set. */
  label?: ReactNode;
  disabled?: boolean;
};

export type JellySelectProps = Omit<
  ComponentProps<"button">,
  "value" | "defaultValue" | "children" | "color" | "type"
> & {
  options: JellySelectOption[];
  /** The name of the field. Without it, pass an aria-label. */
  label?: ReactNode;
  /** Help below the field. */
  hint?: ReactNode;
  /** What is wrong and how to fix it. It replaces the hint. */
  error?: ReactNode;
  /** What the field says while nothing is chosen. */
  placeholder?: string;
  /** The chosen value. Set it to control the select; use "" for no choice. */
  value?: string;
  /** The value chosen at first, when the select is not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Makes a choice necessary before the form can be sent. */
  required?: boolean;
  /** The error when a form is sent without a choice. */
  requiredMessage?: string;
  size?: "md" | "lg";
  /** Any CSS color for the jelly. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
};

/** `className` and `style` go to the root; other props go to the button. */
export function JellySelect({
  options,
  label,
  hint,
  error,
  placeholder = "Choose one",
  value,
  defaultValue = "",
  onValueChange,
  name,
  form,
  required,
  requiredMessage = "Choose an option.",
  disabled,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  className,
  style,
  ref,
  onClick,
  onKeyDown,
  onBlur,
  ...props
}: JellySelectProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLSelectElement>(null);
  const knob = useRef<Knob>(null);
  const list = useRef<List>(null);
  /** The letters typed in the last moment, to find an option by its text. */
  const typed = useRef({ text: "", time: 0 });
  const [own, setOwn] = useState(defaultValue);
  const [opened, setOpened] = useState(false);
  const [active, setActive] = useState(-1);
  /** Someone sent the form without a choice. */
  const [missing, setMissing] = useState(false);

  const current = value ?? own;
  const isOpen = opened && !disabled;
  const chosen = options.findIndex((option) => option.value === current);
  const wrong = error != null && error !== "" && error !== false;
  const note = wrong ? error : missing && chosen < 0 ? requiredMessage : hint;
  const invalid = wrong || (missing && chosen < 0);
  const hasNote = note != null && note !== "" && note !== false;
  const hasLabel = label != null && label !== "";

  useImperativeHandle(ref, () => button.current!);

  useLayoutEffect(() => {
    const first = createKnob(button.current!, id);
    const second = createList(panel.current!, button.current!, id);
    knob.current = first;
    list.current = second;
    return () => {
      first.destroy();
      second.destroy();
    };
  }, [id]);

  useEffect(() => {
    knob.current?.setSpeed(speed);
    list.current?.setSpeed(speed);
  }, [speed, id]);

  useLayoutEffect(() => {
    knob.current?.setOpen(isOpen);
    list.current?.setOpen(isOpen);
  }, [isOpen, id]);

  // The jelly follows the active option.
  useEffect(() => {
    if (isOpen) list.current?.update();
  });

  // A new choice drops into the field, also when it comes from outside.
  const before = useRef(current);
  useEffect(() => {
    if (before.current !== current) knob.current?.land();
    before.current = current;
  }, [current]);

  // A tap outside does not always take the focus away on a phone.
  useEffect(() => {
    if (!isOpen) return;
    function press(event: PointerEvent) {
      const target = event.target as Node;
      if (button.current!.contains(target) || panel.current!.contains(target)) {
        return;
      }
      setOpened(false);
    }
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [isOpen]);

  useEffect(() => {
    const select = field.current!;
    const owner = select.form;
    function reset() {
      setOwn(defaultValue);
      setMissing(false);
      // The browser empties the real field after this event.
      setTimeout(() => (select.value = value ?? defaultValue));
    }
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  }, [defaultValue, value, form]);

  /** The nearest option that can be chosen, from `index` on. */
  function find(index: number, step: 1 | -1) {
    for (let at = index; at >= 0 && at < options.length; at += step) {
      if (!options[at].disabled) return at;
    }
    return -1;
  }

  function activate(index: number) {
    if (index < 0) return;
    setActive(index);
    list.current?.reveal(index);
  }

  function show(index = chosen) {
    if (disabled) return;
    const start = index >= 0 && !options[index].disabled ? index : find(0, 1);
    setActive(start);
    setOpened(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    setOpened(false);
    setMissing(false);
    if (option.value === current) return;
    setOwn(option.value);
    onValueChange?.(option.value);
  }

  /** The option whose text starts with the typed letters. */
  function search(letter: string, time: number) {
    const last = typed.current;
    const text =
      (time - last.time < 700 ? last.text : "") + letter.toLocaleLowerCase();
    typed.current = { text, time };
    // The same letter again goes to the next option that starts with it.
    const same = [...text].every((item) => item === text[0]);
    const wanted = same ? text[0] : text;
    const from = isOpen ? active : chosen;
    const nodes = panel.current!.querySelectorAll("[role=option]");
    for (let step = same ? 1 : 0; step <= options.length; step++) {
      const at = (Math.max(from, same ? -1 : 0) + step) % options.length;
      const words = nodes[at]?.textContent?.trim().toLocaleLowerCase();
      if (words?.startsWith(wanted) && !options[at].disabled) return at;
    }
    return -1;
  }

  function press(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) return;
    const { key, altKey, ctrlKey, metaKey } = event;
    if (ctrlKey || metaKey) return;
    const last = options.length - 1;
    const typing = Date.now() - typed.current.time < 700 && typed.current.text;

    if (key.length === 1 && (key !== " " || typing)) {
      event.preventDefault();
      const found = search(key, Date.now());
      if (!isOpen) show(found >= 0 ? found : chosen);
      else activate(found);
      return;
    }
    if (!isOpen) {
      if (!["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"].includes(key)) {
        return;
      }
      event.preventDefault();
      if (key === "Home") show(find(0, 1));
      else if (key === "End") show(find(last, -1));
      else show();
      return;
    }
    if (key === "Tab" || key === "Enter" || key === " " || (key === "ArrowUp" && altKey)) {
      // Tab takes the option and goes on to the next field.
      if (key !== "Tab") event.preventDefault();
      if (active < 0) setOpened(false);
      else choose(active);
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      setOpened(false);
      return;
    }
    const next = {
      ArrowDown: () => find(active + 1, 1),
      ArrowUp: () => find(active - 1, -1),
      Home: () => find(0, 1),
      End: () => find(last, -1),
      PageDown: () => find(Math.min(active + 10, last), -1),
      PageUp: () => find(Math.max(active - 10, 0), 1),
    }[key];
    if (!next) return;
    event.preventDefault();
    activate(next());
  }

  return (
    <div
      className={join(
        "relative flex w-full min-w-24 flex-col gap-1.5 text-start text-zinc-900",
        // The ink draws the lines. It is the jelly color, darkened when needed
        // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
        // The fill is lightened when needed, so that the text on it is readable.
        "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
        "[--jelly-fill:color-mix(in_oklab,var(--jelly)_55%,white)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-fill:oklch(from_var(--jelly)_max(l,0.72)_c_h/1)]",
        className,
      )}
      style={{ "--jelly": color, ...style } as CSSProperties}
    >
      {hasLabel && (
        <span
          id={`${id}-label`}
          onClick={() => button.current?.focus()}
          className={join("self-start font-medium", size === "lg" && "text-lg")}
        >
          {label}
        </span>
      )}
      <button
        {...props}
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={
          isOpen && active >= 0 ? `${id}-option-${active}` : undefined
        }
        aria-labelledby={
          props["aria-labelledby"] ?? (hasLabel ? `${id}-label` : undefined)
        }
        aria-describedby={
          join(props["aria-describedby"], hasNote && `${id}-note`) || undefined
        }
        aria-required={required}
        aria-invalid={invalid || props["aria-invalid"]}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          // Safari does not focus a button on a click.
          event.currentTarget.focus();
          if (isOpen) setOpened(false);
          else show();
        }}
        onKeyDown={press}
        onBlur={(event) => {
          onBlur?.(event);
          setOpened(false);
        }}
        className={join(
          "group/select relative flex w-full cursor-pointer touch-manipulation items-center justify-between rounded-xl border bg-white text-start select-none data-drawn:border-transparent",
          size === "lg"
            ? "min-h-14 gap-4 py-2 ps-5 pe-4 text-lg"
            : "min-h-11 gap-3 py-1.5 ps-3.5 pe-3 text-base",
          invalid ? "border-red-700" : "border-zinc-500",
          "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-zinc-900",
          "disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500",
          "forced-colors:border-[ButtonText]! forced-colors:disabled:border-[GrayText]!",
        )}
      >
        <svg
          aria-hidden="true"
          className={join(
            "pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden",
            invalid
              ? "stroke-red-700"
              : "stroke-zinc-500 group-hover/select:stroke-zinc-800",
            "group-disabled/select:stroke-zinc-300",
          )}
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path />
        </svg>
        <span
          className={join(
            "relative min-w-0 wrap-anywhere",
            chosen < 0 && "text-zinc-500",
          )}
        >
          {chosen < 0 ? placeholder : (options[chosen].label ?? current)}
        </span>
        <svg
          aria-hidden="true"
          viewBox="-12 -12 24 24"
          className={join(
            "relative shrink-0 overflow-visible group-disabled/select:opacity-40",
            size === "lg" ? "size-7" : "size-6",
          )}
        >
          <g className="forced-colors:hidden">
            <path
              d="M-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z"
              fill="var(--jelly-fill)"
              stroke="var(--jelly-ink)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M-6.8-3.4Q-5.6-6-2.9-7"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
              className={shine ? undefined : "hidden"}
            />
            <g fill="var(--jelly-fill)" stroke="var(--jelly-ink)">
              {Array.from({ length: DROPS }, (_, index) => (
                <circle key={index} visibility="hidden" />
              ))}
            </g>
          </g>
          <path
            d="M-4-1.8Q-1.8.6.1 2.3Q2 .4 4.1-1.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {/* The real field, for forms and for the browser's own autofill. */}
      <select
        ref={field}
        aria-hidden="true"
        tabIndex={-1}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        value={chosen < 0 ? "" : current}
        onChange={(event) =>
          choose(options.findIndex((option) => option.value === event.target.value))
        }
        onInvalid={(event) => {
          // The field shows its own error, in the same place as the others.
          event.preventDefault();
          setMissing(true);
          const select = event.currentTarget;
          const first = Array.from(select.form?.elements ?? []).find((item) =>
            item.matches("input:invalid, select:invalid, textarea:invalid"),
          );
          if (first === select) setTimeout(() => button.current?.focus());
        }}
        className="pointer-events-none absolute bottom-0 left-0 size-px appearance-none border-0 p-0 opacity-0"
      >
        <option value="" />
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value}
          </option>
        ))}
      </select>
      {/* It is always there, so that screen readers notice a new error. */}
      <div
        id={`${id}-note`}
        aria-live="polite"
        className={join(
          "text-sm wrap-anywhere empty:hidden",
          invalid ? "font-medium text-red-700" : "text-zinc-600",
        )}
      >
        {hasNote && note}
      </div>
      <div
        ref={panel}
        // Popovers are above everything else on the page, so nothing cuts them off.
        popover="manual"
        // The field keeps the focus while someone uses the list.
        onMouseDown={(event) => event.preventDefault()}
        className={join(
          "fixed inset-auto m-0 overflow-visible rounded-2xl border border-transparent bg-transparent p-0 text-zinc-900",
          size === "lg" ? "text-lg" : "text-base",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        )}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
        >
          <path
            fill="white"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-zinc-500"
          />
        </svg>
        <div
          role="listbox"
          id={`${id}-list`}
          aria-label={props["aria-label"]}
          aria-labelledby={
            props["aria-labelledby"] ?? (hasLabel ? `${id}-label` : undefined)
          }
          className="relative overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl"
        >
          <div role="presentation" className="relative isolate overflow-clip p-1.5">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 -z-10 size-px overflow-visible forced-colors:hidden"
            >
              <path
                fill="var(--jelly-fill)"
                stroke="var(--jelly-ink)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <g
                fill="none"
                stroke="white"
                strokeLinecap="round"
                className={shine ? undefined : "hidden"}
              >
                <path strokeWidth="3.4" opacity="0.85" />
                <path strokeWidth="2.6" opacity="0.6" />
              </g>
            </svg>
            {options.map((option, index) => (
              <div
                key={option.value}
                role="option"
                id={`${id}-option-${index}`}
                aria-selected={index === chosen}
                aria-disabled={option.disabled || undefined}
                data-active={index === active || undefined}
                onPointerMove={() => {
                  if (!option.disabled && index !== active) setActive(index);
                }}
                onClick={() => choose(index)}
                className={join(
                  "flex items-center justify-between gap-3 rounded-full",
                  option.disabled
                    ? "cursor-not-allowed text-zinc-400"
                    : "cursor-pointer text-zinc-800 data-active:text-zinc-950",
                  size === "lg" ? "min-h-13 px-5 py-2" : "min-h-11 px-4 py-1.5",
                  "forced-colors:aria-disabled:text-[GrayText] forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText] forced-colors:data-active:forced-color-adjust-none",
                )}
              >
                <span className="min-w-0 wrap-anywhere">
                  {option.label ?? option.value}
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={join("size-5 shrink-0", index !== chosen && "invisible")}
                >
                  <path d="M3.6 10.8Q6 12.6 7.7 15.4Q11 8.6 16.6 4.4" />
                </svg>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type Knob = ReturnType<typeof createKnob>;
type List = ReturnType<typeof createList>;

const STEP = 1 / 480;
const POINTS = 88;
const DROPS = 10;

type Point = { x: number; y: number };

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
 * The same box drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each one its own drawing.
 */
function sketchBox(width: number, height: number, corner: number, seed: string) {
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  const length = 2 * (width + height);
  const count = Math.max(40, Math.round(length / 5));
  const edge = outline(width, height, corner, count);
  const points = Array.from({ length: count + 5 }, (_, index) => {
    const { x, y, nx, ny } = edge[(3 + (hash % 5) + index) % count];
    const drawn = (index / count) * length;
    const out =
      0.7 * Math.sin(drawn / 41 + hash) +
      0.4 * Math.sin(drawn / 17 + hash * 2) +
      3 * (index / count - 0.5);
    return `${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/** A smooth closed line through the middles of the points. */
function curve(points: Point[]) {
  const write = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const last = points[points.length - 1];
  let path = `M${write((last.x + points[0].x) / 2, (last.y + points[0].y) / 2)}`;
  points.forEach(({ x, y }, index) => {
    const next = points[(index + 1) % points.length];
    path += `Q${write(x, y)} ${write((x + next.x) / 2, (y + next.y) / 2)}`;
  });
  return `${path}Z`;
}

/** An edge of the jelly, on a damped spring. */
function createEdge() {
  return {
    value: 0,
    velocity: 0,
    target: 0,
    frequency: 30,
    step(dt: number) {
      this.velocity +=
        (this.frequency ** 2 * (this.target - this.value) -
          2 * 0.6 * this.frequency * this.velocity) *
        dt;
      this.value += this.velocity * dt;
    },
    snap() {
      this.value = this.target;
      this.velocity = 0;
    },
    resting() {
      return (
        Math.abs(this.target - this.value) < 0.1 && Math.abs(this.velocity) < 4
      );
    },
  };
}

/** The skin of the jelly: a ring of points that pull on their neighbors. */
function createSkin() {
  /** How far each point is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  return {
    push,
    /** Hits the side that faces this way. Above 0 it bulges out there. */
    hit(shape: { nx: number; ny: number }[], x: number, y: number, strength: number) {
      const facing = shape.map(({ nx, ny }) => Math.max(0, nx * x + ny * y) ** 2);
      const mean = facing.reduce((sum, value) => sum + value, 0) / POINTS;
      facing.forEach((value, index) => {
        velocity[index] += strength * (value - mean);
      });
    },
    step(dt: number) {
      let total = 0;
      for (let index = 0; index < POINTS; index++) {
        const before = (index || POINTS) - 1;
        const after = (index + 1) % POINTS;
        force[index] =
          16000 * (push[before] + push[after] - 2 * push[index]) +
          60 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
          700 * push[index] -
          8 * velocity[index];
        total += force[index];
      }
      // The jelly stays inside: what goes in here comes out there.
      const mean = total / POINTS / 2;
      for (let index = 0; index < POINTS; index++) {
        velocity[index] += (force[index] - mean) * dt;
        push[index] += velocity[index] * dt;
      }
    },
    snap() {
      push.fill(0);
      velocity.fill(0);
    },
    resting() {
      return (
        push.every((value) => Math.abs(value) < 0.05) &&
        velocity.every((value) => Math.abs(value) < 1.5)
      );
    },
  };
}

/** Drops that fly off the jelly and shrink. */
function createDrops(nodes: Iterable<Element>) {
  const drops = Array.from(nodes, (node) => ({
    node,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    age: 1,
    life: 1,
  }));
  return {
    /** Throws the drops from the end of the jelly at x, between two heights. */
    throw(x: number, top: number, bottom: number, way: number, force: number) {
      drops.forEach((drop, index) => {
        const side = index % 2 ? 1 : -1;
        const angle = side * (0.3 + 1.1 * Math.random());
        const speed = (110 + 190 * Math.random()) * force;
        Object.assign(drop, {
          x: x - way * 4,
          y: (top + bottom) / 2 + (side * (bottom - top)) / 3,
          vx: way * Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: (1.4 + 2.6 * Math.random()) * Math.sqrt(force),
          life: 0.28 + 0.22 * Math.random(),
          age: 0,
        });
      });
    },
    step(dt: number) {
      for (const drop of drops) {
        if (drop.age >= drop.life) continue;
        drop.age += dt;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        drop.vx *= 1 - 5 * dt;
        drop.vy = drop.vy * (1 - 5 * dt) + 420 * dt;
      }
    },
    draw() {
      for (const { node, x, y, size, age, life } of drops) {
        const left = age >= life ? 0 : 1 - (age / life) ** 3;
        node.setAttribute("visibility", left ? "visible" : "hidden");
        if (!left) continue;
        node.setAttribute("r", (size * left).toFixed(2));
        node.setAttribute("cx", x.toFixed(2));
        node.setAttribute("cy", y.toFixed(2));
      }
    },
    snap() {
      drops.forEach((drop) => (drop.age = drop.life));
    },
    resting() {
      return drops.every((drop) => drop.age >= drop.life);
    },
  };
}


/** Runs a simulation in small, equal steps while it moves. */
function createClock(simulate: (dt: number) => void, draw: () => boolean) {
  let speed = 1;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function tick(now: number) {
    frame = 0;
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (draw()) start();
    else last = pending = 0;
  }

  function start() {
    frame ||= requestAnimationFrame(tick);
  }

  return {
    start,
    stop() {
      cancelAnimationFrame(frame);
      frame = last = pending = 0;
    },
    setSpeed(next: number) {
      speed = Math.max(next, 0.05);
    },
  };
}

/**
 * The field: its pen line, and a blob of jelly with the arrow on it. The blob is
 * squashed when the list opens, and splashes when a new choice drops in.
 */
function createKnob(button: HTMLButtonElement, seed: string) {
  const [border, label, svg] = button.children as unknown as [
    SVGSVGElement,
    HTMLElement,
    SVGSVGElement,
  ];
  const [jelly, arrow] = svg.children;
  const [body, , splashes] = jelly.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const shape = outline(22, 22, 11, POINTS);
  const skin = createSkin();
  const drops = createDrops(splashes.children);
  const turn = createEdge();
  const drop = createEdge();
  turn.frequency = 24;
  drop.frequency = 27;
  let text = label.textContent;

  const clock = createClock(
    (dt) => {
      skin.step(dt);
      drops.step(dt);
      turn.step(dt);
      drop.step(dt);
    },
    () => {
      const moving =
        !reducedMotion.matches &&
        !(
          skin.resting() &&
          drops.resting() &&
          drop.resting() &&
          Math.abs(turn.value - turn.target) < 0.5 &&
          Math.abs(turn.velocity) < 5
        );
      if (!moving) {
        skin.snap();
        drops.snap();
        turn.snap();
        drop.snap();
      }
      body.setAttribute(
        "d",
        curve(
          shape.map(({ x, y, nx, ny }, index) => {
            const out = 4 * Math.tanh(skin.push[index] / 4);
            return { x: x - 11 + nx * out, y: y - 11 + ny * out };
          }),
        ),
      );
      drops.draw();
      arrow.setAttribute("transform", `rotate(${turn.value.toFixed(1)})`);
      label.style.transform = drop.value
        ? `translateY(${drop.value.toFixed(2)}px)`
        : "";
      return moving;
    },
  );

  const resize = new ResizeObserver(sketch);
  function sketch() {
    const { offsetWidth: width, offsetHeight: height } = button;
    if (!width) return;
    const corner = parseFloat(getComputedStyle(button).borderTopLeftRadius) || 0;
    border.firstElementChild!.setAttribute(
      "d",
      sketchBox(width, height, corner, seed),
    );
  }
  resize.observe(button, { box: "border-box" });
  sketch();
  button.dataset.drawn = "";

  return {
    setSpeed: clock.setSpeed,
    setOpen(open: boolean) {
      const target = open ? 180 : 0;
      if (turn.target === target) return;
      turn.target = target;
      skin.hit(shape, 0, open ? 1 : -1, 130);
      clock.start();
    },
    /** The new choice falls into the field. */
    land() {
      if (label.textContent === text) return;
      text = label.textContent;
      drop.value = -12;
      drop.velocity = 260;
      skin.hit(shape, -1, 0, -190);
      drops.throw(8, -8, 8, 1, 0.5);
      clock.start();
    },
    destroy() {
      clock.stop();
      resize.disconnect();
      label.style.transform = "";
      delete button.dataset.drawn;
    },
  };
}

/** Pixels between the field and the list. */
const GAP = 8;
/** Pixels between the list and the edge of the screen. */
const MARGIN = 12;
/** The list scrolls when it is higher than this. */
const MAX_HEIGHT = 340;

/**
 * Drops the list out of the field like a flap of jelly, and slides a piece of
 * jelly to the active option. Its front edge shoots ahead and its back edge is
 * dragged after it, and it knocks the options that it passes.
 */
function createList(panel: HTMLElement, button: HTMLElement, seed: string) {
  const [border, listbox] = panel.children as unknown as [SVGSVGElement, HTMLElement];
  const content = listbox.firstElementChild as HTMLElement;
  const [body, light] = content.firstElementChild!.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const top = createEdge();
  const bottom = createEdge();
  const skin = createSkin();
  let shape: ReturnType<typeof outline> = [];
  /** How far each option is knocked out of its place. */
  const knocked = new Map<HTMLElement, ReturnType<typeof createEdge>>();
  /** How far the list is open: 0 is closed and 100 is open. */
  const flap = createEdge();
  let open = false;
  let active: HTMLElement | null = null;
  /** The way the jelly moves, until it lands. */
  let way = 0;
  /** The list is above the field. */
  let above = false;

  function place() {
    const box = button.getBoundingClientRect();
    const { clientWidth: screenX, clientHeight: screenY } =
      document.documentElement;
    const width = Math.min(box.width, screenX - 2 * MARGIN);
    panel.style.width = `${width}px`;
    const wanted = Math.min(content.offsetHeight, MAX_HEIGHT);
    const below = screenY - box.bottom - GAP - MARGIN;
    const over = box.top - GAP - MARGIN;
    above = below < wanted + 2 && over > below;
    listbox.style.maxHeight = `${Math.max(88, Math.min(MAX_HEIGHT, above ? over : below))}px`;
    panel.style.left = `${Math.max(MARGIN, Math.min(box.left, screenX - width - MARGIN))}px`;
    panel.style.top = `${above ? box.top - GAP - panel.offsetHeight : box.bottom + GAP}px`;
    panel.style.transformOrigin = above ? "50% 100%" : "50% 0%";
    border.firstElementChild!.setAttribute(
      "d",
      sketchBox(
        panel.offsetWidth,
        panel.offsetHeight,
        parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0,
        seed + "list",
      ),
    );
  }

  /** Finds the active option and its place. */
  function measure() {
    active = content.querySelector<HTMLElement>("[data-active]");
    if (!active) return;
    top.target = active.offsetTop;
    bottom.target = top.target + active.offsetHeight;
  }

  function snap() {
    measure();
    way = 0;
    top.snap();
    bottom.snap();
    skin.snap();
    flap.snap();
    knocked.forEach((_, node) => (node.style.transform = ""));
    knocked.clear();
  }

  function simulate(dt: number) {
    flap.step(dt);
    const front = way > 0 ? bottom : top;
    const before = front.value;
    top.step(dt);
    bottom.step(dt);
    if (way) {
      knock(before, front.value);
      if ((front.target - front.value) * way <= 0) {
        skin.hit(shape, 0, way, 260 * Math.tanh(Math.abs(front.velocity) / 700));
        way = 0;
      }
    }
    skin.step(dt);
    knocked.forEach((spring) => spring.step(dt));
  }

  /** The jelly knocks each option that its front passes. */
  function knock(before: number, after: number) {
    for (const node of content.querySelectorAll<HTMLElement>("[role=option]")) {
      const middle = node.offsetTop + node.offsetHeight / 2;
      if (before < middle === after < middle) continue;
      const text = node.firstElementChild as HTMLElement;
      const spring = knocked.get(text) ?? createEdge();
      spring.frequency = 26;
      spring.velocity += 170 * Math.tanh(Math.abs(after - before));
      knocked.set(text, spring);
    }
  }

  function draw() {
    const moving = !reducedMotion.matches && !isResting();
    if (!moving) snap();
    if (!open && flap.value < 6) {
      if (panel.matches(":popover-open")) panel.hidePopover();
      return false;
    }
    const size = Math.max(0, flap.value / 100);
    // Lower is wider, so the amount of jelly stays the same.
    panel.style.transform = moving
      ? `scale(${(1 + 0.1 * (1 - size)).toFixed(4)}, ${size.toFixed(4)})`
      : "";
    content.style.opacity = moving
      ? Math.min(1, Math.max(0, size * 2 - 0.7)).toFixed(3)
      : "";
    knocked.forEach(({ value }, node) => {
      node.style.transform = `translateX(${value.toFixed(2)}px)`;
    });
    drawJelly();
    return moving;
  }

  function isResting() {
    return (
      [flap, top, bottom, ...knocked.values()].every((edge) => edge.resting()) &&
      skin.resting()
    );
  }

  function drawJelly() {
    const shown = active ? "visible" : "hidden";
    body.setAttribute("visibility", shown);
    light.setAttribute("visibility", shown);
    if (!active) return;
    const height = Math.max(4, bottom.value - top.value);
    const tall = height / (bottom.target - top.target || 1);
    const full = active.offsetWidth;
    // Longer is thinner, so the amount of jelly stays the same.
    const width = full * Math.min(1.02, Math.max(0.6, tall ** -0.3));
    const x = active.offsetLeft + (full - width) / 2;
    shape = outline(width, height, Math.min(height / 2, 24), POINTS);
    const limit = height * 0.16;
    const ring = (inset: number) =>
      shape.map((point, index) => {
        const out = limit * Math.tanh(skin.push[index] / limit) - inset;
        return {
          x: x + point.x + point.nx * out,
          y: top.value + point.y + point.ny * out,
        };
      });
    body.setAttribute("d", curve(ring(0)));

    // The bright spots follow the upper left and lower right ends.
    const inside = ring(Math.min(height * 0.17, 9));
    const arc = (from: number, to: number) =>
      inside
        .filter((_, index) => {
          const { nx, ny } = shape[index];
          const angle = (Math.atan2(ny, nx) + 2 * Math.PI) % (2 * Math.PI);
          return angle >= from && angle <= to;
        })
        .map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)
        .join("L");
    const [upper, lower] = [arc(3.5, 4.3), arc(0.5, 1)];
    glint.setAttribute("d", upper && `M${upper}`);
    glow.setAttribute("d", lower && `M${lower}`);
  }

  const clock = createClock(simulate, draw);

  /** Scrolls the list, and not the page around it. */
  function reveal(node: HTMLElement | null) {
    if (!node) return;
    const over = node.offsetTop - 6;
    const under = node.offsetTop + node.offsetHeight + 6 - listbox.clientHeight;
    if (listbox.scrollTop > over) listbox.scrollTop = over;
    else if (listbox.scrollTop < under) listbox.scrollTop = under;
  }

  function refresh() {
    if (open) place();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(content, { box: "border-box" });
  resize.observe(button, { box: "border-box" });
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", follow, { capture: true, passive: true });

  function follow(event: Event) {
    if (event.target !== listbox) refresh();
  }

  return {
    setSpeed: clock.setSpeed,
    /** Goes to the active option on the next frame. */
    update() {
      const before = active;
      const { target } = top;
      measure();
      if (before && active !== before) {
        way = Math.sign(top.target - target);
        // A short way needs softer springs, or nobody sees the stretch.
        top.frequency = way > 0 ? 24 : 42;
        bottom.frequency = way > 0 ? 42 : 24;
      }
      clock.start();
    },
    reveal(index: number) {
      reveal(content.querySelectorAll<HTMLElement>("[role=option]")[index]);
    },
    setOpen(next: boolean) {
      if (next === open) return;
      open = next;
      panel.style.pointerEvents = open ? "" : "none";
      flap.target = open ? 100 : 0;
      flap.frequency = open ? 25 : 46;
      if (open) {
        if (!panel.matches(":popover-open")) {
          panel.showPopover();
          flap.value = 15;
          flap.velocity = 0;
        }
        panel.style.transform = "";
        place();
        measure();
        top.snap();
        bottom.snap();
        reveal(active);
        drawJelly();
        skin.hit(shape, 0, above ? -1 : 1, 220);
        if (reducedMotion.matches) panel.animate([{ opacity: 0 }, {}], 150);
      }
      if (!draw()) return;
      clock.start();
    },
    destroy() {
      clock.stop();
      resize.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", follow, { capture: true });
      if (panel.matches(":popover-open")) panel.hidePopover();
    },
  };
}
