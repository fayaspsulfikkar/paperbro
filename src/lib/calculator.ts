import type {
  CalculationStatus,
  ConstraintDriver,
  EvaluatedSubject,
  ExamRules,
  ModuleEntry,
  ModuleInputMode,
  ModulesSummary,
  PaperEvaluationResult,
  PaperSubject,
  ParsedModuleStatus,
  PredictionMode,
  PredictionRow,
  RequiredPaperResult,
  ReverseCalculationResult,
  RoundingIncrement,
  StepByStepItem,
  StudentCategory,
  SubjectAllocation,
  TargetComparisonRow,
} from './types';
import {
  cleanFloat,
  EPS,
  formatClean,
  formatPercent,
  formatRequiredMark,
  roundUpToIncrement,
} from './precision';
import { getCategoryLabel } from './rules';
import { parseComponentMark, parseDirectAggregate } from './validation';

/**
 * Summarise module contribution either from direct portal aggregate (out of moduleWeight, e.g. 40)
 * or from individual module theory/practical marks.
 */
export function calculateModuleContribution(params: {
  inputMode: ModuleInputMode;
  directModuleAggregate: string;
  modules: ModuleEntry[];
  numModules: number;
  startModuleNumber: number;
  predictionMode: PredictionMode;
  customPredictedAverage: number;
  moduleWeight: number;
}): ModulesSummary {
  const {
    inputMode,
    directModuleAggregate,
    modules,
    numModules,
    startModuleNumber,
    predictionMode,
    customPredictedAverage,
    moduleWeight,
  } = params;

  const safeTotal = Math.max(1, Math.round(numModules));
  const maxModuleMarks = safeTotal * 20;
  const sliced = modules.slice(0, safeTotal);

  const parsedModules: ParsedModuleStatus[] = sliced.map((entry, idx) => {
    const t = parseComponentMark(entry.theory);
    const p = parseComponentMark(entry.practical);
    let state: ParsedModuleStatus['state'] = 'empty';
    if (t.error || p.error) state = 'invalid';
    else if (!t.empty && !p.empty && t.value !== null && p.value !== null) state = 'completed';
    else if (!t.empty || !p.empty) state = 'partial';

    return {
      id: entry.id,
      moduleNumber: startModuleNumber + idx,
      theoryRaw: entry.theory,
      practicalRaw: entry.practical,
      theory: t.value,
      practical: p.value,
      theoryError: t.error,
      practicalError: p.error,
      state,
      total:
        state === 'completed' && t.value !== null && p.value !== null
          ? cleanFloat(t.value + p.value)
          : null,
    };
  });

  if (inputMode === 'direct') {
    const parsedDirect = parseDirectAggregate(directModuleAggregate, moduleWeight);
    const hasValid = !parsedDirect.empty && parsedDirect.value !== null && !parsedDirect.error;
    return {
      inputMode: 'direct',
      totalModules: safeTotal,
      completedCount: hasValid ? safeTotal : 0,
      partialCount: 0,
      emptyCount: hasValid ? 0 : safeTotal,
      invalidCount: parsedDirect.error ? 1 : 0,
      remainingCount: 0,
      completedSum: hasValid ? cleanFloat((parsedDirect.value! / moduleWeight) * maxModuleMarks) : 0,
      maxModuleMarks,
      completedAverage: hasValid ? cleanFloat((parsedDirect.value! / moduleWeight) * 20) : null,
      projectedSum: hasValid ? cleanFloat((parsedDirect.value! / moduleWeight) * maxModuleMarks) : null,
      projectedAverage: hasValid ? cleanFloat((parsedDirect.value! / moduleWeight) * 20) : null,
      modulePercentage: hasValid ? cleanFloat((parsedDirect.value! / moduleWeight) * 100) : null,
      actualInternalContribution: hasValid ? cleanFloat(parsedDirect.value!) : null,
      projectedInternalContribution: hasValid ? cleanFloat(parsedDirect.value!) : null,
      isProjected: false,
      directError: parsedDirect.error,
      assumedRemainingAverage: null,
      predictionMode,
      parsedModules,
    };
  }

  const completed = parsedModules.filter((m) => m.state === 'completed');
  const partialCount = parsedModules.filter((m) => m.state === 'partial').length;
  const invalidCount = parsedModules.filter((m) => m.state === 'invalid').length;
  const completedCount = completed.length;
  const remainingCount = Math.max(0, safeTotal - completedCount);
  const emptyCount = Math.max(0, safeTotal - completedCount - partialCount - invalidCount);

  const completedSum = cleanFloat(completed.reduce((sum, m) => sum + (m.total ?? 0), 0));
  const completedAverage = completedCount > 0 ? cleanFloat(completedSum / completedCount) : null;
  const actualInternalContribution =
    completedAverage !== null ? cleanFloat((completedAverage / 20) * moduleWeight) : null;

  if (completedCount === 0) {
    return {
      inputMode: 'modules',
      totalModules: safeTotal,
      completedCount: 0,
      partialCount,
      emptyCount,
      invalidCount,
      remainingCount,
      completedSum: 0,
      maxModuleMarks,
      completedAverage: null,
      projectedSum: null,
      projectedAverage: null,
      modulePercentage: null,
      actualInternalContribution: null,
      projectedInternalContribution: null,
      isProjected: false,
      directError: null,
      assumedRemainingAverage: null,
      predictionMode,
      parsedModules,
    };
  }

  let assumedRemainingAverage: number | null = null;
  if (remainingCount > 0) {
    if (predictionMode === 'zero') assumedRemainingAverage = 0;
    else if (predictionMode === 'average') assumedRemainingAverage = completedAverage;
    else if (predictionMode === 'custom') {
      assumedRemainingAverage = cleanFloat(Math.max(0, Math.min(20, customPredictedAverage)));
    } else assumedRemainingAverage = 20;
  }

  const predictedAddition =
    remainingCount > 0 && assumedRemainingAverage !== null
      ? cleanFloat(remainingCount * assumedRemainingAverage)
      : 0;
  const projectedSum = cleanFloat(completedSum + predictedAddition);
  const projectedAverage = cleanFloat(projectedSum / safeTotal);
  const modulePercentage = cleanFloat((projectedSum / maxModuleMarks) * 100);
  const projectedInternalContribution = cleanFloat((projectedSum / maxModuleMarks) * moduleWeight);

  return {
    inputMode: 'modules',
    totalModules: safeTotal,
    completedCount,
    partialCount,
    emptyCount,
    invalidCount,
    remainingCount,
    completedSum,
    maxModuleMarks,
    completedAverage,
    projectedSum,
    projectedAverage,
    modulePercentage,
    actualInternalContribution,
    projectedInternalContribution,
    isProjected: remainingCount > 0,
    directError: null,
    assumedRemainingAverage,
    predictionMode,
    parsedModules,
  };
}

