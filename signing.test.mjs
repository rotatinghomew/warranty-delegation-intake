import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { verify } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('联调签名对应原始字节和运行时生成的公钥', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'local-signer-'));
  try {
    const invoke = (...args) => execFileSync(process.execPath, ['fixture-signing.mjs', ...args], { encoding: 'utf8' });
    const bodyPath = join(directory, 'message.json');
    const body = await writeFile(bodyPath, '{"message":"合成记录"}').then(() => readFile(bodyPath));
    invoke('new', directory, 'probe');
    const record = JSON.parse(invoke('sign', directory, 'probe', bodyPath));
    const publicKey = await readFile(join(directory, 'probe.pub'));
    assert.deepEqual(Buffer.from(record.body, 'base64url'), body);
    assert.equal(verify(null, body, publicKey, Buffer.from(record.signature, 'base64url')), true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
