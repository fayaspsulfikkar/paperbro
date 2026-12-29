import { formatClean } from '../lib/precision';

export function MarkingOverview({
  moduleWeight = 40,
  paperWeight = 60,
}: {
  moduleWeight?: number;
  paperWeight?: number;
}) {
  const total = moduleWeight + paperWeight;
  const modPct = total > 0 ? (moduleWeight / total) * 100 : 40;
  const paperPct = total > 0 ? (paperWeight / total) * 100 : 60;

  return (
    <section className="mx-auto max-w-[600px] text-center" aria-label="Marking system overview">
      <h1 className="text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--fg)] sm:text-[32px]">
        How much do I need to score?
      </h1>
      <p className="mt-1.5 text-[14px] text-[var(--fg-muted)] sm:text-[14.5px]">
        Enter your module marks to find out what you need in your paper exam.
      </p>

      {/* Proportional 40 / 60 marking system visual */}
      <div className="mx-auto mt-4 max-w-[480px] sm:mt-5">
        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-end gap-2 text-center sm:gap-3">
          <div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-[var(--fg-subtle)]">
              Previous modules
            </div>
            <div className="font-mono-tabular mt-0.5 text-[15px] font-semibold text-[var(--fg)]">
              {formatClean(moduleWeight, 1)}
            </div>
          </div>
          <span className="pb-0.5 text-[13px] text-[var(--fg-subtle)]" aria-hidden="true">
            +
          </span>
          <div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-[var(--fg-subtle)]">
              Paper exam
            </div>
            <div className="font-mono-tabular mt-0.5 text-[15px] font-semibold text-[var(--fg)]">
              {formatClean(paperWeight, 1)}
            </div>
          </div>
          <span className="pb-0.5 text-[13px] text-[var(--fg-subtle)]" aria-hidden="true">
            =
          </span>
          <div>
            <div className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-[var(--fg-subtle)]">
              Final result
            </div>
            <div className="font-mono-tabular mt-0.5 text-[15px] font-semibold text-[var(--fg)]">
              {formatClean(total, 1)}
            </div>
          </div>
        </div>

        <div
          className="mt-2.5 flex h-2 w-full gap-1"
          role="img"
          aria-label={`Previous modules contribute ${moduleWeight} marks and paper exam contributes ${paperWeight} marks`}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${modPct}%`, backgroundColor: 'var(--fg)', opacity: 0.72 }}
          />
          <div
            className="h-full rounded-full"
            style={{ width: `${paperPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        <p className="mt-2 text-[12.5px] text-[var(--fg-subtle)]">
          Previous modules contribute {formatClean(moduleWeight, 1)} marks and your paper exam
          contributes {formatClean(paperWeight, 1)} marks.
        </p>
      </div>
    </section>
  );
}
