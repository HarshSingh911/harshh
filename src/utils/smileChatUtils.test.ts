import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeChatMessage,
  isSafeHttpUrl,
  buildGeminiChatHistory,
  extractSafeGroundingSources,
  classifyGeminiError,
  SMILE_MODEL_ATTEMPTS,
} from './smileChatUtils';

test('sanitizeChatMessage rejects non-strings and whitespace and trims valid input', () => {
  assert.equal(sanitizeChatMessage(null), null);
  assert.equal(sanitizeChatMessage(123), null);
  assert.equal(sanitizeChatMessage('   \n\t '), null);
  assert.equal(sanitizeChatMessage('  Delhi weather today  '), 'Delhi weather today');
  assert.equal(sanitizeChatMessage('a'.repeat(5000))?.length, 4000);
});

test('isSafeHttpUrl allows only http and https protocols', () => {
  assert.equal(isSafeHttpUrl('https://google.com/search?q=goa'), true);
  assert.equal(isSafeHttpUrl('http://example.org'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('not a url'), false);
});

test('buildGeminiChatHistory drops leading model messages and merges consecutive same-role entries', () => {
  const history = buildGeminiChatHistory([
    { sender: 'assistant', text: 'Initial welcome greeting that should be dropped' },
    { sender: 'user', text: 'Hi' },
    { sender: 'user', text: 'What is the capital of Japan?' },
    { sender: 'assistant', text: 'Tokyo.' },
    { sender: 'user', text: '   ' },
    { role: 'model', text: 'Located in Kanto.' },
  ]);

  assert.deepEqual(history, [
    { role: 'user', parts: [{ text: 'Hi\n\nWhat is the capital of Japan?' }] },
    { role: 'model', parts: [{ text: 'Tokyo.\n\nLocated in Kanto.' }] },
  ]);
});

test('extractSafeGroundingSources deduplicates and filters unsafe URLs', () => {
  const sources = extractSafeGroundingSources([
    { web: { uri: 'https://www.weather.com/tokyo', title: 'Tokyo Weather' } },
    { web: { uri: 'https://www.weather.com/tokyo', title: 'Duplicate' } },
    { web: { uri: 'javascript:alert(1)', title: 'Evil' } },
    { web: { uri: 'https://example.org/info' } },
  ]);

  assert.deepEqual(sources, [
    { title: 'Tokyo Weather', uri: 'https://www.weather.com/tokyo' },
    { title: 'example.org', uri: 'https://example.org/info' },
  ]);
});

test('classifyGeminiError detects invalid key, permission, quota, timeout, and 404 errors', () => {
  const invalidKey = classifyGeminiError({ status: 400, message: 'API_KEY_INVALID' });
  assert.equal(invalidKey.httpStatus, 400);
  assert.equal(invalidKey.retryable, false);

  const forbidden = classifyGeminiError({ status: 403, message: 'PERMISSION_DENIED' });
  assert.equal(forbidden.httpStatus, 403);
  assert.equal(forbidden.retryable, false);

  const quota = classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED' });
  assert.equal(quota.httpStatus, 429);
  assert.equal(quota.skipModel, true);

  const notFound = classifyGeminiError({ status: 404, message: 'models/foo is not found' });
  assert.equal(notFound.skipModel, true);
  assert.equal(notFound.retryable, true);

  const timeout = classifyGeminiError(new Error('Timeout on model gemini-4-hydrogen'));
  assert.equal(timeout.httpStatus, 504);

  assert.ok(SMILE_MODEL_ATTEMPTS.some((a) => a.model === 'gemini-4-hydrogen' && !a.useSearch));
  assert.ok(SMILE_MODEL_ATTEMPTS.some((a) => a.model === 'gemini-3.8-flash' && !a.useSearch));
});
