import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ActiveCalculatorState,
  ExamRules,
  ModuleInputMode,
  PredictionMode,
  SavedCalculation,
  StudentCategory,
  SubjectAllocation,
} from '../lib/types';
import {
  calculateModuleContribution,
  calculatePredictions,
  calculateRequiredPaper,
  calculateTargetComparison,
  evaluatePaperSubjects,
} from '../lib/calculator';
import {
  createExampleModules,
  createPortalTestSubjects,
  EXAMPLE_DIRECT_AGGREGATE,
} from '../lib/exampleData';
import {
  createEmptyModules,
  createInitialCalculatorState,
  createSavedCalculation,
  DEFAULT_PROFILE,
  deleteSavedCalculation,
  duplicateSavedCalculation,
  loadCalculatorState,
  loadHistory,
  loadProfiles,
  renameSavedCalculation,
  saveCalculatorState,
  saveHistory,
  saveProfiles,
} from '../lib/storage';
import {
  clampModuleCount,
  clampPercent,
  clampStartModuleNumber,
  clampTotalMark,
  createId,
} from '../lib/validation';
import {
  CONFIGURABLE_MAX_MODULES_LIMIT,
  getActiveTargetAggregate,
  MAX_PAPER_SUBJECTS,
} from '../lib/rules';
import { formatClean } from '../lib/precision';

