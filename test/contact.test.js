const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

test('contact validates, persists, throttles and protects inbox access', async () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'vitrin-contact-'));
  const digest = value => crypto.createHash('sha256').update(value).digest('hex');
  const token = 'b'.repeat(64);
  process.env.ADMIN_EMAIL = 'admin@example.test';
  process.env.ADMIN_PASSWORD = 'test-only-password';
  process.env.DATA_DIR = fixture;
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  const admin = { id: 1, email: process.env.ADMIN_EMAIL, role: 'admin', sessions: [{ hash: digest(token), expires: Date.now() + 60000, mfa: true, credentialHash: digest(process.env.ADMIN_PASSWORD) }] };
  fs.writeFileSync(path.join(fixture, 'users.json'), JSON.stringify([admin]));
  const server = require('../server').listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = body => fetch(base + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const valid = { name: 'Test Kullanıcı', email: 'USER@example.test', subject: 'Siparişim', message: 'Siparişimin durumunu öğrenmek istiyorum.' };
  try {
    for (const body of [{}, { ...valid, name: [] }, { ...valid, email: 'invalid' }, { ...valid, subject: 'unknown' }, { ...valid, message: 'short' }, { ...valid, message: 'x'.repeat(3001) }, { ...valid, website: 'spam' }]) {
      assert.equal((await send(body)).status, 400);
    }
    const created = await send(valid);
    assert.equal(created.status, 201);
    assert.equal((await created.json()).success, true);
    const saved = JSON.parse(fs.readFileSync(path.join(fixture, 'contact-messages.json'), 'utf8'));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].email, 'user@example.test');
    assert.equal((await send(valid)).status, 429);
    assert.equal((await fetch(base + '/api/admin/contact-messages')).status, 401);
    const inbox = await fetch(base + '/api/admin/contact-messages', { headers: { Cookie: `vitrin_session=${token}` } });
    assert.equal(inbox.status, 200);
    assert.equal((await inbox.json()).messages[0].message, valid.message);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
