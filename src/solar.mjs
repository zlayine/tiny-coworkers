import { readFileSync } from 'node:fs'

// IANA zone.tab uses signed degrees, minutes and optional seconds.
export function coordinates(value) {
  const parts = /^([+-]\d{2})(\d{2})(\d{2})?([+-]\d{3})(\d{2})(\d{2})?$/.exec(value)
  if (!parts) return null
  function degrees(d, m, s = 0) {
    return (d.startsWith('-') ? -1 : 1) * (Math.abs(Number(d)) + Number(m) / 60 + Number(s) / 3600)
  }
  return [degrees(...parts.slice(1, 4)), degrees(...parts.slice(4))]
}

function zoneTable() {
  try {
    return new Map(
      readFileSync('/usr/share/zoneinfo/zone.tab', 'utf8')
        .split('\n')
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => {
          const [, position, zone] = line.split('\t')
          return [zone, coordinates(position)]
        }),
    )
  } catch {
    return new Map()
  }
}
const zones = zoneTable()
const rad = Math.PI / 180
const { cos, sin } = Math

// NOAA solar position equations, evaluated in UTC to avoid applying DST twice.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function sunlight(
  date,
  place = zones.get(Intl.DateTimeFormat().resolvedOptions().timeZone),
) {
  const [latitude, longitude] = place ?? [0, -date.getTimezoneOffset() / 4]
  const year = date.getUTCFullYear()
  const jan = Date.UTC(year, 0, 1)
  const angle = (2 * Math.PI * (date.getTime() - jan - 43200000)) / (Date.UTC(year + 1, 0, 1) - jan)
  const correction =
    229.18 *
    (0.000075 +
      0.001868 * cos(angle) -
      0.032077 * sin(angle) -
      0.014615 * cos(2 * angle) -
      0.040849 * sin(2 * angle))
  const declination =
    0.006918 -
    0.399912 * cos(angle) +
    0.070257 * sin(angle) -
    0.006758 * cos(2 * angle) +
    0.000907 * sin(2 * angle) -
    0.002697 * cos(3 * angle) +
    0.00148 * sin(3 * angle)
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60
  const hour = ((minutes + correction + longitude * 4 + 1440) % 1440) / 4 - 180
  const lat = latitude * rad
  const altitude =
    Math.asin(sin(lat) * sin(declination) + cos(lat) * cos(declination) * cos(hour * rad)) / rad
  const phase =
    altitude < -6
      ? 'night'
      : altitude < 4
        ? hour < 0
          ? 'dawn'
          : 'dusk'
        : altitude < 13
          ? hour < 0
            ? 'morning'
            : 'evening'
          : 'day'
  return {
    phase,
    altitude: Math.round(altitude * 10) / 10,
    progress: Math.round((hour + 180) / 3.6),
    approximate: !place,
  }
}