/** Scale a paper total out of maxPaperMarks to its weight inside the final aggregate. */
export function scalePaperToAggregate(
  paperTotal: number,
  maxPaperMarks: number,
  paperWeight: number
): number {
  if (maxPaperMarks <= 0) return 0;
  if (Math.abs(maxPaperMarks - paperWeight) <= EPS) return cleanFloat(paperTotal);
  return cleanFloat((paperTotal / maxPaperMarks) * paperWeight);
}

/** Distribute required paper marks cleanly across subjects respecting min practical/theory cutoffs & max 10 per component. */
export function buildSuggestedDistribution(
  requiredPaper: number,
  subjects: PaperSubject[],
  rules: ExamRules
): SubjectAllocation[] {
  const count = subjects.length;
  if (count === 0) return [];
  const factor = Math.round(1 / rules.markingIncrement);
  const minP = Math.min(10, Math.max(0, rules.minPracticalMarks));
  const minT = Math.min(10, Math.max(0, rules.minTheoryMarks));
  const maxPaperMarks = count * 20;

  if (requiredPaper > maxPaperMarks + EPS) return [];

  // Work in integer increment units to guarantee exact sum without float drift
  const minPUnits = Math.round(minP * factor);
  const minTUnits = Math.round(minT * factor);
  const maxCompUnits = 10 * factor;
  const targetUnits = Math.max(
    count * (minPUnits + minTUnits),
    Math.min(count * 20 * factor, Math.round(requiredPaper * factor))
  );

  const theoryUnits = new Array<number>(count).fill(minTUnits);
  const practicalUnits = new Array<number>(count).fill(minPUnits);
  let remaining = targetUnits - count * (minTUnits + minPUnits);

  // First bring practicals gently up toward theory if practical starts higher/lower,
  // cycling round-robin across subjects so scores stay balanced and realistic.
  let guard = 0;
  while (remaining > 0 && guard < 200000) {
    let progressed = false;
    for (let i = 0; i < count && remaining > 0; i++) {
      // Favor filling the lower component inside each subject while respecting cap 10
      const canT = theoryUnits[i] < maxCompUnits;
      const canP = practicalUnits[i] < maxCompUnits;
      if (!canT && !canP) continue;
      if (canT && (!canP || theoryUnits[i] <= practicalUnits[i])) {
        theoryUnits[i] += 1;
      } else {
        practicalUnits[i] += 1;
      }
      remaining -= 1;
      progressed = true;
    }
    if (!progressed) break;
    guard += 1;
  }

  return subjects.map((subject, i) => {
    const theory = cleanFloat(theoryUnits[i] / factor);
    const practical = cleanFloat(practicalUnits[i] / factor);
    return {
      id: subject.id,
      name: subject.name,
      theory,
      practical,
      total: cleanFloat(theory + practical),
    };
  });
}

