import assert from 'node:assert/strict';
import test from 'node:test';
import { SignedXml } from 'xml-crypto';
import { createAssertion } from './saml-fixture.mjs';

test('合成身份方生成可验的 SAML 原始断言', () => {
  const { assertion, publicKey } = createAssertion('main-vendor', 'oper-1', 'req-81');
  const signature = assertion.match(/<Signature[\s\S]*?<\/Signature>/)?.[0];
  assert.ok(signature);
  const parser = new SignedXml({ publicCert: publicKey });
  parser.loadSignature(signature);
  assert.equal(parser.checkSignature(assertion), true);
});
