import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { clsx } from "clsx";
import { X } from "lucide-react";
import { doctorById, initials, type Method, type Status } from "./data";
import { useDemo } from "./DemoContext";

const STATUS_LABELS: Record<Status, [es: string, en: string]> = {
  pending: ["Por confirmar", "Unconfirmed"],
  confirmed: ["Confirmada", "Confirmed"],
  waiting: ["En sala", "Waiting"],
  inroom: ["En consulta", "With doctor"],
  done: ["Atendida", "Seen"],
  noshow: ["No asistió", "No-show"],
  cancelled: ["Cancelada", "Cancelled"],
};

const METHOD_LABELS: Record<Method, [es: string, en: string]> = {
  mobile: ["Pago móvil", "Mobile payment"],
  transfer: ["Zelle", "Bank transfer"],
  cash: ["Efectivo", "Cash"],
  card: ["Punto de venta", "Card"],
};

export const METHODS = Object.keys(METHOD_LABELS) as Method[];

export function useLabels() {
  const { t } = useDemo();
  return {
    status: (status: Status) => t(...STATUS_LABELS[status]),
    method: (method: Method) => t(...METHOD_LABELS[method]),
  };
}

export const statusColor = (status: Status) =>
  `var(--st-${status === "cancelled" ? "noshow" : status})`;

export function StatusChip({ status }: { status: Status }) {
  const labels = useLabels();
  return (
    <span
      style={{ "--st": statusColor(status) } as CSSProperties}
      className="demo-chip inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: statusColor(status) }}
      />
      {labels.status(status)}
    </span>
  );
}

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  kind?: "main" | "quiet" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
  label?: string;
}

export function Button({
  children,
  onClick,
  kind = "quiet",
  type = "button",
  disabled,
  className,
  label,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-[background-color,transform] active:scale-[0.98] disabled:opacity-40",
        kind === "main" && "bg-ui-accent text-white hover:bg-ui-accent-hover",
        kind === "quiet" && "border border-ui-line bg-ui-card hover:bg-ui-sunken",
        kind === "ghost" && "text-ui-soft hover:bg-ui-sunken hover:text-ui-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Card({
  title,
  note,
  action,
  children,
  className,
}: {
  title?: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("demo-card min-w-0 p-4 sm:p-5", className)}>
      {title && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {note && <p className="mt-0.5 text-sm text-ui-soft">{note}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Avatar({
  name,
  doctorId,
  size = 36,
}: {
  name: string;
  doctorId?: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-ui-tint font-semibold text-ui-accent-ink"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        boxShadow: doctorId
          ? `0 0 0 2px var(--ui-card), 0 0 0 4px ${doctorById(doctorId).color}`
          : undefined,
      }}
    >
      {initials(name.replace(/^Dra?\. /, ""))}
    </span>
  );
}

interface SegmentedProps<T extends string | number> {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={clsx(
        "inline-flex max-w-full overflow-x-auto rounded-xl bg-ui-sunken p-1 [scrollbar-width:none]",
        className
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={clsx(
            "flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            option.value === value
              ? "bg-ui-card text-ui-ink shadow-sm"
              : "text-ui-soft hover:text-ui-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const fieldClass =
  "w-full min-h-10 rounded-lg border border-ui-line bg-ui-card px-3 text-base text-ui-ink placeholder:text-ui-soft sm:text-sm";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** A panel attached to the right edge instead of a centered window. */
  side?: boolean;
  /** For content that draws its own header. */
  bare?: boolean;
  className?: string;
}

export function Dialog({ title, onClose, children, side, bare, className }: DialogProps) {
  const { t } = useDemo();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // On phones this would open the keyboard over the form.
    if (window.matchMedia("(pointer: fine)").matches) {
      dialog.querySelector<HTMLElement>("[data-focus]")?.focus();
    }
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={clsx(
        "demo-dialog bg-ui-card p-0 text-ui-ink shadow-2xl",
        side
          ? "demo-slide my-0 ml-auto mr-0 h-dvh max-h-none w-full max-w-md sm:rounded-l-2xl"
          : "demo-rise m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] rounded-2xl",
        !side && !className && "max-w-md",
        className
      )}
    >
      {bare ? (
        children
      ) : (
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <Button kind="ghost" onClick={onClose} label={t("Cerrar", "Close")} className="-mr-2 px-2">
              <X size={18} />
            </Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Page title with its actions. */
export function PageHeader({
  title,
  note,
  children,
  className,
}: {
  title: string;
  note?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={clsx("mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight first-letter:uppercase">
          {title}
        </h1>
        {note && <p className="mt-1 text-ui-soft">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
