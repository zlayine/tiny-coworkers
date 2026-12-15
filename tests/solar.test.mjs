import test from 'node:test'
import assert from 'node:assert/strict'
import { coordinates, sunlight } from '../src/solar.mjs'

test('zone table coordinates handle both signed minute and second formats', () => {
  assert.deepEqual(coordinates('+5130-00007'), [51.5, -7 / 60])
  assert.deepEqual(coordinates('-335200+1511300'), [-33 - 52 / 60, 151 + 13 / 60])
  assert.equal(coordinates('unknown'), null)
})
test('a day follows the winter Sun at the London zone reference point', () => {
  const at = (time) => sunlight(new Date('2024-12-21T' + time + ':00Z'), coordinates('+5130-00007'))
  assert.equal(at('03:00').phase, 'night')
  assert.equal(at('08:00').phase, 'dawn')
  assert.equal(at('09:15').phase, 'morning')
  assert.equal(at('12:00').phase, 'day')
  assert.equal(at('14:40').phase, 'evening')
  assert.equal(at('16:00').phase, 'dusk')
  assert.equal(at('19:00').phase, 'night')
  assert.ok(at('09:15').progress < at('12:00').progress)
  assert.ok(at('12:00').altitude > 14 && at('12:00').altitude < 16)
})
test('opposite longitudes and polar seasons change the lighting at the same instant', () => {
  const date = new Date('2024-06-21T12:00:00Z')
  assert.equal(sunlight(date, [0, 0]).phase, 'day')
  assert.equal(sunlight(date, [0, 180]).phase, 'night')
  assert.equal(sunlight(date, [-80, 0]).phase, 'night')
  assert.equal(sunlight(new Date('2024-06-21T00:00Z'), [80, 0]).phase, 'day')
  assert.equal(sunlight(new Date(2026, 0, 1, 0), null).phase, 'night')
  assert.equal(sunlight(new Date(2026, 0, 1, 12), null).approximate, true)
})
