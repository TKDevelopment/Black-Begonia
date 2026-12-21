#!/usr/bin/env node
/**
 * Fails when netlify.toml's [[headers]] for "/*" differ from
 * src/security-headers.json, the definition the SSR edge function uses
 * (src/security-headers.ts). Run by the Netlify build and `npm run test:headers`.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const definition = JSON.parse(fs.readFileSync(path.join(root, 'src/security-headers.json'), 'utf8'));

const normalize = value => value.replace(/\s+/g, ' ').replace(/\s*;\s*/g, '; ').replace(/;\s*$/, '').trim();

/** Header values of the [[headers]] block whose `for` is "/*". Handles key = "..." and key = '''...'''. */
function netlifyRootHeaders(toml) {
  const blocks = toml.split(/^\[\[headers\]\]\s*$/m).slice(1);
  const block = blocks.find(b => /^\s*for\s*=\s*"\/\*"\s*$/m.test(b));
  if (!block) throw new Error('netlify.toml has no [[headers]] block for "/*"');
  const body = block.split(/^\[\[/m)[0];
  const values = {};
  const pattern = /^\s*([A-Za-z0-9-]+)\s*=\s*(?:'''([\s\S]*?)'''|"((?:[^"\\]|\\.)*)")/gm;
  let match;
  while ((match = pattern.exec(body))) {
    if (match[1] === 'for') continue;
    values[match[1]] = match[2] !== undefined ? match[2] : match[3];
  }
  return values;
}

function compare(toml) {
  const actual = netlifyRootHeaders(toml);
  const expected = {
    ...definition.headers,
    'Content-Security-Policy': definition.contentSecurityPolicy.join('; '),
  };
  const problems = [];
  for (const [name, value] of Object.entries(expected)) {
    if (!(name in actual)) problems.push(`netlify.toml is missing ${name}`);
    else if (normalize(actual[name]) !== normalize(value)) problems.push(`${name} differs:\n  netlify.toml: ${normalize(actual[name])}\n  json:         ${normalize(value)}`);
  }
  for (const name of Object.keys(actual)) {
    if (!(name in expected)) problems.push(`netlify.toml sets ${name}, which src/security-headers.json lacks`);
  }
  return problems;
}

module.exports = { compare, netlifyRootHeaders, normalize };

if (require.main === module) {
  const problems = compare(fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8'));
  if (problems.length) {
    console.error('Security headers out of sync (netlify.toml vs src/security-headers.json):');
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log('Security headers in sync: netlify.toml matches src/security-headers.json.');
}