export interface RequiredPaperInput {
  moduleContribution: number | null;
  targetAggregate: number;
  subjects: PaperSubject[];
  rules: ExamRules;
  category: StudentCategory;
  isProjected?: boolean;
}

/**
 * Core verified solver:
 *   Module contribution (out of moduleWeight, default 40) + Paper exam (out of paperWeight, default 60) = 100.
 *   NO independent 40% or 50% paper exam cutoff!
 *   Enforces aggregate target AND every subject's mandatory practical cutoff (default 3/10).
 */
export function calculateRequiredPaper(input: RequiredPaperInput): RequiredPaperResult {
  const {
    moduleContribution,
    targetAggregate,
    subjects,
    rules,
    category,
    isProjected = false,
  } = input;

  const subjectCount = Math.max(1, subjects.length);
  const maxPaperMarks = subjectCount * 20;
  const moduleWeight = rules.moduleWeight;
  const paperWeight = rules.paperWeight;
  const totalScale = cleanFloat(moduleWeight + paperWeight);
  const minCombinedPractical = cleanFloat(subjectCount * Math.max(0, rules.minPracticalMarks));
  const minCombinedTheory = cleanFloat(subjectCount * Math.max(0, rules.minTheoryMarks));
  const minCombinedComponents = cleanFloat(minCombinedPractical + minCombinedTheory);

  if (moduleContribution === null || !Number.isFinite(moduleContribution)) {
    return {
      status: 'awaiting_input',
      hasSufficientData: false,
      isProjected: false,
      isImpossible: false,
      moduleContribution: null,
      moduleWeight,
      paperWeight,
      maxPaperMarks,
      totalScale,
      maximumAggregate: null,
      targetAggregate: cleanFloat(targetAggregate),
      exactRequiredPaper: null,
      roundedRequiredPaper: null,
      wasRoundedUp: false,
      aggregateDrivenPaper: null,
      minCombinedPractical,
      minCombinedTheory,
      minCombinedComponents,
      expectedAggregate: null,
      expectedPaperContribution: null,
      driver: 'none',
      suggestedDistribution: [],
      explanation: 'Enter your module marks to see what you need in your paper exam.',
      precisionNote: null,
    };
  }

  const I = cleanFloat(moduleContribution);
  const maximumAggregate = cleanFloat(I + paperWeight);
  const neededInAggregateScale = Math.max(0, cleanFloat(targetAggregate - I));

  // When maxPaperMarks === paperWeight (3 subjects × 20 = 60), this is strictly 1:1 (targetAggregate - I)
  const aggregateDrivenPaper =
    Math.abs(maxPaperMarks - paperWeight) <= EPS
      ? neededInAggregateScale
      : paperWeight > 0
        ? cleanFloat((neededInAggregateScale / paperWeight) * maxPaperMarks)
        : 0;

  let exactRequiredPaper = 0;
  let driver: ConstraintDriver = 'none';

  if (aggregateDrivenPaper > EPS) {
    exactRequiredPaper = aggregateDrivenPaper;
    driver = 'target_aggregate';
  }
  if (minCombinedComponents > exactRequiredPaper + EPS) {
    exactRequiredPaper = minCombinedComponents;
    driver = rules.minTheoryMarks > 0 ? 'component_minimums' : 'practical_minimum';
  }

  const roundedRaw = roundUpToIncrement(exactRequiredPaper, rules.markingIncrement);
  // Substitution verification against F = I + paperContribution >= targetAggregate
  let roundedRequiredPaper = roundedRaw;
  let guard = 0;
  while (
    I + scalePaperToAggregate(roundedRequiredPaper, maxPaperMarks, paperWeight) <
      targetAggregate - EPS &&
    guard < 10
  ) {
    roundedRequiredPaper = cleanFloat(roundedRequiredPaper + rules.markingIncrement);
    guard += 1;
  }

  const invalidComponentMin =
    rules.minPracticalMarks > 10 + EPS ||
    rules.minTheoryMarks > 10 + EPS ||
    rules.minPracticalMarks + rules.minTheoryMarks > 20 + EPS;
  const exceedsMax =
    exactRequiredPaper > maxPaperMarks + EPS || roundedRequiredPaper > maxPaperMarks + EPS;
  const isImpossible = exceedsMax || invalidComponentMin;

  const wasRoundedUp = !isImpossible && Math.abs(roundedRequiredPaper - exactRequiredPaper) > 1e-6;
  const expectedPaperContribution = scalePaperToAggregate(
    roundedRequiredPaper,
    maxPaperMarks,
    paperWeight
  );
  const expectedAggregate = cleanFloat(I + expectedPaperContribution);

  let status: CalculationStatus = 'target_achievable';
  if (isImpossible) status = 'target_impossible';
  else if (roundedRequiredPaper <= EPS && driver === 'none') status = 'target_reached';

  const catLabel = getCategoryLabel(category);
  const explanation = (() => {
    if (invalidComponentMin) {
      return 'The configured theory and practical minimums exceed 10 marks per component.';
    }
    if (isImpossible) {
      return `Even with ${formatClean(maxPaperMarks, 1)}/${formatClean(maxPaperMarks, 1)} in your paper exam, the highest final result you can reach is ${formatClean(maximumAggregate, 1)}/${formatClean(totalScale, 1)}.`;
    }
    if (driver === 'practical_minimum') {
      return `Your module marks already reach ${formatClean(targetAggregate, 1)}/${formatClean(totalScale, 1)}, so you only need the mandatory ${formatClean(rules.minPracticalMarks, 1)}/10 practical minimum in each of your ${subjectCount} subjects.`;
    }
    if (driver === 'component_minimums') {
      return `Your module marks already meet your target. You only need the minimum component marks across all ${subjectCount} subjects.`;
    }
    if (driver === 'target_aggregate') {
      return `${formatClean(targetAggregate, 1)} − ${formatClean(I, 2)} = ${formatRequiredMark(roundedRequiredPaper, rules.markingIncrement)} marks needed in your paper exam for ${catLabel}.`;
    }
    return `Your module marks have already secured ${formatClean(I, 2)}/${formatClean(totalScale, 1)}.`;
  })();

  const precisionNote = wasRoundedUp
    ? `Exact requirement is ${formatClean(exactRequiredPaper, 2)}/${formatClean(maxPaperMarks, 1)}, rounded up to ${formatRequiredMark(roundedRequiredPaper, rules.markingIncrement, true)}/${formatClean(maxPaperMarks, 1)} for ${rules.markingIncrement}-mark increments.`
    : isImpossible && exceedsMax && !invalidComponentMin
      ? `Mathematically requires ${formatClean(exactRequiredPaper, 2)}/${formatClean(maxPaperMarks, 1)}, which exceeds the maximum.`
      : null;

  const suggestedDistribution = isImpossible
    ? []
    : buildSuggestedDistribution(roundedRequiredPaper, subjects, rules);

  return {
    status,
    hasSufficientData: true,
    isProjected,
    isImpossible,
    moduleContribution: I,
    moduleWeight,
    paperWeight,
    maxPaperMarks,
    totalScale,
    maximumAggregate,
    targetAggregate: cleanFloat(targetAggregate),
    exactRequiredPaper: cleanFloat(exactRequiredPaper),
    roundedRequiredPaper: cleanFloat(roundedRequiredPaper),
    wasRoundedUp,
    aggregateDrivenPaper,
    minCombinedPractical,
    minCombinedTheory,
    minCombinedComponents,
    expectedAggregate,
    expectedPaperContribution,
    driver,
    suggestedDistribution,
    explanation,
    precisionNote,
  };
}

