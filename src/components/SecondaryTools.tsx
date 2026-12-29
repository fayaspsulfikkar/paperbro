import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type {
  ExamRules,
  ModulesSummary,
  PaperEvaluationResult,
  PaperSubject,
  PredictionMode,
  PredictionRow,
  RequiredPaperResult,
  SubjectAllocation,
  TargetComparisonRow,
} from '../lib/types';
import { buildStepByStep, calculateReverse } from '../lib/calculator';
import { formatClean, formatPercent, formatRequiredMark } from '../lib/precision';
import { clampPercent, sanitizeDecimalInput } from '../lib/validation';
import { ExamRulesSection } from './ExamRulesSection';

const TargetComparisonChart = lazy(() =>
  import('./TargetComparisonChart').then((m) => ({ default: m.TargetComparisonChart }))
);

export type SecondaryToolId =
  | 'distribute'
  | 'how'
  | 'remaining'
  | 'compare'
  | 'advanced';

interface SecondaryToolsProps {
  activeTool: SecondaryToolId | null;
  onToggleTool: (id: SecondaryToolId) => void;
  summary: ModulesSummary;
  result: RequiredPaperResult;
  paperEval: PaperEvaluationResult;
  subjects: PaperSubject[];
  rules: ExamRules;
  activeTarget: number;
  startModuleNumber: number;
  predictionMode: PredictionMode;
  customPredictedAverage: number;
  predictions: PredictionRow[];
  targetComparison: TargetComparisonRow[];
  onUpdateSubjectMark: (id: string, field: 'theory' | 'practical', value: string) => void;
  onApplySuggested: (allocations: SubjectAllocation[]) => void;
  onClearSubjectMarks: () => void;
  onLoadPortalTestCase: () => void;
  onPredictionModeChange: (mode: PredictionMode) => void;
  onCustomPredictedAverageChange: (avg: number) => void;
  onSelectTarget: (percent: number) => void;
  onUpdateRules: (patch: Partial<ExamRules>) => void;
  onStartModuleChange: (start: number) => void;
  onRenameSubject: (id: string, name: string) => void;
  onAddSubject: () => void;
  onRemoveSubject: (id: string) => void;
}

const TOOL_LINKS: Array<{ id: SecondaryToolId; label: string }> = [
  { id: 'distribute', label: 'How can I distribute these marks?' },
  { id: 'how', label: 'How is this calculated?' },
  { id: 'remaining', label: 'What about my remaining modules?' },
  { id: 'compare', label: 'Compare other targets' },
  { id: 'advanced', label: 'Advanced exam settings' },
];

