import type { ExamRules, PaperSubject, RoundingIncrement, StudentCategory } from './types';
import { formatClean } from './precision';

export const DEFAULT_MAX_MODULES = 7;
export const CONFIGURABLE_MAX_MODULES_LIMIT = 20;
export const MAX_PAPER_SUBJECTS = 10;

export const MARKING_INCREMENTS: Array<{ value: RoundingIncrement; label: string }> = [
  { value: 0.01, label: '0.01 mark' },
  { value: 0.1, label: '0.1 mark' },
  { value: 0.5, label: '0.5 mark' },
  { value: 1, label: '1 mark' },
];

export const DEFAULT_SUBJECT_NAMES = [
  'Python Programming',
  'NumPy, Pandas & Matplotlib',
  'Mathematics',
] as const;

export function createDefaultRules(): ExamRules {
  return {
    moduleWeight: 40,
    paperWeight: 60,
    regularTargetPercent: 40,
    papTargetPercent: 50,
    minPracticalMarks: 3,
    minTheoryMarks: 0,
    markingIncrement: 0.1,
    maxModules: DEFAULT_MAX_MODULES,
  };
}

export function createDefaultSubjects(): PaperSubject[] {
  return DEFAULT_SUBJECT_NAMES.map((name, idx) => ({
    id: `subject-${idx + 1}`,
    name,
    theory: '',
    practical: '',
  }));
}

export function getActiveTargetAggregate(
  category: StudentCategory,
  customTargetPercent: number,
  rules: ExamRules
): number {
  if (category === 'pap') return rules.papTargetPercent;
  if (category === 'custom') return customTargetPercent;
  return rules.regularTargetPercent;
}

export function getCategoryLabel(category: StudentCategory): string {
  if (category === 'pap') return 'PAP';
  if (category === 'custom') return 'Custom';
  return 'Regular';
}

export function getCategoryFullLabel(category: StudentCategory): string {
  if (category === 'pap') return 'Pay After Placement (PAP)';
  if (category === 'custom') return 'Custom target';
  return 'Regular';
}

export function getActiveRequirementSentence(
  category: StudentCategory,
  targetAggregate: number,
  rules: ExamRules
): string {
  const totalScale = rules.moduleWeight + rules.paperWeight;
  const label = getCategoryFullLabel(category);
  const cutoffParts: string[] = [];
  if (rules.minPracticalMarks > 0) {
    cutoffParts.push(`${formatClean(rules.minPracticalMarks, 1)}/10 in every subject's practical`);
  }
  if (rules.minTheoryMarks > 0) {
    cutoffParts.push(`${formatClean(rules.minTheoryMarks, 1)}/10 in every subject's theory`);
  }

  const base = `${label} requires ${formatClean(targetAggregate, 1)}/${totalScale} overall`;
  if (cutoffParts.length === 0) return `${base}.`;
  return `${base} and at least ${cutoffParts.join(' and ')}.`;
}
