import { describe, expect, it } from 'vitest';
import {
  buildStepByStep,
  buildSuggestedDistribution,
  calculateModuleContribution,
  calculatePredictions,
  calculateRequiredPaper,
  calculateReverse,
  calculateTargetComparison,
  evaluatePaperSubjects,
} from '../lib/calculator';
import { createPortalTestSubjects } from '../lib/exampleData';
import { roundUpToIncrement } from '../lib/precision';
import { createDefaultRules, createDefaultSubjects } from '../lib/rules';
import { parseComponentMark, parseDirectAggregate } from '../lib/validation';
import type { ModuleEntry } from '../lib/types';

const makeModules = (totals: number[]): ModuleEntry[] =>
  totals.map((total, idx) => ({
    id: `m-${idx + 1}`,
    theory: String(total / 2),
    practical: String(total / 2),
  }));

describe('Verified student portal examination logic (40 + 60 = 100)', () => {
  it('REAL PORTAL TEST CASE: 25.8/40 + Python 7/4 + NumPy 7/5 + Maths 5/2 = 30/60, 55.8/100 -> FAILED (practical cutoff)', () => {
    const rules = createDefaultRules();
    const subjects = createPortalTestSubjects();
    const evalResult = evaluatePaperSubjects({
      moduleContribution: 25.8,
      subjects,
      targetAggregate: 50,
      rules,
    });

    expect(evalResult.paperTotal).toBe(30);
    expect(evalResult.paperContribution).toBe(30);
    expect(evalResult.finalAggregate).toBe(55.8);
    expect(evalResult.allComplete).toBe(true);
    expect(evalResult.passed).toBe(false);
    expect(evalResult.status).toBe('failed');
    expect(evalResult.failedPracticalSubjects).toEqual(['Mathematics']);
    expect(evalResult.reason).toContain('Mathematics practical score');
    expect(evalResult.reason).toContain('3/10');
  });

  it('SECOND TEST CASE: 25.8/40 with PAP target 50/100 -> requires exactly 24.2/60 (no float drift, no independent 50% paper min)', () => {
    const rules = createDefaultRules();
    const subjects = createDefaultSubjects();
    const res = calculateRequiredPaper({
      moduleContribution: 25.8,
      targetAggregate: 50,
      subjects,
      rules,
      category: 'pap',
    });

    expect(res.exactRequiredPaper).toBe(24.2);
    expect(res.roundedRequiredPaper).toBe(24.2);
    expect(res.wasRoundedUp).toBe(false);
    expect(res.driver).toBe('target_aggregate');
    expect(res.maxPaperMarks).toBe(60);
    expect(res.expectedAggregate).toBe(50);
    expect(res.minCombinedPractical).toBe(9);
    expect(res.isImpossible).toBe(false);
  });

  it('has NO independent 40% Regular or 50% PAP paper minimum (aggregate + 3/10 practicals only)', () => {
    const rules = createDefaultRules();
    const subjects = createDefaultSubjects();

    // High module score (35/40) with PAP 50/100 -> only 15/60 needed (NOT 30/60!)
    const papRes = calculateRequiredPaper({
      moduleContribution: 35,
      targetAggregate: 50,
      subjects,
      rules,
      category: 'pap',
    });
    expect(papRes.roundedRequiredPaper).toBe(15);
    expect(papRes.expectedAggregate).toBe(50);

    // High module score (38/40) with Regular 40/100 -> practical cutoff sum 3×3 = 9 drives result (NOT 24/60!)
    const regRes = calculateRequiredPaper({
      moduleContribution: 38,
      targetAggregate: 40,
      subjects,
      rules,
      category: 'regular',
    });
    expect(regRes.roundedRequiredPaper).toBe(9);
    expect(regRes.driver).toBe('practical_minimum');
    expect(regRes.expectedAggregate).toBe(47);
  });

  it('enforces max(0, target - module, numSubjects × 3) cleanly across different subject counts', () => {
    const rules = createDefaultRules();
    const fourSubjects = [
      { id: '1', name: 'S1', theory: '', practical: '' },
      { id: '2', name: 'S2', theory: '', practical: '' },
      { id: '3', name: 'S3', theory: '', practical: '' },
      { id: '4', name: 'S4', theory: '', practical: '' },
    ];
    // 4 subjects × 3 = 12 minimum practical sum
    const res = calculateRequiredPaper({
      moduleContribution: 39,
      targetAggregate: 40,
      subjects: fourSubjects,
      rules,
      category: 'regular',
    });
    expect(res.minCombinedPractical).toBe(12);
    expect(res.roundedRequiredPaper).toBe(12);
    expect(res.driver).toBe('practical_minimum');
  });

  it('computes PASS when all practical cutoffs >= 3/10 AND aggregate >= target', () => {
    const rules = createDefaultRules();
    const subjects = [
      { id: '1', name: 'Python Programming', theory: '7', practical: '4' },
      { id: '2', name: 'NumPy, Pandas & Matplotlib', theory: '7', practical: '5' },
      { id: '3', name: 'Mathematics', theory: '4', practical: '3' },
    ];
    const evalResult = evaluatePaperSubjects({
      moduleContribution: 25.8,
      subjects,
      targetAggregate: 50,
      rules,
    });

    expect(evalResult.paperTotal).toBe(30);
    expect(evalResult.finalAggregate).toBe(55.8);
    expect(evalResult.passed).toBe(true);
    expect(evalResult.status).toBe('passed');
  });

  it('detects impossible targets without clamping to 60', () => {
    const rules = createDefaultRules();
    const subjects = createDefaultSubjects();
    const res = calculateRequiredPaper({
      moduleContribution: 25.8,
      targetAggregate: 95,
      subjects,
      rules,
      category: 'custom',
    });

    expect(res.isImpossible).toBe(true);
    expect(res.status).toBe('target_impossible');
    expect(res.maximumAggregate).toBe(85.8);
    expect(res.roundedRequiredPaper).toBeGreaterThan(60);
  });

  it('builds balanced suggested distributions summing exactly to required paper and satisfying 3/10 practicals', () => {
    const rules = createDefaultRules();
    const subjects = createDefaultSubjects();
    const alloc = buildSuggestedDistribution(24.2, subjects, rules);

    const total = Number(alloc.reduce((s, a) => s + a.total, 0).toFixed(2));
    expect(total).toBe(24.2);
    expect(alloc.every((a) => a.practical >= 3 && a.practical <= 10 && a.theory <= 10)).toBe(true);

    const minimumOnly = buildSuggestedDistribution(9, subjects, rules);
    expect(minimumOnly.every((a) => a.theory === 0 && a.practical === 3 && a.total === 3)).toBe(true);
  });

  it('calculates module contribution identically from individual marks or direct entry', () => {
    const modules = makeModules([14, 16, 13, 15, 17]); // 75/100 -> 30/40
    const fromModules = calculateModuleContribution({
      inputMode: 'modules',
      directModuleAggregate: '',
      modules,
      numModules: 5,
      startModuleNumber: 1,
      predictionMode: 'average',
      customPredictedAverage: 10,
      moduleWeight: 40,
    });
    expect(fromModules.projectedInternalContribution).toBe(30);

    const fromDirect = calculateModuleContribution({
      inputMode: 'direct',
      directModuleAggregate: '25.8',
      modules: [],
      numModules: 5,
      startModuleNumber: 1,
      predictionMode: 'average',
      customPredictedAverage: 10,
      moduleWeight: 40,
    });
    expect(fromDirect.projectedInternalContribution).toBe(25.8);
    expect(fromDirect.directError).toBeNull();
  });

  it('validates direct aggregate and component marks strictly, distinguishing empty from 0', () => {
    expect(parseComponentMark('')).toEqual({ empty: true, value: null, error: null });
    expect(parseComponentMark('0')).toEqual({ empty: false, value: 0, error: null });
    expect(parseComponentMark('-1').error).toMatch(/negative/i);
    expect(parseComponentMark('11').error).toMatch(/exceed 10/i);

    expect(parseDirectAggregate('', 40)).toEqual({ empty: true, value: null, error: null });
    expect(parseDirectAggregate('0', 40)).toEqual({ empty: false, value: 0, error: null });
    expect(parseDirectAggregate('25.8', 40)).toEqual({ empty: false, value: 25.8, error: null });
    expect(parseDirectAggregate('40.1', 40).error).toMatch(/exceed 40/i);
    expect(parseDirectAggregate('-2', 40).error).toMatch(/negative/i);
  });

  it('rounds UP properly to 0.01, 0.1, 0.5, and 1 increments without float bugs', () => {
    expect(roundUpToIncrement(50 - 25.8, 0.1)).toBe(24.2);
    expect(roundUpToIncrement(24.21, 0.1)).toBe(24.3);
    expect(roundUpToIncrement(24.21, 0.5)).toBe(24.5);
    expect(roundUpToIncrement(24.21, 1)).toBe(25);
    expect(roundUpToIncrement(24.213, 0.01)).toBe(24.22);
  });

  it('computes incomplete-module predictions directly against /60 paper total', () => {
    // 2 completed summing to 30 out of 5 modules, PAP 50/100 target
    const modules: ModuleEntry[] = [
      { id: '1', theory: '7', practical: '8' },
      { id: '2', theory: '7', practical: '8' },
      { id: '3', theory: '', practical: '' },
      { id: '4', theory: '', practical: '' },
      { id: '5', theory: '', practical: '' },
    ];
    const rows = calculatePredictions({
      modules,
      numModules: 5,
      startModuleNumber: 1,
      subjects: createDefaultSubjects(),
      rules: createDefaultRules(),
      category: 'pap',
      targetAggregate: 50,
      customPredictedAverage: 10,
    });
    const byMode = Object.fromEntries(rows.map((r) => [r.mode, r]));

    // zero: 30/100*40 = 12 -> 38/60
    // custom(10): 60/100*40 = 24 -> 26/60
    // avg(15): 75/100*40 = 30 -> 20/60
    // full(20): 90/100*40 = 36 -> 14/60
    expect(byMode.zero.requiredPaper).toBe(38);
    expect(byMode.custom.requiredPaper).toBe(26);
    expect(byMode.average.requiredPaper).toBe(20);
    expect(byMode.full.requiredPaper).toBe(14);
  });

  it('builds target comparison table & step-by-step walkthrough without ×3 multiplication', () => {
    const rules = createDefaultRules();
    const subjects = createDefaultSubjects();
    const rows = calculateTargetComparison({
      moduleContribution: 25.8,
      selectedTarget: 50,
      subjects,
      rules,
      category: 'pap',
    });
    const byTarget = Object.fromEntries(rows.map((r) => [r.targetPercent, r]));
    expect(byTarget[40].roundedPaper).toBe(14.2);
    expect(byTarget[50].roundedPaper).toBe(24.2);
    expect(byTarget[60].roundedPaper).toBe(34.2);
    expect(byTarget[80].roundedPaper).toBe(54.2);
    expect(byTarget[90].isImpossible).toBe(true);

    const summary = calculateModuleContribution({
      inputMode: 'direct',
      directModuleAggregate: '25.8',
      modules: [],
      numModules: 5,
      startModuleNumber: 1,
      predictionMode: 'average',
      customPredictedAverage: 10,
      moduleWeight: 40,
    });
    const req = calculateRequiredPaper({
      moduleContribution: 25.8,
      targetAggregate: 50,
      subjects,
      rules,
      category: 'pap',
    });
    const steps = buildStepByStep(summary, req);
    expect(steps?.[1].calculation).toBe('50 − 25.8');
    expect(steps?.[1].result).toBe('24.2 / 60');
    expect(steps?.[2].result).toBe('50 / 100');
  });

  it('computes reverse calculations accurately against paper total out of 60', () => {
    const rules = createDefaultRules();
    // 2 completed summing to 30, 3 remaining, total 5, paper 30/60, target 60/100
    // need 30/40 internal -> 75/100 total modules -> 45 remaining / 3 = 15/20 avg
    const ok = calculateReverse({
      totalModules: 5,
      completedModules: 2,
      completedSum: 30,
      expectedPaperTotal: 30,
      maxPaperMarks: 60,
      targetAggregate: 60,
      rules,
    });
    expect(ok.status).toBe('achievable');
    expect(ok.roundedRemainingAverage).toBe(15);

    const secured = calculateReverse({
      totalModules: 5,
      completedModules: 2,
      completedSum: 40,
      expectedPaperTotal: 55,
      maxPaperMarks: 60,
      targetAggregate: 60,
      rules,
    });
    expect(secured.status).toBe('already_secured');

    const impossible = calculateReverse({
      totalModules: 5,
      completedModules: 2,
      completedSum: 10,
      expectedPaperTotal: 20,
      maxPaperMarks: 60,
      targetAggregate: 80,
      rules,
    });
    expect(impossible.status).toBe('impossible');
  });
});
