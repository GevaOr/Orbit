"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white/95 px-8 py-12 text-center shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <h1 className="text-6xl font-bold text-slate-800 dark:text-slate-100">404</h1>
        <p className="mt-4 text-xl font-semibold text-slate-700 dark:text-slate-200">
          Page Not Found
        </p>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-700/60"
          >
            Go Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="rounded-xl border border-slate-300 bg-transparent px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/50"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
