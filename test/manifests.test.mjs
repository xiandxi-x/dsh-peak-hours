import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const readPackage = (name) => JSON.parse(readFileSync(new URL(`../packages/${name}/package.json`, import.meta.url), 'utf8'))
const indicatorDir = new URL('../packages/dsh-peak-indicator/', import.meta.url)
const hostDir = new URL('../packages/dsh-peak-host/', import.meta.url)

test('manifest identity, license and compatibility declarations', () => {
  const root = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(root.name, 'dsh-peak-hours')
  assert.equal(root.license, 'MIT')
  assert.ok(existsSync(new URL('../LICENSE', import.meta.url)))
  for (const name of ['dsh-peak-indicator', 'dsh-peak-host']) {
    const pkg = readPackage(name)
    assert.equal(pkg.name, name)
    assert.equal(pkg.private, true)
    assert.equal(pkg.type, 'module')
    assert.equal(pkg.license, 'MIT')
    assert.equal(pkg.engines.dsh, '^0.3.0-rc.3')
    assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
    assert.ok(pkg.repository.url.includes('github.com/xiandxi-x/dsh-peak-hours'))
    for (const file of ['index.js', 'cordis.patch.yml', 'icon.svg', 'locale/en.json', 'locale/zh.json']) {
      const base = name === 'dsh-peak-host' ? hostDir : indicatorDir
      assert.ok(existsSync(new URL(file, base)), `${name}/${file} should exist`)
    }
  }
})

test('indicator carries the browser half and host stays host-only', () => {
  const indicator = readPackage('dsh-peak-indicator')
  assert.equal(indicator.exports['./client'], './client.js')
  assert.deepEqual(indicator.dsh.client, {
    platform: 'web',
    immediately: true,
    inject: ['@deepseek-ai/dsh-client-locale'],
  })

  const host = readPackage('dsh-peak-host')
  assert.equal('client' in host.dsh, false)
  assert.equal('./client' in host.exports, false)
  assert.equal('client' in host, false)
})

test('icons are small valid SVG documents', () => {
  for (const base of [indicatorDir, hostDir]) {
    const icon = readFileSync(new URL('icon.svg', base), 'utf8')
    assert.ok(Buffer.byteLength(icon, 'utf8') < 256 * 1024)
    assert.match(icon, /^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    assert.match(icon, /<\/svg>\s*$/)
  }
})

test('locale metadata is present in both languages', () => {
  for (const base of [indicatorDir, hostDir]) {
    for (const locale of ['en', 'zh']) {
      const dict = JSON.parse(readFileSync(new URL(`locale/${locale}.json`, base), 'utf8'))
      assert.ok(dict.meta.title.length > 0)
      assert.ok(dict.meta.description.length > 0)
    }
  }
})
