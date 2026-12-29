export type StudentCategory = 'regular' | 'pap' | 'custom';

export type ModuleInputMode = 'modules' | 'direct';

export type RoundingIncrement = 0.01 | 0.1 | 0.5 | 1;

export type PredictionMode = 'zero' | 'average' | 'custom' | 'full';

export type ThemeMode = 'dark' | 'light';

export type CalculationStatus =
  | 'awaiting_input'
  | 'target_impossible'
  | 'practical_cutoff_failed'
  | 'theory_cutoff_failed'
  | 'more_marks_required'
  | 'target_achievable'
  | 'target_reached'
  | 'passed'
  | 'failed';

export type ConstraintDriver =
  | 'none'
  | 'target_aggregate'
  | 'practical_minimum'
  | 'component_minimums';

export interface ModuleEntry {
  id: string;
  /** Raw string values preserve exact typing and distinguish empty from 0 */
  theory: string;
  practical: string;
}

export interface PaperSubject {
  id: string;
  name: string;
  theory: string;
  practical: string;
}

export interface ExamRules {
  /** Weight of previous modules in the final aggregate (default 40) */
  moduleWeight: number;
  /** Weight of the paper examination in the final aggregate (default 60) */
  paperWeight: number;
  /** Default overall passing aggregate for Regular students (default 40) */
  regularTargetPercent: number;
  /** Default overall passing aggregate for PAP students (default 50) */
  papTargetPercent: number;
  /** Independent mandatory practical cutoff per subject out of 10 (default 3) */
  minPracticalMarks: number;
  /** Optional theory cutoff per subject out of 10 (default 0 = none) */
  minTheoryMarks: number;
  /** Permitted upward rounding increment (default 0.1) */
  markingIncrement: RoundingIncrement;
  /** Configurable max number of previous modules (default 7, up to 20) */
  maxModules: number;
}

export interface ParsedModuleStatus {
  id: string;
  moduleNumber: number;
  theoryRaw: string;
  practicalRaw: string;
  theory: number | null;
  practical: number | null;
  theoryError: string | null;
  practicalError: string | null;
  state: 'completed' | 'partial' | 'empty' | 'invalid';
  total: number | null;
}

export interface ModulesSummary {
  inputMode: ModuleInputMode;
  totalModules: number;
  completedCount: number;
  partialCount: number;
  emptyCount: number;
  invalidCount: number;
  remainingCount: number;
  /** Sum of ONLY completed modules */
  completedSum: number;
  /** Maximum marks across all N modules (N * 20) */
  maxModuleMarks: number;
  /** Average out of 20 of ONLY completed modules (null if none completed) */
  completedAverage: number | null;
  /** Sum including predicted marks for remaining modules */
  projectedSum: number | null;
  /** Average out of 20 across all N modules including predictions */
  projectedAverage: number | null;
  /** Module percentage (0..100) */
  modulePercentage: number | null;
  /** Contribution out of moduleWeight (40) from ONLY completed average */
  actualInternalContribution: number | null;
  /** Effective module contribution out of moduleWeight (40) used by the solver */
  projectedInternalContribution: number | null;
  /** Whether remaining modules are estimated via prediction */
  isProjected: boolean;
  /** Validation error for direct aggregate entry if invalid */
  directError: string | null;
  /** Assumed average out of 20 applied to remaining modules */
  assumedRemainingAverage: number | null;
  predictionMode: PredictionMode;
  parsedModules: ParsedModuleStatus[];
}

export interface SubjectAllocation {
  id: string;
  name: string;
  theory: number;
  practical: number;
  total: number;
}

