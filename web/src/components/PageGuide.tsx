import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';

export function PageGuide({
  title,
  summary,
  steps,
  whyItMatters,
  defaultOpen = false,
}: {
  title: string;
  summary: string;
  steps: string[];
  whyItMatters: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.035] transition-colors">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <BookOpen className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
              Quick Guide · {title}
            </span>
            <p className="truncate text-xs text-slate-300">{summary}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700/80 bg-black/35 px-2 py-1 font-mono text-[10px] text-slate-300">
          {open ? 'Hide' : 'How to use'}
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </span>
      </button>

      {open && (
        <div className="grid gap-4 border-t border-cyan-500/15 px-4 py-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              What to try on this page
            </div>
            <ol className="space-y-1.5 text-xs text-slate-200">
              {steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 font-mono text-[9.5px] font-bold text-cyan-300">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
            <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <Lightbulb className="h-3.5 w-3.5" />
              Why teams need this
            </div>
            <p className="text-xs leading-relaxed text-slate-300">{whyItMatters}</p>
          </div>
        </div>
      )}
    </div>
  );
}
