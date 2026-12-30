import { useEffect, useRef } from 'react';
import { MapPin, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { EventSortOption } from '../services/eventService';
import { EVENT_CATEGORIES } from '../types';

export interface EventFiltersState {
  search: string;
  category: string;
  location: string;
  upcomingOnly: boolean;
  freeOnly: boolean;
  sortBy: EventSortOption;
}

interface EventFilterBarProps {
  filters: EventFiltersState;
  onChange: (patch: Partial<EventFiltersState>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

const SORT_OPTIONS: Array<{ value: EventSortOption; label: string }> = [
  { value: 'date_asc', label: 'Date: Soonest first' },
  { value: 'date_desc', label: 'Date: Latest first' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
  { value: 'newest', label: 'Recently added' },
];

export function EventFilterBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
}: EventFilterBarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="card p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && filters.search) {
                onChange({ search: '' });
              }
            }}
            placeholder="Search events by title, topic, or description..."
            aria-label="Search events"
            className="input-field pl-10 pr-10"
          />
          {!filters.search && (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800 sm:inline-block">
              /
            </kbd>
          )}
        </div>

        <div className="md:col-span-3">
          <select
            value={filters.category}
            onChange={(e) => onChange({ category: e.target.value })}
            aria-label="Filter by category"
            className="input-field"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="relative md:col-span-2">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.location}
            onChange={(e) => onChange({ location: e.target.value })}
            placeholder="City or venue"
            aria-label="Filter by location"
            className="input-field pl-9"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as EventSortOption })}
            aria-label="Sort events"
            className="input-field"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Quick Filters
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={filters.upcomingOnly}
              onChange={(e) => onChange({ upcomingOnly: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Upcoming only</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={filters.freeOnly}
              onChange={(e) => onChange({ freeOnly: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Free events only</span>
          </label>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          {filters.search.trim() && (
            <button
              type="button"
              onClick={() => onChange({ search: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Search: &ldquo;{filters.search.trim()}&rdquo;
              <X className="h-3 w-3" />
            </button>
          )}
          {filters.category && (
            <button
              type="button"
              onClick={() => onChange({ category: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Category: {filters.category}
              <X className="h-3 w-3" />
            </button>
          )}
          {filters.location.trim() && (
            <button
              type="button"
              onClick={() => onChange({ location: '' })}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Location: {filters.location.trim()}
              <X className="h-3 w-3" />
            </button>
          )}
          {filters.upcomingOnly && (
            <button
              type="button"
              onClick={() => onChange({ upcomingOnly: false })}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              Upcoming only
              <X className="h-3 w-3" />
            </button>
          )}
          {filters.freeOnly && (
            <button
              type="button"
              onClick={() => onChange({ freeOnly: false })}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              Free events
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