export interface RequiredPaperResult {
  status: CalculationStatus;
  hasSufficientData: boolean;
  isProjected: boolean;
  isImpossible: boolean;
  /** Effective module contribution out of moduleWeight (default 40) */
  moduleContribution: number | null;
  moduleWeight: number;
  paperWeight: number;
  /** Maximum raw paper marks = subjectCount * 20 (60 for 3 subjects) */
  maxPaperMarks: number;
  /** Total possible final aggregate = moduleWeight + paperWeight (100) */
  totalScale: number;
  /** Maximum achievable final aggregate = moduleContribution + paperWeight */
  maximumAggregate: number | null;
  /** Active target aggregate (e.g. 40 for Regular, 50 for PAP, or custom) */
  targetAggregate: number;
  /** Exact unrounded required paper marks out of maxPaperMarks (never clamped when > max) */
  exactRequiredPaper: number | null;
  /** Required paper marks rounded UP to permitted marking increment */
  roundedRequiredPaper: number | null;
  wasRoundedUp: boolean;
  /** Paper marks needed solely to meet target aggregate */
  aggregateDrivenPaper: number | null;
  /** Minimum combined practical marks = subjectCount * minPracticalMarks */
  minCombinedPractical: number;
  /** Minimum combined theory marks = subjectCount * minTheoryMarks */
  minCombinedTheory: number;
  /** Minimum combined component marks across all subjects */
  minCombinedComponents: number;
  /** Resulting final aggregate if student scores roundedRequiredPaper */
  expectedAggregate: number | null;
  /** Paper share in final aggregate scale when scoring roundedRequiredPaper */
  expectedPaperContribution: number | null;
  driver: ConstraintDriver;
  /** Balanced suggested distribution across all paper subjects */
  suggestedDistribution: SubjectAllocation[];
  /** Concise beginner-friendly contextual explanation */
  explanation: string;
  /** Optional precision note when rounded up or impossible */
  precisionNote: string | null;
}

export interface EvaluatedSubject {
  id: string;
  name: string;
  theoryRaw: string;
  practicalRaw: string;
  theory: number | null;
  practical: number | null;
  theoryError: string | null;
  practicalError: string | null;
  total: number | null;
  isComplete: boolean;
  practicalPassed: boolean;
  theoryPassed: boolean;
  failureReason: string | null;
}

export interface PaperEvaluationResult {
  subjects: EvaluatedSubject[];
  completedCount: number;
  totalSubjects: number;
  allComplete: boolean;
  hasInvalid: boolean;
  /** Raw sum of entered subject marks (e.g. 30/60) */
  paperTotal: number;
  maxPaperMarks: number;
  /** Contribution in final aggregate scale (equals paperTotal when maxPaperMarks === paperWeight) */
  paperContribution: number;
  moduleContribution: number | null;
  finalAggregate: number | null;
  targetAggregate: number;
  deltaFromTarget: number | null;
  failedPracticalSubjects: string[];
  failedTheorySubjects: string[];
  passed: boolean;
  status: CalculationStatus;
  reason: string;
}

export interface PredictionRow {
  mode: PredictionMode;
  label: string;
  assumedAverage: number | null;
  available: boolean;
  moduleContribution: number | null;
  requiredPaper: number | null;
  isImpossible: boolean;
}

export interface TargetComparisonRow {
  targetPercent: number;
  isSelected: boolean;
  exactPaper: number;
  roundedPaper: number;
  isImpossible: boolean;
  expectedAggregate: number;
  driver: ConstraintDriver;
}

export interface ReverseCalculationResult {
  status:
    | 'invalid'
    | 'no_remaining'
    | 'already_secured'
    | 'achievable'
    | 'impossible';
  remainingModules: number;
  requiredModuleContribution: number;
  requiredTotalModuleMarks: number;
  remainingRequiredMarks: number;
  requiredRemainingAverage: number | null;
  roundedRemainingAverage: number | null;
  resultingAggregateIfRemainingZero: number;
  resultingAggregateIfRemainingFull: number;
  explanation: string;
}

export interface StepByStepItem {
  step: number;
  title: string;
  calculation: string;
  result: string;
}

export interface ActiveCalculatorState {
  category: StudentCategory;
  customTargetPercent: number;
  moduleInputMode: ModuleInputMode;
  directModuleAggregate: string;
  rules: ExamRules;
  numModules: number;
  startModuleNumber: number;
  modules: ModuleEntry[];
  subjects: PaperSubject[];
  predictionMode: PredictionMode;
  customPredictedAverage: number;
  activeProfile: string;
}

export interface SavedCalculation extends ActiveCalculatorState {
  id: string;
  name: string;
  profile: string;
  createdAt: string;
  updatedAt: string;
}