export function useCalculatorState() {
  const [state, setState] = useState<ActiveCalculatorState>(() => loadCalculatorState());
  const [history, setHistory] = useState<SavedCalculation[]>(() => loadHistory());
  const [profiles, setProfiles] = useState<string[]>(() => loadProfiles());

  useEffect(() => {
    saveCalculatorState(state);
  }, [state]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  const setCategory = useCallback((category: StudentCategory) => {
    setState((prev) => ({ ...prev, category }));
  }, []);

  const setCustomTargetPercent = useCallback((percent: number) => {
    setState((prev) => ({
      ...prev,
      category: 'custom',
      customTargetPercent: clampPercent(percent),
    }));
  }, []);

  const setModuleInputMode = useCallback((mode: ModuleInputMode) => {
    setState((prev) => ({ ...prev, moduleInputMode: mode }));
  }, []);

  const setDirectModuleAggregate = useCallback((value: string) => {
    setState((prev) => ({ ...prev, directModuleAggregate: value }));
  }, []);

  const updateRules = useCallback((patch: Partial<ExamRules>) => {
    setState((prev) => {
      const nextMax =
        patch.maxModules !== undefined
          ? Math.max(1, Math.min(CONFIGURABLE_MAX_MODULES_LIMIT, Math.round(patch.maxModules)))
          : prev.rules.maxModules;

      const nextRules: ExamRules = {
        ...prev.rules,
        ...patch,
        maxModules: nextMax,
        moduleWeight:
          patch.moduleWeight !== undefined
            ? Math.max(1, Math.min(100, patch.moduleWeight))
            : prev.rules.moduleWeight,
        paperWeight:
          patch.paperWeight !== undefined
            ? Math.max(1, Math.min(100, patch.paperWeight))
            : prev.rules.paperWeight,
        regularTargetPercent:
          patch.regularTargetPercent !== undefined
            ? clampPercent(patch.regularTargetPercent)
            : prev.rules.regularTargetPercent,
        papTargetPercent:
          patch.papTargetPercent !== undefined
            ? clampPercent(patch.papTargetPercent)
            : prev.rules.papTargetPercent,
        minPracticalMarks:
          patch.minPracticalMarks !== undefined
            ? Math.max(0, Math.min(10, patch.minPracticalMarks))
            : prev.rules.minPracticalMarks,
        minTheoryMarks:
          patch.minTheoryMarks !== undefined
            ? Math.max(0, Math.min(10, patch.minTheoryMarks))
            : prev.rules.minTheoryMarks,
      };

      return {
        ...prev,
        rules: nextRules,
        numModules: Math.min(prev.numModules, nextMax),
      };
    });
  }, []);

  const setNumModules = useCallback((count: number) => {
    setState((prev) => {
      const clamped = clampModuleCount(count, prev.rules.maxModules);
      let modules = prev.modules;
      if (clamped > modules.length) {
        const extra = Array.from({ length: clamped - modules.length }, (_, idx) => ({
          id: createId('mod', modules.length + idx + 1),
          theory: '',
          practical: '',
        }));
        modules = [...modules, ...extra];
      }
      return { ...prev, numModules: clamped, modules };
    });
  }, []);

  const setStartModuleNumber = useCallback((start: number) => {
    setState((prev) => ({
      ...prev,
      startModuleNumber: clampStartModuleNumber(start),
    }));
  }, []);

  const updateModuleMark = useCallback(
    (id: string, field: 'theory' | 'practical', value: string) => {
      setState((prev) => ({
        ...prev,
        modules: prev.modules.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
      }));
    },
    []
  );

  const clearModuleRow = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m) =>
        m.id === id ? { ...m, theory: '', practical: '' } : m
      ),
    }));
  }, []);

  const clearAllMarks = useCallback(() => {
    setState((prev) => ({
      ...prev,
      directModuleAggregate: prev.moduleInputMode === 'direct' ? '' : prev.directModuleAggregate,
      modules:
        prev.moduleInputMode === 'modules'
          ? createEmptyModules(Math.max(prev.numModules, prev.modules.length))
          : prev.modules,
    }));
  }, []);

  const loadExample = useCallback(() => {
    setState((prev) => {
      if (prev.moduleInputMode === 'direct') {
        return {
          ...prev,
          category: 'pap',
          directModuleAggregate: EXAMPLE_DIRECT_AGGREGATE,
        };
      }
      return {
        ...prev,
        numModules: 5,
        startModuleNumber: 1,
        modules: createExampleModules(),
      };
    });
  }, []);

  const loadPortalTestCase = useCallback(() => {
    setState((prev) => ({
      ...prev,
      category: 'pap',
      moduleInputMode: 'direct',
      directModuleAggregate: EXAMPLE_DIRECT_AGGREGATE,
      subjects: createPortalTestSubjects(),
    }));
  }, []);

  // Paper subjects CRUD (independent of previous modules count!)
  const updateSubjectMark = useCallback(
    (id: string, field: 'theory' | 'practical', value: string) => {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
      }));
    },
    []
  );

  const renameSubject = useCallback((id: string, name: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, name } : s)),
    }));
  }, []);

  const addSubject = useCallback(() => {
    setState((prev) => {
      if (prev.subjects.length >= MAX_PAPER_SUBJECTS) return prev;
      const nextNum = prev.subjects.length + 1;
      return {
        ...prev,
        subjects: [
          ...prev.subjects,
          { id: createId('sub', nextNum), name: `Subject ${nextNum}`, theory: '', practical: '' },
        ],
      };
    });
  }, []);

  const removeSubject = useCallback((id: string) => {
    setState((prev) => {
      if (prev.subjects.length <= 1) return prev;
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
      };
    });
  }, []);

  const applySuggestedDistribution = useCallback((allocations: SubjectAllocation[]) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        const match = allocations.find((a) => a.id === s.id);
        if (!match) return s;
        return {
          ...s,
          theory: formatClean(match.theory, 2),
          practical: formatClean(match.practical, 2),
        };
      }),
    }));
  }, []);

  const clearSubjectMarks = useCallback(() => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => ({ ...s, theory: '', practical: '' })),
    }));
  }, []);

  const setPredictionMode = useCallback((mode: PredictionMode) => {
    setState((prev) => ({ ...prev, predictionMode: mode }));
  }, []);

  const setCustomPredictedAverage = useCallback((avg: number) => {
    setState((prev) => ({ ...prev, customPredictedAverage: clampTotalMark(avg) }));
  }, []);

  const addProfile = useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setProfiles((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setState((prev) => ({ ...prev, activeProfile: clean }));
  }, []);

  const saveCurrentCalculation = useCallback(
    (name: string, profile?: string) => {
      const targetProfile = (profile ?? state.activeProfile).trim() || DEFAULT_PROFILE;
      const entry = createSavedCalculation(state, name, targetProfile);
      setHistory((prev) => [entry, ...prev]);
      setProfiles((prev) => (prev.includes(targetProfile) ? prev : [...prev, targetProfile]));
      setState((prev) => ({ ...prev, activeProfile: targetProfile }));
      return entry;
    },
    [state]
  );

  const restoreCalculation = useCallback((entry: SavedCalculation) => {
    setState({
      category: entry.category,
      customTargetPercent: entry.customTargetPercent,
      moduleInputMode: entry.moduleInputMode,
      directModuleAggregate: entry.directModuleAggregate,
      rules: { ...entry.rules },
      numModules: entry.numModules,
      startModuleNumber: entry.startModuleNumber,
      modules: entry.modules.map((m) => ({ ...m })),
      subjects: entry.subjects.map((s) => ({ ...s })),
      predictionMode: entry.predictionMode,
      customPredictedAverage: entry.customPredictedAverage,
      activeProfile: entry.profile || DEFAULT_PROFILE,
    });
  }, []);

  const renameHistoryItem = useCallback((id: string, name: string) => {
    setHistory((prev) => renameSavedCalculation(prev, id, name));
  }, []);

  const duplicateHistoryItem = useCallback((id: string) => {
    setHistory((prev) => duplicateSavedCalculation(prev, id));
  }, []);

  const deleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => deleteSavedCalculation(prev, id));
  }, []);

  const resetAll = useCallback(() => {
    setState(createInitialCalculatorState());
  }, []);

  const activeTarget = useMemo(
    () => getActiveTargetAggregate(state.category, state.customTargetPercent, state.rules),
    [state.category, state.customTargetPercent, state.rules]
  );

  const summary = useMemo(
    () =>
      calculateModuleContribution({
        inputMode: state.moduleInputMode,
        directModuleAggregate: state.directModuleAggregate,
        modules: state.modules,
        numModules: state.numModules,
        startModuleNumber: state.startModuleNumber,
        predictionMode: state.predictionMode,
        customPredictedAverage: state.customPredictedAverage,
        moduleWeight: state.rules.moduleWeight,
      }),
    [
      state.moduleInputMode,
      state.directModuleAggregate,
      state.modules,
      state.numModules,
      state.startModuleNumber,
      state.predictionMode,
      state.customPredictedAverage,
      state.rules.moduleWeight,
    ]
  );

  const requiredResult = useMemo(
    () =>
      calculateRequiredPaper({
        moduleContribution: summary.projectedInternalContribution,
        targetAggregate: activeTarget,
        subjects: state.subjects,
        rules: state.rules,
        category: state.category,
        isProjected: summary.isProjected,
      }),
    [
      summary.projectedInternalContribution,
      summary.isProjected,
      activeTarget,
      state.subjects,
      state.rules,
      state.category,
    ]
  );

  const paperEval = useMemo(
    () =>
      evaluatePaperSubjects({
        moduleContribution: summary.projectedInternalContribution,
        subjects: state.subjects,
        targetAggregate: activeTarget,
        rules: state.rules,
      }),
    [summary.projectedInternalContribution, state.subjects, activeTarget, state.rules]
  );

  const predictions = useMemo(
    () =>
      calculatePredictions({
        modules: state.modules,
        numModules: state.numModules,
        startModuleNumber: state.startModuleNumber,
        subjects: state.subjects,
        rules: state.rules,
        category: state.category,
        targetAggregate: activeTarget,
        customPredictedAverage: state.customPredictedAverage,
      }),
    [
      state.modules,
      state.numModules,
      state.startModuleNumber,
      state.subjects,
      state.rules,
      state.category,
      activeTarget,
      state.customPredictedAverage,
    ]
  );

  const targetComparison = useMemo(() => {
    if (summary.projectedInternalContribution === null) return [];
    return calculateTargetComparison({
      moduleContribution: summary.projectedInternalContribution,
      selectedTarget: activeTarget,
      subjects: state.subjects,
      rules: state.rules,
      category: state.category,
    });
  }, [
    summary.projectedInternalContribution,
    activeTarget,
    state.subjects,
    state.rules,
    state.category,
  ]);

  const hasAnyEnteredMarks = useMemo(() => {
    if (state.moduleInputMode === 'direct') {
      return state.directModuleAggregate.trim() !== '';
    }
    return state.modules
      .slice(0, state.numModules)
      .some((m) => m.theory.trim() !== '' || m.practical.trim() !== '');
  }, [state.moduleInputMode, state.directModuleAggregate, state.modules, state.numModules]);

  return {
    state,
    activeTarget,
    history,
    profiles,
    summary,
    requiredResult,
    paperEval,
    predictions,
    targetComparison,
    hasAnyEnteredMarks,
    setCategory,
    setCustomTargetPercent,
    setModuleInputMode,
    setDirectModuleAggregate,
    updateRules,
    setNumModules,
    setStartModuleNumber,
    updateModuleMark,
    clearModuleRow,
    clearAllMarks,
    loadExample,
    loadPortalTestCase,
    updateSubjectMark,
    renameSubject,
    addSubject,
    removeSubject,
    applySuggestedDistribution,
    clearSubjectMarks,
    setPredictionMode,
    setCustomPredictedAverage,
    addProfile,
    saveCurrentCalculation,
    restoreCalculation,
    renameHistoryItem,
    duplicateHistoryItem,
    deleteHistoryItem,
    resetAll,
  };
}
