import { evaluateActionSafety } from '../core/safety.js';
import type { ActionStep } from '../types/action.js';

export function filterUnsafeAction(action: ActionStep): ActionStep {
  return evaluateActionSafety(action);
}

export { evaluateActionSafety };
