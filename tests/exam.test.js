import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, request, createGuestToken, createTestSession } from './helpers.js';

let server;
before(async () => { server = await startTestServer(); });
after(async () => { await server.close(); });

describe('exam practice, reports and deletion', () => {
  test('writes a chapter question', async () => {
    const token = await createGuestToken(server.baseUrl);
    const { status, body } = await request(server.baseUrl, '/api/v1/questions', {
      method: 'POST', token, body: { exam: 'jee', subjectId: 'mathematics', chapter: 'Quadratic equations' },
    });
    assert.equal(status, 201);
    assert.ok(body.data.question.length > 10);
  });

  test('rejects an unknown exam', async () => {
    const token = await createGuestToken(server.baseUrl);
    const { status } = await request(server.baseUrl, '/api/v1/questions', {
      method: 'POST', token, body: { exam: 'sat', subjectId: 'mathematics', chapter: 'Algebra' },
    });
    assert.equal(status, 422);
  });

  test('accepts a report', async () => {
    const token = await createGuestToken(server.baseUrl);
    const { status } = await request(server.baseUrl, '/api/v1/reports', {
      method: 'POST', token, body: { content: 'this reply is wrong' },
    });
    assert.equal(status, 201);
  });

  test('deleting a guest removes the account and its sessions', async () => {
    const token = await createGuestToken(server.baseUrl);
    await createTestSession(server.baseUrl, token);
    const gone = await request(server.baseUrl, '/api/v1/auth/me', { method: 'DELETE', token });
    assert.equal(gone.status, 200);
    const after_ = await request(server.baseUrl, '/api/v1/sessions', { token });
    assert.equal(after_.status, 401);
  });

  test('the server also serves the app', async () => {
    const response = await fetch(`${server.baseUrl}/app`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Stuck on a question/);
  });
});