/**
 * Evaluate actual entered paper marks across all subjects.
 * Enforces every subject's independent practical cutoff (default 3/10) — a student FAILS
 * if ANY subject practical < 3/10 even when overall aggregate exceeds the target!
 */
export function evaluatePaperSubjects(params: {
  moduleContribution: number | null;
  subjects: PaperSubject[];
  targetAggregate: number;
  rules: ExamRules;
}): PaperEvaluationResult {
  const { moduleContribution, subjects, targetAggregate, rules } = params;
  const maxPaperMarks = Math.max(1, subjects.length) * 20;

  const evaluated: EvaluatedSubject[] = subjects.map((sub) => {
    const t = parseComponentMark(sub.theory);
    const p = parseComponentMark(sub.practical);
    const isComplete = !t.empty && !p.empty && t.value !== null && p.value !== null && !t.error && !p.error;
    const practicalPassed =
      p.value === null ? true : rules.minPracticalMarks <= 0 || p.value >= rules.minPracticalMarks - EPS;
    const theoryPassed =
      t.value === null ? true : rules.minTheoryMarks <= 0 || t.value >= rules.minTheoryMarks - EPS;

    let failureReason: string | null = null;
    if (p.value !== null && !practicalPassed) {
      failureReason = `${sub.name} practical score (${formatClean(p.value, 2)}/10) is below the mandatory ${formatClean(rules.minPracticalMarks, 1)}/10 cutoff.`;
    } else if (t.value !== null && !theoryPassed) {
      failureReason = `${sub.name} theory score (${formatClean(t.value, 2)}/10) is below the mandatory ${formatClean(rules.minTheoryMarks, 1)}/10 cutoff.`;
    }

    return {
      id: sub.id,
      name: sub.name,
      theoryRaw: sub.theory,
      practicalRaw: sub.practical,
      theory: t.value,
      practical: p.value,
      theoryError: t.error,
      practicalError: p.error,
      total: isComplete ? cleanFloat(t.value! + p.value!) : null,
      isComplete,
      practicalPassed,
      theoryPassed,
      failureReason,
    };
  });

  const completedCount = evaluated.filter((s) => s.isComplete).length;
  const allComplete = completedCount === evaluated.length && evaluated.length > 0;
  const hasInvalid = evaluated.some((s) => s.theoryError !== null || s.practicalError !== null);
  const paperTotal = cleanFloat(
    evaluated.reduce((sum, s) => sum + (s.total ?? 0), 0)
  );
  const paperContribution = scalePaperToAggregate(paperTotal, maxPaperMarks, rules.paperWeight);
  const finalAggregate =
    moduleContribution !== null ? cleanFloat(moduleContribution + paperContribution) : null;
  const deltaFromTarget =
    finalAggregate !== null ? cleanFloat(finalAggregate - targetAggregate) : null;

  const failedPracticalSubjects = evaluated
    .filter((s) => s.practical !== null && !s.practicalPassed)
    .map((s) => s.name);
  const failedTheorySubjects = evaluated
    .filter((s) => s.theory !== null && !s.theoryPassed)
    .map((s) => s.name);

  if (failedPracticalSubjects.length > 0) {
    const first = evaluated.find((s) => s.practical !== null && !s.practicalPassed)!;
    return {
      subjects: evaluated,
      completedCount,
      totalSubjects: evaluated.length,
      allComplete,
      hasInvalid,
      paperTotal,
      maxPaperMarks,
      paperContribution,
      moduleContribution,
      finalAggregate,
      targetAggregate,
      deltaFromTarget,
      failedPracticalSubjects,
      failedTheorySubjects,
      passed: false,
      status: 'failed',
      reason:
        failedPracticalSubjects.length === 1
          ? first.failureReason!
          : `Practical cutoff (${formatClean(rules.minPracticalMarks, 1)}/10) not met in: ${failedPracticalSubjects.join(', ')}.`,
    };
  }

  if (failedTheorySubjects.length > 0) {
    const first = evaluated.find((s) => s.theory !== null && !s.theoryPassed)!;
    return {
      subjects: evaluated,
      completedCount,
      totalSubjects: evaluated.length,
      allComplete,
      hasInvalid,
      paperTotal,
      maxPaperMarks,
      paperContribution,
      moduleContribution,
      finalAggregate,
      targetAggregate,
      deltaFromTarget,
      failedPracticalSubjects,
      failedTheorySubjects,
      passed: false,
      status: 'failed',
      reason:
        failedTheorySubjects.length === 1
          ? first.failureReason!
          : `Theory cutoff (${formatClean(rules.minTheoryMarks, 1)}/10) not met in: ${failedTheorySubjects.join(', ')}.`,
    };
  }

  if (moduleContribution === null || finalAggregate === null) {
    return {
      subjects: evaluated,
      completedCount,
      totalSubjects: evaluated.length,
      allComplete,
      hasInvalid,
      paperTotal,
      maxPaperMarks,
      paperContribution,
      moduleContribution: null,
      finalAggregate: null,
      targetAggregate,
      deltaFromTarget: null,
      failedPracticalSubjects: [],
      failedTheorySubjects: [],
      passed: false,
      status: 'awaiting_input',
      reason: 'Enter your module marks to check your final result.',
    };
  }

  if (finalAggregate < targetAggregate - EPS) {
    const shortBy = cleanFloat(targetAggregate - finalAggregate);
    return {
      subjects: evaluated,
      completedCount,
      totalSubjects: evaluated.length,
      allComplete,
      hasInvalid,
      paperTotal,
      maxPaperMarks,
      paperContribution,
      moduleContribution,
      finalAggregate,
      targetAggregate,
      deltaFromTarget,
      failedPracticalSubjects: [],
      failedTheorySubjects: [],
      passed: false,
      status: allComplete ? 'failed' : 'more_marks_required',
      reason: `You are ${formatClean(shortBy, 2)} marks below your ${formatClean(targetAggregate, 1)}/${formatClean(rules.moduleWeight + rules.paperWeight, 1)} target.`,
    };
  }

  return {
    subjects: evaluated,
    completedCount,
    totalSubjects: evaluated.length,
    allComplete,
    hasInvalid,
    paperTotal,
    maxPaperMarks,
    paperContribution,
    moduleContribution,
    finalAggregate,
    targetAggregate,
    deltaFromTarget,
    failedPracticalSubjects: [],
    failedTheorySubjects: [],
    passed: true,
    status: 'passed',
    reason: `Meets your ${formatClean(targetAggregate, 1)}/${formatClean(rules.moduleWeight + rules.paperWeight, 1)} target and all subject practical cutoffs.`,
  };
}

