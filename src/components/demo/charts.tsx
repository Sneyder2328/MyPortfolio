import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { clsx } from "clsx";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useDemo } from "./DemoContext";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width))
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Round axis values that cover the data in about four steps. */
function axis(min: number, max: number) {
  const rough = (max - min || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  const from = Math.floor(min / step) * step;
  const ticks = [];
  for (let value = from; value < max + step; value += step) ticks.push(value);
  return ticks;
}

export interface Series {
  name: string;
  color: string;
  values: number[];
  area?: boolean;
}

interface TrendChartProps {
  title: string;
  labels: string[];
  series: Series[];
  format: (value: number) => string;
  height?: number;
  /** Start the axis near the data. Only for measures where zero means nothing. */
  zoomed?: boolean;
  /** Names each line at its end instead of in a legend. */
  endLabels?: boolean;
}

export function TrendChart({
  title,
  labels,
  series,
  format,
  height = 230,
  zoomed,
  endLabels,
}: TrendChartProps) {
  const { t } = useDemo();
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const gradient = useId();
  const all = series.flatMap((s) => s.values);
  const ticks = axis(zoomed ? Math.min(...all) : 0, Math.max(...all));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const left = Math.max(...ticks.map((tick) => format(tick).length)) * 7 + 10;
  const right = endLabels ? 76 : 10;
  const top = 10;
  const plot = height - top - 26;
  const last = labels.length - 1;
  const x = (index: number) =>
    left + (last ? (index / last) * (width - left - right) : 0);
  const y = (value: number) => top + plot - ((value - low) / (high - low)) * plot;
  const line = (values: number[]) =>
    values.map((value, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(value).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor((width - left) / 74))));

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((index) => Math.min(last, Math.max(0, (index ?? last) + step)));
  };

  return (
    <div>
      {series.length > 1 && !endLabels && (
        <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ui-soft">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <span className="h-0.5 w-4 rounded" style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div
        ref={ref}
        role="group"
        aria-label={`${title}. ${t("Usa las flechas para recorrer los valores", "Use the arrow keys to read the values")}`}
        tabIndex={0}
        className="relative rounded-lg"
        style={{ height }}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((index) => index ?? last)}
        onBlur={() => setActive(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const ratio = (event.clientX - box.left - left) / (width - left - right);
          setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
        }}
        onPointerLeave={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block">
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={series[0].color} stopOpacity="0.2" />
                <stop offset="1" stopColor={series[0].color} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--ui-line)" />
                <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="var(--ui-soft)">
                  {format(tick)}
                </text>
              </g>
            ))}
            {labels.map((label, i) =>
              (last - i) % every === 0 && x(i) > left + 14 ? (
                <text
                  key={i}
                  x={x(i)}
                  y={height - 6}
                  textAnchor={i === last && !endLabels ? "end" : "middle"}
                  fontSize="12"
                  fill="var(--ui-soft)"
                >
                  {label}
                </text>
              ) : null
            )}
            <g key={labels.length + labels[0]} className="demo-reveal">
              {[...series].reverse().map((s) => (
                <g key={s.name}>
                  {s.area && (
                    <path
                      d={`${line(s.values)}L${x(last)} ${y(low)}L${x(0)} ${y(low)}Z`}
                      fill={`url(#${gradient})`}
                    />
                  )}
                  <path
                    d={line(s.values)}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
            {endLabels &&
              series.map((s) => (
                <text key={s.name} x={x(last) + 10} y={y(s.values[last]) + 4} fontSize="12" fill="var(--ui-ink)">
                  {s.name}
                </text>
              ))}
            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={top} y2={top + plot} stroke="var(--ui-soft)" strokeOpacity="0.5" />
            )}
            {series.map((s) =>
              [active ?? last].map((i) => (
                <circle key={s.name} cx={x(i)} cy={y(s.values[i])} r="4.5" fill={s.color} stroke="var(--ui-card)" strokeWidth="2" />
              ))
            )}
          </svg>
        )}
        {active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 rounded-lg border border-ui-line bg-ui-card px-3 py-2 text-sm shadow-lg"
            style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
          >
            <p className="mb-1 whitespace-nowrap text-xs text-ui-soft">{labels[active]}</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-2 whitespace-nowrap">
                <span className="h-0.5 w-3 rounded" style={{ background: s.color }} />
                <strong className="tabular-nums">{format(s.values[active])}</strong>
                <span className="text-ui-soft">{s.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function Sparkline({ values, color = "var(--c1)" }: { values: number[]; color?: string }) {
  const high = Math.max(...values, 1);
  const points = values.map(
    (value, i) => [(i / (values.length - 1)) * 94 + 1, 27 - (value / high) * 22] as const
  );
  const [endX, endY] = points[points.length - 1];
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-24" aria-hidden="true">
      <path
        d={points.map(([px, py], i) => `${i ? "L" : "M"}${px} ${py}`).join("")}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        className="demo-reveal"
      />
      <circle cx={endX} cy={endY} r="3" fill={color} />
    </svg>
  );
}

export function Delta({
  value,
  unit = "%",
  goodWhenDown,
}: {
  value: number;
  unit?: string;
  goodWhenDown?: boolean;
}) {
  const rounded = Math.round(value);
  const isGood = goodWhenDown ? rounded <= 0 : rounded >= 0;
  const Icon = rounded >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-0.5 text-sm font-medium">
      <Icon size={15} style={{ color: `var(--st-${isGood ? "done" : "noshow"})` }} aria-hidden="true" />
      {rounded > 0 ? "+" : ""}
      {rounded}
      {unit}
    </span>
  );
}

