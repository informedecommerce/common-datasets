#!/usr/bin/env node
// Rebuilds datasets.json, the reference file an app reads to find a dataset:
// its name, the database collection it is stored in, and its file here.
//
//   node scripts/build-reference.mjs          write datasets.json
//   node scripts/build-reference.mjs --check  fail if datasets.json is out of date
//
// Add a dataset: put its JSON file in data/, add one entry to DATASETS below,
// run this script, commit both files.

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// `collection` must start with "dataset_". An app refuses any other name, so a
// change here can never point an import at one of the app's own collections.
// `key` is the field an app can look one row up by; null when no field is unique.
const DATASETS = [
  {
    name: 'timezones',
    collection: 'dataset_timezones',
    file: 'data/timezones.json',
    key: null,
    description: 'Time zone list for pickers: display text, UTC offset, and the IANA zone names each entry covers.',
    source: 'https://github.com/dmfilipenko/timezones.json',
    license: 'MIT',
  },
  {
    name: 'us-states',
    collection: 'dataset_us_states',
    file: 'data/us-states.json',
    key: 'abbreviation',
    description: 'United States states, the District of Columbia and territories: postal abbreviation and name.',
    source: 'Public facts (USPS abbreviations).',
    license: 'Public domain',
  },
  {
    name: 'mdi-icons',
    collection: 'dataset_mdi_icons',
    file: 'data/mdi-icons.json',
    key: 'class',
    description: 'Every Material Design Icons name with its CSS class, for icon pickers. Built from @mdi/font.',
    source: 'https://github.com/Templarian/MaterialDesign-Webfont (@mdi/font 7.4.47)',
    license: 'Apache-2.0',
  },
  {
    name: 'emojis',
    collection: 'dataset_emojis',
    file: 'data/emojis.json',
    key: null,
    description: 'A curated emoji list for pickers: the emoji (e), search words (n) and category (c). Categories are in order of first appearance.',
    source: 'Curated in this repository. Emoji characters are Unicode.',
    license: 'See NOTICE.md',
  },
  {
    name: 'mime-types',
    collection: 'dataset_mime_types',
    file: 'data/mime-types.json',
    key: 'ext',
    description: 'File extension to MIME type, extensions in lower case, plus the Google Workspace document types.',
    source: 'See NOTICE.md',
    license: 'See NOTICE.md',
  },
  {
    name: 'tz-zones',
    collection: 'dataset_tz_zones',
    file: 'data/tz-zones.json',
    key: 'name',
    description: 'IANA time zone rules in moment-timezone packed form, one row per zone or link, so an app can load only the zones it needs. tz database 2025b.',
    source: 'https://www.iana.org/time-zones via moment-timezone 0.5.48 (data/packed/latest.json)',
    license: 'tz database: public domain. Packed form: MIT (moment-timezone).',
  },
  {
    name: 'tz-countries',
    collection: 'dataset_tz_countries',
    file: 'data/tz-countries.json',
    key: 'code',
    description: 'ISO 3166 country code to the IANA time zones used in that country. tz database 2025b.',
    source: 'https://www.iana.org/time-zones via moment-timezone 0.5.48 (data/packed/latest.json)',
    license: 'tz database: public domain.',
  },
]

const problems = []
const out = { version: 1, datasets: [] }
for (const d of DATASETS) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.name)) problems.push(`${d.name}: name must be lower-case words joined by "-"`)
  if (!/^dataset_[a-z0-9_]+$/.test(d.collection)) problems.push(`${d.name}: collection must start with "dataset_"`)
  const file = path.join(ROOT, d.file)
  if (!fs.existsSync(file)) { problems.push(`${d.name}: ${d.file} is missing`); continue }
  const bytes = fs.readFileSync(file)
  let rows
  try { rows = JSON.parse(bytes.toString('utf8')) } catch (e) { problems.push(`${d.name}: ${d.file} is not JSON (${e.message})`); continue }
  if (!Array.isArray(rows) || !rows.length) { problems.push(`${d.name}: ${d.file} must be a non-empty array of rows`); continue }
  for (const [i, row] of rows.entries()) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) { problems.push(`${d.name}: row ${i} is not an object`); break }
    const bad = Object.keys(row).find((k) => k === '_id' || k.startsWith('$') || k.includes('.'))
    if (bad) { problems.push(`${d.name}: row ${i} has the field "${bad}", which a database import cannot take`); break }
  }
  if (d.key) {
    const values = rows.map((r) => r[d.key])
    if (values.some((v) => typeof v !== 'string' || !v)) problems.push(`${d.name}: every row needs a text "${d.key}"`)
    if (new Set(values).size !== values.length) problems.push(`${d.name}: "${d.key}" is not unique`)
  }
  out.datasets.push({
    name: d.name,
    collection: d.collection,
    file: d.file,
    key: d.key,
    rows: rows.length,
    bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    description: d.description,
    source: d.source,
    license: d.license,
  })
}
if (problems.length) {
  for (const p of problems) console.error(`  ✖ ${p}`)
  process.exit(1)
}

const text = JSON.stringify(out, null, 2) + '\n'
const target = path.join(ROOT, 'datasets.json')
if (process.argv.includes('--check')) {
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : ''
  if (current !== text) { console.error('datasets.json is out of date: run node scripts/build-reference.mjs'); process.exit(1) }
  console.log(`datasets.json is current: ${out.datasets.length} datasets`)
} else {
  fs.writeFileSync(target, text)
  for (const d of out.datasets) console.log(`${d.name.padEnd(14)} ${String(d.rows).padStart(5)} rows  ${String(d.bytes).padStart(7)} bytes  ${d.collection}`)
}
