import { useEffect, useState } from 'react';
import { useTheme } from './hooks/useTheme';
import { useCalculatorState } from './hooks/useCalculatorState';
import { Header } from './components/Header';
import { MarkingOverview } from './components/MarkingOverview';
import { TargetSelector } from './components/TargetSelector';
import { ModuleTable } from './components/ModuleTable';
import { SimpleResult } from './components/SimpleResult';
import { MobileStickyBar } from './components/MobileStickyBar';
import { SecondaryTools, type SecondaryToolId } from './components/SecondaryTools';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ExportModal } from './components/ExportModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { formatClean, formatRequiredMark } from './lib/precision';
import { getActiveRequirementSentence, getCategoryFullLabel } from './lib/rules';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const calc = useCalculatorState();

  const [activeTool, setActiveTool] = useState<SecondaryToolId | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyFocusSave, setHistoryFocusSave] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resultVisible, setResultVisible] = useState(true);

  useEffect(() => {
    const target = document.getElementById('result-section');
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setResultVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.25 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [calc.requiredResult.hasSufficientData]);

  const toggleTool = (id: SecondaryToolId) => {
    setActiveTool((prev) => (prev === id ? null : id));
  };

  const openDistribution = () => {
    setActiveTool('distribute');
    setTimeout(() => {
      document
        .getElementById('secondary-tools')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const scrollToResult = () => {
    document
      .getElementById('result-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div id="top" className="min-h-dvh bg-[var(--bg)] text-[var(--fg)]">
      <Header
        theme={theme}
        historyCount={calc.history.length}
        onToggleTheme={toggleTheme}
        onOpenHistory={() => {
          setHistoryFocusSave(false);
          setHistoryOpen(true);
        }}
        onOpenSave={() => {
          setHistoryFocusSave(true);
          setHistoryOpen(true);
        }}
        onOpenExport={() => setExportOpen(true)}
        onOpenReset={() => setConfirmResetOpen(true)}
      />

      <main className="mx-auto max-w-[980px] px-5 pb-20 pt-3 sm:px-8 sm:pt-4 lg:pb-12 no-print">
        <MarkingOverview
          moduleWeight={calc.state.rules.moduleWeight}
          paperWeight={calc.state.rules.paperWeight}
        />

        <div className="mt-7 grid grid-cols-1 gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)] lg:items-start lg:gap-14">
          <div className="min-w-0 space-y-6 lg:space-y-7">
            <TargetSelector
              category={calc.state.category}
              customTargetPercent={calc.state.customTargetPercent}
              activeTarget={calc.activeTarget}
              rules={calc.state.rules}
              onCategoryChange={calc.setCategory}
              onCustomTargetChange={calc.setCustomTargetPercent}
            />

            <ModuleTable
              inputMode={calc.state.moduleInputMode}
              directModuleAggregate={calc.state.directModuleAggregate}
              moduleWeight={calc.state.rules.moduleWeight}
              numModules={calc.state.numModules}
              maxModules={calc.state.rules.maxModules}
              summary={calc.summary}
              hasAnyEnteredMarks={calc.hasAnyEnteredMarks}
              onInputModeChange={calc.setModuleInputMode}
              onDirectChange={calc.setDirectModuleAggregate}
              onNumModulesChange={calc.setNumModules}
              onUpdateMark={calc.updateModuleMark}
              onClearRow={calc.clearModuleRow}
              onLoadExample={calc.loadExample}
              onClearAll={calc.clearAllMarks}
            />
          </div>

          <div className="min-w-0 lg:sticky lg:top-8">
            <SimpleResult
              result={calc.requiredResult}
              paperEval={calc.paperEval}
              rules={calc.state.rules}
              onLoadExample={calc.loadExample}
              onOpenDistribution={openDistribution}
            />
          </div>
        </div>

        <SecondaryTools
          activeTool={activeTool}
          onToggleTool={toggleTool}
          summary={calc.summary}
          result={calc.requiredResult}
          paperEval={calc.paperEval}
          subjects={calc.state.subjects}
          rules={calc.state.rules}
          activeTarget={calc.activeTarget}
          startModuleNumber={calc.state.startModuleNumber}
          predictionMode={calc.state.predictionMode}
          customPredictedAverage={calc.state.customPredictedAverage}
          predictions={calc.predictions}
          targetComparison={calc.targetComparison}
          onUpdateSubjectMark={calc.updateSubjectMark}
          onApplySuggested={calc.applySuggestedDistribution}
          onClearSubjectMarks={calc.clearSubjectMarks}
          onLoadPortalTestCase={calc.loadPortalTestCase}
          onPredictionModeChange={calc.setPredictionMode}
          onCustomPredictedAverageChange={calc.setCustomPredictedAverage}
          onSelectTarget={calc.setCustomTargetPercent}
          onUpdateRules={calc.updateRules}
          onStartModuleChange={calc.setStartModuleNumber}
          onRenameSubject={calc.renameSubject}
          onAddSubject={calc.addSubject}
          onRemoveSubject={calc.removeSubject}
        />
      </main>

      {/* Dedicated clean vector PDF print layout */}
      <section className="hidden print-only p-4 text-[#0a0a0a]">
        <div className="flex items-baseline justify-between border-b border-black/15 pb-3">
          <div>
            <h1 className="text-xl font-semibold">Gradient — Semester Exam Report</h1>
            <p className="text-xs text-neutral-600">
              {getCategoryFullLabel(calc.state.category)} · Profile: {calc.state.activeProfile}
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-neutral-600">
            {new Date().toLocaleDateString(undefined, { dateStyle: 'medium' })}
          </span>
        </div>

        <div className="my-6 rounded-xl border border-black/15 p-5 text-center">
          <div className="text-xs uppercase tracking-widest text-neutral-500">You need to score</div>
          <div className="font-mono-tabular mt-1 text-4xl font-semibold">
            {!calc.requiredResult.hasSufficientData
              ? '—'
              : calc.requiredResult.isImpossible
                ? 'Impossible'
                : `${formatRequiredMark(calc.requiredResult.roundedRequiredPaper ?? 0, calc.state.rules.markingIncrement)} / ${calc.requiredResult.maxPaperMarks}`}
          </div>
          <p className="mt-2 text-sm text-neutral-700">{calc.requiredResult.explanation}</p>
          <p className="mt-1 text-xs text-neutral-500">
            {getActiveRequirementSentence(calc.state.category, calc.activeTarget, calc.state.rules)}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg border border-black/15 p-3">
            <div className="text-xs text-neutral-500">
              Previous modules (/{calc.requiredResult.moduleWeight})
            </div>
            <div className="font-mono-tabular mt-0.5 font-semibold">
              {calc.requiredResult.moduleContribution !== null
                ? `${calc.requiredResult.moduleContribution.toFixed(1)} / ${calc.requiredResult.moduleWeight}`
                : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-black/15 p-3">
            <div className="text-xs text-neutral-500">
              Paper exam required (/{calc.requiredResult.maxPaperMarks})
            </div>
            <div className="font-mono-tabular mt-0.5 font-semibold">
              {calc.requiredResult.hasSufficientData &&
              !calc.requiredResult.isImpossible &&
              calc.requiredResult.roundedRequiredPaper !== null
                ? `${calc.requiredResult.roundedRequiredPaper.toFixed(1)} / ${calc.requiredResult.maxPaperMarks}`
                : '—'}
            </div>
          </div>
          <div className="rounded-lg border border-black/15 p-3">
            <div className="text-xs text-neutral-500">
              Final target (/{calc.requiredResult.totalScale})
            </div>
            <div className="font-mono-tabular mt-0.5 font-semibold">
              {calc.requiredResult.targetAggregate.toFixed(1)} / {calc.requiredResult.totalScale}
            </div>
          </div>
        </div>

        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black/20 text-xs uppercase text-neutral-500">
              <th className="py-2">Paper subject</th>
              <th className="py-2">Theory</th>
              <th className="py-2">Practical</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {calc.paperEval.subjects.map((sub, idx) => {
              const useEntered = calc.paperEval.completedCount > 0;
              const sug = calc.requiredResult.suggestedDistribution[idx];
              const t = useEntered ? sub.theory : sug?.theory ?? null;
              const p = useEntered ? sub.practical : sug?.practical ?? null;
              const tot = t !== null && p !== null ? Number((t + p).toFixed(2)) : null;
              return (
                <tr key={sub.id} className="border-b border-black/10">
                  <td className="py-2">{sub.name}</td>
                  <td className="font-mono-tabular py-2">
                    {t !== null ? `${formatClean(t, 1)} / 10` : '—'}
                  </td>
                  <td className="font-mono-tabular py-2">
                    {p !== null ? `${formatClean(p, 1)} / 10` : '—'}
                  </td>
                  <td className="font-mono-tabular py-2 text-right">
                    {tot !== null ? `${formatClean(tot, 1)} / 20` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <MobileStickyBar
        visible={!resultVisible}
        result={calc.requiredResult}
        rules={calc.state.rules}
        onJumpToResult={scrollToResult}
      />

      <HistoryDrawer
        open={historyOpen}
        focusSaveForm={historyFocusSave}
        onClose={() => {
          setHistoryOpen(false);
          setHistoryFocusSave(false);
        }}
        history={calc.history}
        profiles={calc.profiles}
        activeProfile={calc.state.activeProfile}
        onAddProfile={calc.addProfile}
        onSaveCurrent={calc.saveCurrentCalculation}
        onRestore={calc.restoreCalculation}
        onRename={calc.renameHistoryItem}
        onDuplicate={calc.duplicateHistoryItem}
        onDelete={calc.deleteHistoryItem}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        profile={calc.state.activeProfile}
        category={calc.state.category}
        rules={calc.state.rules}
        summary={calc.summary}
        result={calc.requiredResult}
        paperEval={calc.paperEval}
        appTheme={theme}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset calculator?"
        description="This clears your current module and paper marks and restores default settings. Saved calculations in History stay safe."
        confirmLabel="Reset"
        destructive
        onConfirm={() => {
          calc.resetAll();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
