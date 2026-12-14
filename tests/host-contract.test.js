// The host rejects a plugin whose engines.dsh range does not accept the
// running DSH version, before any client code loads.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { satisfiesRange } from '../scripts/check-host-contract.mjs'

const manifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
)

test('versions with leading zeros are invalid', () => {
  assert.throws(() => satisfiesRange('0.03.0-rc.2', '^0.3.0-rc.2'))
  assert.throws(() => satisfiesRange('0.3.0-rc.02', '^0.3.0-rc.2'))
})

test('host range examples from the DSH documentation hold', () => {
  const range = '^0.2.2-alpha.2'
  for (const version of ['0.2.2-rc.1', '0.2.2', '0.2.9']) {
    assert.equal(satisfiesRange(version, range), true, version)
  }
  assert.equal(satisfiesRange('0.3.0', range), false)
})

test('engines.dsh accepts the tested DSH versions and no others in scope', () => {
  const range = manifest.engines.dsh
  for (const version of [
    '0.2.3-alpha.2',
    '0.2.3-alpha.4',
    '0.2.9',
    '0.3.0-rc.2',
    '0.3.0',
    '0.3.5',
  ]) {
    assert.equal(satisfiesRange(version, range), true, version)
  }
  for (const version of ['0.2.2-rc.1', '0.3.0-rc.1', '0.4.0']) {
    assert.equal(satisfiesRange(version, range), false, version)
  }
})
