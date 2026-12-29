import type { ModuleEntry, PaperSubject } from './types';
import { createId } from './validation';

/** Direct student portal example module aggregate (25.8 / 40). */
export const EXAMPLE_DIRECT_AGGREGATE = '25.8';

/** Individual module example summing to 75 / 100 -> 30 / 40 internal contribution. */
export function createExampleModules(): ModuleEntry[] {
  return [
    { id: createId('mod', 1), theory: '7', practical: '7' },
    { id: createId('mod', 2), theory: '8', practical: '8' },
    { id: createId('mod', 3), theory: '6', practical: '7' },
    { id: createId('mod', 4), theory: '7', practical: '8' },
    { id: createId('mod', 5), theory: '8', practical: '9' },
  ];
}

/** Real student portal test case (Paper total 30/60, final 55.8/100, Mathematics practical 2/10 -> FAILED). */
export function createPortalTestSubjects(): PaperSubject[] {
  return [
    {
      id: 'subject-1',
      name: 'Python Programming',
      theory: '7',
      practical: '4',
    },
    {
      id: 'subject-2',
      name: 'NumPy, Pandas & Matplotlib',
      theory: '7',
      practical: '5',
    },
    {
      id: 'subject-3',
      name: 'Mathematics',
      theory: '5',
      practical: '2',
    },
  ];
}
