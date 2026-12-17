import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (next: number) => void;
  size?: 'sm' | 'md';
}

export function StarRating({ value, onChange, size = 'md' }: StarRatingProps) {
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const interactive = typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-0.5" role={interactive ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!interactive) {
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 dark:text-slate-700'
              }`}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <Star
              className={`${iconClass} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 hover:text-amber-300 dark:text-slate-700'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
