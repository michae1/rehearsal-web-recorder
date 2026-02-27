"use client";

export interface DateRange {
  from: string;
  to: string;
}

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  onClear: () => void;
}

export function DateRangeFilter({
  value,
  onChange,
  onClear,
}: DateRangeFilterProps) {
  const hasFilters = value.from !== "" || value.to !== "";

  const inputClass =
    "px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition";

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label
          htmlFor="filter-from"
          className="text-xs text-slate-400 font-medium"
        >
          From
        </label>
        <input
          id="filter-from"
          type="date"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
          className={inputClass}
          aria-label="Filter from date"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="filter-to"
          className="text-xs text-slate-400 font-medium"
        >
          To
        </label>
        <input
          id="filter-to"
          type="date"
          value={value.to}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
          className={inputClass}
          aria-label="Filter to date"
        />
      </div>

      {hasFilters && (
        <button
          onClick={onClear}
          className="px-3 py-2 rounded-xl border border-white/20 text-slate-300 hover:bg-white/10 text-sm font-medium transition"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
