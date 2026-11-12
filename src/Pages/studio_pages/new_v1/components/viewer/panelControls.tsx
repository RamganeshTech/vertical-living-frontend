import { useCallback, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ColourOption } from "../../catalog/finishCatalog";
import { formatLength, parseTypedLength } from "../../planReader/lengthParsing";
import type { LengthDisplayUnit } from "../../planReader/lengthParsing";
import { notifyStudioError } from "../../utils/studioNotifications";

/** Section tints from the spec ("tinted section colours"): each part of the room has its own colour. */
export const SECTION_TINTS = {
  room: { header: "bg-blue-50 text-blue-900", icon: "bg-blue-600", border: "border-blue-200" },
  walls: { header: "bg-violet-50 text-violet-900", icon: "bg-violet-600", border: "border-violet-200" },
  floor: { header: "bg-amber-50 text-amber-900", icon: "bg-amber-600", border: "border-amber-200" },
  ceiling: { header: "bg-teal-50 text-teal-900", icon: "bg-teal-600", border: "border-teal-200" },
  openings: { header: "bg-rose-50 text-rose-900", icon: "bg-rose-600", border: "border-rose-200" },
  furniture: { header: "bg-emerald-50 text-emerald-900", icon: "bg-emerald-600", border: "border-emerald-200" },
  lighting: { header: "bg-yellow-50 text-yellow-900", icon: "bg-amber-500", border: "border-amber-200" },
  electrical: { header: "bg-sky-50 text-sky-900", icon: "bg-sky-600", border: "border-sky-200" },
  studio: { header: "bg-slate-100 text-slate-900", icon: "bg-slate-700", border: "border-slate-200" },
} as const;

export type SectionTint = keyof typeof SECTION_TINTS;

interface PanelSectionProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  tint: SectionTint;
  isOpen: boolean;
  onToggle: () => void;
  sectionId: string;
  children: ReactNode;
}

export const PanelSection = ({ title, subtitle, icon: Icon, tint, isOpen, onToggle, sectionId, children }: PanelSectionProps) => {
  const tintClasses = SECTION_TINTS[tint];
  return (
    <section id={sectionId} className={`overflow-hidden rounded-xl border ${tintClasses.border} bg-white`}>
      <button type="button" onClick={onToggle} className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left ${tintClasses.header}`} aria-expanded={isOpen}>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white ${tintClasses.icon}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          {subtitle && <span className="block truncate text-[11px] opacity-75">{subtitle}</span>}
        </span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {isOpen && <div className="space-y-3 p-3">{children}</div>}
    </section>
  );
};

export const FieldLabel = ({ children }: { children: ReactNode }) => (
  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-text-soft">{children}</span>
);

interface LengthFieldProps {
  label: string;
  valueInMillimetres: number;
  displayUnit: LengthDisplayUnit;
  onCommit: (lengthInMillimetres: number) => void;
  minimum?: number;
  allowZero?: boolean;
}

/** A length box that accepts 12'6", 12', 3810 or 3.81m and shows the studio's chosen unit. */
export const LengthField = ({ label, valueInMillimetres, displayUnit, onCommit, minimum = 0, allowZero = false }: LengthFieldProps) => {
  const shownValue = allowZero && valueInMillimetres === 0 ? "0" : formatLength(valueInMillimetres, displayUnit);
  const commit = (inputElement: HTMLInputElement) => {
    const typed = inputElement.value.trim();
    if (typed === shownValue) return;
    const isTypedZero = allowZero && /^0+$/.test(typed);
    const parsedLength = isTypedZero ? 0 : parseTypedLength(typed);
    if ((parsedLength <= 0 && !isTypedZero) || parsedLength < minimum) {
      notifyStudioError(new Error(`${label}: type a length like 12'6" or 3810${minimum ? ` (at least ${formatLength(minimum, displayUnit)})` : ""}`), "Invalid length");
      inputElement.value = shownValue;
      return;
    }
    onCommit(parsedLength);
  };
  const handleKeyDown = (keyboardEvent: ReactKeyboardEvent<HTMLInputElement>) => {
    if (keyboardEvent.key === "Enter") keyboardEvent.currentTarget.blur();
  };
  return (
    <label className="block min-w-0 flex-1">
      <FieldLabel>{label}</FieldLabel>
      <input
        key={`${shownValue}-${displayUnit}`}
        defaultValue={shownValue}
        onBlur={(focusEvent) => commit(focusEvent.currentTarget)}
        onKeyDown={handleKeyDown}
        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm tabular-nums text-text-main outline-none focus:ring-2 focus:ring-action-primary"
        aria-label={label}
      />
    </label>
  );
};