/** Calculate all 4 incomplete-module prediction modes side-by-side. */
export function calculatePredictions(params: {
  modules: ModuleEntry[];
  numModules: number;
  startModuleNumber: number;
  subjects: PaperSubject[];
  rules: ExamRules;
  category: StudentCategory;
  targetAggregate: number;
  customPredictedAverage: number;
}): PredictionRow[] {
  const {
    modules,
    numModules,
    startModuleNumber,
    subjects,
    rules,
    category,
    targetAggregate,
    customPredictedAverage,
  } = params;

  const configs: Array<{ mode: PredictionMode; label: string }> = [
    { mode: 'zero', label: 'Assume zero marks' },
    { mode: 'average', label: 'Use current average' },
    { mode: 'custom', label: 'Enter expected marks' },
    { mode: 'full', label: 'Assume full marks' },
  ];

  return configs.map((cfg) => {
    const summary = calculateModuleContribution({
      inputMode: 'modules',
      directModuleAggregate: '',
      modules,
      numModules,
      startModuleNumber,
      predictionMode: cfg.mode,
      customPredictedAverage,
      moduleWeight: rules.moduleWeight,
    });

    if (summary.completedCount === 0) {
      return {
        mode: cfg.mode,
        label: cfg.label,
        assumedAverage: null,
        available: false,
        moduleContribution: null,
        requiredPaper: null,
        isImpossible: false,
      };
    }

    const req = calculateRequiredPaper({
      moduleContribution: summary.projectedInternalContribution,
      targetAggregate,
      subjects,
      rules,
      category,
      isProjected: summary.isProjected,
    });

    return {
      mode: cfg.mode,
      label: cfg.label,
      assumedAverage: summary.assumedRemainingAverage,
      available: true,
      moduleContribution: summary.projectedInternalContribution,
      requiredPaper: req.roundedRequiredPaper,
      isImpossible: req.isImpossible,
    };
  });
}

