import React from 'react';

export function SportsLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      className="py-16 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div className="relative flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-forest-900 border-2 border-lime-accent flex items-center justify-center sports-ball-bounce shadow-sm">
          <div className="w-3 h-3 rounded-full bg-lime-accent" />
        </div>
        <div className="w-8 h-1.5 rounded-full bg-neutral-300 mt-2 sports-ball-shadow" />
      </div>
      <p className="text-xs font-semibold text-neutral-600">{label}</p>
    </div>
  );
}
