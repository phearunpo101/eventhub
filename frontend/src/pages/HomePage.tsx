import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function HomePage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <section className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
        <Sparkles className="h-3.5 w-3.5" />
        Day 1 — Setup, Schema &amp; Authentication
      </span>

      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
        Welcome to{' '}
        <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
          EventHub
        </span>
      </h1>

      <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
        Discover, book, and organize events with a clean full-stack architecture powered by React,
        TypeScript, FastAPI, SQLAlchemy, and PostgreSQL.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {isAuthenticated && user ? (
          <Link to="/profile" className="btn-primary px-6 py-3">
            <ShieldCheck className="h-4 w-4" />
            Signed in as {user.name} ({user.role})
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <>
            <Link to="/register" className="btn-primary px-6 py-3">
              Create Account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-6 py-3">
              Log in
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