export function SecondaryTools(props: SecondaryToolsProps) {
  const {
    activeTool,
    onToggleTool,
    summary,
    result,
    paperEval,
    subjects,
    rules,
    activeTarget,
    startModuleNumber,
    predictionMode,
    customPredictedAverage,
    predictions,
    targetComparison,
    onUpdateSubjectMark,
    onApplySuggested,
    onClearSubjectMarks,
    onLoadPortalTestCase,
    onPredictionModeChange,
    onCustomPredictedAverageChange,
    onSelectTarget,
    onUpdateRules,
    onStartModuleChange,
    onRenameSubject,
    onAddSubject,
    onRemoveSubject,
  } = props;

  return (
    <section
      id="secondary-tools"
      className="no-print mt-10 scroll-mt-6 border-t pt-6"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-center">
        {TOOL_LINKS.map((link) => {
          const active = activeTool === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onToggleTool(link.id)}
              aria-expanded={active}
              className={`cursor-pointer text-[13px] ${
                active
                  ? 'font-medium text-[var(--fg)] underline decoration-[var(--accent)] underline-offset-[6px]'
                  : 'text-[var(--fg-subtle)] hover:text-[var(--fg)]'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false} mode="wait">
        {activeTool && (
          <motion.div
            key={activeTool}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-7 max-w-[720px] pb-4"
          >
            {activeTool === 'distribute' && (
              <DistributionView
                result={result}
                paperEval={paperEval}
                rules={rules}
                onUpdateSubjectMark={onUpdateSubjectMark}
                onApplySuggested={onApplySuggested}
                onClearSubjectMarks={onClearSubjectMarks}
                onLoadPortalTestCase={onLoadPortalTestCase}
              />
            )}
            {activeTool === 'how' && (
              <HowCalculatedView summary={summary} result={result} />
            )}
            {activeTool === 'remaining' && (
              <RemainingModulesView
                summary={summary}
                result={result}
                rules={rules}
                activeTarget={activeTarget}
                predictionMode={predictionMode}
                customPredictedAverage={customPredictedAverage}
                predictions={predictions}
                onPredictionModeChange={onPredictionModeChange}
                onCustomPredictedAverageChange={onCustomPredictedAverageChange}
              />
            )}
            {activeTool === 'compare' && (
              <CompareTargetsView
                rows={targetComparison}
                maxPaperMarks={result.maxPaperMarks}
                rules={rules}
                onSelectTarget={onSelectTarget}
              />
            )}
            {activeTool === 'advanced' && (
              <ExamRulesSection
                rules={rules}
                subjects={subjects}
                startModuleNumber={startModuleNumber}
                onUpdateRules={onUpdateRules}
                onStartModuleChange={onStartModuleChange}
                onRenameSubject={onRenameSubject}
                onAddSubject={onAddSubject}
                onRemoveSubject={onRemoveSubject}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function DistributionView({
  result,
  paperEval,
  rules,
  onUpdateSubjectMark,
  onApplySuggested,
  onClearSubjectMarks,
  onLoadPortalTestCase,
}: {
  result: RequiredPaperResult;
  paperEval: PaperEvaluationResult;
  rules: ExamRules;
  onUpdateSubjectMark: (id: string, field: 'theory' | 'practical', value: string) => void;
  onApplySuggested: (allocations: SubjectAllocation[]) => void;
  onClearSubjectMarks: () => void;
  onLoadPortalTestCase: () => void;
}) {
  const hasAnySubjectValue = paperEval.subjects.some(
    (s) => s.theoryRaw.trim() !== '' || s.practicalRaw.trim() !== ''
  );

  const handleMarkChange = (id: string, field: 'theory' | 'practical', raw: string) => {
    const next = sanitizeDecimalInput(raw);
    if (next !== null) onUpdateSubjectMark(id, field, next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-[var(--fg-muted)]">
          Enter expected marks for each subject to check your total and practical cutoffs.
        </p>
        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          {result.hasSufficientData &&
            !result.isImpossible &&
            result.suggestedDistribution.length > 0 && (
              <button
                type="button"
                onClick={() => onApplySuggested(result.suggestedDistribution)}
                className="cursor-pointer font-medium text-[var(--fg)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)]"
              >
                Use suggested split
              </button>
            )}
          <button
            type="button"
            onClick={onLoadPortalTestCase}
            className="cursor-pointer text-[var(--fg-subtle)] hover:text-[var(--fg)]"
          >
            Load portal example
          </button>
          {hasAnySubjectValue && (
            <button
              type="button"
              onClick={onClearSubjectMarks}
              className="cursor-pointer text-[var(--fg-subtle)] hover:text-[var(--fg)]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Clean subject distribution table */}
      <div>
        <div
          className="grid grid-cols-[minmax(120px,1.5fr)_minmax(68px,0.7fr)_minmax(68px,0.7fr)_minmax(52px,0.5fr)] items-end gap-2 border-b pb-2 text-[12px] sm:gap-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <span className="font-medium text-[var(--fg-muted)]">Subject</span>
          <div className="text-center">
            <span className="block font-medium text-[var(--fg-muted)]">Theory</span>
            <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">/10</span>
          </div>
          <div className="text-center">
            <span className="block font-medium text-[var(--fg-muted)]">Practical</span>
            <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">
              /10{rules.minPracticalMarks > 0 ? ` (min ${formatClean(rules.minPracticalMarks, 1)})` : ''}
            </span>
          </div>
          <div className="text-right">
            <span className="block font-medium text-[var(--fg-muted)]">Total</span>
            <span className="font-mono-tabular text-[10.5px] text-[var(--fg-subtle)]">/20</span>
          </div>
        </div>

        <div>
          {paperEval.subjects.map((sub, idx) => {
            const suggested = result.suggestedDistribution[idx];
            const practicalFailed = sub.practical !== null && !sub.practicalPassed;
            const theoryFailed = sub.theory !== null && !sub.theoryPassed;

            return (
              <div
                key={sub.id}
                className="border-b py-2.5 last:border-b-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="grid grid-cols-[minmax(120px,1.5fr)_minmax(68px,0.7fr)_minmax(68px,0.7fr)_minmax(52px,0.5fr)] items-center gap-2 sm:gap-4">
                  <div className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium text-[var(--fg)]">
                      {sub.name}
                    </span>
                    {suggested && !hasAnySubjectValue && (
                      <span className="font-mono-tabular text-[11px] text-[var(--fg-subtle)]">
                        Suggested: {formatClean(suggested.theory, 1)} +{' '}
                        {formatClean(suggested.practical, 1)}
                      </span>
                    )}
                  </div>

                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder={suggested ? formatClean(suggested.theory, 1) : '—'}
                    value={sub.theoryRaw}
                    onChange={(e) => handleMarkChange(sub.id, 'theory', e.target.value)}
                    aria-label={`${sub.name} theory marks out of 10`}
                    aria-invalid={sub.theoryError !== null || theoryFailed}
                    className="font-mono-tabular h-9 w-full rounded-lg border border-transparent bg-[var(--surface-2)] px-2 text-center text-[14px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)]/55 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                    style={{
                      borderColor: sub.theoryError || theoryFailed ? 'var(--error)' : undefined,
                    }}
                  />

                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder={suggested ? formatClean(suggested.practical, 1) : '—'}
                    value={sub.practicalRaw}
                    onChange={(e) => handleMarkChange(sub.id, 'practical', e.target.value)}
                    aria-label={`${sub.name} practical marks out of 10`}
                    aria-invalid={sub.practicalError !== null || practicalFailed}
                    className="font-mono-tabular h-9 w-full rounded-lg border border-transparent bg-[var(--surface-2)] px-2 text-center text-[14px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)]/55 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                    style={{
                      borderColor:
                        sub.practicalError || practicalFailed ? 'var(--error)' : undefined,
                    }}
                  />

                  <span
                    className="font-mono-tabular text-right text-[14px] font-medium"
                    style={{
                      color:
                        practicalFailed || theoryFailed
                          ? 'var(--error)'
                          : sub.total !== null
                            ? 'var(--fg)'
                            : 'var(--fg-subtle)',
                    }}
                  >
                    {sub.total !== null ? formatClean(sub.total, 2) : '—'}
                  </span>
                </div>

                {(sub.theoryError || sub.practicalError || sub.failureReason) && (
                  <p role="alert" className="mt-1 text-[11.5px]" style={{ color: 'var(--error)' }}>
                    {sub.theoryError || sub.practicalError || sub.failureReason}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live eligibility verdict */}
      {(hasAnySubjectValue || paperEval.failedPracticalSubjects.length > 0) && (
        <div
          className="rounded-xl border p-4"
          style={{
            borderColor: paperEval.passed
              ? 'color-mix(in srgb, var(--success) 30%, transparent)'
              : paperEval.status === 'failed'
                ? 'color-mix(in srgb, var(--error) 30%, transparent)'
                : 'var(--border)',
            backgroundColor: paperEval.passed
              ? 'var(--success-soft)'
              : paperEval.status === 'failed'
                ? 'var(--error-soft)'
                : 'var(--surface-2)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {paperEval.passed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--success)' }} />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0"
                  style={{
                    color: paperEval.status === 'failed' ? 'var(--error)' : 'var(--warning)',
                  }}
                />
              )}
              <span
                className="text-[13.5px] font-semibold tracking-[0.02em]"
                style={{
                  color: paperEval.passed
                    ? 'var(--success)'
                    : paperEval.status === 'failed'
                      ? 'var(--error)'
                      : 'var(--fg)',
                }}
              >
                {paperEval.passed
                  ? 'PASSED'
                  : paperEval.status === 'failed'
                    ? 'FAILED'
                    : paperEval.status === 'awaiting_input'
                      ? 'AWAITING MODULE MARKS'
                      : 'MORE MARKS NEEDED'}
              </span>
            </div>

            <div className="font-mono-tabular flex flex-wrap items-baseline gap-4 text-[13px]">
              <span className="text-[var(--fg-muted)]">
                Paper:{' '}
                <strong className="text-[var(--fg)]">
                  {formatClean(paperEval.paperTotal, 2)}/{paperEval.maxPaperMarks}
                </strong>
              </span>
              {paperEval.finalAggregate !== null && (
                <span className="text-[var(--fg-muted)]">
                  Final:{' '}
                  <strong className="text-[var(--fg)]">
                    {formatClean(paperEval.finalAggregate, 2)}/{result.totalScale}
                  </strong>
                </span>
              )}
            </div>
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-muted)]">
            {paperEval.reason}
          </p>
        </div>
      )}
    </div>
  );
}

const EXAMPLE_STEPS = [
  { step: 1, title: 'Previous modules', calculation: 'Entered from portal', result: '25.8 / 40' },
  { step: 2, title: 'Paper exam needed', calculation: '50 − 25.8', result: '24.2 / 60' },
  { step: 3, title: 'Final result', calculation: '25.8 + 24.2', result: '50 / 100' },
];

function HowCalculatedView({
  summary,
  result,
}: {
  summary: ModulesSummary;
  result: RequiredPaperResult;
}) {
  const [showFormulas, setShowFormulas] = useState(false);
  const steps = buildStepByStep(summary, result) ?? EXAMPLE_STEPS;
  const usingExample = !result.hasSufficientData;

  return (
    <div className="space-y-4">
      <p className="text-[14px] leading-relaxed text-[var(--fg-muted)]">
        Your final result is simply your previous module score (out of 40) plus your paper exam
        score (out of 60). You must also meet the practical cutoff in every subject.
      </p>

      <div className="divide-y text-[13.5px]" style={{ borderColor: 'var(--border)' }}>
        <div className="mb-1 text-[11.5px] text-[var(--fg-subtle)]">
          {usingExample ? 'Example walkthrough (PAP 50/100)' : 'Your calculation walkthrough'}
        </div>
        {steps.map((s) => (
          <div
            key={s.step}
            className="flex items-baseline justify-between gap-4 py-2.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <div>
              <span className="text-[var(--fg)]">{s.title}</span>
              <span className="font-mono-tabular ml-2 text-[12px] text-[var(--fg-subtle)]">
                {s.calculation}
              </span>
            </div>
            <span className="font-mono-tabular shrink-0 font-medium text-[var(--fg)]">
              {s.result}
            </span>
          </div>
        ))}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowFormulas((v) => !v)}
          className="cursor-pointer text-[12px] text-[var(--fg-subtle)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--fg)]"
        >
          {showFormulas ? 'Hide formulas' : 'Show exact formulas'}
        </button>
        {showFormulas && (
          <div className="font-mono-tabular mt-3 space-y-1 text-[12px] text-[var(--fg-muted)]">
            <p>Module contribution = (Module marks ÷ Max module marks) × {result.moduleWeight}</p>
            <p>Required paper = max(0, Target − Module contribution, Subjects × Min practical)</p>
            <p>Final aggregate = Module contribution + Paper marks (out of {result.maxPaperMarks})</p>
          </div>
        )}
      </div>
    </div>
  );
}

function RemainingModulesView({
  summary,
  result,
  rules,
  activeTarget,
  predictionMode,
  customPredictedAverage,
  predictions,
  onPredictionModeChange,
  onCustomPredictedAverageChange,
}: {
  summary: ModulesSummary;
  result: RequiredPaperResult;
  rules: ExamRules;
  activeTarget: number;
  predictionMode: PredictionMode;
  customPredictedAverage: number;
  predictions: PredictionRow[];
  onPredictionModeChange: (mode: PredictionMode) => void;
  onCustomPredictedAverageChange: (avg: number) => void;
}) {
  const [showReverse, setShowReverse] = useState(false);
  const [expectedPaper, setExpectedPaper] = useState(Math.round(result.maxPaperMarks / 2));
  const [targetAgg, setTargetAgg] = useState(activeTarget);

  useEffect(() => {
    setTargetAgg(activeTarget);
  }, [activeTarget]);

  const reverse = useMemo(
    () =>
      calculateReverse({
        totalModules: summary.totalModules,
        completedModules: summary.completedCount,
        completedSum: summary.completedSum,
        expectedPaperTotal: expectedPaper,
        maxPaperMarks: result.maxPaperMarks,
        targetAggregate: targetAgg,
        rules,
      }),
    [
      summary.totalModules,
      summary.completedCount,
      summary.completedSum,
      expectedPaper,
      result.maxPaperMarks,
      targetAgg,
      rules,
    ]
  );

  return (
    <div className="space-y-5">
      {summary.inputMode === 'direct' ? (
        <p className="text-[13.5px] text-[var(--fg-muted)]">
          Switch Step 2 to <strong className="text-[var(--fg)]">Individual modules</strong> to
          estimate unfinished modules or calculate what average you need next.
        </p>
      ) : summary.completedCount === 0 ? (
        <p className="text-[13.5px] text-[var(--fg-muted)]">
          Enter at least one completed module above to see how unfinished modules affect your
          required paper score.
        </p>
      ) : summary.remainingCount === 0 ? (
        <p className="text-[13.5px] text-[var(--fg-muted)]">
          All {summary.totalModules} modules are completed.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {predictions.map((row) => {
              const active = row.mode === predictionMode;
              return (
                <button
                  key={row.mode}
                  type="button"
                  onClick={() => onPredictionModeChange(row.mode)}
                  className="cursor-pointer rounded-full border px-3 py-1.5 text-[12px]"
                  style={{
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--fg)' : 'var(--fg-muted)',
                  }}
                >
                  {row.label}
                </button>
              );
            })}
          </div>

          {predictionMode === 'custom' && (
            <div className="flex items-center gap-3">
              <span className="shrink-0 text-[12.5px] text-[var(--fg-muted)]">
                Expected average
              </span>
              <input
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={customPredictedAverage}
                onChange={(e) => onCustomPredictedAverageChange(Number(e.target.value))}
                className="precision-slider flex-1"
              />
              <span className="font-mono-tabular w-14 text-right text-[13px] font-medium text-[var(--fg)]">
                {formatClean(customPredictedAverage, 1)}/20
              </span>
            </div>
          )}

          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr
                className="border-b text-[11px] text-[var(--fg-subtle)]"
                style={{ borderColor: 'var(--border)' }}
              >
                <th className="py-2 font-normal">Assumption</th>
                <th className="py-2 font-normal">Remaining avg</th>
                <th className="py-2 text-right font-normal">Required paper</th>
              </tr>
            </thead>
            <tbody>
              {predictions.map((row) => {
                const active = row.mode === predictionMode;
                return (
                  <tr
                    key={row.mode}
                    onClick={() => onPredictionModeChange(row.mode)}
                    className="cursor-pointer border-b last:border-b-0"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <td className="py-2.5 text-[var(--fg)]">
                      {row.label}
                      {active && (
                        <span className="ml-2 text-[11px]" style={{ color: 'var(--accent)' }}>
                          Active
                        </span>
                      )}
                    </td>
                    <td className="font-mono-tabular py-2.5 text-[var(--fg-muted)]">
                      {row.assumedAverage !== null ? `${formatClean(row.assumedAverage, 1)}/20` : '—'}
                    </td>
                    <td
                      className="font-mono-tabular py-2.5 text-right font-medium"
                      style={{ color: row.isImpossible ? 'var(--error)' : 'var(--fg)' }}
                    >
                      {row.isImpossible
                        ? 'Impossible'
                        : row.requiredPaper !== null
                          ? `${formatRequiredMark(row.requiredPaper, rules.markingIncrement)}/${result.maxPaperMarks}`
                          : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      {summary.inputMode === 'modules' && (
        <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          <button
            type="button"
            onClick={() => setShowReverse((v) => !v)}
            className="cursor-pointer text-[12.5px] text-[var(--fg-subtle)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--fg)]"
          >
            {showReverse
              ? 'Hide reverse calculator'
              : 'How much should I average in my remaining modules?'}
          </button>

          {showReverse && (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sec-rev-paper" className="block text-[12px] text-[var(--fg-muted)]">
                    If I score in paper (/{result.maxPaperMarks})
                  </label>
                  <input
                    id="sec-rev-paper"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={result.maxPaperMarks}
                    step={0.5}
                    value={formatClean(expectedPaper, 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        setExpectedPaper(Math.max(0, Math.min(result.maxPaperMarks, v)));
                      }
                    }}
                    className="font-mono-tabular mt-1.5 h-9 w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13.5px] text-[var(--fg)]"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
                <div>
                  <label htmlFor="sec-rev-target" className="block text-[12px] text-[var(--fg-muted)]">
                    To reach overall (%)
                  </label>
                  <input
                    id="sec-rev-target"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step={1}
                    value={formatClean(targetAgg, 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) setTargetAgg(clampPercent(v));
                    }}
                    className="font-mono-tabular mt-1.5 h-9 w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13.5px] text-[var(--fg)]"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
                {reverse.explanation}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CompareTargetsView({
  rows,
  maxPaperMarks,
  rules,
  onSelectTarget,
}: {
  rows: TargetComparisonRow[];
  maxPaperMarks: number;
  rules: ExamRules;
  onSelectTarget: (percent: number) => void;
}) {
  if (rows.length === 0) {
    return (
      <p className="text-[13.5px] text-[var(--fg-muted)]">
        Enter your module marks above to compare targets.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <Suspense fallback={<div className="h-[175px]" />}>
        <TargetComparisonChart
          rows={rows}
          maxPaperMarks={maxPaperMarks}
          rules={rules}
          onSelectTarget={onSelectTarget}
        />
      </Suspense>

      <table className="w-full border-collapse text-left text-[13px]">
        <thead>
          <tr
            className="border-b text-[11px] text-[var(--fg-subtle)]"
            style={{ borderColor: 'var(--border)' }}
          >
            <th className="py-2 pl-2 font-normal">Target</th>
            <th className="py-2 text-right font-normal">Required paper</th>
            <th className="py-2 pr-2 text-right font-normal">Final result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.targetPercent}
              onClick={() => onSelectTarget(row.targetPercent)}
              className="cursor-pointer border-b last:border-b-0 hover:bg-[var(--surface-2)]/60"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: row.isSelected ? 'var(--accent-soft)' : undefined,
              }}
            >
              <td className="font-mono-tabular py-2 pl-2 text-[var(--fg)]">
                {formatPercent(row.targetPercent, 1)}
                {row.isSelected && (
                  <span className="ml-2 font-sans text-[11px]" style={{ color: 'var(--accent)' }}>
                    Selected
                  </span>
                )}
              </td>
              <td
                className="font-mono-tabular py-2 text-right font-medium"
                style={{ color: row.isImpossible ? 'var(--error)' : 'var(--fg)' }}
              >
                {row.isImpossible
                  ? 'Impossible'
                  : `${formatRequiredMark(row.roundedPaper, rules.markingIncrement)} / ${maxPaperMarks}`}
              </td>
              <td className="font-mono-tabular py-2 pr-2 text-right text-[var(--fg-muted)]">
                {row.isImpossible ? '—' : formatPercent(row.expectedAggregate, 1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
