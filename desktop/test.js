const assert = require('node:assert');
const fs = require('node:fs');
const { options, quote, SAYS } = require('./ssh.js');

const good = { host: '192.168.1.11', port: '22', user: 'root', how: 'password', password: 'a b', web: '3000', admin: 'longenough', name: '' };
assert.equal(options(good).web, 3000);
for (const bad of [{ host: 'a b' }, { host: '-o x' }, { host: '' }, { port: '0' }, { web: '70000' }, { web: '3000;x' }, { user: ' ' }, { admin: 'short' }, { admin: 'long enough\nhomeport-go' }, { password: 'a\nb' }, { password: 5, admin: 5 }])
  assert.throws(() => options({ ...good, ...bad }), { message: 'input' }, JSON.stringify(bad));
assert.throws(() => options(null), { message: 'input' });
assert.equal(quote("it's"), "'it'\\''s'");

// what the script can say, the app can explain; and every language has the words
const script = fs.readFileSync(`${__dirname}/install.sh`, 'utf8').replace(/^#.*$/gm, ''), codes = [...script.matchAll(/\bfail ([a-z]+)/g)].map(m => m[1]);
assert(codes.length > 10); for (const c of codes) assert(SAYS[c], c);
const words = [...Object.values(SAYS), ...[...script.matchAll(/@@step ([^'"]+?)'/g)].map(m => m[1]), 'Signing in…', 'Waiting for Homeport to answer…'];
const page = fs.readFileSync(`${__dirname}/../public/index.html`, 'utf8');
for (const m of page.matchAll(/data-inapp="([^"]+)"/g)) words.push(m[1]);
for (const f of fs.readdirSync(`${__dirname}/../public/lang`)) {
  const have = JSON.parse(fs.readFileSync(`${__dirname}/../public/lang/${f}`, 'utf8'));
  for (const w of words) assert(have[w], `${f}: ${w}`);
}
console.log('ok');
