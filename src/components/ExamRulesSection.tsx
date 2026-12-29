import { Plus, Trash2 } from 'lucide-react';
import type { ExamRules, PaperSubject, RoundingIncrement } from '../lib/types';
import {
  CONFIGURABLE_MAX_MODULES_LIMIT,
  MARKING_INCREMENTS,
  MAX_PAPER_SUBJECTS,
} from '../lib/rules';
import { clampComponentMark, clampPercent } from '../lib/validation';

interface ExamRulesSectionProps {
  rules: ExamRules;
  subjects: PaperSubject[];
  startModuleNumber: number;
  onUpdateRules: (patch: Partial<ExamRules>) => void;
  onStartModuleChange: (start: number) => void;
  onRenameSubject: (id: string, name: string) => void;
  onAddSubject: () => void;
  onRemoveSubject: (id: string) => void;
}

export function ExamRulesSection({
  rules,
  subjects,
  startModuleNumber,
  onUpdateRules,
  onStartModuleChange,
  onRenameSubject,
  onAddSubject,
  onRemoveSubject,
}: ExamRulesSectionProps) {
  return (
    <div className="space-y-6">
      {/* Configurable Paper Subjects */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-medium text-[var(--fg)]">
              Paper subjects ({subjects.length} × 20 = {subjects.length * 20} marks)
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--fg-subtle)]">
              Independent from the number of previous modules. Each subject is 10 theory + 10
              practical.
            </p>
          </div>
          {subjects.length < MAX_PAPER_SUBJECTS && (
            <button
              type="button"
              onClick={onAddSubject}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[12px] font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
              style={{ borderColor: 'var(--border)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>

        <div className="mt-3 space-y-2">
          {subjects.map((sub, idx) => (
            <div key={sub.id} className="flex items-center gap-2">
              <span className="font-mono-tabular w-5 shrink-0 text-[12px] text-[var(--fg-subtle)]">
                {idx + 1}.
              </span>
              <input
                type="text"
                value={sub.name}
                onChange={(e) => onRenameSubject(sub.id, e.target.value)}
                aria-label={`Subject ${idx + 1} name`}
                className="h-9 flex-1 rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                style={{ borderColor: 'var(--border)' }}
              />
              {subjects.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSubject(sub.id)}
                  aria-label={`Remove ${sub.name}`}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:bg-[var(--error-soft)] hover:text-[var(--error)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Cutoffs & Increment */}
      <div
        className="grid grid-cols-2 gap-3 border-t pt-5 sm:grid-cols-4"
        style={{ borderColor: 'var(--border)' }}
      >
        <div>
          <label
            htmlFor="rule-min-practical"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Practical cutoff /10
          </label>
          <input
            id="rule-min-practical"
            type="number"
            inputMode="decimal"
            min={0}
            max={10}
            step={0.5}
            value={rules.minPracticalMarks}
            onChange={(e) =>
              onUpdateRules({ minPracticalMarks: clampComponentMark(Number(e.target.value)) })
            }
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label
            htmlFor="rule-min-theory"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Theory cutoff /10
          </label>
          <input
            id="rule-min-theory"
            type="number"
            inputMode="decimal"
            min={0}
            max={10}
            step={0.5}
            value={rules.minTheoryMarks}
            onChange={(e) =>
              onUpdateRules({ minTheoryMarks: clampComponentMark(Number(e.target.value)) })
            }
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label
            htmlFor="rule-increment"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Rounding increment
          </label>
          <select
            id="rule-increment"
            value={rules.markingIncrement}
            onChange={(e) =>
              onUpdateRules({ markingIncrement: Number(e.target.value) as RoundingIncrement })
            }
            className="font-mono-tabular mt-1.5 h-[38px] w-full cursor-pointer rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          >
            {MARKING_INCREMENTS.map((inc) => (
              <option key={inc.value} value={inc.value}>
                {inc.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="rule-start-mod"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Start module #
          </label>
          <input
            id="rule-start-mod"
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            value={startModuleNumber}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1) onStartModuleChange(v);
            }}
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>
      </div>

      {/* Default Targets & Weighting */}
      <div
        className="grid grid-cols-2 gap-3 border-t pt-5 sm:grid-cols-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <div>
          <label
            htmlFor="rule-reg-target"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Regular target
          </label>
          <input
            id="rule-reg-target"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            value={rules.regularTargetPercent}
            onChange={(e) =>
              onUpdateRules({ regularTargetPercent: clampPercent(Number(e.target.value)) })
            }
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label
            htmlFor="rule-pap-target"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            PAP target
          </label>
          <input
            id="rule-pap-target"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            value={rules.papTargetPercent}
            onChange={(e) =>
              onUpdateRules({ papTargetPercent: clampPercent(Number(e.target.value)) })
            }
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label
            htmlFor="rule-mod-weight"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Module weight
          </label>
          <input
            id="rule-mod-weight"
            type="number"
            inputMode="decimal"
            min={1}
            max={100}
            value={rules.moduleWeight}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1) onUpdateRules({ moduleWeight: v });
            }}
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label
            htmlFor="rule-paper-weight"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Paper weight
          </label>
          <input
            id="rule-paper-weight"
            type="number"
            inputMode="decimal"
            min={1}
            max={100}
            value={rules.paperWeight}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1) onUpdateRules({ paperWeight: v });
            }}
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label
            htmlFor="rule-max-modules"
            className="block text-[11.5px] font-medium text-[var(--fg-muted)]"
          >
            Max modules
          </label>
          <input
            id="rule-max-modules"
            type="number"
            inputMode="numeric"
            min={1}
            max={CONFIGURABLE_MAX_MODULES_LIMIT}
            value={rules.maxModules}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1) onUpdateRules({ maxModules: v });
            }}
            className="font-mono-tabular mt-1.5 h-[38px] w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)]"
            style={{ borderColor: 'var(--border)' }}
          />
        </div>
      </div>

      <p className="text-[11.5px] leading-relaxed text-[var(--fg-subtle)]">
        Passing is determined solely by your overall aggregate (default 40/100 Regular, 50/100 PAP)
        and mandatory per-subject practical cutoffs (default 3/10).
      </p>
    </div>
  );
}
