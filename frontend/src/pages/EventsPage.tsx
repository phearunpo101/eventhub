import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PlusCircle, Sparkles } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { EventCardSkeletonGrid } from '../components/EventCardSkeleton';
import { EventFilterBar, type EventFiltersState } from '../components/EventFilterBar';
import { Pagination } from '../components/Pagination';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { eventService, type EventSortOption } from '../services/eventService';
import type { PaginatedEvents } from '../types';

const PAGE_LIMIT = 9;
const VALID_SORTS: EventSortOption[] = ['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest'];

function parseSort(value: string | null): EventSortOption {
  if (value && VALID_SORTS.includes(value as EventSortOption)) {
    return value as EventSortOption;
  }
  return 'date_asc';
}

export function EventsPage() {
  useDocumentTitle('Explore Events');
  const { isOrganizer } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<EventFiltersState>(() => ({
    search: searchParams.get('search') ?? '',
    category: searchParams.get('category') ?? '',
    location: searchParams.get('location') ?? '',
    upcomingOnly: searchParams.get('upcoming') === 'true',
    freeOnly: searchParams.get('free') === 'true',
    sortBy: parseSort(searchParams.get('sort')),
  }));

  const [page, setPage] = useState<number>(() => {
    const parsed = Number(searchParams.get('page'));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  });

  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [debouncedLocation, setDebouncedLocation] = useState(filters.location);

  const [data, setData] = useState<PaginatedEvents | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
      setDebouncedLocation(filters.location.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters.search, filters.location]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedSearch) nextParams.set('search', debouncedSearch);
    if (filters.category) nextParams.set('category', filters.category);
    if (debouncedLocation) nextParams.set('location', debouncedLocation);
    if (filters.upcomingOnly) nextParams.set('upcoming', 'true');
    if (filters.freeOnly) nextParams.set('free', 'true');
    if (filters.sortBy !== 'date_asc') nextParams.set('sort', filters.sortBy);
    if (page > 1) nextParams.set('page', String(page));

    setSearchParams(nextParams, { replace: true });
  }, [
    debouncedSearch,
    debouncedLocation,
    filters.category,
    filters.upcomingOnly,
    filters.freeOnly,
    filters.sortBy,
    page,
    setSearchParams,
  ]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    eventService
      .list({
        search: debouncedSearch || undefined,
        category: filters.category || undefined,
        location: debouncedLocation || undefined,
        upcoming_only: filters.upcomingOnly || undefined,
        free_only: filters.freeOnly || undefined,
        sort_by: filters.sortBy,
        page,
        limit: PAGE_LIMIT,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load events.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    debouncedLocation,
    filters.category,
    filters.upcomingOnly,
    filters.freeOnly,
    filters.sortBy,
    page,
    showToast,
  ]);

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        filters.search.trim() ||
          filters.category ||
          filters.location.trim() ||
          filters.upcomingOnly ||
          filters.freeOnly ||
          filters.sortBy !== 'date_asc'
      ),
    [filters]
  );

  const handleFilterChange = (patch: Partial<EventFiltersState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const handleReset = () => {
    setFilters({
      search: '',
      category: '',
      location: '',
      upcomingOnly: false,
      freeOnly: false,
      sortBy: 'date_asc',
    });
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Discover Events
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Explore Events
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse upcoming conferences, workshops, concerts, and community meetups.
          </p>
        </div>

        {isOrganizer && (
          <Link to="/organizer/events/new" className="btn-primary self-start sm:self-auto">
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Link>
        )}
      </div>

      <div className="mt-8">
        <EventFilterBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleReset}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      <div className="mt-8">
        {loading ? (
          <EventCardSkeletonGrid count={6} />
        ) : data && data.items.length > 0 ? (
          <>
            <div className="mb-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>
                Showing <strong className="text-slate-900 dark:text-white">{data.items.length}</strong>{' '}
                of <strong className="text-slate-900 dark:text-white">{data.total}</strong>{' '}
                {data.total === 1 ? 'event' : 'events'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            <Pagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              onPageChange={handlePageChange}
            />
          </>
        ) : (
          <EmptyState
            title="No matching events found"
            description={
              hasActiveFilters
                ? 'Try adjusting or clearing your search and filter criteria.'
                : 'No events have been published yet. Check back soon!'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={handleReset} className="btn-primary">
                  Clear all filters
                </button>
              ) : isOrganizer ? (
                <Link to="/organizer/events/new" className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Create First Event
                </Link>
              ) : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
