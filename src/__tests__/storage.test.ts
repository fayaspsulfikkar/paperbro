import { describe, expect, it } from 'vitest';
import {
  createInitialCalculatorState,
  createSavedCalculation,
  deleteSavedCalculation,
  duplicateSavedCalculation,
  loadCalculatorState,
  loadHistory,
  loadProfiles,
  loadTheme,
  renameSavedCalculation,
  saveCalculatorState,
  saveHistory,
  saveProfiles,
  saveTheme,
} from '../lib/storage';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('local storage persistence and history (v2 schema)', () => {
  it('saves and restores direct aggregate, subjects, and module state cleanly', () => {
    const storage = createMemoryStorage();
    const state = createInitialCalculatorState();
    state.category = 'pap';
    state.moduleInputMode = 'direct';
    state.directModuleAggregate = '25.8';
    state.subjects[2] = {
      id: 'subject-3',
      name: 'Mathematics',
      theory: '5',
      practical: '2',
    };

    saveCalculatorState(state, storage);
    const restored = loadCalculatorState(storage);

    expect(restored.category).toBe('pap');
    expect(restored.moduleInputMode).toBe('direct');
    expect(restored.directModuleAggregate).toBe('25.8');
    expect(restored.subjects[2].name).toBe('Mathematics');
    expect(restored.subjects[2].practical).toBe('2');
  });

  it('recovers gracefully from malformed localStorage JSON', () => {
    const storage = createMemoryStorage();
    storage.setItem('gradient:calculator-state:v2', '{bad-json');
    storage.setItem('gradient:history:v2', 'not-an-array');

    const restored = loadCalculatorState(storage);
    expect(restored.rules.moduleWeight).toBe(40);
    expect(restored.rules.paperWeight).toBe(60);
    expect(restored.subjects).toHaveLength(3);
    expect(loadHistory(storage)).toEqual([]);
  });

  it('creates, renames, duplicates, deletes saved calculations and profiles', () => {
    const storage = createMemoryStorage();
    const state = createInitialCalculatorState();
    state.directModuleAggregate = '25.8';

    const entry = createSavedCalculation(state, 'Paper 1 Check', 'Paper 1');
    let history = [entry];
    saveHistory(history, storage);
    expect(loadHistory(storage)).toHaveLength(1);

    history = renameSavedCalculation(history, entry.id, 'Paper 1 Final');
    expect(history[0].name).toBe('Paper 1 Final');

    history = duplicateSavedCalculation(history, entry.id);
    expect(history).toHaveLength(2);
    expect(history[0].name).toBe('Paper 1 Final (Copy)');

    history = deleteSavedCalculation(history, history[0].id);
    expect(history).toHaveLength(1);

    saveProfiles(['Paper 1', 'Paper 2'], storage);
    expect(loadProfiles(storage)).toEqual(['Paper 1', 'Paper 2']);
  });

  it('remembers theme preference defaulting to dark', () => {
    const storage = createMemoryStorage();
    expect(loadTheme(storage)).toBe('dark');
    saveTheme('light', storage);
    expect(loadTheme(storage)).toBe('light');
  });
});
