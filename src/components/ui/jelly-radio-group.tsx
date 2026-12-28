"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

type Size = "md" | "lg";

type GroupContext = {
  name: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  required?: boolean;
  size: Size;
  onValueChange?: (value: string) => void;
};

const Context = createContext<GroupContext | null>(null);

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type JellyRadioGroupProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "color"
> & {
  /** The selected value. Set it to control the group; use "" for no selection. */
  value?: string;
  /** The value selected at first, when the group is not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The field name in a form. */
  name?: string;
  orientation?: "vertical" | "horizontal";
  size?: Size;
  /** Any CSS color for the jelly. */
  color?: string;
  disabled?: boolean;
  required?: boolean;
};

export function JellyRadioGroup({
  value,
  defaultValue,
  onValueChange,
  name,
  orientation = "vertical",
  size = "md",
  color = "oklch(0.6 0.118 185)",
  disabled,
  required,
  className,
  style,
  children,
  onChange,
  onPointerDown,
  ...props
}: JellyRadioGroupProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);

  useLayoutEffect(() => {
    const instance = createJelly(root.current!);
    jelly.current = instance;
    return () => instance.destroy();
  }, []);

  // The selection or the layout may have changed with any render.
  useEffect(() => jelly.current?.update());

  return (
    <Context
      value={{
        name: name ?? id,
        value,
        defaultValue,
        disabled,
        required,
        size,
        onValueChange,
      }}
    >
      <div
        ref={root}
        role="radiogroup"
        aria-required={required}
        aria-disabled={disabled}
        className={join(
          "group/jelly relative flex text-zinc-900",
          orientation === "vertical"
            ? "flex-col items-start gap-1"
            : "flex-row flex-wrap gap-x-7 gap-y-1",
          className,
        )}
        style={{ "--jelly": color, ...style } as CSSProperties}
        onChange={(event) => {
          onChange?.(event);
          jelly.current?.update();
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          jelly.current?.poke(event.target as Element);
        }}
        {...props}
      >
        {children}
        <svg
          aria-hidden="true"
          width="1"
          height="1"
          className="pointer-events-none absolute top-0 left-0 overflow-visible group-has-[:checked:disabled]/jelly:opacity-40"
        >
          <g visibility="hidden">
            <path fill="var(--jelly)" />
            <g fill="white">
              <ellipse
                cx="-0.34"
                cy="-0.42"
                rx="0.27"
                ry="0.16"
                transform="rotate(-38 -0.34 -0.42)"
                opacity="0.75"
              />
              <circle cx="0.36" cy="0.3" r="0.13" opacity="0.4" />
              <circle cx="0.08" cy="0.52" r="0.08" opacity="0.4" />
            </g>
          </g>
        </svg>
      </div>
    </Context>
  );
}

export type JellyRadioProps = Omit<
  ComponentProps<"input">,
  "type" | "name" | "size" | "checked" | "defaultChecked" | "value"
> & { value: string };

/** One option. `className` styles the label; other props go to the radio input. */
export function JellyRadio({
  value,
  disabled,
  className,
  children,
  onChange,
  ...props
}: JellyRadioProps) {
  const group = useContext(Context);
  if (!group) throw new Error("JellyRadio must be inside a JellyRadioGroup.");

  const checked =
    group.value === undefined
      ? { defaultChecked: group.defaultValue === value }
      : { checked: group.value === value };

  return (
    <label
      className={join(
        "flex min-h-11 cursor-pointer items-center has-disabled:cursor-not-allowed has-disabled:text-zinc-500",
        group.size === "lg" ? "gap-4 text-lg" : "gap-3 text-base",
        className,
      )}
    >
      <input
        {...props}
        {...checked}
        type="radio"
        name={group.name}
        value={value}
        disabled={group.disabled || disabled}
        required={group.required}
        onChange={(event) => {
          onChange?.(event);
          group.onValueChange?.(value);
        }}
        className={join(
          "m-0 shrink-0 cursor-[inherit] appearance-none rounded-full border-2 border-zinc-500 bg-white transition-colors duration-200",
          "checked:border-(--jelly) enabled:not-checked:hover:border-zinc-800 disabled:border-zinc-300",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--jelly)",
          // A plain dot until the script draws the jelly.
          "group-not-data-jelly/jelly:checked:bg-[radial-gradient(circle_closest-side,var(--jelly)_72%,transparent_76%)]",
          group.size === "lg" ? "size-11" : "size-7",
        )}
      />
      <span>{children}</span>
    </label>
  );
}

type Jelly = ReturnType<typeof createJelly>;

/** A damped spring. `frequency` is in radians per second; damping below 1 wobbles. */
function spring(frequency: number, damping: number) {
  return {
    value: 0,
    velocity: 0,
    target: 0,
    step(dt: number) {
      this.velocity +=
        (frequency * frequency * (this.target - this.value) -
          2 * damping * frequency * this.velocity) *
        dt;
      this.value += this.velocity * dt;
    },
    snap(value: number) {
      this.value = this.target = value;
      this.velocity = 0;
    },
    resting(tolerance: number) {
      return (
        Math.abs(this.target - this.value) < tolerance &&
        Math.abs(this.velocity) < tolerance * frequency
      );
    },
  };
}

