import type { ReactNode } from 'react';
import { CalendarX2 } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white/70 px-6 py-16 text-center dark:border-slate-700/80 dark:bg-slate-900/50">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-600 ring-1 ring-indigo-200/60 dark:from-indigo-950/70 dark:to-violet-950/70 dark:text-indigo-400 dark:ring-indigo-800/50">
        <CalendarX2 className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
