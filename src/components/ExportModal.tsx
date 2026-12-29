import { AnimatePresence, motion } from 'motion/react';
import { Download, Printer, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  ExamRules,
  ModulesSummary,
  PaperEvaluationResult,
  RequiredPaperResult,
  StudentCategory,
  ThemeMode,
} from '../lib/types';
import {
  downloadReportPng,
  generateReportPngDataUrl,
  triggerPrintPdf,
} from '../lib/export';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  profile: string;
  category: StudentCategory;
  rules: ExamRules;
  summary: ModulesSummary;
  result: RequiredPaperResult;
  paperEval: PaperEvaluationResult;
  appTheme: ThemeMode;
}

export function ExportModal({
  open,
  onClose,
  profile,
  category,
  rules,
  summary,
  result,
  paperEval,
  appTheme,
}: ExportModalProps) {
  const [exportTheme, setExportTheme] = useState<ThemeMode>(appTheme);

  useEffect(() => {
    setExportTheme(appTheme);
  }, [appTheme, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const previewUrl = useMemo(() => {
    if (!open) return '';
    try {
      return generateReportPngDataUrl({
        profile,
        category,
        rules,
        summary,
        result,
        paperEval,
        theme: exportTheme,
      });
    } catch {
      return '';
    }
  }, [open, profile, category, rules, summary, result, paperEval, exportTheme]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="surface-card relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden"
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div>
                <h2
                  id="export-modal-title"
                  className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg)]"
                >
                  Export report
                </h2>
                <p className="text-[12px] text-[var(--fg-muted)]">
                  Download as a high-resolution PNG or save as PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close export modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--fg-muted)]">
                  Image style
                </span>
                <div
                  className="inline-flex rounded-lg border p-0.5"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
                >
                  {(['dark', 'light'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setExportTheme(t)}
                      className="cursor-pointer rounded-md px-2.5 py-1 text-[11.5px] font-medium capitalize transition-colors"
                      style={{
                        backgroundColor: exportTheme === t ? 'var(--surface)' : 'transparent',
                        color: exportTheme === t ? 'var(--fg)' : 'var(--fg-muted)',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {previewUrl ? (
                <div
                  className="overflow-hidden rounded-xl border"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <img
                    src={previewUrl}
                    alt="Calculation report preview"
                    className="block w-full"
                  />
                </div>
              ) : (
                <div
                  className="rounded-xl border p-8 text-center text-[13px] text-[var(--fg-muted)]"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Preview unavailable in this browser. You can still print or save as PDF.
                </div>
              )}
            </div>

            <div
              className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3.5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-2)' }}
            >
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setTimeout(() => triggerPrintPdf(), 120);
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-3)]"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface)' }}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadReportPng({
                    profile,
                    category,
                    rules,
                    summary,
                    result,
                    paperEval,
                    theme: exportTheme,
                  })
                }
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
