import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import type { ExamRules, RequiredPaperResult } from '../lib/types';
import { formatClean, formatRequiredMark } from '../lib/precision';

interface MobileStickyBarProps {
  visible: boolean;
  result: RequiredPaperResult;
  rules: ExamRules;
  onJumpToResult: () => void;
}

export function MobileStickyBar({
  visible,
  result,
  rules,
  onJumpToResult,
}: MobileStickyBarProps) {
  if (!result.hasSufficientData) return null;

  const value = result.isImpossible
    ? 'Impossible'
    : `${formatRequiredMark(result.roundedRequiredPaper ?? 0, rules.markingIncrement)} / ${formatClean(result.maxPaperMarks, 1)}`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-20 border-t backdrop-blur-md lg:hidden no-print"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'color-mix(in srgb, var(--bg) 92%, transparent)',
          }}
        >
          <button
            type="button"
            onClick={onJumpToResult}
            className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-2.5 text-left"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[13px] text-[var(--fg-muted)]">You need</span>
              <span
                className="font-mono-tabular text-[17px] font-semibold"
                style={{ color: result.isImpossible ? 'var(--error)' : 'var(--fg)' }}
              >
                {value}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--fg-subtle)]">
              Result
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
