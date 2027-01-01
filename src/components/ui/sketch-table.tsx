"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type Key,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchTableColumn<Row> = {
  /** The property of the row to show, or any other name when you set `render`. */
  key: (keyof Row & string) | (string & {});
  header: ReactNode;
  /** Use "end" for numbers, so that their digits line up. */
  align?: "start" | "end";
  /** Turns the header into a button that sorts the rows. */
  sortable?: boolean;
  /** What to sort by, when it is not the property itself. */
  sortValue?: (row: Row) => unknown;
  /** Draws the cell. Without it, the cell shows the property. */
  render?: (row: Row) => ReactNode;
};

export type SketchTableProps<Row> = Omit<
  ComponentProps<"div">,
  "children" | "color"
> & {
  /** The name of the table. */
  caption: ReactNode;
  /** Hides the caption. Screen readers still read it. */
  hideCaption?: boolean;
  /** The first column names the rows. */
  columns: SketchTableColumn<Row>[];
  rows: Row[];
  /** A key that stays with a row when `rows` changes. */
  rowKey?: (row: Row) => Key;
  /** The key of the sorted column, with a minus in front for descending. */
  sort?: string;
  /** The sorting at first, when it is not controlled. */
  defaultSort?: string;
  onSortChange?: (sort: string) => void;
  /** What to show when there are no rows. */
  empty?: ReactNode;
  size?: "md" | "lg";
  /** Any CSS color for the mark and the arrow of the sorted column. */
  color?: string;
  /** Draws a pen line around the table. */
  border?: boolean;
  /** How far the lines between the rows bend, in pixels. 0 keeps them straight. */
  sag?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
};

const collator = new Intl.Collator("en", { numeric: true });

function compare(a: unknown, b: unknown) {
  if (typeof a === "string" && typeof b === "string") {
    return collator.compare(a, b);
  }
  // Numbers, dates and booleans.
  return Number(a) - Number(b);
}

type Keyed<Row> = { row: Row; key: Key };

/** Sorts a copy of the rows. Rows without a value come last either way. */
function sortRows<Row>(
  rows: Keyed<Row>[],
  column: SketchTableColumn<Row>,
  descending: boolean,
) {
  const values = new Map(
    rows.map(({ row, key }) => [key, column.sortValue?.(row) ?? read(row, column.key)]),
  );
  return rows.toSorted((first, second) => {
    const a = values.get(first.key);
    const b = values.get(second.key);
    if (a == null || b == null) return Number(a == null) - Number(b == null);
    return compare(a, b) * (descending ? -1 : 1);
  });
}

function read(row: unknown, key: string) {
  return (row as Record<string, unknown>)[key];
}

