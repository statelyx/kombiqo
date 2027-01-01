// Prints what Apple says about the newest builds: processed, expired, and open to which test group. Reads only.
// The output is public, so it names no tester and no secret. Started by ci/ask-github.txt.
import { createPrivateKey, sign } from 'node:crypto';
const { APP_STORE_CONNECT_KEY_IDENTIFIER: kid, APP_STORE_CONNECT_ISSUER_ID: iss, APP_STORE_CONNECT_PRIVATE_KEY: key } = process.env;
// The key may come without its line breaks or its first and last line.
const body = key.replace(/-----[A-Z ]+-----/g, '').replace(/\\n|[\s"']/g, '');
const pem = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const part = value => Buffer.from(JSON.stringify(value)).toString('base64url'), now = Math.floor(Date.now() / 1000);
const text = `${part({ alg: 'ES256', kid, typ: 'JWT' })}.${part({ iss, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' })}`;
const token = `${text}.${sign('sha256', Buffer.from(text), { key: createPrivateKey(pem), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
async function read(path, query) {
  const response = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}?${new URLSearchParams(query)}`, { headers: { Authorization: `Bearer ${token}` } });
  const body = await response.json();
  if (!response.ok) throw new Error(`${path}: ${response.status} ${body.errors?.map(error => error.code).join(' ')}`);
  return body;
}
process.on('uncaughtException', error => { console.log(`::error title=TestFlight::${error.message}`); process.exit(1); });
const say = line => console.log(`::notice title=TestFlight::${line}`);
const app = (await read('apps', { 'filter[bundleId]': 'com.kombiqo.app' })).data[0].id;
const builds = await read('builds', { 'filter[app]': app, sort: '-uploadedDate', limit: 6, include: 'buildBetaDetail,preReleaseVersion' });
const found = (kind, build, link) => builds.included.find(one => one.type === kind && one.id === build.relationships[link].data?.id)?.attributes;
say(builds.data.map(build => `${found('preReleaseVersions', build, 'preReleaseVersion')?.version} (${build.attributes.version}) uploaded ${build.attributes.uploadedDate}, ${build.attributes.processingState}, expired ${build.attributes.expired}, expires ${build.attributes.expirationDate}, needs iOS ${build.attributes.minOsVersion}, internal ${found('buildBetaDetails', build, 'buildBetaDetail')?.internalBuildState}, external ${found('buildBetaDetails', build, 'buildBetaDetail')?.externalBuildState}`).join(' ; '));
for (const [index, group] of (await read('betaGroups', { 'filter[app]': app })).data.entries()) {
  const { isInternalGroup, hasAccessToAllBuilds } = group.attributes;
  const open = hasAccessToAllBuilds ? 'every build' : (await read('builds', { 'filter[app]': app, 'filter[betaGroups]': group.id, sort: '-uploadedDate', limit: 3 })).data.map(build => build.attributes.version).join(', ') || 'no build';
  const testers = (await read('betaTesters', { 'filter[betaGroups]': group.id, limit: 50 })).data.map(tester => tester.attributes.state ?? tester.attributes.inviteType);
  say(`group ${index + 1}: ${isInternalGroup ? 'internal' : 'external'}, sees ${open}, testers ${testers.length} (${testers.join(', ')})`);
}
