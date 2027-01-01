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

// Dates are strings such as "2027-01-31", so time zones can't move them to
// another day. The math below does everything in UTC for the same reason.

const DAY = 86_400_000;
const FIRST = "0001-01-01";
const LAST = "9999-12-31";

function toTime(date: string) {
  return Date.parse(`${date}T00:00:00Z`);
}

function toDate(time: number) {
  return new Date(time).toISOString().slice(0, 10);
}

/** The date itself, or "" when it does not exist, such as February 30. */
function check(date: string | undefined) {
  if (!date || !/^\d{4}-\d\d-\d\d$/.test(date)) return "";
  const time = toTime(date);
  return !Number.isNaN(time) && toDate(time) === date ? date : "";
}

function clamp(date: string, min: string, max: string) {
  return date < min ? min : date > max ? max : date;
}

/** Stays inside the years that a date can have. */
function addDays(date: string, days: number) {
  const time = toTime(date) + days * DAY;
  return toDate(Math.min(Math.max(time, toTime(FIRST)), toTime(LAST)));
}

/** January 31 and one month is the last day of February. */
function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const count = year * 12 + month - 1 + months;
  if (count < 12) return FIRST;
  if (count >= 120_000) return LAST;
  const first = `${String(Math.floor(count / 12)).padStart(4, "0")}-${String((count % 12) + 1).padStart(2, "0")}-01`;
  const next = new Date(toTime(first));
  next.setUTCMonth(next.getUTCMonth() + 1, 0);
  return first.slice(0, 8) + String(Math.min(day, next.getUTCDate())).padStart(2, "0");
}

function startOfMonth(date: string) {
  return `${date.slice(0, 7)}-01`;
}