export function SketchTable<Row>({
  caption,
  hideCaption = false,
  columns,
  rows,
  rowKey,
  sort,
  defaultSort,
  onSortChange,
  empty = "Nothing here yet.",
  size = "md",
  color = "oklch(0.65 0.19 40)",
  border = true,
  sag = 9,
  speed = 1,
  className,
  style,
  ...props
}: SketchTableProps<Row>) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const table = useRef<Table>(null);
  const [own, setOwn] = useState(defaultSort);
  const [scrolls, setScrolls] = useState(false);

  const current = sort ?? own;
  const descending = current?.startsWith("-") ?? false;
  const sorted = columns.findIndex(
    ({ key }) => key === (descending ? current!.slice(1) : current),
  );
  const keyed = rows.map((row, index): Keyed<Row> => ({
    row,
    key: rowKey?.(row) ?? index,
  }));
  const shown =
    sorted < 0 ? keyed : sortRows(keyed, columns[sorted], descending);

  useLayoutEffect(() => {
    const instance = createTable(frame.current!, id, setScrolls);
    table.current = instance;
    return () => instance.destroy();
  }, [id]);

  // Before the next paint, so that the rows are not seen in their new places first.
  useLayoutEffect(() => {
    table.current?.set({ sag, speed });
    table.current?.update();
  });

  function toggle(key: string, index: number) {
    const next = index === sorted && !descending ? `-${key}` : key;
    setOwn(next);
    onSortChange?.(next);
  }

  const large = size === "lg";
  const cell = join(
    "relative border-zinc-400 bg-white group-data-drawn/table:border-transparent forced-colors:border-[CanvasText]!",
    large ? "px-4 first:ps-7 last:pe-7" : "px-3 first:ps-5 last:pe-5",
  );

  return (
    <div
      {...props}
      className={join(
        "flex w-full min-w-0 flex-col gap-3 text-start text-zinc-900",
        // The ink draws the mark and the arrow. It is the chosen color, darkened when
        // needed so that a pale color still has 3:1 contrast on white (WCAG 1.4.11).
        "[--sketch-ink:var(--sketch)] supports-[color:oklch(from_red_l_c_h)]:[--sketch-ink:oklch(from_var(--sketch)_min(l,0.6)_min(c,0.2)_h/1)]",
        "forced-colors:[--sketch-ink:Highlight]!",
        large ? "text-lg" : "text-base",
        className,
      )}
      style={{ "--sketch": color, ...style } as CSSProperties}
    >
      <div
        id={`${id}-caption`}
        className={join(
          "font-semibold",
          large && "text-xl",
          hideCaption && "sr-only",
        )}
      >
        {caption}
      </div>
      <div
        ref={frame}
        className={join(
          "group/table relative isolate rounded-2xl border bg-white",
          border
            ? "border-zinc-500 data-drawn:border-transparent forced-colors:border-[CanvasText]!"
            : "border-transparent",
        )}
      >
        <div
          // A table that is too wide can be scrolled with the keyboard.
          {...(scrolls && {
            role: "region",
            tabIndex: 0,
            "aria-labelledby": `${id}-caption`,
          })}
          className="isolate overflow-x-auto overflow-y-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--sketch-ink)"
        >
          <div className="relative">
            <table
              aria-labelledby={`${id}-caption`}
              className="w-full border-separate border-spacing-0"
            >
              <thead>
                <tr>
                  {columns.map(({ key, header, align, sortable }, index) => (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={
                        index === sorted
                          ? descending
                            ? "descending"
                            : "ascending"
                          : undefined
                      }
                      className={join(
                        cell,
                        // Above the rows, which can swing over their place.
                        "z-10 border-b-2 font-semibold whitespace-nowrap",
                        align === "end" ? "text-end" : "text-start",
                        !sortable && (large ? "py-4" : "py-3"),
                        sortable && "py-1",
                      )}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => toggle(key, index)}
                          className={join(
                            "-mx-2 inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg px-2 text-inherit",
                            "hover:bg-zinc-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--sketch-ink)",
                            large ? "min-h-13" : "min-h-11",
                            // The arrow goes before the text, which lines up with the cells.
                            align === "end" && "flex-row-reverse",
                          )}
                        >
                          {header}
                          <Arrow
                            way={
                              index !== sorted
                                ? undefined
                                : descending
                                  ? "down"
                                  : "up"
                            }
                            large={large}
                            speed={speed}
                          />
                        </button>
                      ) : (
                        header
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map(({ row, key }) => (
                  <tr key={key} data-row="" className="group/row">
                    {columns.map((column, index) => {
                      const Cell = index ? "td" : "th";
                      return (
                        <Cell
                          key={column.key}
                          scope={index ? undefined : "row"}
                          className={join(
                            cell,
                            "border-b group-last/row:border-b-0",
                            large ? "py-4" : "py-3",
                            index ? "font-normal" : "font-medium",
                            column.align === "end"
                              ? "text-end tabular-nums"
                              : "text-start",
                          )}
                        >
                          {column.render
                            ? column.render(row)
                            : (read(row, column.key) as ReactNode)}
                        </Cell>
                      );
                    })}
                  </tr>
                ))}
                {!shown.length && (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className={join(
                        "text-center text-zinc-600",
                        large ? "px-7 py-12" : "px-5 py-9",
                      )}
                    >
                      {empty}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <svg
              aria-hidden="true"
              width="1"
              height="1"
              fill="none"
              strokeLinecap="round"
              className="pointer-events-none absolute top-0 left-0 z-20 hidden overflow-visible group-data-drawn/table:block forced-colors:hidden!"
            >
              <g>
                {/* One line under the header, and one between each two rows. */}
                {Array.from({ length: Math.max(1, shown.length) }, (_, index) => (
                  <path
                    key={index}
                    strokeWidth={index ? 1.3 : 2}
                    className={index ? "stroke-zinc-400" : "stroke-zinc-700"}
                  />
                ))}
              </g>
              <path strokeWidth="4.5" stroke="var(--sketch-ink)" />
            </svg>
          </div>
        </div>
        <svg
          aria-hidden="true"
          className={join(
            "pointer-events-none absolute -inset-px z-10 size-[calc(100%+2px)] overflow-visible forced-colors:hidden",
            !border && "hidden",
          )}
        >
          <path
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-zinc-500"
          />
        </svg>
      </div>
    </div>
  );
}

/** Points up for ascending and down for descending. Two small ones mean "can be sorted". */
function Arrow({
  way,
  large,
  speed,
}: {
  way?: "up" | "down";
  large: boolean;
  speed: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-10 -10 20 20"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={way ? 2.6 : 1.8}
      style={{
        rotate: way === "down" ? "180deg" : "0deg",
        // Only an arrow that turns over, not one that appears or goes.
        transitionDuration: way && `${0.45 / Math.max(speed, 0.05)}s`,
      }}
      className={join(
        "shrink-0 overflow-visible ease-[cubic-bezier(0.3,1.9,0.5,1)] motion-reduce:transition-none",
        way ? "stroke-(--sketch-ink) transition-[rotate]" : "stroke-zinc-500",
        large ? "size-5" : "size-4",
      )}
    >
      {way ? (
        <path d="M.3 8.4C-.5 3 .6-3 0-8M-5.8-2.4C-3.6-4.2-1.5-6.3 .1-8.4C1.7-6.3 3.6-4.3 5.9-2.7" />
      ) : (
        <path d="M-4.2-3.2C-2.6-4.6-1.2-6 0-7.6C1.3-6 2.6-4.7 4.3-3.4M-4.3 3.4C-2.6 4.7-1.3 6 0 7.6C1.2 6 2.6 4.6 4.2 3.2" />
      )}
    </svg>
  );
}

type Table = ReturnType<typeof createTable>;

const STEP = 1 / 480;
/** Each line is a row of points that pull on their neighbors. The ends are tied. */
const POINTS = 41;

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

/** The box drawn with one stroke of a pen: a little uneven, with ends that overlap. */
function sketchBox(width: number, height: number, corner: number, hash: number) {
  const length = 2 * (width + height);
  const count = Math.max(40, Math.round(length / 5));
  const edge = outline(width, height, corner, count);
  const points = Array.from({ length: count + 6 }, (_, index) => {
    const { x, y, nx, ny } = edge[(3 + (hash % 5) + index) % count];
    const out =
      0.9 * Math.sin((index * 5) / 41 + hash) +
      0.5 * Math.sin((index * 5) / 17 + hash * 2) +
      3.4 * (index / count - 0.5);
    return `${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

type Line = {
  y: number;
  /** How far each point of the line is from its place, and how fast it moves. */
  offset: Float64Array;
  velocity: Float64Array;
  awake: boolean;
};

/** A cell on its way to its new place. */
type Cell = {
  node: HTMLElement;
  /** The middle of its column, and half of its width. */
  x: number;
  reach: number;
  /** The middle of the place that it goes to. */
  home: number;
  /** How far it still has to go, and how far it had to go in the last frame. */
  value: number;
  before: number;
  velocity: number;
  /** The side it comes from: -1 from above, 1 from below. */
  side: number;
  frequency: number;
};

/** An end of the mark under the sorted header. */
type End = { value: number; velocity: number; target: number; frequency: number };

/**
 * Ties the rows to pen lines. When the order changes, the sorted column sets off
 * first and drags the other cells after it, so each row whips to its new place.
 * It plucks every line that it crosses. A cursor that crosses a line strums it.
 */
function createTable(
  root: HTMLElement,
  seed: string,
  onScrolls: (scrolls: boolean) => void,
) {
  const [scroller, drawing] = root.children;
  const [table, ink] = scroller.firstElementChild!.children as unknown as [
    HTMLTableElement,
    SVGSVGElement,
  ];
  const [paths, mark] = ink.children;
  const border = drawing.firstElementChild!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  let options = { sag: 0, speed: 1 };
  let width = 0;
  let lines: Line[] = [];
  /** The rows in their order, and where each one is. */
  let tops = new Map<HTMLTableRowElement, number>();
  const cells = new Map<HTMLElement, Cell>();
  const left: End = { value: 0, velocity: 0, target: 0, frequency: 30 };
  const right: End = { value: 0, velocity: 0, target: 0, frequency: 30 };
  let marked: HTMLElement | null = null;
  let cursor: { x: number; y: number; time: number } | null = null;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function findRows() {
    return Array.from(table.tBodies[0].rows).filter((row) => "row" in row.dataset);
  }

  /** Finds the places of the rows, the lines and the sorted header. */
  function measure() {
    const box = table.getBoundingClientRect();
    width = table.offsetWidth;
    // A parent may be scaled, such as a dialog that is opening.
    const scale = box.width / width || 1;
    tops = new Map(
      findRows().map((row) => [
        row,
        (row.getBoundingClientRect().top - box.top) / scale,
      ]),
    );
    const places = tops.size
      ? [...tops.values()]
      : [table.tHead!.getBoundingClientRect().height / scale];
    lines = places.map((y, index) => ({
      offset: lines[index]?.offset ?? new Float64Array(POINTS),
      velocity: lines[index]?.velocity ?? new Float64Array(POINTS),
      awake: lines[index]?.awake ?? false,
      y,
    }));
    for (const cell of cells.values()) {
      const row = cell.node.parentElement as HTMLTableRowElement;
      cell.home = (tops.get(row) ?? 0) + row.offsetHeight / 2;
    }
  }

  /** Sends the mark to the sorted header. */
  function aim() {
    const header = table.tHead!.querySelector<HTMLElement>("[aria-sort]");
    const before = marked;
    marked = header;
    if (!header) return;
    const from = left.target;
    left.target = header.offsetLeft + 6;
    right.target = header.offsetLeft + header.offsetWidth - 6;
    if (!before) {
      // The first mark grows from the middle of the header.
      left.value = right.value = (left.target + right.target) / 2;
      left.velocity = right.velocity = 0;
    }
    if (before !== header) {
      const ahead = left.target > from;
      left.frequency = before && ahead ? 17 : 32;
      right.frequency = before && !ahead ? 17 : 32;
    }
  }

  function draw() {
    lines.forEach((_, index) => drawLine(index));
    drawMark();
  }

  /** The height of a line at a point, with the uneven hand that drew it. */
  function findHeight(index: number, x: number) {
    const { y, offset } = lines[index];
    const own = hash + index * 3.7;
    const place = Math.min(Math.max(x / (width || 1), 0), 1) * (POINTS - 1);
    const at = Math.min(Math.floor(place), POINTS - 2);
    const bend = offset[at] + (offset[at + 1] - offset[at]) * (place - at);
    const limit = Math.max(options.sag, 0);
    return (
      y +
      0.7 * Math.sin(x / 37 + own) +
      0.4 * Math.sin(x / 15 + own * 2) +
      (limit ? limit * Math.tanh(bend / limit) : 0)
    );
  }

  function stroke(index: number, from: number, to: number) {
    const count = Math.max(2, Math.round((to - from) / 8));
    const points = Array.from({ length: count + 1 }, (_, step) => {
      const x = from + ((to - from) * step) / count;
      return `${x.toFixed(1)} ${findHeight(index, x).toFixed(2)}`;
    });
    return `M${points.join("L")}`;
  }

  function drawLine(index: number) {
    if (width) paths.children[index]?.setAttribute("d", stroke(index, 1, width - 1));
  }

  function drawMark() {
    // It stays on the line when it swings past the last header.
    const from = Math.max(left.value, 2);
    const to = Math.min(right.value, width - 2);
    mark.setAttribute("d", marked && to - from > 1 ? stroke(0, from, to) : "");
  }

  /** Bends a line at a place, as a finger on a string does. */
  function pluck(line: Line, x: number, reach: number, force: number) {
    if (options.sag <= 0) return;
    line.awake = true;
    for (let index = 1; index < POINTS - 1; index++) {
      const away = ((index / (POINTS - 1)) * width - x) / reach;
      line.velocity[index] += force * Math.exp(-away * away);
    }
  }

  function simulate(dt: number) {
    for (const cell of cells.values()) {
      const { frequency } = cell;
      cell.velocity +=
        (-frequency * frequency * cell.value - 1.24 * frequency * cell.velocity) * dt;
      cell.value += cell.velocity * dt;
    }
    for (const end of [left, right]) {
      const { frequency } = end;
      end.velocity +=
        (frequency * frequency * (end.target - end.value) -
          1.1 * frequency * end.velocity) *
        dt;
      end.value += end.velocity * dt;
    }
    for (const { offset, velocity, awake } of lines) {
      if (!awake) continue;
      for (let index = 1; index < POINTS - 1; index++) {
        velocity[index] +=
          (85000 * (offset[index - 1] + offset[index + 1] - 2 * offset[index]) +
            40 * (velocity[index - 1] + velocity[index + 1] - 2 * velocity[index]) -
            9 * velocity[index]) *
          dt;
      }
      for (let index = 1; index < POINTS - 1; index++) {
        offset[index] += velocity[index] * dt;
      }
    }
  }

  /** Plucks the lines that the cells have crossed since the last frame. */
  function cross() {
    for (const cell of cells.values()) {
      const from = cell.home + cell.before;
      const to = cell.home + cell.value;
      cell.before = cell.value;
      for (const line of lines) {
        if (from < line.y === to < line.y) continue;
        pluck(line, cell.x, cell.reach, 260 * Math.tanh(cell.velocity / 700));
      }
    }
  }

  function place({ node, value, side }: Cell) {
    // A cell swings only a little past its place, so that it hides no other row.
    const past = value * side < 0;
    const shown = past ? 7 * Math.tanh(value / 7) : value;
    node.style.transform = `translateY(${shown.toFixed(2)}px)`;
  }

  function release(cell: Cell) {
    cell.node.style.transform = cell.node.style.zIndex = "";
    cells.delete(cell.node);
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    cross();

    for (const cell of cells.values()) {
      if (Math.abs(cell.value) < 0.15 && Math.abs(cell.velocity) < 4) release(cell);
      else place(cell);
    }
    lines.forEach((line, index) => {
      if (!line.awake) return;
      if (
        line.offset.every((value) => Math.abs(value) < 0.06) &&
        line.velocity.every((value) => Math.abs(value) < 3)
      ) {
        line.offset.fill(0);
        line.velocity.fill(0);
        line.awake = false;
      }
      drawLine(index);
    });
    drawMark();

    const marking = [left, right].some(
      (end) => Math.abs(end.target - end.value) > 0.1 || Math.abs(end.velocity) > 4,
    );
    if (cells.size || (marked && marking) || lines.some(({ awake }) => awake)) {
      start();
    } else {
      settle();
    }
  }

  function start() {
    frame ||= requestAnimationFrame(tick);
  }

  /** Puts everything in its final place, with no motion. */
  function settle() {
    cancelAnimationFrame(frame);
    frame = last = pending = 0;
    cells.forEach(release);
    measure();
    aim();
    for (const end of [left, right]) {
      end.value = end.target;
      end.velocity = 0;
    }
    for (const line of lines) {
      line.offset.fill(0);
      line.velocity.fill(0);
      line.awake = false;
    }
    draw();
  }

  /** Looks for rows that changed places. */
  function update() {
    const before = tops;
    const order = [...before.keys()];
    const rows = findRows();
    const moved =
      rows.length !== order.length || rows.some((row, index) => row !== order[index]);
    const header = table.tHead!.querySelector("[aria-sort]");
    if (!moved && header === marked) {
      // The size of the text may have changed.
      return frame ? undefined : settle();
    }
    if (reducedMotion.matches) {
      settle();
      if (moved) table.tBodies[0].animate([{ opacity: 0.2 }, {}], 150);
      return;
    }

    for (const cell of cells.values()) if (!cell.node.isConnected) release(cell);
    measure();
    aim();
    draw();
    const lead = header ? (header as HTMLTableCellElement).cellIndex : 0;
    const top = table.getBoundingClientRect().top;
    for (const [row, now] of tops) {
      const distance = (before.get(row) ?? now) - now;
      if (!distance) continue;
      // A row that nobody can see now or later does not need to travel.
      const [high, low] = [Math.min(now, now + distance), Math.max(now, now + distance)];
      if (top + low + row.offsetHeight < 0 || top + high > innerHeight) {
        for (const node of row.cells) {
          const cell = cells.get(node);
          if (cell) release(cell);
        }
        continue;
      }
      Array.from(row.cells).forEach((node, index) => {
        const old = cells.get(node);
        const value = (old?.value ?? 0) + distance;
        const cell: Cell = {
          node,
          x: node.offsetLeft + node.offsetWidth / 2,
          reach: Math.max(node.offsetWidth / 2, 12),
          home: now + row.offsetHeight / 2,
          value,
          before: value,
          velocity: old?.velocity ?? 0,
          side: Math.sign(value) || 1,
          frequency: 19 * Math.max(0.5, 0.86 ** Math.abs(index - lead)),
        };
        cells.set(node, cell);
        // The rows that go up pass over those that go down.
        node.style.zIndex = value > 0 ? "2" : "1";
        place(cell);
      });
    }
    start();
  }

  /** A cursor that goes from one side of a line to the other strums it. */
  function strum(event: PointerEvent) {
    const from = cursor;
    cursor = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!from || event.pointerType === "touch" || options.sag <= 0) return;
    if (reducedMotion.matches || from.y === cursor.y) return;
    const box = root.getBoundingClientRect();
    const middle = (from.x + cursor.x) / 2;
    if (middle < box.left || middle > box.right) return;
    const { left, top } = table.getBoundingClientRect();
    const seconds = Math.max(cursor.time - from.time, 4) / 1000;
    const force = 300 * Math.tanh((cursor.y - from.y) / seconds / 700);
    for (const line of lines) {
      const y = top + line.y;
      if (from.y < y === cursor.y < y) continue;
      pluck(line, middle - left, width * 0.07, force);
      start();
    }
  }

  const resize = new ResizeObserver(() => {
    const { offsetWidth, offsetHeight } = root;
    const corner = parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0;
    if (offsetWidth) {
      border.setAttribute("d", sketchBox(offsetWidth, offsetHeight, corner, hash));
    }
    onScrolls(scroller.scrollWidth > scroller.clientWidth + 1);
    if (!frame) return settle();
    measure();
    aim();
    draw();
  });
  resize.observe(root);
  resize.observe(table);
  settle();
  root.dataset.drawn = "";
  window.addEventListener("pointermove", strum, { passive: true });

  return {
    update,
    set({ sag, speed }: typeof options) {
      options = { sag, speed: Math.max(speed, 0.05) };
    },
    destroy() {
      cancelAnimationFrame(frame);
      cells.forEach(release);
      resize.disconnect();
      window.removeEventListener("pointermove", strum);
      delete root.dataset.drawn;
    },
  };
}
