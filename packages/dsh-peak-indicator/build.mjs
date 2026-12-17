/**
 * Build the browser artifact.
 *
 * The client module table takes a plain script (`window.__ModuleLoader__.load`),
 * not an ES module, so the dictionaries from `locale/*.json` are inlined into
 * `client.js` between the `// >>> DICTS` / `// <<< DICTS` markers. `client.src.js`
 * is the source of truth; this script never mutates it.
 *
 * Run from this directory: `node build.mjs`.
 */

import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const BEGIN = '// >>> DICTS'
const END = '// <<< DICTS'

/** Check that both shipped dictionaries cover exactly the same message keys. */
function assertDictionariesBalanced(en, zh) {
  const keys = (dict) => Object.keys(dict).filter((key) => key !== 'meta').sort()
  const enKeys = keys(en)
  const zhKeys = keys(zh)
  const missing = enKeys.filter((key) => !zhKeys.includes(key))
  const extra = zhKeys.filter((key) => !enKeys.includes(key))
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      `locale dictionaries are unbalanced: missing in zh [${missing.join(', ')}], extra in zh [${extra.join(', ')}]`,
    )
  }
}

/**
 * Render the browser artifact from source and locale files.
 * @param {string} packageDir - package directory holding client.src.js and locale/.
 * @returns {string} the complete client.js text.
 */
export function renderClient(packageDir = here) {
  const readJson = (name) => JSON.parse(readFileSync(join(packageDir, name), 'utf8'))
  const en = readJson('locale/en.json')
  const zh = readJson('locale/zh.json')
  assertDictionariesBalanced(en, zh)

  const source = readFileSync(join(packageDir, 'client.src.js'), 'utf8')
  const start = source.indexOf(BEGIN)
  const end = source.indexOf(END)
  if (start < 0 || end < start) throw new Error('client.src.js is missing the DICTS markers')

  const body = JSON.stringify({ en, zh }, null, 2)
    .split('\n')
    .map((line) => `    ${line}`)
    .join('\n')

  return `${source.slice(0, start)}${BEGIN}\n    const DICTS = ${body}\n    ${END}${source.slice(end + END.length)}`
}

/** Write the browser artifact and report its size. */
export function buildClient(packageDir = here) {
  const built = renderClient(packageDir)
  writeFileSync(join(packageDir, 'client.js'), built, 'utf8')
  return built
}

// Act only when invoked directly, so tests can import the pure renderer.
const invokedPath = process.argv[1] === undefined ? '' : realpathSync(resolve(process.argv[1]))
if (invokedPath === realpathSync(fileURLToPath(import.meta.url))) {
  const built = buildClient()
  console.log(`built client.js (${Buffer.byteLength(built, 'utf8')} bytes) with inlined en/zh dictionaries`)
}