/** Build the target comparison table across 40%–100% (plus active target if not listed). */
export function calculateTargetComparison(params: {
  moduleContribution: number;
  selectedTarget: number;
  subjects: PaperSubject[];
  rules: ExamRules;
  category: StudentCategory;
}): TargetComparisonRow[] {
  const { moduleContribution, selectedTarget, subjects, rules, category } = params;
  const targets = new Set<number>([40, 50, 60, 70, 80, 90, 100]);
  if (Number.isFinite(selectedTarget)) targets.add(cleanFloat(selectedTarget));

  return Array.from(targets)
    .sort((a, b) => a - b)
    .map((targetPercent) => {
      const req = calculateRequiredPaper({
        moduleContribution,
        targetAggregate: targetPercent,
        subjects,
        rules,
        category,
      });
      return {
        targetPercent,
        isSelected: Math.abs(targetPercent - selectedTarget) <= EPS,
        exactPaper: req.exactRequiredPaper ?? 0,
        roundedPaper: req.roundedRequiredPaper ?? 0,
        isImpossible: req.isImpossible,
        expectedAggregate: req.expectedAggregate ?? moduleContribution,
        driver: req.driver,
      };
    });
}

/**
 * Reverse calculator: find the average required across remaining modules given
 * an expected paper examination total (out of maxPaperMarks, e.g. 60).
 */
