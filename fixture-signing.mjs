import { generateKeyPairSync, sign } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [action, dir, actor, bodyPath] = process.argv.slice(2);
if (!dir || !/^[a-zA-Z0-9_-]+$/.test(actor ?? '')) {
  throw new Error('需要本地工作目录和有效的联调主体代号');
}
const privatePath = join(dir, actor + '.key');
const publicPath = join(dir, actor + '.pub');
if (action === 'new') {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  await writeFile(privatePath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
  await writeFile(publicPath, publicKey.export({ type: 'spki', format: 'pem' }), { flag: 'wx' });
} else if (action === 'sign' && bodyPath) {
  const payload = await readFile(bodyPath);
  const key = await readFile(privatePath);
  console.log(JSON.stringify({
    issuer: actor,
    body: payload.toString('base64url'),
    signature: sign(null, payload, key).toString('base64url')
  }));
} else {
  throw new Error('未知的联调操作');
}
