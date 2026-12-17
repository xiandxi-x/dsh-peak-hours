import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { renderClient } from '../packages/dsh-peak-indicator/build.mjs'

const packageDir = new URL('../packages/dsh-peak-indicator/', import.meta.url)
const normalize = (text) => text.replaceAll('\r\n', '\n')

test('checked-in client.js matches the generated artifact', () => {
  const expected = normalize(renderClient(fileURLToPath(packageDir)))
  const checkedIn = normalize(readFileSync(new URL('client.js', packageDir), 'utf8'))
  assert.equal(checkedIn, expected, 'run `npm run build` and commit packages/dsh-peak-indicator/client.js')
})

test('client artifact is one self-contained module-loader registration', () => {
  const source = normalize(readFileSync(new URL('client.js', packageDir), 'utf8'))
  assert.match(source, /^\/\*\*[\s\S]*?\*\/\s*window\.__ModuleLoader__\.load\(/)
  assert.doesNotMatch(source, /^\s*import\s/m)
  assert.doesNotMatch(source, /^\s*export\s/m)
  assert.match(source, /id: 'dsh-peak-indicator'/)
  assert.match(source, /const ROUTE = '\/plugins\/dsh-peak-host\/status'/)
  assert.match(source, /conversation\.composer\.dock/)
  assert.match(source, /id: 'peak'/)
  assert.doesNotMatch(source, /id: 'usage'/)
  assert.doesNotMatch(source, /@deepseek-ai\/dsh-client-ui-primitives/)
  assert.match(source, /prefers-reduced-motion/)
})

test('client artifact parses as a plain script', () => {
  const source = readFileSync(new URL('client.js', packageDir), 'utf8')
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'client.js' }))
})

test('both locale dictionaries are inlined', () => {
  const source = readFileSync(new URL('client.js', packageDir), 'utf8')
  for (const text of ['峰谷时段', 'DeepSeek 计价时段', 'Peak hours…', 'DeepSeek pricing window']) {
    assert.ok(source.includes(text), `built client is missing ${text}`)
  }
})
