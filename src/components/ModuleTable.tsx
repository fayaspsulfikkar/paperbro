import { useRef } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { ModuleInputMode, ModulesSummary } from '../lib/types';
import { formatClean } from '../lib/precision';
import { sanitizeDecimalInput } from '../lib/validation';

interface ModuleTableProps {
  inputMode: ModuleInputMode;
  directModuleAggregate: string;
  moduleWeight: number;
  numModules: number;
  maxModules: number;
  summary: ModulesSummary;
  hasAnyEnteredMarks: boolean;
  onInputModeChange: (mode: ModuleInputMode) => void;
  onDirectChange: (value: string) => void;
  onNumModulesChange: (count: number) => void;
  onUpdateMark: (id: string, field: 'theory' | 'practical', value: string) => void;
  onClearRow: (id: string) => void;
  onLoadExample: () => void;
  onClearAll: () => void;
}

export function ModuleTable({
  inputMode,
  directModuleAggregate,
  moduleWeight,
  numModules,
  maxModules,
  summary,
  hasAnyEnteredMarks,
  onInputModeChange,
  onDirectChange,
  onNumModulesChange,
  onUpdateMark,
  onClearRow,
  onLoadExample,
  onClearAll,
}: ModuleTableProps) {
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const registerRef = (key: string) => (el: HTMLInputElement | null) => {
    if (el) inputRefs.current.set(key, el);
    else inputRefs.current.delete(key);
  };

  const focusField = (rowIndex: number, col: 'theory' | 'practical') => {
    const el = inputRefs.current.get(`${rowIndex}-${col}`);
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    col: 'theory' | 'practical'
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (e.key === 'Enter' && col === 'theory') {
        focusField(rowIndex, 'practical');
      } else if (rowIndex + 1 < summary.parsedModules.length) {
        focusField(rowIndex + 1, col === 'practical' && e.key === 'Enter' ? 'theory' : col);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rowIndex > 0) focusField(rowIndex - 1, col);
    }
  };

  const handleComponentChange = (id: string, field: 'theory' | 'practical', raw: string) => {
    const next = sanitizeDecimalInput(raw);
    if (next !== null) onUpdateMark(id, field, next);
  };

  const handleDirectInput = (raw: string) => {
    const next = sanitizeDecimalInput(raw);
    if (next !== null) onDirectChange(next);
  };

  return (
    <section aria-label="Step 2 — Previous module marks">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[11.5px] font-medium text-[var(--fg-subtle)]">Step 2</span>
          <h2 className="text-[15px] font-medium tracking-[-0.01em] text-[var(--fg)]">
            Enter your module marks
          </h2>
        </div>

        {!hasAnyEnteredMarks ? (
          <button
            type="button"
            onClick={onLoadExample}
            className="cursor-pointer text-[12px] font-medium text-[var(--fg-subtle)] hover:text-[var(--fg)]"
          >
            Try an example
          </button>
        ) : (
          <button
            type="button"
            onClick={onClearAll}
            className="cursor-pointer text-[12px] text-[var(--fg-subtle)] hover:text-[var(--fg)]"
          >
            Clear
          </button>
        )}
      </div>

      {/* Two simple input options */}
      <div
        className="mb-4 inline-flex rounded-lg p-0.5 text-[12.5px]"
        style={{ backgroundColor: 'var(--surface-2)' }}
        role="tablist"
        aria-label="Module marks input method"
      >
        {(
          [
            { id: 'direct', label: `Module aggregate /${moduleWeight}` },
            { id: 'modules', label: 'Individual modules' },
          ] as const
        ).map((tab) => {
          const active = inputMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onInputModeChange(tab.id)}
              className="cursor-pointer rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: active ? 'var(--surface)' : 'transparent',
                color: active ? 'var(--fg)' : 'var(--fg-muted)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {inputMode === 'direct' ? (
        <div>
          <label
            htmlFor="direct-module-aggregate"
            className="block text-[13.5px] text-[var(--fg-muted)]"
          >
            Module aggregate from your student portal
          </label>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <input
              id="direct-module-aggregate"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 25.8"
              value={directModuleAggregate}
              onChange={(e) => handleDirectInput(e.target.value)}
              aria-invalid={summary.directError !== null}
              className="font-mono-tabular h-12 w-36 rounded-xl border border-transparent bg-[var(--surface-2)] px-4 text-center text-[20px] font-medium text-[var(--fg)] placeholder:text-[15px] placeholder:font-normal placeholder:text-[var(--fg-subtle)]/70 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              style={{
                borderColor: summary.directError ? 'var(--error)' : undefined,
              }}
            />
            <span className="font-mono-tabular text-[17px] text-[var(--fg-subtle)]">
              / {formatClean(moduleWeight, 1)}
            </span>
          </div>

          {summary.directError ? (
            <p role="alert" className="mt-2 text-[12px]" style={{ color: 'var(--error)' }}>
              {summary.directError}
            </p>
          ) : (
            <p className="mt-2.5 text-[12.5px] text-[var(--fg-subtle)]">
              Already know your score out of {formatClean(moduleWeight, 1)}? Enter it directly, or
              switch to individual modules to add it up.
            </p>
          )}
        </div>
      ) : (
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-[13.5px] text-[var(--fg-muted)]">
              How many previous modules?
            </span>
            <div
              className="inline-flex shrink-0 items-center gap-1 rounded-lg p-0.5"
              style={{ backgroundColor: 'var(--surface-2)' }}
            >
              <button
                type="button"
                onClick={() => onNumModulesChange(numModules - 1)}
                disabled={numModules <= 1}
                aria-label="Decrease modules"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span
                className="font-mono-tabular w-7 text-center text-[13.5px] font-medium text-[var(--fg)]"
                aria-live="polite"
              >
                {numModules}
              </span>
              <button
                type="button"
                onClick={() => onNumModulesChange(numModules + 1)}
                disabled={numModules >= maxModules}
                aria-label="Increase modules"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            className="grid grid-cols-[minmax(74px,0.9fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(46px,0.55fr)_22px] items-end gap-2 border-b pb-2 text-[12px] sm:gap-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="font-medium text-[var(--fg-muted)]">Module</span>
            <div className="text-center">
              <span className="block font-medium text-[var(--fg-muted)]">Theory</span>
              <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">/10</span>
            </div>
            <div className="text-center">
              <span className="block font-medium text-[var(--fg-muted)]">Practical</span>
              <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">/10</span>
            </div>
            <div className="text-right">
              <span className="block font-medium text-[var(--fg-muted)]">Total</span>
              <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">/20</span>
            </div>
            <span className="sr-only">Clear</span>
          </div>

          <div>
            {summary.parsedModules.map((mod, idx) => {
              const hasRowValue = mod.theoryRaw !== '' || mod.practicalRaw !== '';
              const rowError = mod.theoryError || mod.practicalError;
              return (
                <div
                  key={mod.id}
                  className="border-b py-1.5 last:border-b-0"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="grid grid-cols-[minmax(74px,0.9fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(46px,0.55fr)_22px] items-center gap-2 sm:gap-3">
                    <span className="text-[13.5px] text-[var(--fg-muted)]">
                      Module{' '}
                      <span className="font-mono-tabular text-[var(--fg)]">{mod.moduleNumber}</span>
                    </span>

                    <input
                      ref={registerRef(`${idx}-theory`)}
                      type="text"
                      inputMode="decimal"
                      placeholder="—"
                      value={mod.theoryRaw}
                      onChange={(e) => handleComponentChange(mod.id, 'theory', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, idx, 'theory')}
                      aria-label={`Module ${mod.moduleNumber} theory marks out of 10`}
                      aria-invalid={mod.theoryError !== null}
                      className="font-mono-tabular h-10 w-full rounded-lg border border-transparent bg-[var(--surface-2)] px-2 text-center text-[14.5px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)]/60 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none sm:h-9"
                      style={{ borderColor: mod.theoryError ? 'var(--error)' : undefined }}
                    />

                    <input
                      ref={registerRef(`${idx}-practical`)}
                      type="text"
                      inputMode="decimal"
                      placeholder="—"
                      value={mod.practicalRaw}
                      onChange={(e) => handleComponentChange(mod.id, 'practical', e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, idx, 'practical')}
                      aria-label={`Module ${mod.moduleNumber} practical marks out of 10`}
                      aria-invalid={mod.practicalError !== null}
                      className="font-mono-tabular h-10 w-full rounded-lg border border-transparent bg-[var(--surface-2)] px-2 text-center text-[14.5px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)]/60 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none sm:h-9"
                      style={{ borderColor: mod.practicalError ? 'var(--error)' : undefined }}
                    />

                    <span
                      className="font-mono-tabular text-right text-[14px] font-medium"
                      style={{
                        color:
                          mod.total !== null
                            ? 'var(--fg)'
                            : mod.state === 'invalid'
                              ? 'var(--error)'
                              : mod.state === 'partial'
                                ? 'var(--warning)'
                                : 'var(--fg-subtle)',
                      }}
                    >
                      {mod.total !== null
                        ? formatClean(mod.total, 2)
                        : mod.state === 'invalid'
                          ? '!'
                          : '—'}
                    </span>

                    <button
                      type="button"
                      onClick={() => onClearRow(mod.id)}
                      aria-label={`Clear module ${mod.moduleNumber}`}
                      tabIndex={hasRowValue ? 0 : -1}
                      className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--fg-subtle)] hover:text-[var(--fg)] ${
                        hasRowValue ? 'opacity-60 hover:opacity-100' : 'pointer-events-none opacity-0'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {rowError && (
                    <p role="alert" className="mt-1 text-[11.5px]" style={{ color: 'var(--error)' }}>
                      {rowError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {summary.completedCount > 0 && (
            <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
              Your modules contribute{' '}
              <span className="font-mono-tabular font-medium text-[var(--fg)]">
                {formatClean(summary.projectedInternalContribution ?? 0, 2)}
              </span>{' '}
              out of {formatClean(moduleWeight, 1)} marks
              {summary.isProjected ? (
                <span className="text-[var(--fg-subtle)]">
                  {' '}
                  ({summary.completedCount} of {summary.totalModules} done; remaining use{' '}
                  {summary.predictionMode === 'zero'
                    ? '0'
                    : summary.predictionMode === 'full'
                      ? '20'
                      : `${formatClean(summary.assumedRemainingAverage ?? 0, 1)}/20`}
                  ).
                </span>
              ) : (
                '.'
              )}
              {summary.partialCount > 0 && (
                <span className="text-[var(--warning)]">
                  {' '}
                  {summary.partialCount} half-filled {summary.partialCount === 1 ? 'module is' : 'modules are'} excluded.
                </span>
              )}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
