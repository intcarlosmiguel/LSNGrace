import test from 'node:test';
import assert from 'node:assert/strict';
import { showUpdateDetails, updateNoticeKey } from '../src/features/updates/notification';

test('Background checks and errors do not open an update notice', () => {
  for (const phase of ['idle', 'checking', 'current', 'disabled', 'error', 'downloading']) {
    assert.equal(showUpdateDetails({ phase }, null, false), false);
    assert.equal(showUpdateDetails({ phase }, null, true), true);
  }
});

test('Dismissed release stays quiet across checks and remounts; a new release is announced', () => {
  const available = { phase: 'available', version: '0.1.2' };
  const saved = updateNoticeKey(available)!;
  assert.equal(showUpdateDetails(available, null, false), true);
  assert.equal(showUpdateDetails({ phase: 'checking' }, saved, false), false);
  assert.equal(showUpdateDetails({ ...available }, saved, false), false);
  assert.equal(showUpdateDetails(available, saved, true), true);
  assert.equal(showUpdateDetails({ ...available, version: '0.1.3' }, saved, false), true);
});

test('Dismissal covers the same version before and after download', () => {
  const ready = { phase: 'ready', version: '0.1.2' };
  assert.equal(showUpdateDetails(ready, null, false), true);
  assert.equal(showUpdateDetails(ready, '0.1.2', false), false);
  assert.equal(showUpdateDetails(ready, '0.1.2', true), true);
  assert.equal(showUpdateDetails({ phase: 'available', version: '0.1.2' }, '0.1.2', false), false);
  assert.equal(showUpdateDetails(ready, updateNoticeKey(ready)!, false), false);
  assert.equal(showUpdateDetails({ phase: 'available' }, null, false), false);
});