const STEP = 1 / 240;
const POINTS = 40;

/**
 * Draws the selected dot as a blob of jelly. Its position is one spring per
 * axis, so a new selection in mid-slide bends the path instead of restarting
 * it. Speed pulls the blob out of shape, and softer springs make it wobble back.
 */
function createJelly(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(":scope > svg")!;
  const blob = svg.firstElementChild as SVGGElement;
  const [skin, bubbles] = blob.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const x = spring(12, 0.78);
  const y = spring(12, 0.78);
  const scale = spring(24, 0.5);
  // Each pair is a direction: stretch along it, a tapered tail, and ripples.
  const stretch = [spring(25, 0.12), spring(25, 0.12)];
  const tail = [spring(31, 0.1), spring(31, 0.1)];
  const ripple = [spring(38, 0.1), spring(38, 0.1)];
  const slosh = [spring(19, 0.2), spring(19, 0.2)];
  const shape = [...stretch, ...tail, ...ripple, ...slosh];

  let selected: HTMLInputElement | null = null;
  let radius = 0;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    if (!selected) return;
    radius = selected.offsetWidth * 0.36;
    x.target = selected.offsetLeft + selected.offsetWidth / 2;
    y.target = selected.offsetTop + selected.offsetHeight / 2;
  }

  function findSelected() {
    return root.querySelector<HTMLInputElement>("input[type=radio]:checked");
  }

  function settle() {
    moving = false;
    measure();
    x.snap(x.target);
    y.snap(y.target);
    scale.snap(selected ? 1 : 0);
    shape.forEach((part) => part.snap(0));
    draw();
  }

  function simulate(dt: number) {
    const speed = Math.hypot(x.velocity, y.velocity) / (radius || 1);
    const angle = Math.atan2(y.velocity, x.velocity);
    const pull = Math.tanh(speed / 14);
    const aim = (pair: typeof stretch, amount: number, lobes: number) => {
      pair[0].target = amount * Math.cos(lobes * angle);
      pair[1].target = amount * Math.sin(lobes * angle);
    };
    aim(stretch, pull * 0.3, 2);
    aim(tail, pull * -0.05, 3);
    aim(ripple, pull * 0.05, 4);
    aim(slosh, pull * -0.18, 1);
    [x, y, scale, ...shape].forEach((part) => part.step(dt));
  }

  function draw() {
    // This matrix stretches one way and squeezes the other, so the area holds.
    const [a, b] = stretch.map((part) => part.value);
    const amount = Math.hypot(a, b);
    const grow = Math.cosh(amount);
    const skew = amount ? Math.sinh(amount) / amount : 0;
    const size = radius * Math.max(scale.value, 0);
    blob.setAttribute(
      "transform",
      `matrix(${[
        size * (grow + a * skew),
        size * b * skew,
        size * b * skew,
        size * (grow - a * skew),
        x.value,
        y.value,
      ].join(" ")})`,
    );
    blob.setAttribute("visibility", size > 0 ? "visible" : "hidden");
    bubbles.setAttribute(
      "transform",
      `translate(${slosh[0].value} ${slosh[1].value})`,
    );

    const points = Array.from({ length: POINTS }, (_, index) => {
      const angle = (index / POINTS) * 2 * Math.PI;
      const r =
        1 +
        tail[0].value * Math.cos(3 * angle) +
        tail[1].value * Math.sin(3 * angle) +
        ripple[0].value * Math.cos(4 * angle) +
        ripple[1].value * Math.sin(4 * angle);
      return `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
    });
    skin.setAttribute("d", `M${points.join("L")}Z`);
  }

  function select(next: HTMLInputElement | null) {
    const appearing = !selected;
    selected = next;
    if (reducedMotion.matches) {
      settle();
      svg.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    measure();
    if (next && appearing) {
      x.snap(x.target);
      y.snap(y.target);
      ripple[0].velocity = 5;
    }
    scale.target = next ? 1 : 0;
    moving = true;
  }

  function tick(now: number) {
    frame = 0;
    const next = findSelected();
    if (next !== selected) select(next);
    if (!moving) {
      settle();
      last = 0;
      return;
    }
    measure();
    pending += last ? Math.min((now - last) / 1000, 1 / 20) : STEP;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      x.resting(0.05) &&
      y.resting(0.05) &&
      [scale, ...shape].every((part) => part.resting(0.004))
    ) {
      settle();
      last = 0;
      return;
    }
    draw();
    update();
  }

  function update() {
    frame ||= requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    if (!moving && findSelected() === selected) settle();
  });
  resize.observe(root);
  root.querySelectorAll("label").forEach((label) => resize.observe(label));

  // A form reset changes the selection without a change event.
  document.addEventListener("reset", update);

  selected = findSelected();
  settle();
  root.dataset.jelly = "";

  return {
    /** Follows the selected radio on the next frame. */
    update,
    /** Jiggles the jelly when someone presses the option that is already selected. */
    poke(target: Element) {
      if (!selected || selected.disabled || reducedMotion.matches) return;
      if (!target.closest("label")?.contains(selected)) return;
      stretch[0].velocity += 7;
      tail[1].velocity += 3;
      ripple[0].velocity += 3;
      moving = true;
      update();
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("reset", update);
      delete root.dataset.jelly;
    },
  };
}