export function calculateReverse(params: {
  totalModules: number;
  completedModules: number;
  completedSum: number;
  expectedPaperTotal: number;
  maxPaperMarks: number;
  targetAggregate: number;
  rules: ExamRules;
  increment?: RoundingIncrement;
}): ReverseCalculationResult {
  const {
    totalModules,
    completedModules,
    completedSum,
    expectedPaperTotal,
    maxPaperMarks,
    targetAggregate,
    rules,
    increment = rules.markingIncrement,
  } = params;

  const N = Math.round(totalModules);
  const completed = Math.round(completedModules);
  const remainingModules = N - completed;

  if (
    !Number.isFinite(N) ||
    N < 1 ||
    completed < 0 ||
    completed > N ||
    completedSum < 0 ||
    completedSum > completed * 20 + EPS ||
    expectedPaperTotal < 0 ||
    expectedPaperTotal > maxPaperMarks + EPS ||
    targetAggregate < 0 ||
    targetAggregate > rules.moduleWeight + rules.paperWeight + EPS
  ) {
    return {
      status: 'invalid',
      remainingModules: Math.max(0, remainingModules),
      requiredModuleContribution: 0,
      requiredTotalModuleMarks: 0,
      remainingRequiredMarks: 0,
      requiredRemainingAverage: null,
      roundedRemainingAverage: null,
      resultingAggregateIfRemainingZero: 0,
      resultingAggregateIfRemainingFull: 0,
      explanation: 'Check your reverse calculator inputs to make sure all values are within range.',
    };
  }

  const paperShare = scalePaperToAggregate(expectedPaperTotal, maxPaperMarks, rules.paperWeight);
  const requiredModuleContribution = cleanFloat(targetAggregate - paperShare);
  const requiredTotalModuleMarks = cleanFloat(
    (requiredModuleContribution / rules.moduleWeight) * (N * 20)
  );
  const remainingRequiredMarks = cleanFloat(requiredTotalModuleMarks - completedSum);

  const resultingAggregateIfRemainingZero = cleanFloat(
    (completedSum / (N * 20)) * rules.moduleWeight + paperShare
  );
  const resultingAggregateIfRemainingFull = cleanFloat(
    ((completedSum + Math.max(0, remainingModules) * 20) / (N * 20)) * rules.moduleWeight +
      paperShare
  );

  if (remainingModules === 0) {
    const met = resultingAggregateIfRemainingZero >= targetAggregate - EPS;
    return {
      status: 'no_remaining',
      remainingModules: 0,
      requiredModuleContribution,
      requiredTotalModuleMarks,
      remainingRequiredMarks,
      requiredRemainingAverage: null,
      roundedRemainingAverage: null,
      resultingAggregateIfRemainingZero,
      resultingAggregateIfRemainingFull: resultingAggregateIfRemainingZero,
      explanation: met
        ? `No modules remain. With ${formatClean(expectedPaperTotal, 1)}/${formatClean(maxPaperMarks, 1)} in the paper exam, you reach ${formatPercent(resultingAggregateIfRemainingZero, 1)}.`
        : `No modules remain. With ${formatClean(expectedPaperTotal, 1)}/${formatClean(maxPaperMarks, 1)} in the paper exam, your final result is ${formatPercent(resultingAggregateIfRemainingZero, 1)}.`,
    };
  }

  const exactAvg = cleanFloat(remainingRequiredMarks / remainingModules);
  const roundedAvg = exactAvg <= EPS ? 0 : roundUpToIncrement(exactAvg, increment);
  const modWord = remainingModules === 1 ? 'module' : 'modules';

  if (exactAvg <= EPS) {
    return {
      status: 'already_secured',
      remainingModules,
      requiredModuleContribution,
      requiredTotalModuleMarks,
      remainingRequiredMarks: 0,
      requiredRemainingAverage: 0,
      roundedRemainingAverage: 0,
      resultingAggregateIfRemainingZero,
      resultingAggregateIfRemainingFull,
      explanation: `Target already secured! Even with 0/20 in your remaining ${remainingModules} ${modWord}, scoring ${formatClean(expectedPaperTotal, 1)}/${formatClean(maxPaperMarks, 1)} in the paper exam reaches ${formatPercent(resultingAggregateIfRemainingZero, 1)}.`,
    };
  }

  if (exactAvg > 20 + EPS) {
    return {
      status: 'impossible',
      remainingModules,
      requiredModuleContribution,
      requiredTotalModuleMarks,
      remainingRequiredMarks,
      requiredRemainingAverage: exactAvg,
      roundedRemainingAverage: roundedAvg,
      resultingAggregateIfRemainingZero,
      resultingAggregateIfRemainingFull,
      explanation: `Not achievable with ${formatClean(expectedPaperTotal, 1)}/${formatClean(maxPaperMarks, 1)} in the paper exam. Even full marks in your remaining ${remainingModules} ${modWord} reach ${formatPercent(resultingAggregateIfRemainingFull, 1)}.`,
    };
  }

  return {
    status: 'achievable',
    remainingModules,
    requiredModuleContribution,
    requiredTotalModuleMarks,
    remainingRequiredMarks,
    requiredRemainingAverage: exactAvg,
    roundedRemainingAverage: roundedAvg,
    resultingAggregateIfRemainingZero,
    resultingAggregateIfRemainingFull,
    explanation: `You need an average of ${formatRequiredMark(roundedAvg, increment)}/20 in your remaining ${remainingModules} ${modWord} to reach ${formatPercent(targetAggregate, 1)} if you score ${formatClean(expectedPaperTotal, 1)}/${formatClean(maxPaperMarks, 1)} in the paper exam.`,
  };
}

