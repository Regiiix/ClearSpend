'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-16 h-16 rounded-3xl bg-[#E8EFEA] dark:bg-[#25332C] text-[#315446] dark:text-[#7A9A8B] flex items-center justify-center mb-4 shadow-sm">
        <FileQuestion className="w-8 h-8" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold text-foreground">Page Not Found</h1>
      <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mt-1.5 mb-6">
        The financial record or page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#315446] hover:bg-[#264338] text-white text-xs font-bold shadow-md transition-all active:scale-95 touch-target focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
