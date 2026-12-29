import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { ExamRules, StudentCategory } from '../lib/types';
import { formatClean } from '../lib/precision';
import { getActiveRequirementSentence } from '../lib/rules';
import { clampPercent } from '../lib/validation';

interface TargetSelectorProps {
  category: StudentCategory;
  customTargetPercent: number;
  activeTarget: number;
  rules: ExamRules;
  onCategoryChange: (category: StudentCategory) => void;
  onCustomTargetChange: (percent: number) => void;
}

export function TargetSelector({
  category,
  customTargetPercent,
  activeTarget,
  rules,
  onCategoryChange,
  onCustomTargetChange,
}: TargetSelectorProps) {
  const [customRaw, setCustomRaw] = useState(formatClean(customTargetPercent, 1));
  const totalScale = rules.moduleWeight + rules.paperWeight;

  useEffect(() => {
    setCustomRaw(formatClean(customTargetPercent, 1));
  }, [customTargetPercent]);

  const options: Array<{ id: StudentCategory; label: string; sub: string }> = [
    {
      id: 'regular',
      label: 'Regular',
      sub: `${formatClean(rules.regularTargetPercent, 1)}/${formatClean(totalScale, 1)}`,
    },
    {
      id: 'pap',
      label: 'PAP',
      sub: `${formatClean(rules.papTargetPercent, 1)}/${formatClean(totalScale, 1)}`,
    },
    {
      id: 'custom',
      label: 'Custom',
      sub:
        category === 'custom'
          ? `${formatClean(customTargetPercent, 1)}/${formatClean(totalScale, 1)}`
          : '%',
    },
  ];

  return (
    <section aria-label="Step 1 — Choose your target">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="text-[11.5px] font-medium text-[var(--fg-subtle)]">Step 1</span>
        <h2 className="text-[15px] font-medium tracking-[-0.01em] text-[var(--fg)]">
          Choose your target
        </h2>
      </div>

      <div
        role="tablist"
        aria-label="Student target category"
        className="grid grid-cols-3 gap-1 rounded-xl p-1"
        style={{ backgroundColor: 'var(--surface-2)' }}
      >
        {options.map((opt) => {
          const active = opt.id === category;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(opt.id)}
              className="relative flex min-h-[48px] cursor-pointer flex-col items-center justify-center rounded-lg px-2 py-1.5"
              style={{ color: active ? 'var(--fg)' : 'var(--fg-muted)' }}
            >
              {active && (
                <motion.span
                  layoutId="simple-target-pill"
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              )}
              <span className="relative z-10 text-[13.5px] font-medium leading-tight">
                {opt.label}
              </span>
              <span
                className="font-mono-tabular relative z-10 mt-0.5 text-[11.5px] leading-tight"
                style={{ color: active ? 'var(--accent)' : 'var(--fg-subtle)' }}
              >
                {opt.sub}
              </span>
            </button>
          );
        })}
      </div>

      {category === 'custom' && (
        <div className="mt-3 flex items-center gap-3">
          <label htmlFor="custom-target-input" className="text-[13px] text-[var(--fg-muted)]">
            Overall target
          </label>
          <div className="relative w-24">
            <input
              id="custom-target-input"
              type="text"
              inputMode="decimal"
              value={customRaw}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  setCustomRaw('');
                  return;
                }
                if (/^\d*\.?\d{0,2}$/.test(raw)) {
                  setCustomRaw(raw);
                  const num = Number(raw);
                  if (Number.isFinite(num)) {
                    onCustomTargetChange(clampPercent(num));
                  }
                }
              }}
              onBlur={() => setCustomRaw(formatClean(customTargetPercent, 1))}
              className="font-mono-tabular h-9 w-full rounded-lg border bg-[var(--surface-2)] pl-3 pr-7 text-right text-[13.5px] font-medium text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              style={{ borderColor: 'var(--border)' }}
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-[var(--fg-subtle)]">
              %
            </span>
          </div>
        </div>
      )}

      <p className="mt-2.5 text-[12.5px] leading-relaxed text-[var(--fg-subtle)]">
        {getActiveRequirementSentence(category, activeTarget, rules)}
      </p>
    </section>
  );
}