/** Simple step-by-step walkthrough matching the verified 40 + 60 = 100 formula. */
export function buildStepByStep(
  summary: ModulesSummary,
  requiredResult: RequiredPaperResult
): StepByStepItem[] | null {
  if (
    !requiredResult.hasSufficientData ||
    requiredResult.moduleContribution === null ||
    requiredResult.roundedRequiredPaper === null
  ) {
    return null;
  }

  const I = requiredResult.moduleContribution;
  const reqPaper = requiredResult.roundedRequiredPaper;
  const finalAgg = requiredResult.expectedAggregate ?? cleanFloat(I + reqPaper);

  if (summary.inputMode === 'direct') {
    return [
      {
        step: 1,
        title: 'Previous modules',
        calculation: 'Entered directly from portal',
        result: `${formatClean(I, 2)} / ${requiredResult.moduleWeight}`,
      },
      {
        step: 2,
        title: 'Paper exam needed',
        calculation: `${formatClean(requiredResult.targetAggregate, 1)} − ${formatClean(I, 2)}`,
        result: `${formatRequiredMark(reqPaper, 0.1)} / ${requiredResult.maxPaperMarks}`,
      },
      {
        step: 3,
        title: 'Final result',
        calculation: `${formatClean(I, 2)} + ${formatClean(requiredResult.expectedPaperContribution ?? reqPaper, 2)}`,
        result: `${formatClean(finalAgg, 2)} / ${requiredResult.totalScale}`,
      },
    ];
  }

  return [
    {
      step: 1,
      title: summary.isProjected ? 'Projected module total' : 'Previous module total',
      calculation: `${formatClean(summary.projectedSum ?? 0, 2)} ÷ ${summary.maxModuleMarks} × ${requiredResult.moduleWeight}`,
      result: `${formatClean(I, 2)} / ${requiredResult.moduleWeight}`,
    },
    {
      step: 2,
      title: 'Paper exam needed',
      calculation: `${formatClean(requiredResult.targetAggregate, 1)} − ${formatClean(I, 2)}`,
      result: `${formatRequiredMark(reqPaper, 0.1)} / ${requiredResult.maxPaperMarks}`,
    },
    {
      step: 3,
      title: 'Final result',
      calculation: `${formatClean(I, 2)} + ${formatClean(requiredResult.expectedPaperContribution ?? reqPaper, 2)}`,
      result: `${formatClean(finalAgg, 2)} / ${requiredResult.totalScale}`,
    },
  ];
}
