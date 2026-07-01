export interface BoundedBfsLimits {
  maxDepth: number;
  maxActions: number;
}

export function validateBoundedBfsLimits(limits: BoundedBfsLimits): BoundedBfsLimits {
  if (!Number.isInteger(limits.maxDepth) || limits.maxDepth < 1) {
    throw new Error('maxDepth must be a positive integer');
  }

  if (!Number.isInteger(limits.maxActions) || limits.maxActions < 1) {
    throw new Error('maxActions must be a positive integer');
  }

  return limits;
}

export function shouldExploreStateDepth(stateDepth: number, maxDepth: number): boolean {
  validatePositiveInteger(maxDepth, 'maxDepth');
  return stateDepth < maxDepth;
}

export function shouldQueueNextState(actionDepth: number, maxDepth: number): boolean {
  validatePositiveInteger(maxDepth, 'maxDepth');
  return actionDepth < maxDepth;
}

export function canExecuteAction(actionsExecuted: number, maxActions: number): boolean {
  validatePositiveInteger(maxActions, 'maxActions');
  return actionsExecuted < maxActions;
}

function validatePositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
}