/** Today where the visitor is. */
function getToday() {
  const now = new Date();
  return toDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

const weekDays = { sunday: 0, monday: 1, saturday: 6 };

/** The calendar zooms out from days to months to years. */
type View = "days" | "months" | "years";

type Cell = {
  date: string;
  text: string;
  /** What screen readers say. */
  name: string;
  /** In the month before or after. */
  outside?: boolean;
  off: boolean;
  chosen: boolean;
  now: boolean;
  active: boolean;
};

export type JellyDatePickerProps = Omit<
  ComponentProps<"button">,
  "value" | "defaultValue" | "children" | "color" | "type"
> & {
  /** The name of the field. Without it, pass an aria-label. */
  label?: ReactNode;
  /** Help below the field. */
  hint?: ReactNode;
  /** What is wrong and how to fix it. It replaces the hint. */
  error?: ReactNode;
  /** What the field says while there is no date. */
  placeholder?: string;
  /** The date as YYYY-MM-DD. Set it to control the picker; use "" for no date. */
  value?: string;
  /** The date at first, when the picker is not controlled. */
  defaultValue?: string;
  /** Called with the new date as YYYY-MM-DD, or "" when it is cleared. */
  onValueChange?: (value: string) => void;
  /** The first date that can be chosen, as YYYY-MM-DD. */
  min?: string;
  /** The last date that can be chosen, as YYYY-MM-DD. */
  max?: string;
  /** Turns off single days, such as weekends. Gets the date as YYYY-MM-DD. */
  isDateDisabled?: (date: string) => boolean;
  /** The language of the dates, such as "en-GB" or "he". */
  locale?: string;
  /** How the field writes the date. */
  format?: "full" | "long" | "medium" | "short";
  weekStart?: keyof typeof weekDays;
  /** Makes a date necessary before the form can be sent. */
  required?: boolean;
  /** The error when a form is sent without a date. */
  requiredMessage?: string;
  size?: "md" | "lg";
  /** Any CSS color for the jelly. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
  todayLabel?: string;
  clearLabel?: string;
  /** For screen readers, before the month or year that the arrow goes to. */
  previousLabel?: string;
  nextLabel?: string;
  /** For screen readers, after the title that zooms out. */
  zoomLabel?: string;
};

/** `className` and `style` go to the root; other props go to the button. */
export function JellyDatePicker({
  label,
  hint,
  error,
  placeholder = "Pick a date",
  value,
  defaultValue = "",
  onValueChange,
  min,
  max,
  isDateDisabled,
  locale = "en-US",
  format = "long",
  weekStart = "sunday",
  name,
  form,
  required,
  requiredMessage = "Pick a date.",
  disabled,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  todayLabel = "Today",
  clearLabel = "Clear",
  previousLabel = "Previous",
  nextLabel = "Next",
  zoomLabel = "choose another",
  className,
  style,
  ref,
  onClick,
  onKeyDown,
  ...props
}: JellyDatePickerProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const knob = useRef<Knob>(null);
  const calendar = useRef<Calendar>(null);
  /** The active day takes the focus after the next render. */
  const wantsFocus = useRef(false);
  const [own, setOwn] = useState(defaultValue);
  const [opened, setOpened] = useState(false);
  const [view, setView] = useState<View>("days");
  /** The day under the jelly. Empty until the calendar opens for the first time. */
  const [active, setActive] = useState("");
  /** The first day of the month on show. */
  const [month, setMonth] = useState("");
  /** Only known in the browser, so it is read when the calendar opens. */
  const [today, setToday] = useState("");
  /** What the browser found wrong when someone sent the form. */
  const [problem, setProblem] = useState("");

  const current = check(value ?? own);
  const first = check(min) || FIRST;
  const last = check(max) || LAST;
  const isOpen = opened && !disabled;
  const wrong = error != null && error !== "" && error !== false;
  const note = wrong ? error : problem || hint;
  const invalid = wrong || problem !== "";
  const hasNote = note != null && note !== "" && note !== false;
  const hasLabel = label != null && label !== "";
  const large = size === "lg";

  function write(date: string, options: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat(safeLocale(locale), {
      ...options,
      calendar: "gregory",
      timeZone: "UTC",
    }).format(toTime(date));
  }

  useImperativeHandle(ref, () => button.current!);

  useLayoutEffect(() => {
    const one = createKnob(button.current!, id);
    const two = createCalendar(panel.current!, button.current!, id);
    knob.current = one;
    calendar.current = two;
    return () => {
      one.destroy();
      two.destroy();
    };
  }, [id]);

  useEffect(() => {
    knob.current?.setSpeed(speed);
    calendar.current?.setSpeed(speed);
  }, [speed, id]);

  useLayoutEffect(() => {
    knob.current?.setOpen(isOpen);
    calendar.current?.setOpen(isOpen);
  }, [isOpen, id]);

  // The jelly and the focus follow the active day.
  useLayoutEffect(() => {
    if (!isOpen) return;
    calendar.current?.update();
    if (!wantsFocus.current) return;
    wantsFocus.current = false;
    grid.current
      ?.querySelector<HTMLElement>("[data-active]")
      ?.focus({ preventScroll: true });
  });

  // A new date drops into the field, also when it comes from outside.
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
    const input = field.current!;
    const owner = input.form;
    function reset() {
      setOwn(defaultValue);
      setProblem("");
      // The browser empties the real field after this event.
      setTimeout(() => (input.value = check(value ?? defaultValue)));
    }
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  }, [defaultValue, value, form]);

  function show() {
    if (disabled) return;
    const now = getToday();
    const start = clamp(current || now, first, last);
    setToday(now);
    setActive(start);
    setMonth(startOfMonth(start));
    setView("days");
    setOpened(true);
    wantsFocus.current = true;
  }

  function close() {
    setOpened(false);
    button.current?.focus({ preventScroll: true });
  }

  function choose(date: string) {
    setProblem("");
    close();
    if (date === current) return;
    setOwn(date);
    onValueChange?.(date);
  }

  function isOff(date: string) {
    return date < first || date > last || !!isDateDisabled?.(date);
  }

  /** What is on show: a month, a year or twelve years. */
  function getPage(date: string) {
    const year = Number(date.slice(0, 4));
    if (view === "days") return year * 12 + Number(date.slice(5, 7));
    return view === "months" ? year : Math.floor(year / 12);
  }

  /** Makes another day active, and turns to its page. */
  function go(date: string) {
    const next = clamp(date, first, last);
    const way = Math.sign(getPage(next) - getPage(month));
    if (way) calendar.current?.turn(way);
    setActive(next);
    setMonth(startOfMonth(next));
  }

  const pageMonths = { days: 1, months: 12, years: 144 }[view];

  /** Turns to the next page or the one before, on the same day of the month. */
  function turn(step: 1 | -1) {
    // The jelly can be on a day of the month before or after the one on show.
    const day = Number(active.slice(8)) - 1;
    const end = addDays(addMonths(month, step * pageMonths + 1), -1);
    go(clamp(addDays(addMonths(month, step * pageMonths), day), FIRST, end));
  }

  function zoom(next: View) {
    calendar.current?.zoom(next === "days" || view === "years" ? 1 : -1);
    setView(next);
  }

  function pick(cell: Cell) {
    if (cell.off) return;
    if (view === "days") return choose(cell.date);
    wantsFocus.current = true;
    setActive(cell.date);
    setMonth(startOfMonth(cell.date));
    zoom(view === "years" ? "months" : "days");
  }

  function press(event: KeyboardEvent<HTMLElement>) {
    const { key, shiftKey, altKey, ctrlKey, metaKey } = event;
    if (altKey || ctrlKey || metaKey) return;
    const ahead =
      getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const days = view === "days";
    const columns = days ? 7 : 3;
    const move = (count: number) =>
      days
        ? addDays(active, count)
        : addMonths(active, view === "years" ? count * 12 : count);
    const column = days
      ? (new Date(toTime(active)).getUTCDay() - weekDays[weekStart] + 7) % 7
      : (view === "years"
          ? Number(active.slice(0, 4))
          : Number(active.slice(5, 7)) - 1) % 3;
    const next = {
      ArrowRight: () => move(ahead),
      ArrowLeft: () => move(-ahead),
      ArrowDown: () => move(columns),
      ArrowUp: () => move(-columns),
      Home: () => move(-column),
      End: () => move(columns - 1 - column),
      PageDown: () => addMonths(active, pageMonths * (shiftKey && days ? 12 : 1)),
      PageUp: () => addMonths(active, -pageMonths * (shiftKey && days ? 12 : 1)),
    }[key];
    if (next) {
      event.preventDefault();
      wantsFocus.current = true;
      go(next());
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      const cell = cells.find((cell) => cell.active);
      if (cell) pick(cell);
    }
  }

  function getCells(): Cell[] {
    if (view === "days") {
      const number = new Intl.NumberFormat(safeLocale(locale));
      const start =
        (new Date(toTime(month)).getUTCDay() - weekDays[weekStart] + 7) % 7;
      return Array.from({ length: 42 }, (_, index) => {
        const date = toDate(toTime(month) + (index - start) * DAY);
        return {
          date,
          text: number.format(Number(date.slice(8))),
          name: write(date, { dateStyle: "full" }),
          outside: date.slice(0, 7) !== month.slice(0, 7),
          off: isOff(date),
          chosen: date === current,
          now: date === today,
          active: date === active,
        };
      });
    }
    const years = view === "years";
    const year = Number(month.slice(0, 4));
    // Enough of the date to tell one month or year from another.
    const length = years ? 4 : 7;
    const pad = (count: number) => String(count).padStart(4, "0");
    return Array.from({ length: 12 }, (_, index) => {
      const start = years
        ? `${pad(Math.floor(year / 12) * 12 + index)}-01-01`
        : addMonths(`${pad(year)}-01-01`, index);
      const key = start.slice(0, length);
      // The same day of the month as before, when it exists and can be chosen.
      const date = clamp(
        addMonths(
          active,
          years
            ? (Number(key) - Number(active.slice(0, 4))) * 12
            : (year - Number(active.slice(0, 4))) * 12 +
                index + 1 - Number(active.slice(5, 7)),
        ),
        first,
        last,
      );
      return {
        date,
        // There is no year 0, and none after 9999.
        text: key === "0000" || key.length > length ? "" : write(start, years ? { year: "numeric" } : { month: "short" }),
        name: key === "0000" ? "" : write(start, years ? { year: "numeric" } : { month: "short", year: "numeric" }),
        off: key === "0000" || key < first.slice(0, length) || key > last.slice(0, length),
        chosen: current.slice(0, length) === key,
        now: today.slice(0, length) === key,
        active: active.slice(0, length) === key,
      };
    });
  }

  /** The name of the page that is some pages from here. */
  function getTitle(pages = 0) {
    const date = addMonths(month, pages * pageMonths);
    if (view === "days") return write(date, { month: "long", year: "numeric" });
    if (view === "months") return write(date, { year: "numeric" });
    const start = Math.floor(Number(date.slice(0, 4)) / 12) * 12;
    const [from, to] = [Math.max(start, 1), Math.min(start + 11, 9999)].map(
      (year) => write(`${String(year).padStart(4, "0")}-01-01`, { year: "numeric" }),
    );
    return `${from} – ${to}`;
  }

  // Nothing is in the calendar until it opens, because the server can't know today.
  const cells = month ? getCells() : [];
  const columns = view === "days" ? 7 : 3;
  const rows = Array.from({ length: cells.length / columns }, (_, row) =>
    cells.slice(row * columns, (row + 1) * columns),
  );
  const week = Array.from({ length: 7 }, (_, index) => {
    // January 4, 1970 was a Sunday.
    const date = toDate((3 + weekDays[weekStart] + index) * DAY);
    return {
      short: write(date, { weekday: "short" }),
      narrow: write(date, { weekday: "narrow" }),
      long: write(date, { weekday: "long" }),
    };
  });
  const isShort = week.every(({ short }) => short.length <= 3);

  const control =
    "cursor-pointer touch-manipulation rounded-full select-none hover:bg-zinc-100 aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-zinc-400 focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-zinc-900 forced-colors:aria-disabled:text-[GrayText]";

  function arrow(text: string, step: 1 | -1) {
    const edge = step < 0 ? first : last;
    const off = month !== "" && getPage(edge) === getPage(month);
    return (
      // It is not really disabled at the end, so that it keeps the focus.
      <button
        type="button"
        aria-label={off ? text : `${text}: ${getTitle(step)}`}
        aria-disabled={off || undefined}
        onClick={() => {
          if (!off) turn(step);
        }}
        className={join(
          control,
          "grid shrink-0 place-items-center",
          large ? "size-12" : "size-10",
        )}
      >
        <span data-arrow={step}>
          <svg
            aria-hidden="true"
            viewBox="-10 -10 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={join(
              "size-5",
              step < 0 ? "-scale-x-100 rtl:scale-x-100" : "rtl:-scale-x-100",
            )}
          >
            <path d="M-2.6-5.7Q.4-2.6 3.3.1Q.5 2.4-2.8 5.9" />
          </svg>
        </span>
      </button>
    );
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
          className={join("self-start font-medium", large && "text-lg")}
        >
          {label}
        </span>
      )}
      <button
        {...props}
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={`${id}-dialog`}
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
          if (isOpen) close();
          else show();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || isOpen) return;
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show();
        }}
        className={join(
          "group/field relative flex w-full cursor-pointer touch-manipulation items-center justify-between rounded-xl border bg-white text-start select-none data-drawn:border-transparent",
          large
            ? "min-h-14 gap-4 py-2 ps-5 pe-4 text-lg"
            : "min-h-11 gap-3 py-1.5 ps-3.5 pe-2.5 text-base",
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
              : "stroke-zinc-500 group-hover/field:stroke-zinc-800",
            "group-disabled/field:stroke-zinc-300",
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
            !current && "text-zinc-500",
          )}
        >
          {current ? write(current, { dateStyle: format }) : placeholder}
        </span>
        <svg
          aria-hidden="true"
          viewBox="-12 -12 24 24"
          className={join(
            "relative shrink-0 overflow-visible group-disabled/field:opacity-40",
            large ? "size-9" : "size-8",
          )}
        >
          <g className="forced-colors:hidden">
            <path
              d="M-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z"
              fill="var(--jelly-fill)"
              stroke="var(--jelly-ink)"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M-8.1-3.4Q-6.9-6.5-4-8"
              fill="none"
              stroke="white"
              strokeWidth="1.7"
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
            d="M-5-3.6Q-5.1-4.5-4.2-4.5L4.2-4.6Q5-4.6 5-3.7L5.1 4.3Q5.1 5.2 4.2 5.2L-4.1 5.3Q-5 5.3-5 4.4ZM-4.9-1.4Q0-1.1 4.9-1.5M-2.4-6.1V-3.6M2.5-6.2V-3.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {/* The real field, for forms, the browser's own checks and its autofill. */}
      <input
        ref={field}
        type="date"
        aria-hidden="true"
        tabIndex={-1}
        name={name}
        form={form}
        min={check(min) || undefined}
        max={check(max) || undefined}
        required={required}
        disabled={disabled}
        value={current}
        onChange={(event) => {
          setProblem("");
          setOwn(event.target.value);
          onValueChange?.(event.target.value);
        }}
        onInvalid={(event) => {
          // The field shows its own error, in the same place as the others.
          event.preventDefault();
          const input = event.currentTarget;
          setProblem(
            input.validity.valueMissing ? requiredMessage : input.validationMessage,
          );
          const first = Array.from(input.form?.elements ?? []).find((item) =>
            item.matches("input:invalid, select:invalid, textarea:invalid"),
          );
          if (first === input) setTimeout(() => button.current?.focus());
        }}
        className="pointer-events-none absolute bottom-0 left-0 size-px appearance-none border-0 p-0 opacity-0"
      />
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
        id={`${id}-dialog`}
        // Popovers are above everything else on the page, so nothing cuts them off.
        popover="manual"
        role="dialog"
        aria-label={props["aria-label"]}
        aria-labelledby={
          props["aria-labelledby"] ?? (hasLabel ? `${id}-label` : undefined)
        }
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          // A dialog around the picker stays open.
          event.stopPropagation();
          close();
        }}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (!next || panel.current!.contains(next) || next === button.current) {
            return;
          }
          setOpened(false);
        }}
        className={join(
          "fixed inset-auto m-0 w-max overflow-visible rounded-3xl border border-transparent bg-transparent p-0 text-zinc-900 outline-none",
          // Seven days always fit on a narrow phone.
          large
            ? "text-lg [--day:min(3rem,calc((100vw-2.75rem)/7))]"
            : "text-base [--day:min(2.5rem,calc((100vw-2.75rem)/7))]",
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
        <div className="relative overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl">
          <div className="p-2">
            {month && (
              <div className="flex items-center justify-between gap-1">
                {arrow(previousLabel, -1)}
                <div aria-live="polite" className="min-w-0">
                  {view === "years" ? (
                    <div className="px-3 font-medium tabular-nums">
                      <span data-title="" className="block">
                        {getTitle()}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => zoom(view === "days" ? "months" : "years")}
                      className={join(
                        control,
                        "px-3 font-medium tabular-nums",
                        large ? "min-h-12" : "min-h-10",
                      )}
                    >
                      <span data-title="" className="block">
                        {getTitle()}
                      </span>
                      <span className="sr-only">, {zoomLabel}</span>
                    </button>
                  )}
                </div>
                {arrow(nextLabel, 1)}
              </div>
            )}
            <div className="relative isolate -mx-2 overflow-clip px-2 pb-1">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-2 -z-10 size-px overflow-visible forced-colors:hidden"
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
                  <path strokeWidth="3.2" opacity="0.85" />
                  <path strokeWidth="2.4" opacity="0.6" />
                </g>
                <g fill="var(--jelly-fill)" stroke="var(--jelly-ink)">
                  {Array.from({ length: DROPS }, (_, index) => (
                    <circle key={index} visibility="hidden" />
                  ))}
                </g>
              </svg>
              {/* The page that slides away. The script fills it. */}
              <div
                aria-hidden="true"
                inert
                className="pointer-events-none absolute inset-x-2 inset-y-0 -z-10"
              />
              <div
                ref={grid}
                role="grid"
                aria-label={month && getTitle()}
                onKeyDown={press}
                className="relative w-[calc(7*var(--day))]"
              >
                {month && view === "days" && (
                  <div role="row" className="grid grid-cols-7 pb-0.5">
                    {week.map(({ short, narrow, long }) => (
                      <span
                        key={long}
                        role="columnheader"
                        aria-label={long}
                        className={join(
                          "py-1 text-center text-zinc-600",
                          large ? "text-sm" : "text-xs",
                        )}
                      >
                        {isShort ? short : narrow}
                      </span>
                    ))}
                  </div>
                )}
                {rows.map((row, index) => (
                  <div
                    key={view + index}
                    role="row"
                    className={join(
                      "grid",
                      view === "days" ? "grid-cols-7" : "grid-cols-3",
                    )}
                  >
                    {row.map((cell, column) => (
                      <div
                        key={column}
                        role="gridcell"
                        aria-label={cell.name}
                        aria-selected={cell.chosen}
                        aria-current={cell.now ? "date" : undefined}
                        aria-disabled={cell.off || undefined}
                        data-active={cell.active || undefined}
                        tabIndex={cell.active ? 0 : -1}
                        onPointerMove={() => {
                          if (cell.off || cell.active) return;
                          // The focus goes along, so that the keys go on from here.
                          wantsFocus.current = grid.current!.contains(
                            document.activeElement,
                          );
                          setActive(cell.date);
                        }}
                        onClick={() => pick(cell)}
                        className={join(
                          "grid touch-manipulation place-items-center rounded-full tabular-nums select-none",
                          view === "days"
                            ? "h-(--day)"
                            : "h-[calc(1.64*var(--day))]",
                          cell.off
                            ? "cursor-not-allowed text-zinc-400 line-through data-active:text-zinc-700"
                            : "cursor-pointer data-active:text-zinc-950",
                          !cell.off && (cell.outside ? "text-zinc-500" : "text-zinc-800"),
                          "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-zinc-900",
                          "forced-colors:aria-disabled:text-[GrayText] forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText] forced-colors:data-active:forced-color-adjust-none",
                        )}
                      >
                        <span className="relative grid size-full place-items-center">
                          {cell.chosen && (
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 40 40"
                              preserveAspectRatio="none"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              className="absolute inset-0 size-full overflow-visible"
                            >
                              <path
                                vectorEffect="non-scaling-stroke"
                                d="M25.5 5.6C17 3.2 6.6 8.4 5.6 18.6C4.7 28.4 12 35.2 21 34.7C30 34.2 35.4 27.3 34.7 19C34 10.6 27.8 5.2 18.7 6.3"
                              />
                            </svg>
                          )}
                          <span className="relative">
                            {cell.text}
                            {cell.now && (
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 20 4"
                                preserveAspectRatio="none"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                className="absolute inset-x-0 -bottom-0.5 h-1 w-full overflow-visible"
                              >
                                <path
                                  vectorEffect="non-scaling-stroke"
                                  d="M1 2.4Q6 .6 10.5 2T19 1.5"
                                />
                              </svg>
                            )}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            {month && (
              <div className="flex justify-between font-medium">
                <button
                  type="button"
                  aria-disabled={isOff(today) || undefined}
                  onClick={() => {
                    if (!isOff(today)) choose(today);
                  }}
                  className={join(control, "px-4", large ? "min-h-12" : "min-h-10")}
                >
                  {todayLabel}
                </button>
                {current && !required && (
                  <button
                    type="button"
                    onClick={() => choose("")}
                    className={join(control, "px-4", large ? "min-h-12" : "min-h-10")}
                  >
                    {clearLabel}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A language that the browser does not know must not break the page. */
function safeLocale(locale: string) {
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? "en-US";
  } catch {
    return "en-US";
  }
}

type Knob = ReturnType<typeof createKnob>;
type Calendar = ReturnType<typeof createCalendar>;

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
    /** Throws the drops from a side of the jelly, `wide` across, the way it faces. */
    throw(x: number, y: number, wide: number, facing: number, force: number) {
      drops.forEach((drop, index) => {
        const side = index % 2 ? 1 : -1;
        const angle = facing + side * (0.3 + 1.1 * Math.random());
        const speed = (110 + 190 * Math.random()) * force;
        Object.assign(drop, {
          x: x - (Math.sin(facing) * side * wide) / 3,
          y: y + (Math.cos(facing) * side * wide) / 3,
          vx: Math.cos(angle) * speed,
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
 * The field: its pen line, and a blob of jelly with a small calendar on it. The
 * blob is squashed when the calendar opens, and splashes when a new date drops in.
 */
function createKnob(button: HTMLButtonElement, seed: string) {
  const [border, label, svg] = button.children as unknown as [
    SVGSVGElement,
    HTMLElement,
    SVGSVGElement,
  ];
  const [jelly, icon] = svg.children;
  const [body, , splashes] = jelly.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const shape = outline(22, 22, 11, POINTS);
  const skin = createSkin();
  const drops = createDrops(splashes.children);
  const turn = createEdge();
  const drop = createEdge();
  turn.frequency = 24;
  drop.frequency = 27;
  let open = false;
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
      icon.setAttribute("transform", `rotate(${turn.value.toFixed(1)})`);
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
    /** The calendar on the blob swings when the big one opens or closes. */
    setOpen(next: boolean) {
      if (next === open) return;
      open = next;
      turn.velocity += open ? 620 : -380;
      skin.hit(shape, 0, open ? 1 : -1, 130);
      clock.start();
    },
    /** The new date falls into the field. */
    land() {
      if (label.textContent === text) return;
      text = label.textContent;
      drop.value = -12;
      drop.velocity = 260;
      skin.hit(shape, -1, 0, -190);
      drops.throw(4, 0, 16, 0, 0.5);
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

/** Pixels between the field and the calendar. */
const GAP = 8;
/** Pixels between the calendar and the edge of the screen. */
const MARGIN = 12;

/** A spot on two springs. */
function createSpot(frequency: number) {
  const x = createEdge();
  const y = createEdge();
  x.frequency = y.frequency = frequency;
  return {
    x,
    y,
    step(dt: number) {
      x.step(dt);
      y.step(dt);
    },
    snap() {
      x.snap();
      y.snap();
    },
    resting: () => x.resting() && y.resting(),
  };
}

/**
 * Drops the calendar out of the field, and flings a drop of jelly to the active
 * day. Its head shoots ahead in any direction, its tail is dragged after it, and
 * it shoves the numbers on its way. When the page turns, each week slides in a
 * little later than the one above it.
 */
function createCalendar(panel: HTMLElement, button: HTMLElement, seed: string) {
  const [border, scroller] = panel.children as unknown as [
    SVGSVGElement,
    HTMLElement,
  ];
  const grid = panel.querySelector<HTMLElement>("[role=grid]")!;
  const leaving = grid.previousElementSibling as HTMLElement;
  const [body, light, splashes] = leaving.previousElementSibling!.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const head = createSpot(38);
  const tail = createSpot(21);
  /** The width and height of the jelly. */
  const extent = createSpot(26);
  const skin = createSkin();
  const drops = createDrops(splashes.children);
  let shape: ReturnType<typeof outline> = [];
  /** The way to the active day, until the head gets there. */
  let way: Point | null = null;
  /** How far each number, arrow and title is shoved out of its place. */
  const shoved = new Map<HTMLElement, ReturnType<typeof createSpot>>();
  /** The cells under the jelly. It shoves a number once, when it gets there. */
  let under = new Set<HTMLElement>();
  /** How far each row still has to slide, from the top down. */
  const rows = Array.from({ length: 6 }, (_, index) => {
    const row = createEdge();
    row.frequency = 21 - index * 1.5;
    return row;
  });
  /** The distance between this page and the one that leaves. */
  let apart = 0;
  /** The size of the page while it zooms, in hundredths. */
  const scale = createEdge();
  scale.target = scale.value = 100;
  scale.frequency = 24;
  /** How far the calendar is open: 0 is closed and 100 is open. */
  const flap = createEdge();
  let open = false;
  let above = false;
  let cells: { node: HTMLElement; label: HTMLElement; row: number; x: number; y: number }[] = [];
  let active: HTMLElement | null = null;

  function place() {
    const box = button.getBoundingClientRect();
    const { clientWidth: screenX, clientHeight: screenY } =
      document.documentElement;
    scroller.style.maxHeight = `${screenY - 2 * MARGIN}px`;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const below = screenY - box.bottom - GAP - MARGIN;
    const over = box.top - GAP - MARGIN;
    above = below < height && over > below;
    const start =
      getComputedStyle(button).direction === "rtl" ? box.right - width : box.left;
    const x = Math.max(MARGIN, Math.min(start, screenX - width - MARGIN));
    // It covers the field when there is no room above or below it.
    const y = above
      ? Math.max(MARGIN, box.top - GAP - height)
      : Math.max(MARGIN, Math.min(box.bottom + GAP, screenY - height - MARGIN));
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    const middle = Math.min(Math.max(box.left + box.width / 2 - x, 0), width);
    panel.style.transformOrigin = `${middle}px ${above ? "100%" : "0%"}`;
    border.firstElementChild!.setAttribute(
      "d",
      sketchBox(
        width,
        height,
        parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0,
        seed + "calendar",
      ),
    );
  }

  /** Finds the cells and the place of the active one. */
  function measure() {
    const nodes = grid.querySelectorAll<HTMLElement>("[role=gridcell]");
    const columns = nodes.length === 42 ? 7 : 3;
    cells = Array.from(nodes, (node, index) => ({
      node,
      label: node.firstElementChild as HTMLElement,
      row: Math.floor(index / columns),
      x: node.offsetLeft + node.offsetWidth / 2,
      y: node.offsetTop + node.offsetHeight / 2,
    }));
    const cell = cells.find(({ node }) => node.dataset.active);
    active = cell?.node ?? null;
    if (!cell) return;
    head.x.target = tail.x.target = cell.x;
    head.y.target = tail.y.target = cell.y;
    extent.x.target = cell.node.offsetWidth - (columns === 7 ? 1 : 6);
    extent.y.target = cell.node.offsetHeight - (columns === 7 ? 1 : 6);
  }

  function snap() {
    way = null;
    for (const spring of [head, tail, extent, skin, drops, scale, flap, ...rows]) {
      spring.snap();
    }
    shoved.forEach((_, node) => (node.style.transform = ""));
    shoved.clear();
    for (const { label } of cells) label.style.transform = "";
    leaving.replaceChildren();
    grid.style.transform = grid.style.opacity = "";
  }

  function shove(node: HTMLElement | null, x: number, y: number) {
    if (!node) return;
    const spot = shoved.get(node) ?? createSpot(25);
    spot.x.velocity += x;
    spot.y.velocity += y;
    shoved.set(node, spot);
  }

  function simulate(dt: number) {
    flap.step(dt);
    scale.step(dt);
    head.step(dt);
    tail.step(dt);
    extent.step(dt);
    rows.forEach((row) => row.step(dt));
    if (way) {
      const left =
        (head.x.target - head.x.value) * way.x +
        (head.y.target - head.y.value) * way.y;
      if (left <= 0) land(way);
    }
    skin.step(dt);
    drops.step(dt);
    shoved.forEach((spot) => spot.step(dt));
  }

  function land({ x, y }: Point) {
    const speed = Math.hypot(head.x.velocity, head.y.velocity);
    const force = Math.tanh(speed / 1100);
    way = null;
    skin.hit(shape, x, y, 300 * force);
    if (force < 0.5) return;
    const half = extent.x.target / 2;
    drops.throw(
      head.x.target + x * half,
      head.y.target + y * half,
      extent.y.target,
      Math.atan2(y, x),
      force * 0.8,
    );
  }

  /** The jelly shoves the numbers that it gets to, along with it. */
  function sweep() {
    const dx = head.x.value - tail.x.value;
    const dy = head.y.value - tail.y.value;
    const length = Math.hypot(dx, dy);
    const now = new Set<HTMLElement>();
    for (const { node, label, x, y } of cells) {
      const along = length
        ? ((x - tail.x.value) * dx + (y - tail.y.value) * dy) / length ** 2
        : 0;
      const at = Math.min(1, Math.max(0, along));
      const far = Math.hypot(
        x - tail.x.value - dx * at,
        y - tail.y.value - dy * at,
      );
      if (far > extent.y.target * 0.45) continue;
      now.add(node);
      if (under.has(node) || length < 2) continue;
      const force = 190 * Math.tanh(length / 30);
      shove(label, (dx / length) * force, (dy / length) * force);
    }
    under = now;
  }

  function isResting() {
    return [
      flap, scale, head, tail, extent, skin, drops, ...rows, ...shoved.values(),
    ].every((spring) => spring.resting());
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
    scroller.style.opacity = moving
      ? Math.min(1, Math.max(0, size * 2 - 0.7)).toFixed(3)
      : "";
    if (moving) {
      sweep();
      grid.style.transform = `scale(${(scale.value / 100).toFixed(4)})`;
      grid.style.opacity = Math.max(
        0,
        1 - Math.abs(scale.value - 100) / 40,
      ).toFixed(3);
      shoved.forEach(({ x, y }, node) => {
        node.style.transform = `translate(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px)`;
      });
      for (const { label, row } of cells) {
        const spot = shoved.get(label);
        const x = rows[row].value + (spot?.x.value ?? 0);
        label.style.transform = `translate(${x.toFixed(2)}px, ${(spot?.y.value ?? 0).toFixed(2)}px)`;
      }
      const old = leaving.firstElementChild?.querySelectorAll<HTMLElement>("[data-row]");
      old?.forEach((node, index) => {
        const x = (rows[index]?.value ?? 0) - apart;
        node.style.transform = `translateX(${x.toFixed(2)}px)`;
      });
    }
    drawJelly();
    return moving;
  }

  function drawJelly() {
    drops.draw();
    const shown = active ? "visible" : "hidden";
    body.setAttribute("visibility", shown);
    light.setAttribute("visibility", shown);
    if (!active) return;
    const dx = head.x.value - tail.x.value;
    const dy = head.y.value - tail.y.value;
    const length = Math.hypot(dx, dy);
    const [ux, uy] = length > 0.01 ? [dx / length, dy / length] : [0, 0];
    // Longer is thinner, so the amount of jelly stays the same.
    const thin = Math.max(0.5, (1 + length / extent.x.target) ** -0.45);
    const width = Math.max(4, extent.x.value * thin);
    const height = Math.max(4, extent.y.value * thin);
    shape = outline(width, height, Math.min(width, height) / 2, POINTS);
    const limit = Math.min(width, height) * 0.2;
    const ring = (inset: number) =>
      shape.map(({ x, y, nx, ny }, index) => {
        // The side that faces ahead goes with the head, and the rest with the tail.
        const ahead = Math.min(1, Math.max(0, (nx * ux + ny * uy) * 1.5 + 0.5));
        const out = limit * Math.tanh(skin.push[index] / limit) - inset;
        return {
          x: tail.x.value + dx * ahead + x - width / 2 + nx * out,
          y: tail.y.value + dy * ahead + y - height / 2 + ny * out,
        };
      });
    body.setAttribute("d", curve(ring(0)));

    // The bright spots follow the upper left and lower right ends.
    const inside = ring(height * 0.16);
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

  function refresh() {
    if (!open) return;
    place();
    measure();
    clock.start();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(scroller.firstElementChild!, { box: "border-box" });
  resize.observe(button, { box: "border-box" });
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", follow, { capture: true, passive: true });

  function follow(event: Event) {
    if (open && event.target !== scroller) place();
  }

  return {
    setSpeed: clock.setSpeed,
    /** Goes to the active day, which has just been rendered. */
    update() {
      const { x, y } = { x: head.x.target, y: head.y.target };
      measure();
      const dx = head.x.target - x;
      const dy = head.y.target - y;
      const length = Math.hypot(dx, dy);
      if (length > 1) way = { x: dx / length, y: dy / length };
      clock.start();
    },
    /** Call this before the page changes: 1 is the next one and -1 the one before. */
    turn(step: number) {
      if (reducedMotion.matches) return;
      const ahead = getComputedStyle(grid).direction === "rtl" ? -step : step;
      const copy = grid.cloneNode(true) as HTMLElement;
      for (const name of ["role", "aria-label", "style"]) copy.removeAttribute(name);
      Array.from(copy.children).forEach((row) => {
        // The names of the days stay where they are.
        if (row.querySelector("[role=columnheader]")) {
          (row as HTMLElement).style.visibility = "hidden";
        } else (row as HTMLElement).dataset.row = "";
        for (const cell of row.children) {
          for (const name of ["role", "tabindex", "data-active"]) {
            cell.removeAttribute(name);
          }
          const label = cell.firstElementChild as HTMLElement | null;
          if (label) label.style.transform = "";
        }
      });
      leaving.replaceChildren(copy);
      apart = ahead * grid.offsetWidth;
      const most = 1.5 * grid.offsetWidth;
      for (const row of rows) {
        row.value = Math.max(-most, Math.min(most, row.value + apart));
      }
      // The numbers drag the jelly along on their way through it.
      for (const spot of [head, tail]) spot.x.velocity -= ahead * 420;
      skin.hit(shape, -ahead, 0, 190);
      shove(panel.querySelector(`[data-arrow="${step}"]`), ahead * 190, 0);
      shove(panel.querySelector("[data-title]"), 0, -150);
    },
    /** The page grows into place: 1 comes closer and -1 goes further away. */
    zoom(step: number) {
      if (reducedMotion.matches) return;
      leaving.replaceChildren();
      rows.forEach((row) => row.snap());
      scale.value = step > 0 ? 72 : 128;
      scale.velocity = 0;
      shove(panel.querySelector("[data-title]"), 0, -150);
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
        for (const spot of [head, tail, extent]) spot.snap();
        rows.forEach((row) => row.snap());
        leaving.replaceChildren();
        way = null;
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
