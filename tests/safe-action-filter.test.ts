import { describe, expect, test } from 'vitest';

import { filterUnsafeAction } from '../src/actions/safe_action_filter.js';
import type { ActionStep } from '../src/types/action.js';

function action(label: string, metadata: Record<string, unknown> = {}): ActionStep {
  return {
    id: 'action-1',
    index: 0,
    type: 'click',
    label,
    selector: `text=${label}`,
    urlBefore: 'https://example.com',
    depth: 0,
    status: 'pending',
    metadata
  };
}

describe('safe action filter', () => {
  test.each(['Delete account', 'Remove item', 'Destroy workspace', 'Logout', 'Sign out', 'Checkout', 'Billing portal', 'Upload file'])(
    'skips dangerous action label %s',
    (label) => {
      expect(filterUnsafeAction(action(label))).toMatchObject({
        status: 'skipped',
        skipReason: expect.stringContaining('Dangerous action keyword')
      });
    }
  );

  test.each([
    { tagName: 'input', inputType: 'password' },
    { tagName: 'input', inputType: 'file' },
    { tagName: 'input', inputType: 'submit' },
    { tagName: 'button', inputType: 'submit' },
    { tagName: 'button', inputType: '', insideForm: true }
  ])('skips unsafe metadata %#', (metadata) => {
    expect(filterUnsafeAction(action('Continue', metadata))).toMatchObject({
      status: 'skipped'
    });
  });

  test('leaves safe non-submit action pending', () => {
    expect(filterUnsafeAction(action('Open details'))).toMatchObject({
      status: 'pending'
    });
  });
});
