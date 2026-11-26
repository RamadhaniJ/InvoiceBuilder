import React from 'react';

export default function GlobalLoader() {
  const bars = [
    { height: 'h-4', delay: '0ms' },
    { height: 'h-6', delay: '150ms' },
    { height: 'h-8', delay: '300ms' },
    { height: 'h-10', delay: '450ms' },
    { height: 'h-12', delay: '600ms' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md">
      <div className="flex flex-col items-center space-y-6">
        
        {/* Equalizer / Stairwave animation */}
        <div className="flex items-end justify-center space-x-2 h-14 px-2">
          {bars.map((bar, index) => (
            <span
              key={index}
              style={{ animationDelay: bar.delay }}
              className={`w-2.5 ${bar.height} bg-gradient-to-t from-red-600 to-red-400 rounded-full animate-bounce shadow-lg shadow-red-600/30`}
            />
          ))}
        </div>

  
        <div className="mt-10 flex flex-col items-center gap-3 animate-[fade-up_0.8s_ease-out]">
          <h2 className="bg-gradient-to-r from-slate-500 via-white to-slate-500 bg-[length:200%_auto] bg-clip-text text-sm font-semibold uppercase tracking-[0.32em] text-transparent animate-[shimmer_2.5s_linear_infinite]">
            Smart <span className="text-red-500">Invoice</span>
          </h2>
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-slate-500">
            Loading
            <span className="flex gap-0.5">
              <span className="h-1 w-1 rounded-full bg-red-500 animate-[dot-blink_1.4s_infinite]" />
              <span className="h-1 w-1 rounded-full bg-red-500 animate-[dot-blink_1.4s_infinite]" style={{ animationDelay: '0.2s' }} />
              <span className="h-1 w-1 rounded-full bg-red-500 animate-[dot-blink_1.4s_infinite]" style={{ animationDelay: '0.4s' }} />
            </span>
          </p>
        </div>

      </div>
    </div>
  );
}

