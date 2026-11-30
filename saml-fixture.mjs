import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { SignedXml } from 'xml-crypto';

export const assertionEndpoint = 'http://127.0.0.1/saml/consume';
export const serviceEntity = 'urn:local:industrial-warranty';
export function createAssertion(organization, subject, requestId, time = Date.now()) {
  const safe = /^[a-zA-Z0-9_-]+$/;
  if (![organization, subject, requestId].every(value => safe.test(value))) {
    throw new Error('本地联调代号只能使用字母、数字、连字符及下划线');
  }
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const id = 'assertion-' + randomUUID();
  const issuer = 'urn:local:' + organization;
  const issued = new Date(time).toISOString();
  const expiry = new Date(time + 300_000).toISOString();
  const xml = `<saml:Assertion xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" ID="${id}" Version="2.0" IssueInstant="${issued}">
  <saml:Issuer>${issuer}</saml:Issuer>
  <saml:Subject><saml:NameID>${subject}</saml:NameID><saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer"><saml:SubjectConfirmationData InResponseTo="${requestId}" Recipient="${assertionEndpoint}" NotOnOrAfter="${expiry}"/></saml:SubjectConfirmation></saml:Subject>
  <saml:Conditions NotBefore="${issued}" NotOnOrAfter="${expiry}"><saml:AudienceRestriction><saml:Audience>${serviceEntity}</saml:Audience></saml:AudienceRestriction></saml:Conditions>
  <saml:AuthnStatement AuthnInstant="${issued}"><saml:AuthnContext><saml:AuthnContextClassRef>urn:oasis:names:tc:SAML:2.0:ac:classes:PasswordProtectedTransport</saml:AuthnContextClassRef></saml:AuthnContext></saml:AuthnStatement>
  </saml:Assertion>`;
  const canonicalizationAlgorithm = 'http://www.w3.org/2001/10/xml-exc-c14n#';
  const signer = new SignedXml({
    privateKey: key,
    canonicalizationAlgorithm,
    signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256'
  });
  signer.addReference({
    xpath: "//*[local-name()='Assertion']",
    transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature', canonicalizationAlgorithm],
    digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256'
  });
  signer.computeSignature(xml, { location: { reference: "//*[local-name()='Issuer']", action: 'after' } });
  return { issuer, assertion: signer.getSignedXml(), publicKey: publicKey.export({ type: 'spki', format: 'pem' }) };
}
if (process.argv[2]) console.log(JSON.stringify(createAssertion(...process.argv.slice(2))));
