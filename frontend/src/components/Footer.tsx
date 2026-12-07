import { CalendarDays } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
          <CalendarDays className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>EventHub</span>
        </div>
        <p>&copy; {new Date().getFullYear()} EventHub. Day 1 — Setup, Schema &amp; Auth.</p>
      </div>
    </footer>
  );
}
