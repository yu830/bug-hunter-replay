import type { ActionStep } from '../types/action.js';

export function collectVisitedPages(startUrl: string, actions: Pick<ActionStep, 'urlBefore' | 'urlAfter'>[]): string[] {
  const pages = new Set<string>([startUrl]);

  for (const action of actions) {
    if (action.urlBefore) {
      pages.add(action.urlBefore);
    }

    if (action.urlAfter) {
      pages.add(action.urlAfter);
    }
  }

  return [...pages];
}
