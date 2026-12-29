#!/usr/bin/env node
// Rebuilds the datasets that come from npm packages:
//   data/mdi-icons.json     from @mdi/font
//   data/tz-zones.json      from moment-timezone
//   data/tz-countries.json  from moment-timezone
//
//   npm install            (once; installs the two packages)
//   npm run update         (this script, then the reference file)
//
// After a package update, also correct the version in scripts/build-reference.mjs.

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

// One row per line: a change shows up as a readable diff, and it is still plain JSON.
const write = (file, rows) => {
  fs.writeFileSync(path.join(ROOT, file), '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
  console.log(`${file}: ${rows.length} rows`)
}

// ── Material Design Icons ───────────────────────────────────────────────────
{
  const dir = path.dirname(require.resolve('@mdi/font/package.json'))
  const css = fs.readFileSync(path.join(dir, 'css/materialdesignicons.min.css'), 'utf8')
  const slugs = new Set()
  // `.mdi-foo-bar` followed by the end of a CSS selector.
  for (const m of css.matchAll(/\.mdi-([a-z0-9-]+)(?=:|,|\s|\{)/gi)) slugs.add(m[1])
  write('data/mdi-icons.json', [...slugs].sort().map((slug) => ({ name: slug.replace(/-/g, ' '), class: `mdi-${slug}` })))
  console.log(`  @mdi/font ${require('@mdi/font/package.json').version}`)
}

// ── Time zone rules ─────────────────────────────────────────────────────────
{
  const packed = require('moment-timezone/data/packed/latest.json')
  const rows = []
  for (const zone of packed.zones) rows.push({ name: zone.split('|')[0], kind: 'zone', packed: zone })
  for (const link of packed.links) {
    const [target, alias] = link.split('|')
    rows.push({ name: alias, kind: 'link', target, packed: link })
  }
  write('data/tz-zones.json', rows)
  write('data/tz-countries.json', packed.countries.map((c) => {
    const [code, zones] = c.split('|')
    return { code, zones: zones.split(' ') }
  }))
  console.log(`  tz database ${packed.version}, moment-timezone ${require('moment-timezone/package.json').version}`)
}
