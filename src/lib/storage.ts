import type {
  ActiveCalculatorState,
  ModuleEntry,
  PaperSubject,
  SavedCalculation,
  ThemeMode,
} from './types';
import { createDefaultRules, createDefaultSubjects } from './rules';
import { createId } from './validation';

const STORAGE_KEYS = {
  state: 'paperbro:calculator-state:v1',
  history: 'paperbro:history:v1',
  theme: 'paperbro:theme:v2',
  profiles: 'paperbro:profiles:v1',
} as const;

export const DEFAULT_PROFILE = 'Paper 1';

export function createEmptyModules(count: number): ModuleEntry[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: createId('mod', idx + 1),
    theory: '',
    practical: '',
  }));
}

export function createInitialCalculatorState(): ActiveCalculatorState {
  return {
    category: 'pap',
    customTargetPercent: 60,
    moduleInputMode: 'modules',
    directModuleAggregate: '',
    rules: createDefaultRules(),
    numModules: 5,
    startModuleNumber: 1,
    modules: createEmptyModules(5),
    subjects: createDefaultSubjects(),
    predictionMode: 'average',
    customPredictedAverage: 10,
    activeProfile: DEFAULT_PROFILE,
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadTheme(storage: Storage | null = getStorage()): ThemeMode {
  try {
    const value = storage?.getItem(STORAGE_KEYS.theme);
    return value === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode, storage: Storage | null = getStorage()): void {
  try {
    storage?.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function isValidModuleEntry(val: unknown): val is ModuleEntry {
  return (
    typeof val === 'object' &&
    val !== null &&
    typeof (val as ModuleEntry).id === 'string' &&
    typeof (val as ModuleEntry).theory === 'string' &&
    typeof (val as ModuleEntry).practical === 'string'
  );
}

function isValidSubject(val: unknown): val is PaperSubject {
  return (
    typeof val === 'object' &&
    val !== null &&
    typeof (val as PaperSubject).id === 'string' &&
    typeof (val as PaperSubject).name === 'string' &&
    typeof (val as PaperSubject).theory === 'string' &&
    typeof (val as PaperSubject).practical === 'string'
  );
}

export function loadCalculatorState(
  storage: Storage | null = getStorage()
): ActiveCalculatorState {
  const fallback = createInitialCalculatorState();
  try {
    const raw = storage?.getItem(STORAGE_KEYS.state);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ActiveCalculatorState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const category =
      parsed.category === 'regular' || parsed.category === 'pap' || parsed.category === 'custom'
        ? parsed.category
        : fallback.category;

    const moduleInputMode =
      parsed.moduleInputMode === 'modules' || parsed.moduleInputMode === 'direct'
        ? parsed.moduleInputMode
        : fallback.moduleInputMode;

    const defaultRules = createDefaultRules();
    const rules = parsed.rules
      ? {
          moduleWeight:
            typeof parsed.rules.moduleWeight === 'number' &&
            Number.isFinite(parsed.rules.moduleWeight)
              ? Math.max(1, Math.min(100, parsed.rules.moduleWeight))
              : defaultRules.moduleWeight,
          paperWeight:
            typeof parsed.rules.paperWeight === 'number' &&
            Number.isFinite(parsed.rules.paperWeight)
              ? Math.max(1, Math.min(100, parsed.rules.paperWeight))
              : defaultRules.paperWeight,
          regularTargetPercent:
            typeof parsed.rules.regularTargetPercent === 'number' &&
            Number.isFinite(parsed.rules.regularTargetPercent)
              ? Math.max(0, Math.min(100, parsed.rules.regularTargetPercent))
              : defaultRules.regularTargetPercent,
          papTargetPercent:
            typeof parsed.rules.papTargetPercent === 'number' &&
            Number.isFinite(parsed.rules.papTargetPercent)
              ? Math.max(0, Math.min(100, parsed.rules.papTargetPercent))
              : defaultRules.papTargetPercent,
          minPracticalMarks:
            typeof parsed.rules.minPracticalMarks === 'number' &&
            Number.isFinite(parsed.rules.minPracticalMarks)
              ? Math.max(0, Math.min(10, parsed.rules.minPracticalMarks))
              : defaultRules.minPracticalMarks,
          minTheoryMarks:
            typeof parsed.rules.minTheoryMarks === 'number' &&
            Number.isFinite(parsed.rules.minTheoryMarks)
              ? Math.max(0, Math.min(10, parsed.rules.minTheoryMarks))
              : defaultRules.minTheoryMarks,
          markingIncrement:
            parsed.rules.markingIncrement === 0.01 ||
            parsed.rules.markingIncrement === 0.1 ||
            parsed.rules.markingIncrement === 0.5 ||
            parsed.rules.markingIncrement === 1
              ? parsed.rules.markingIncrement
              : defaultRules.markingIncrement,
          maxModules:
            typeof parsed.rules.maxModules === 'number' &&
            Number.isFinite(parsed.rules.maxModules)
              ? Math.max(1, Math.min(20, Math.round(parsed.rules.maxModules)))
              : defaultRules.maxModules,
        }
      : defaultRules;

    const numModules =
      typeof parsed.numModules === 'number' && Number.isFinite(parsed.numModules)
        ? Math.max(1, Math.min(rules.maxModules, Math.round(parsed.numModules)))
        : fallback.numModules;

    const startModuleNumber =
      typeof parsed.startModuleNumber === 'number' && Number.isFinite(parsed.startModuleNumber)
        ? Math.max(1, Math.min(999, Math.round(parsed.startModuleNumber)))
        : fallback.startModuleNumber;

    const validModules = Array.isArray(parsed.modules)
      ? parsed.modules.filter(isValidModuleEntry)
      : [];
    const modules = validModules.length > 0 ? validModules : createEmptyModules(numModules);

    const validSubjects = Array.isArray(parsed.subjects)
      ? parsed.subjects.filter(isValidSubject)
      : [];
    const subjects = validSubjects.length > 0 ? validSubjects : createDefaultSubjects();

    const customTargetPercent =
      typeof parsed.customTargetPercent === 'number' && Number.isFinite(parsed.customTargetPercent)
        ? Math.max(0, Math.min(100, parsed.customTargetPercent))
        : fallback.customTargetPercent;

    const directModuleAggregate =
      typeof parsed.directModuleAggregate === 'string' ? parsed.directModuleAggregate : '';

    const predictionMode =
      parsed.predictionMode === 'zero' ||
      parsed.predictionMode === 'average' ||
      parsed.predictionMode === 'custom' ||
      parsed.predictionMode === 'full'
        ? parsed.predictionMode
        : fallback.predictionMode;

    const customPredictedAverage =
      typeof parsed.customPredictedAverage === 'number' &&
      Number.isFinite(parsed.customPredictedAverage)
        ? Math.max(0, Math.min(20, parsed.customPredictedAverage))
        : fallback.customPredictedAverage;

    const activeProfile =
      typeof parsed.activeProfile === 'string' && parsed.activeProfile.trim() !== ''
        ? parsed.activeProfile.trim()
        : DEFAULT_PROFILE;

    return {
      category,
      customTargetPercent,
      moduleInputMode,
      directModuleAggregate,
      rules,
      numModules,
      startModuleNumber,
      modules,
      subjects,
      predictionMode,
      customPredictedAverage,
      activeProfile,
    };
  } catch {
    return fallback;
  }
}

export function saveCalculatorState(
  state: ActiveCalculatorState,
  storage: Storage | null = getStorage()
): void {
  try {
    storage?.setItem(STORAGE_KEYS.state, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function loadHistory(storage: Storage | null = getStorage()): SavedCalculation[] {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCalculation =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Array.isArray(item.modules) &&
        Array.isArray(item.subjects)
    );
  } catch {
    return [];
  }
}

export function saveHistory(
  history: SavedCalculation[],
  storage: Storage | null = getStorage()
): void {
  try {
    storage?.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  } catch {
    // Ignore quota errors
  }
}

export function createSavedCalculation(
  state: ActiveCalculatorState,
  name: string,
  profile: string
): SavedCalculation {
  const now = new Date().toISOString();
  return {
    ...state,
    id: createId('saved'),
    name: name.trim() || 'Untitled calculation',
    profile: profile.trim() || DEFAULT_PROFILE,
    createdAt: now,
    updatedAt: now,
    rules: { ...state.rules },
    modules: state.modules.map((m) => ({ ...m })),
    subjects: state.subjects.map((s) => ({ ...s })),
  };
}

export function renameSavedCalculation(
  history: SavedCalculation[],
  id: string,
  newName: string
): SavedCalculation[] {
  const trimmed = newName.trim();
  if (!trimmed) return history;
  const now = new Date().toISOString();
  return history.map((item) =>
    item.id === id ? { ...item, name: trimmed, updatedAt: now } : item
  );
}

export function duplicateSavedCalculation(
  history: SavedCalculation[],
  id: string
): SavedCalculation[] {
  const source = history.find((item) => item.id === id);
  if (!source) return history;
  const now = new Date().toISOString();
  const copy: SavedCalculation = {
    ...source,
    id: createId('saved'),
    name: `${source.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
    rules: { ...source.rules },
    modules: source.modules.map((m) => ({ ...m, id: createId('mod') })),
    subjects: source.subjects.map((s) => ({ ...s, id: createId('sub') })),
  };
  return [copy, ...history];
}

export function deleteSavedCalculation(
  history: SavedCalculation[],
  id: string
): SavedCalculation[] {
  return history.filter((item) => item.id !== id);
}

export function loadProfiles(storage: Storage | null = getStorage()): string[] {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.profiles);
    if (!raw) return [DEFAULT_PROFILE];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [DEFAULT_PROFILE];
    const valid = parsed.filter((p): p is string => typeof p === 'string' && p.trim() !== '');
    return valid.length > 0 ? Array.from(new Set([DEFAULT_PROFILE, ...valid])) : [DEFAULT_PROFILE];
  } catch {
    return [DEFAULT_PROFILE];
  }
}

export function saveProfiles(
  profiles: string[],
  storage: Storage | null = getStorage()
): void {
  try {
    storage?.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
  } catch {
    // Ignore quota errors
  }
}
