import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isChunkLoadErrorMessage,
  shouldAttemptChunkReload,
} from './chunk-recovery';

test('isChunkLoadErrorMessage matches Next.js ChunkLoadError variants', () => {
  assert.equal(
    isChunkLoadErrorMessage('Uncaught ChunkLoadError: Loading chunk app/dashboard/layout failed.'),
    true
  );
  assert.equal(
    isChunkLoadErrorMessage('Loading chunk 412 failed. (/_next/static/chunks/412.js)'),
    true
  );
  assert.equal(
    isChunkLoadErrorMessage('Failed to fetch dynamically imported module'),
    true
  );
  assert.equal(isChunkLoadErrorMessage('Validation error: weight must be positive'), false);
  assert.equal(isChunkLoadErrorMessage(''), false);
});

test('shouldAttemptChunkReload prevents infinite reload loops within cooldown', () => {
  assert.equal(shouldAttemptChunkReload(null, 50_000), true);
  assert.equal(shouldAttemptChunkReload('45000', 50_000), false);
  assert.equal(shouldAttemptChunkReload('39000', 50_000), true);
  assert.equal(shouldAttemptChunkReload('not-a-number', 50_000), true);
});
