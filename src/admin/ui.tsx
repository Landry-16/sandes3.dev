/** Small building blocks of the backoffice. */
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Sortable from "sortablejs";

export function Switch({ on, label, onChange, small }: { on: boolean; label: string; onChange: (on: boolean) => void; small?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      class={`switch${on ? " on" : ""}${small ? " small" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
    >
      <span class="track">
        <span class="knob" />
      </span>
      <span class="switch-label">{label}</span>
    </button>
  );
}

export function Field({
  label,
  value,
  onInput,
  area,
  rows,
  placeholder,
  type = "text",
  hint,
}: {
  label: string;
  value: string | number | undefined;
  onInput: (value: string) => void;
  area?: boolean;
  rows?: number;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <label class="field">
      <span class="field-label">{label}</span>
      {area ? (
        <textarea rows={rows ?? 4} value={value ?? ""} placeholder={placeholder} onInput={(e) => onInput(e.currentTarget.value)} />
      ) : (
        <input type={type} value={value ?? ""} placeholder={placeholder} onInput={(e) => onInput(e.currentTarget.value)} />
      )}
      {hint && <span class="field-hint">{hint}</span>}
    </label>
  );
}

export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T | undefined; onChange: (v: T) => void }) {
  return (
    <div class="field">
      <span class="field-label">{label}</span>
      <div class="chips">
        {options.map((o) => (
          <button type="button" class={`chip${o === value ? " on" : ""}`} aria-pressed={o === value} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TagInput({ label, values, onChange, placeholder = "+ Ajouter" }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState("");
  const add = () => {
    const v = text.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setText("");
  };
  return (
    <div class="field">
      <span class="field-label">{label}</span>
      <div class="chips">
        {values.map((v) => (
          <span class="chip on tag">
            {v}
            <button type="button" aria-label={`Retirer ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
              ×
            </button>
          </span>
        ))}
        <input
          class="tag-input"
          value={text}
          placeholder={placeholder}
          onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
      </div>
    </div>
  );
}

/**
 * A list whose children can be dragged by their [data-handle] element. The DOM move is undone
 * at once and reported through onSort, so Preact stays in charge of the order.
 */
export function SortableList({ children, onSort, disabled, class: className }: { children: ComponentChildren; onSort: (from: number, to: number) => void; disabled?: boolean; class?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onSortRef = useRef(onSort);
  onSortRef.current = onSort;
  useEffect(() => {
    if (!ref.current) return;
    const sortable = Sortable.create(ref.current, {
      handle: "[data-handle]",
      animation: 160,
      ghostClass: "drag-ghost",
      chosenClass: "drag-chosen",
      dragClass: "drag-moving",
      disabled,
      onEnd(evt) {
        const { oldIndex, newIndex, item, from } = evt;
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return;
        from.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] ?? null);
        onSortRef.current(oldIndex, newIndex);
      },
    });
    return () => sortable.destroy();
  }, [disabled]);
  return (
    <div ref={ref} class={className}>
      {children}
    </div>
  );
}

export const move = <T,>(list: T[], from: number, to: number): T[] => {
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
};

export function Grip() {
  return (
    <span class="grip" data-handle title="Glisser pour réordonner" aria-hidden="true">
      <svg width="14" height="20" viewBox="0 0 14 20">
        <g fill="currentColor">
          <circle cx="4" cy="4" r="1.6" />
          <circle cx="10" cy="4" r="1.6" />
          <circle cx="4" cy="10" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="4" cy="16" r="1.6" />
          <circle cx="10" cy="16" r="1.6" />
        </g>
      </svg>
    </span>
  );
}

/** Two clicks to confirm, no dialog. */
export function ConfirmButton({ label, confirm, onConfirm, class: className = "link danger" }: { label: string; confirm: string; onConfirm: () => void; class?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <button type="button" class={className} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirm : label}
    </button>
  );
}
