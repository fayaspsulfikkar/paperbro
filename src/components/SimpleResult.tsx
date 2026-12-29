import { motion } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import type { ExamRules, PaperEvaluationResult, RequiredPaperResult } from '../lib/types';
import { formatClean, formatRequiredMark } from '../lib/precision';

interface SimpleResultProps {
  result: RequiredPaperResult;
  paperEval: PaperEvaluationResult;
  rules: ExamRules;
  onLoadExample: () => void;
  onOpenDistribution: () => void;
}

export function SimpleResult({
  result,
  paperEval,
  rules,
  onLoadExample,
  onOpenDistribution,
}: SimpleResultProps) {
  if (!result.hasSufficientData) {
    return (
      <section
        id="result-section"
        aria-label="Step 3 — Your result"
        className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border px-6 py-12 text-center sm:min-h-[340px]"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <p className="max-w-[26ch] text-[15px] leading-relaxed text-[var(--fg-muted)]">
          Enter your module marks to see what you need.
        </p>
        <button
          type="button"
          onClick={onLoadExample}
          className="mt-4 cursor-pointer text-[13px] font-medium text-[var(--fg-subtle)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--fg)]"
        >
          Try an example
        </button>
      </section>
    );
  }

  const moduleScore = result.moduleContribution ?? 0;
  const requiredMarks = result.roundedRequiredPaper ?? 0;
  const heroValue = result.isImpossible
    ? 'Impossible'
    : formatRequiredMark(
        requiredMarks,
        rules.markingIncrement,
        result.wasRoundedUp && rules.markingIncrement === 0.5
      );

  const hasEnteredPracticalFailure = paperEval.failedPracticalSubjects.length > 0;
  const hasEnteredTheoryFailure = paperEval.failedTheorySubjects.length > 0;

  return (
    <section
      id="result-section"
      aria-label="Step 3 — Your result"
      className="scroll-mt-6 rounded-2xl border px-6 py-7 text-center sm:px-8 sm:py-8"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <p className="text-[13.5px] text-[var(--fg-muted)]">
        Your modules contribute{' '}
        <span className="font-mono-tabular font-medium text-[var(--fg)]">
          {formatClean(moduleScore, 2)}
        </span>{' '}
        out of {formatClean(result.moduleWeight, 1)} marks.
      </p>

      <p className="mt-5 text-[13px] text-[var(--fg-subtle)]">You need to score</p>

      <motion.div
        key={`${heroValue}-${result.maxPaperMarks}-${result.isImpossible}`}
        initial={{ opacity: 0.72, y: 2 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="mt-1.5 flex items-baseline justify-center gap-2"
      >
        {result.isImpossible ? (
          <span
            className="text-[42px] font-semibold leading-none tracking-[-0.03em] sm:text-[48px]"
            style={{ color: 'var(--error)' }}
          >
            {heroValue}
          </span>
        ) : (
          <>
            <span className="font-mono-tabular text-[56px] font-semibold leading-none tracking-[-0.04em] text-[var(--fg)] sm:text-[64px]">
              {heroValue}
            </span>
            <span className="font-mono-tabular text-[22px] font-normal text-[var(--fg-subtle)]">
              / {formatClean(result.maxPaperMarks, 1)}
            </span>
          </>
        )}
      </motion.div>

      <p className="mt-2.5 text-[14px] text-[var(--fg-muted)]">
        {result.isImpossible
          ? `Highest reachable result: ${formatClean(result.maximumAggregate ?? 0, 1)}/${formatClean(result.totalScale, 1)}`
          : `in your paper examination to reach ${formatClean(result.targetAggregate, 1)}%.`}
      </p>

      {result.driver === 'practical_minimum' && !result.isImpossible && (
        <p className="mx-auto mt-2.5 max-w-[34ch] text-[12.5px] leading-relaxed text-[var(--fg-subtle)]">
          {result.explanation}
        </p>
      )}

      {result.precisionNote && (
        <p className="mx-auto mt-2.5 max-w-[36ch] text-[12px] text-[var(--fg-subtle)]">
          {result.precisionNote}
        </p>
      )}

      {/* Simple marks breakdown */}
      <div
        className="mx-auto my-6 h-px max-w-[300px]"
        style={{ backgroundColor: 'var(--border)' }}
      />

      <dl className="mx-auto max-w-[290px] space-y-2.5 text-[13.5px]">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[var(--fg-muted)]">Previous modules</dt>
          <dd className="font-mono-tabular font-medium text-[var(--fg)]">
            {moduleScore.toFixed(1)} / {formatClean(result.moduleWeight, 1)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[var(--fg-muted)]">Paper exam required</dt>
          <dd
            className="font-mono-tabular font-medium"
            style={{ color: result.isImpossible ? 'var(--error)' : 'var(--fg)' }}
          >
            {result.isImpossible
              ? '—'
              : `${requiredMarks.toFixed(1)} / ${formatClean(result.maxPaperMarks, 1)}`}
          </dd>
        </div>
        <div
          className="flex items-baseline justify-between gap-4 border-t pt-2.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <dt className="font-medium text-[var(--fg)]">Final target</dt>
          <dd className="font-mono-tabular font-semibold text-[var(--fg)]">
            {result.targetAggregate.toFixed(1)} / {formatClean(result.totalScale, 1)}
          </dd>
        </div>
      </dl>

      {/* Mandatory practical cutoff reminder */}
      {(rules.minPracticalMarks > 0 || rules.minTheoryMarks > 0) && (
        <p className="mx-auto mt-5 max-w-[34ch] text-[12.5px] leading-relaxed text-[var(--fg-subtle)]">
          {rules.minPracticalMarks > 0 && rules.minTheoryMarks > 0
            ? `You must also score at least ${formatClean(rules.minPracticalMarks, 1)}/10 in practical and ${formatClean(rules.minTheoryMarks, 1)}/10 in theory for every subject.`
            : rules.minPracticalMarks > 0
              ? `You must also score at least ${formatClean(rules.minPracticalMarks, 1)}/10 in the practical section of every subject.`
              : `You must also score at least ${formatClean(rules.minTheoryMarks, 1)}/10 in the theory section of every subject.`}
        </p>
      )}

      {/* Subtle inline alert if entered subject marks currently fail a cutoff */}
      {(hasEnteredPracticalFailure || hasEnteredTheoryFailure) && (
        <button
          type="button"
          onClick={onOpenDistribution}
          className="mx-auto mt-4 flex max-w-[320px] cursor-pointer items-start gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[12.5px]"
          style={{
            borderColor: 'color-mix(in srgb, var(--error) 30%, transparent)',
            backgroundColor: 'var(--error-soft)',
            color: 'var(--error)',
          }}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong>FAILED:</strong> {paperEval.reason}
          </span>
        </button>
      )}

      {/* Direct link to subject distribution */}
      {!result.isImpossible && !hasEnteredPracticalFailure && !hasEnteredTheoryFailure && (
        <button
          type="button"
          onClick={onOpenDistribution}
          className="mt-5 cursor-pointer text-[12.5px] font-medium text-[var(--fg-muted)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--fg)]"
        >
          How can I distribute these marks?
        </button>
      )}
    </section>
  );
}