export function Stat({
  label,
  value,
  children,
  spark,
  onClick,
}: {
  label: string;
  value: string;
  children?: ReactNode;
  spark?: number[];
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="block text-sm text-ui-soft">{label}</span>
      <span className="mt-1 flex items-end justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</span>
        {spark && (
          <span className="hidden sm:block">
            <Sparkline values={spark} />
          </span>
        )}
      </span>
      {children && (
        <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ui-soft">
          {children}
        </span>
      )}
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="demo-card flex flex-col items-stretch justify-start p-4 text-left transition-transform hover:-translate-y-0.5"
    >
      {content}
    </button>
  ) : (
    <div className="demo-card p-4">{content}</div>
  );
}

export interface BarRow {
  label: string;
  value: number;
  text: string;
  detail?: string;
  color?: string;
}

export function BarRows({ rows }: { rows: BarRow[] }) {
  const high = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-1">
      {rows.map((row) => (
        <li
          key={row.label}
          tabIndex={0}
          className="group relative -mx-2 rounded-lg px-2 py-1.5 hover:bg-ui-sunken focus-visible:bg-ui-sunken"
        >
          <p className="mb-1.5 flex justify-between gap-3 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="shrink-0 tabular-nums">
              {row.detail && (
                <span className="mr-2 text-ui-soft opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {row.detail}
                </span>
              )}
              <span className="font-medium">{row.text}</span>
            </span>
          </p>
          <div
            className="demo-grow h-2.5 rounded-r"
            style={{
              width: `${Math.max(1, (100 * row.value) / high)}%`,
              background: row.color ?? "var(--c1)",
            }}
          />
        </li>
      ))}
    </ul>
  );
}

interface HeatmapProps {
  title: string;
  rows: string[];
  columns: string[];
  /** Share from 0 to 1, or null where there is no data. */
  values: (number | null)[][];
}

export function Heatmap({ title, rows, columns, values }: HeatmapProps) {
  const { t } = useDemo();
  const shade = (value: number) =>
    `color-mix(in oklab, var(--c1) ${Math.round(8 + value * 92)}%, var(--ui-card))`;
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <div>
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-xs text-ui-soft">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr>
            <td className="w-9" />
            {columns.map((column) => (
              <th key={column} scope="col" className="pb-1 font-normal">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={row}>
              <th scope="row" className="pr-1 text-left font-normal capitalize">
                {row}
              </th>
              {values[r].map((value, c) => (
                <td key={columns[c]} className="p-0">
                  {value === null ? (
                    <div className="demo-closed h-8 rounded" title={t("Cerrado", "Closed")} />
                  ) : (
                    <div
                      className="group relative h-8 rounded transition-transform hover:z-10 hover:scale-110"
                      style={{ background: shade(value) }}
                    >
                      <span className="sr-only">{percent(value)}</span>
                      <span
                        aria-hidden="true"
                        className={clsx(
                          "pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-ui-line bg-ui-card px-2.5 py-1.5 text-ui-soft shadow-lg group-hover:block"
                        )}
                      >
                        <strong className="text-sm text-ui-ink">{percent(value)}</strong>{" "}
                        {row}, {columns[c]}
                      </span>
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-2 text-xs text-ui-soft">
        {t("Libre", "Free")}
        <span
          className="h-2 w-28 rounded"
          style={{ background: `linear-gradient(90deg, ${shade(0)}, ${shade(1)})` }}
        />
        {t("Lleno", "Full")}
      </div>
    </div>
  );
}