interface ColourSwatchesProps {
  label: string;
  options: ColourOption[];
  selectedColour: string;
  onSelect: (colour: string) => void;
}

/** Named colour swatches plus a picker for any other colour. */
export const ColourSwatches = ({ label, options, selectedColour, onSelect }: ColourSwatchesProps) => {
  const isCustom = !options.some((option) => option.colour.toLowerCase() === selectedColour.toLowerCase());
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const isSelected = option.colour.toLowerCase() === selectedColour.toLowerCase();
          return (
            <button
              key={option.colour}
              type="button"
              onClick={() => onSelect(option.colour)}
              className={`relative h-8 w-8 rounded-lg border shadow-sm transition-transform hover:scale-110 ${isSelected ? "border-action-primary ring-2 ring-action-primary ring-offset-1" : "border-black/10"}`}
              style={{ backgroundColor: option.colour }}
              title={option.name}
              aria-label={`${option.name}${isSelected ? " (selected)" : ""}`}
            >
              {isSelected && <Check size={14} className="absolute inset-0 m-auto text-white mix-blend-difference" aria-hidden="true" />}
            </button>
          );
        })}
        <label
          className={`relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-lg border text-[10px] font-bold ${isCustom ? "border-action-primary ring-2 ring-action-primary ring-offset-1" : "border-dashed border-gray-400 text-text-muted"}`}
          style={isCustom ? { backgroundColor: selectedColour } : undefined}
          title="Any other colour"
        >
          {!isCustom && "+"}
          <input type="color" value={selectedColour} onChange={(changeEvent) => onSelect(changeEvent.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`${label}: any other colour`} />
        </label>
      </div>
    </div>
  );
};

interface ChoiceGridProps<Value extends string> {
  label: string;
  options: { value: Value; label: string; hint?: string; swatch?: string }[];
  selectedValue: Value;
  onSelect: (value: Value) => void;
  columns?: 2 | 3;
}

/** A grid of cards for choosing a finish or type. */
export const ChoiceGrid = <Value extends string>({ label, options, selectedValue, onSelect, columns = 2 }: ChoiceGridProps<Value>) => (
  <div>
    <FieldLabel>{label}</FieldLabel>
    <div className={`grid gap-1.5 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(option.value)}
            className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors ${isSelected ? "border-action-primary bg-blue-50 font-semibold text-text-strong" : "border-ash-light bg-white text-text-main hover:border-gray-400"}`}
            title={option.hint}
          >
            {option.swatch && <span className="h-4 w-4 shrink-0 rounded border border-black/10" style={{ backgroundColor: option.swatch }} />}
            <span className="min-w-0 leading-tight">{option.label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

interface SelectFieldProps<Value extends string> {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}

export const SelectField = <Value extends string>({ label, value, options, onChange }: SelectFieldProps<Value>) => (
  <label className="block min-w-0 flex-1">
    <FieldLabel>{label}</FieldLabel>
    <select
      value={value}
      onChange={(changeEvent) => {
        const chosen = options.find((option) => option.value === changeEvent.target.value);
        if (chosen) onChange(chosen.value);
      }}
      className="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-text-main"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  </label>
);

interface ToggleRowProps {
  label: string;
  hint?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export const ToggleRow = ({ label, hint, isOn, onChange }: ToggleRowProps) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1">
    <span>
      <span className="block text-sm text-text-main">{label}</span>
      {hint && <span className="block text-[11px] text-text-muted">{hint}</span>}
    </span>
    <span className="relative inline-flex shrink-0 items-center">
      <input type="checkbox" checked={isOn} onChange={(changeEvent) => onChange(changeEvent.target.checked)} className="peer sr-only" />
      <span className="h-5 w-9 rounded-full bg-gray-300 transition-colors peer-checked:bg-action-primary peer-focus-visible:ring-2 peer-focus-visible:ring-action-primary" />
      <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
    </span>
  </label>
);

/** Open/closed state for a set of panel sections, remembering the user's choice. */
export const useOpenSections = (initiallyOpen: string[]) => {
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(initiallyOpen));
  const toggle = useCallback(
    (sectionKey: string) =>
      setOpenSections((current) => {
        const next = new Set(current);
        if (next.has(sectionKey)) next.delete(sectionKey);
        else next.add(sectionKey);
        return next;
      }),
    []
  );
  const open = useCallback((sectionKey: string) => setOpenSections((current) => (current.has(sectionKey) ? current : new Set([...current, sectionKey]))), []);
  return { openSections, toggle, open };
};
