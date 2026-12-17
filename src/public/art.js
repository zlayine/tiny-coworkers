// Draw at sprite resolution. Integer coordinates keep edges sharp at any zoom.
let ctx
const ink = '#37293d',
  cream = '#fff3ce',
  wood = '#d48154',
  navy = '#434364',
  light = '#99adbd'
function rect(x, y, w, h, c) {
  ctx.fillStyle = c
  ctx.fillRect(x, y, w, h)
}
function box(x, y, w, h, c, b = ink) {
  rect(x, y, w, h, b)
  rect(x + 1, y + 1, w - 2, h - 2, c)
}
function round(x, y, w, h, c, r = 2) {
  for (let d = 0; d <= r; d++) rect(x + d, y + r - d, w - 2 * d, h - 2 * r + 2 * d, c)
}
function canvas(w, h) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  el.setAttribute('aria-hidden', 'true')
  ctx = el.getContext('2d')
  return el
}
const outfits = [
  ['#55313c', '#a5543e', '#ffc38c', '#d9775c', '#169897', '#61ddbd'],
  ['#a33f32', '#ef743e', '#ffce9d', '#eb8662', '#8663c6', '#c59af6'],
  ['#26233b', '#484065', '#a95a45', '#793e36', '#df6644', '#ffa558'],
  ['#383052', '#665682', '#ffbd84', '#d67152', '#4674bf', '#73c5ea'],
  ['#a35630', '#ffbc4d', '#ffcc96', '#e78454', '#d84d74', '#ff94a1'],
  ['#432d38', '#734032', '#c47952', '#914335', '#1f947d', '#92d874'],
  ['#402c48', '#824274', '#f7a776', '#c86450', '#4e70be', '#8cbbff'],
  ['#723126', '#cf5841', '#ffd1a3', '#e8896a', '#cb7438', '#ffcc51'],
  ['#432c34', '#673849', '#975439', '#692f34', '#b84469', '#fd849c'],
  ['#352741', '#635172', '#ffc692', '#dd7756', '#338595', '#7ddad3'],
  ['#723631', '#ad5a36', '#ed996c', '#b85543', '#7055b2', '#ba8ef0'],
  ['#944329', '#e5923c', '#ffd69b', '#dc8059', '#2677a7', '#69d2ea'],
]
function head(i, blink) {
  const [hair, shine, skin, shade, , accent] = outfits[i]
  const style = i % 4
  if (style === 1) {
    round(17, 0, 15, 14, ink, 4)
    round(18, 1, 13, 12, hair, 4)
    rect(22, 2, 6, 2, shine)
    rect(22, 10, 10, 3, accent)
  }
  if (style === 3) {
    round(11, 13, 15, 22, ink, 4)
    round(13, 14, 13, 19, hair, 4)
    rect(15, 17, 2, 10, shine)
  }
  round(19, 5, 30, 26, ink, 6)
  round(20, 6, 28, 24, hair, 6)
  round(26, 12, 23, 21, ink, 5)
  round(27, 13, 21, 19, shade, 5)
  round(30, 13, 18, 17, skin, 4)
  rect(25, 22, 6, 5, skin)
  rect(26, 24, 2, 2, shade)
  rect(28, 13, 19, 4, shade)
  round(21, 6, 27, 10, hair, 3)
  rect(23, 10, 9, 12, hair)
  rect(30, 13, 5, 6, hair)
  rect(35, 13, 4, 4, hair)
  rect(40, 13, 5, 3, hair)
  if (style === 2) {
    for (const [x, y] of [
      [17, 11],
      [20, 6],
      [26, 3],
      [33, 4],
      [40, 6],
      [44, 9],
    ]) {
      round(x, y, 9, 9, ink, 2)
      round(x + 1, y + 1, 7, 7, hair)
      rect(x + 2, y + 1, 4, 2, shine)
    }
  } else {
    rect(26, 8, 10, 2, shine)
    rect(37, 9, 5, 2, shine)
    rect(23, 10, 4, 3, shine)
    if (style === 0) {
      rect(22, 5, 5, 4, ink)
      rect(24, 6, 4, 4, hair)
      rect(42, 9, 7, 4, ink)
      rect(42, 10, 6, 3, hair)
    }
  }
  for (const x of [36, 45]) {
    rect(x, blink ? 23 : 20, 2, blink ? 1 : 4, ink)
    if (!blink) rect(x, 20, 1, 1, cream)
  }
  rect(40, 27, 3, 1, ink)
  rect(32, 25, 4, 2, shade)
  if (i % 3 === 1) {
    for (const x of [33, 43]) {
      rect(x, 19, 8, 1, ink)
      rect(x, 24, 8, 1, ink)
      rect(x, 20, 1, 4, ink)
      rect(x + 7, 20, 1, 4, ink)
    }
    rect(40, 21, 4, 1, ink)
  }
  if (i % 3 !== 1) {
    rect(24, 10, 3, 11, ink)
    rect(26, 7, 3, 4, ink)
    rect(29, 5, 7, 2, ink)
    rect(25, 11, 1, 8, accent)
    round(20, 17, 11, 12, ink)
    round(21, 18, 9, 10, accent)
    round(23, 20, 5, 6, navy, 1)
    rect(24, 21, 2, 2, cream)
  }
}
function chair(active, i) {
  const [fabric, trim] = [
    ['#397b82', '#69bcae'],
    ['#715786', '#b597bd'],
    ['#5b7099', '#8eadd1'],
    ['#a35459', '#ec8b74'],
    ['#3b7583', '#6aa3b2'],
    ['#467861', '#80b086'],
  ][[0, 1, 2, 3, 4, 5, 1, 0, 1, 3, 0, 2][i]]
  const x = active ? 12 : 6
  rect(x + 12, 48, 4, 10, ink)
  rect(x + 13, 49, 1, 8, light)
  rect(x + 4, 56, 21, 2, ink)
  for (const dx of [2, 12, 23]) round(x + dx, 57, 5, 4, ink, 1)
  round(x + 3, 45, 27, 7, ink)
  round(x + 4, 46, 25, 4, fabric, 1)
  round(x, 23, 15, 25, ink, 3)
  round(x + 1, 24, 13, 22, fabric, 3)
  round(x + 5, 24, 9, 21, trim, 2)
  rect(x + 7, 25, 5, 1, cream)
  rect(x + 6, 27, 1, 11, cream)
  rect(x + 7, 40, 7, 2, fabric)
  rect(x + 7, 42, 6, 1, navy)
  rect(x + 16, 40, 2, 7, ink)
  rect(x + 12, 39, 12, 2, ink)
}
function person(i, frame) {
  const [, , , , shirt, accent] = outfits[i]
  round(24, 41, 24, 9, ink)
  rect(39, 46, 9, 11, ink)
  rect(40, 45, 6, 9, navy)
  round(38, 54, 14, 6, ink)
  rect(40, 56, 9, 2, cream)
  round(22, 30, 19, 17, ink, 4)
  round(23, 31, 17, 15, shirt, 4)
  rect(26, 32, 12, 5, accent)
  rect(25, 37, 2, 6, accent)
  ctx.save()
  ctx.translate(0, frame % 8 < 4 ? 0 : 1)
  head(i, frame % 23 === 3)
  ctx.restore()
}
function typing(i, frame) {
  const [, , skin, , shirt, accent] = outfits[i]
  const hand = frame % 3 === 1 ? 1 : 0
  round(30, 36 - hand, 19, 8, ink)
  round(31, 37 - hand, 12, 6, accent, 1)
  rect(32, 41 - hand, 10, 2, shirt)
  round(43, 37 - hand, 7, 5, skin, 1)
}
// Side view, with the same head, clothes and shoes as the seated sprite.
function stride(i, rise, phase) {
  const [, , skin, , shirt, accent] = outfits[i]
  const swing = Math.sin(phase)
  const bend = Math.round(8 * (1 - rise))
  const bob = Math.round(2 * Math.abs(swing))
  for (const side of [-1, 1]) {
    const step = Math.round(side * swing * 8)
    const lift = Math.round(Math.max(0, side * Math.cos(phase)) * 4 * Math.abs(swing))
    const hip = 30 + side * 3
    const knee = hip + bend + Math.round(step / 2)
    const foot = hip + bend + step
    round(hip, 45 + bend - bob, 9, 11, ink)
    round(knee, 51, 9, 10 - lift, ink)
    rect(knee + 1, 52, 7, 8 - lift, navy)
    round(foot, 59 - lift, 13, 7, ink)
    rect(foot + 2, 62 - lift, 9, 2, cream)
  }
  at(0, bend - bob, () => {
    round(23, 29, 22, 22, ink, 4)
    round(24, 30, 20, 19, shirt, 4)
    rect(29, 32, 13, 9, accent)
    const hand = 27 + bend - Math.round(swing * 7)
    round(27, 35, 9, 10, ink)
    round(hand, 42, 9, 10, ink)
    rect(28, 36, 7, 7, accent)
    rect(hand + 1, 43, 7, 4, shirt)
    rect(hand + 2, 47, 5, 4, skin)
    head(i, false)
  })
}
export function walker(i) {
  const el = canvas(54, 80)
  return {
    el,
    draw(rise, direction, phase) {
      ctx = el.getContext('2d')
      ctx.clearRect(0, 0, 54, 80)
      round(7, 72, 40, 7, '#54364842', 3)
      ctx.save()
      ctx.translate(27, 8)
      ctx.scale(direction, 1)
      ctx.translate(-34, 0)
      if (rise === 0)
        at(0, 6, () => {
          person(i, 0)
          typing(i, 0)
        })
      else stride(i, rise, phase)
      ctx.restore()
    },
  }
}
function plant(x, y) {
  rect(x + 5, y + 3, 2, 8, '#285447')
  for (const [a, b, c] of [
    [1, 4, '#3c9463'],
    [6, 1, '#66b85e'],
    [8, 5, '#8fca5d'],
  ]) {
    round(x + a - 1, y + b - 1, 6, 6, '#2d5848', 1)
    rect(x + a, y + b, 4, 4, c)
    rect(x + a, y + b, 2, 1, '#c1e679')
  }
  box(x + 2, y + 9, 10, 7, '#da7050')
  box(x + 1, y + 8, 12, 3, '#ffa062')
  rect(x + 3, y + 11, 2, 3, '#ffaf67')
}
function ornament(i) {
  if ([0, 5, 10].includes(i)) {
    plant(86, 21)
    if (i === 5) {
      round(90, 20, 6, 6, '#fa7f93', 1)
      rect(92, 22, 2, 2, cream)
    }
  } else if ([2, 7].includes(i)) {
    for (let j = 0; j < 3; j++) {
      const x = 87 + (j % 2) * 2,
        y = 34 - j * 4
      box(x, y, 13, 5, [wood, '#6e9ab9', '#93bd59'][j])
      rect(x + 2, y + 1, 9, 2, cream)
    }
  } else if ([3, 9].includes(i)) {
    round(88, 30, 13, 7, ink)
    round(89, 31, 11, 5, '#ef9328', 1)
    round(88, 24, 9, 9, ink)
    round(89, 25, 7, 7, '#ffe569')
    rect(86, 29, 5, 2, '#fc7745')
    rect(91, 27, 2, 2, ink)
    rect(93, 32, 5, 2, '#ffde51')
  } else if (i === 6) {
    round(89, 16, 6, 16, darkGreen)
    rect(90, 18, 3, 12, '#74b74e')
    for (const [x, y] of [
      [86, 21],
      [95, 19],
    ]) {
      round(x, y, 4, 8, darkGreen, 1)
      rect(x + 1, y + 1, 2, 5, '#a4d660')
    }
    box(87, 29, 11, 8, '#eb7750')
    box(86, 28, 13, 4, tan)
  } else {
    box(94, 29, 6, 6, '#ffbd75')
    box(88, 27, 9, 10, i % 3 === 1 ? '#ff8c68' : '#7ecdd3')
    rect(89, 28, 7, 2, '#7f4436')
    rect(90, 31, 2, 4, cream)
  }
}
function desk(i, active, frame) {
  box(45, 39, 7, 20, wood)
  box(88, 40, 8, 19, wood)
  box(75, 42, 18, 15, '#b26549')
  for (const y of [44, 50]) {
    box(76, y, 16, 6, '#ec9961')
    rect(82, y + 2, 5, 1, ink)
  }
  round(36, 33, 65, 12, ink)
  rect(37, 36, 63, 7, wood)
  rect(38, 34, 61, 6, '#ffbd75')
  rect(37, 40, 63, 1, '#ffe2a4')
  box(44, 35, 22, 5, light)
  for (let x = 46; x < 64; x += 3) rect(x, 36, 2, 1, cream)
  box(65, 33, 15, 4, navy)
  box(70, 28, 5, 7, light)
  round(55, 10, 34, 22, ink)
  box(56, 11, 32, 20, '#62607c', navy)
  rect(57, 11, 29, 1, light)
  rect(57, 13, 28, 16, active ? '#212e48' : '#393c53')
  if (active) {
    for (let n = 0; n < 5; n++) {
      const x = 59 + (n % 3) * 2,
        y = 15 + n * 2
      rect(x, y, 4, 1, ['#63e5cb', '#f48f9b', '#c0a4ff'][n % 3])
      rect(x + 5, y, 6 + ((n + i) % 8), 1, n % 2 ? '#79bbec' : cream)
    }
    if (frame % 4 < 2) rect(60, 25, 2, 2, '#68f3bf')
  } else {
    for (let j = 0; j < 15; j++) {
      const dx = Math.floor(j * 0.7)
      rect(68 - dx, 14 + j, 5, 1, '#44475f')
      rect(75 - dx, 14 + j, 2, 1, '#44475f')
    }
  }
  rect(82, 30, 2, 1, active ? '#72ffd2' : light)
  ornament(i)
}
// Pixel luminaires are part of the occupied sprite, never the empty workstation.
const lamps = {
  halo: ['#ffa239', '#ffe981', '#fffde1'],
  beam: ['#21cdbd', '#6cffe9', '#ebffff'],
  prism: ['#9556ff', '#ed9fff', '#fff1fe'],
}
let sky = { phase: 'day', progress: 50, altitude: 45 }
let nextSky,
  blend = 0,
  lampPower = 0
export function setLight(from, to = from, mix = 0) {
  sky = from
  nextSky = to
  blend = mix
  const darkness = (from.altitude < 0 ? 1 - mix : 0) + (to.altitude < 0 ? mix : 0)
  lampPower = Math.max(0, darkness * 2 - 1)
  const root = document.documentElement
  root.dataset.phase = mix < 0.5 ? from.phase : to.phase
  root.classList.toggle('after-sunset', darkness > 0)
  return lampPower > 0
}
function glow(x, y, r, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  rect(x - r, y - r, r * 2, r * 2, light)
}
function floatingLight(frame, lamp) {
  const [edge, lit, white] = lamps[lamp]
  const y = 8 + Math.round(Math.sin(frame * 0.4))
  const radius = lamp === 'prism' ? 4 : lamp === 'beam' ? 17 : 12
  const shaft = ctx.createLinearGradient(0, y, 0, 72)
  shaft.addColorStop(0, lit + '88')
  shaft.addColorStop(1, lit + '00')
  ctx.beginPath()
  ctx.moveTo(35 - radius, y)
  ctx.lineTo(35 + radius, y)
  ctx.lineTo(84, 72)
  ctx.lineTo(0, 72)
  ctx.fillStyle = shaft
  ctx.fill()
  ctx.save()
  ctx.translate(35, y + 4)
  ctx.scale(1, 0.44)
  glow(0, 0, 28, edge + '88')
  glow(0, -6, 16, lit + 'aa')
  ctx.restore()
  at(35, y, () => {
    if (lamp === 'halo') {
      for (let x = -13; x <= 13; x++) {
        const arc = Math.round(3 * Math.sqrt(1 - (x / 13) ** 2))
        for (const side of [-1, 1]) {
          rect(x, arc * side - 1, 1, 4, edge)
          rect(x, arc * side - 1, 1, 3, lit)
          rect(x, arc * side, 1, 1, white)
        }
      }
      rect(-18, -2, 1, 5, white)
      rect(-20, 0, 5, 1, white)
      rect(17, 3, 2, 2, lit)
    } else if (lamp === 'beam') {
      round(-19, -4, 38, 8, ink, 3)
      round(-17, -3, 34, 6, '#526088', 2)
      rect(-13, -3, 26, 1, '#abbacf')
      rect(-16, 0, 32, 3, edge)
      rect(-13, 1, 26, 2, white)
      rect(-10, 3, 20, 1, lit)
      for (const x of [-21, 20]) rect(x, -1, 2, 4, lit)
      rect(9, -2, 3, 1, '#fe9769')
    } else {
      for (let n = -7; n <= 7; n++) {
        const w = 6 - Math.round(Math.abs(n) * 0.8)
        rect(-w, n, w * 2 + 1, 1, edge)
        rect(-w, n, w + 1, 1, lit)
        if (Math.abs(n) < 5) rect(-1, n, 2, 1, white)
      }
      for (const x of [-12, 12]) {
        rect(x, -2, 1, 5, white)
        rect(x - 1, 0, 3, 1, white)
        rect(x * 1.5, 3, 1, 1, lit)
      }
    }
  })
}

export function station(i) {
  // The top 18 pixels belong to the light, even when it is off.
  const el = canvas(110, 82)
  return {
    el,
    draw(agent, frame, lamp = 'halo') {
      const active = Boolean(agent)
      ctx = el.getContext('2d')
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.save()
      if (lampPower && active) {
        ctx.globalAlpha = lampPower
        floatingLight(frame + agent.avatar * 2, lamp)
        ctx.globalAlpha = 1
      }
      ctx.translate(0, 18)
      round(5, 53, 96, 9, '#9e4c373d', 4)
      round(12, 56, 83, 5, '#9e4c3730', 2)
      chair(active, i)
      const pose = active && frame + agent.avatar * 7
      if (active) person(agent.avatar, pose)
      desk(i, active, frame)
      if (active) typing(agent.avatar, pose)
      if (lampPower && active) {
        ctx.globalAlpha = lampPower
        ctx.globalCompositeOperation = 'screen'
        glow(35, 0, 29, lamps[lamp][1] + '6a')
        glow(67, 24, 24, '#55eaff40')
      }
      ctx.restore()
    },
  }
}

const walnut = '#693e3c',
  tan = '#ffbd78',
  darkGreen = '#265f53'
function at(x, y, paint) {
  ctx.save()
  ctx.translate(x, y)
  paint()
  ctx.restore()
}
function leaves(x, y) {
  for (const [dx, dy, c] of [
    [-10, -8, '#328462'],
    [0, -13, '#4c9a57'],
    [6, -7, '#2a8866'],
    [-5, -5, '#74b951'],
    [3, -3, '#95cb55'],
  ]) {
    round(x + dx - 1, y + dy - 1, 8, 8, darkGreen)
    round(x + dx, y + dy, 6, 6, c)
    rect(x + dx + 1, y + dy, 3, 1, '#c3df71')
    rect(x + dx + 1, y + dy + 1, 1, 2, '#c3df71')
  }
}
function vine(x, y, n) {
  for (let j = 0; j < n; j++) {
    const d = j % 2 === 0 ? 1 : -1
    rect(x, y, 1, 6, darkGreen)
    round(x - 2 + d * 2, y, 5, 6, darkGreen, 1)
    rect(x - 1 + d * 2, y + 1, 3, 3, j % 3 ? '#55ac65' : '#99ce58')
    y += 4
  }
}
function bookshelf() {
  rect(2, 22, 54, 44, '#6e604953')
  box(1, 19, 52, 47, '#bd6646', walnut)
  for (const y of [21, 41]) {
    box(4, y, 46, 20, '#80403a', walnut)
    rect(5, y + 4, 44, 14, '#a45742')
    rect(2, y, 1, 18, tan)
    rect(50, y, 1, 18, '#e88d58')
    const colors = ['#66bfbb', '#fd8b69', '#ffd46d', '#97cd76', '#777fa7', '#ffb387']
    for (let j = 0; j < 9; j++) {
      const h = 9 + ((j * 7 + y) % 7) + (j % 3) * 2
      const x = 5 + 5 * j
      const base = y + 18
      const color = colors[(y + j) % 6]
      if (y === 41 && j > 4) {
        const top = base - 4 * (j - 4)
        box(32, top, 16, 5, color, walnut)
        rect(34, top + 1, 13, 2, cream)
      } else {
        box(x, base - h, 6, h + 1, color, walnut)
        rect(x + 1, base - h + 2, 4, 1, cream)
        rect(x + 1, base - 3, 4, 1, cream)
      }
    }
    rect(2, y + 18, 50, 1, tan)
  }
  box(0, 16, 54, 5, wood, walnut)
  rect(1, 17, 52, 1, tan)
  box(7, 9, 12, 7, '#de694a', walnut)
  leaves(11, 8)
  vine(5, 10, 5)
  for (let j = 0; j < 3; j++) {
    box(29 - j, 12 - j * 4, 17, 5, [navy, '#5ebab4', '#ffa155'][j], walnut)
    rect(30 - j, 13 - j * 4, 12, 2, cream)
  }
}
function kitty() {
  const orange = '#f69542',
    stripe = '#bf5130'
  round(0, 4, 22, 10, walnut, 3)
  round(1, 5, 20, 8, orange, 3)
  for (const x of [5, 9, 13]) rect(x, 5, 2, 3, stripe)
  round(11, 2, 15, 12, walnut, 3)
  for (const x of [12, 22]) {
    rect(x, 0, 3, 5, walnut)
    rect(x + 1, 1, 1, 3, orange)
  }
  round(12, 3, 13, 10, orange, 2)
  round(14, 9, 9, 4, cream, 1)
  rect(14, 8, 3, 1, walnut)
  rect(21, 8, 3, 1, walnut)
  rect(18, 10, 2, 1, stripe)
  rect(17, 3, 2, 3, stripe)
  round(-4, 10, 16, 4, walnut, 1)
  rect(-3, 11, 13, 2, orange)
  rect(-3, 11, 4, 2, cream)
}
// Each coat uses the same face proportions so the cats read clearly at small sizes.
const coats = [
  ['#fff3db', '#eb843c', '#4e4254'],
  ['#9e9bb1', '#53516b', '#625777'],
  ['#fffaf0', '#efbe84', '#d69059'],
  ['#484159', '#302a40', '#645570'],
  ['#f69542', '#bf5130', '#e2823e'],
]
function catFace(kind, sleepy = false) {
  const [fur, patch, tip] = coats[kind]
  for (const x of [1, 14]) {
    const edge = x === 1 ? x : x + 4
    rect(edge, 0, 2, 6, ink)
    rect(x + 1, 1, 4, 5, ink)
    rect(x, 3, 6, 4, ink)
    rect(x + 1, 3, 4, 4, x === 1 ? patch : tip)
    rect(x + 2, 4, 2, 2, '#fa948f')
  }
  round(0, 5, 21, 14, ink, 4)
  round(1, 6, 19, 12, fur, 3)
  if (kind === 0) {
    round(2, 5, 7, 7, patch, 2)
    round(13, 5, 6, 6, tip, 2)
  } else if (kind === 1) {
    for (const x of [6, 10, 14]) rect(x, 6, 1, x === 10 ? 4 : 2, patch)
  } else if (kind === 3) {
    round(7, 12, 7, 6, cream)
  }
  for (const x of [5, 14]) {
    if (sleepy || blink) rect(x - 1, 12, 4, 1, ink)
    else {
      rect(x, 10, 2, 4, kind === 3 ? '#ffda6a' : ink)
      rect(x, 10, 1, 1, '#fff')
    }
    rect(x - 1, 14, 3, 1, '#f99489')
  }
  rect(9, 13, 3, 1, kind === 3 ? '#ed806d' : ink)
  rect(10, 14, 1, 1, ink)
  rect(8, 15, 2, 1, ink)
  rect(11, 15, 2, 1, ink)
  for (const x of [-2, 18]) rect(x, 13, 5, 1, ink)
}
function sittingCat(kind) {
  const [fur, patch, tip] = coats[kind]
  round(18, 23, 13, 8, ink, 3)
  round(24, 20, 7, 8, ink, 2)
  round(19, 24, 11, 6, patch, 2)
  round(25, 21, 5, 7, tip, 1)
  rect(25, 24, 5, 2, fur)
  round(2, 13, 20, 18, ink, 5)
  round(3, 14, 18, 16, fur, 4)
  round(13, 19, 7, 9, patch)
  round(5, 19, 9, 10, cream)
  rect(5, 18, 12, 2, '#138f8a')
  box(8, 19, 5, 4, '#ffd360')
  for (const x of [4, 11]) {
    round(x, 26, 7, 6, ink)
    round(x + 1, 27, 5, 4, cream, 1)
  }
  catFace(kind)
}
function stretchingCat() {
  const [fur, patch] = coats[1]
  for (let n = 0; n < 5; n++) {
    round(31 + n, 11 - 2 * n, 6, 7, ink)
    round(32 + n, 12 - 2 * n, 4, 5, n % 2 ? fur : patch, 1)
  }
  round(19, 11, 18, 17, ink, 5)
  round(20, 12, 16, 15, fur, 4)
  for (const x of [24, 28, 32]) rect(x, 13, 2, 5, patch)
  round(12, 18, 17, 12, ink, 3)
  round(13, 19, 15, 10, fur, 3)
  for (const x of [0, 10, 29]) {
    round(x, 26, 10, 6, ink)
    round(x + 1, 27, 8, 4, cream, 1)
  }
  at(3, 9, () => catFace(1, !blink))
}
function loafCat() {
  round(0, 16, 37, 16, ink, 5)
  round(1, 17, 35, 14, coats[2][0], 5)
  round(2, 18, 10, 9, coats[2][1], 3)
  round(-2, 26, 23, 6, ink)
  round(-1, 27, 21, 4, coats[2][1], 1)
  rect(14, 27, 5, 4, cream)
  at(15, 9, () => catFace(2, !blink))
}
function playfulCat() {
  round(12, 16, 22, 15, ink, 4)
  round(13, 17, 20, 13, coats[3][0], 4)
  round(4, 25, 18, 7, ink, 2)
  round(5, 26, 16, 5, cream, 2)
  at(14, 7, () => catFace(3))
  round(-4, 21, 11, 11, ink, 3)
  round(-3, 22, 9, 9, '#e55474', 3)
  for (let n = 0; n < 3; n++) rect(-2 + n * 2, 26 - n, 3, 1, '#ffa6ab')
  rect(22, 29, 17, 2, ink)
  round(36, 23, 6, 8, ink)
  rect(38, 24, 2, 5, cream)
}

const still = [() => sittingCat(0), stretchingCat, loafCat, playfulCat, () => sittingCat(3), kitty]
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let blink = false

function walkingCat(kind, step) {
  const [fur, patch] = coats[kind]
  const bob = step % 2
  // The tail curves up behind the hips. Opposing legs reach forward together.
  for (let i = 0; i < 6; i++) {
    const x = 10 - i + (i === 5 ? bob : 0)
    const y = 18 - i * 2
    round(x, y, 6, 6, ink)
    round(x + 1, y + 1, 4, 4, i === 5 ? patch : fur, 1)
  }
  for (const [x, phase] of [
    [11, 0],
    [16, 2],
    [24, 2],
    [29, 0],
  ]) {
    const stride = (step + phase) % 4
    const foot = x + [0, 2, 0, -2][stride]
    const y = stride === 1 ? 28 : 30
    rect(x, 21, 5, 7, ink)
    rect(x + 1, 22, 3, 5, fur)
    round(foot - 1, y - 4, 7, 6, ink, 1)
    rect(foot, y - 3, 5, 4, cream)
  }
  round(8, 15 + bob, 27, 11, ink, 4)
  round(9, 16 + bob, 25, 9, fur, 3)
  rect(14, 16 + bob, 4, 4, patch)
  at(22, 4 + bob, () => catFace(kind))
}

function paintPet(pet, time) {
  const { button, el, home, kind, index } = pet
  if (!home || pet.player) return
  ctx = el.getContext('2d')
  ctx.clearRect(0, 0, 46, 34)
  const phase = Math.floor(time / 180) + index * 7
  const age = time - pet.start
  const walking = age >= 0 && age < pet.duration
  const progress = walking ? age / pet.duration : 0
  const out = progress < 0.5
  const distance = home.end - home.x
  const t = reduce.matches ? (walking ? 1 : 0) : 2 * Math.min(progress, 1 - progress)
  const x = home.x + t * distance
  const y = home.y + Math.min(1, t * 4) * home.drop
  button.style.transform =
    'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + home.scale + ')'
  ctx.save()
  if (index < 4 || walking) round(2, 28, 42, 6, '#964f3840', 3)
  blink = !reduce.matches && phase % 21 === 0
  if (walking && !reduce.matches) {
    if (distance < 0 === out) {
      ctx.translate(46, 0)
      ctx.scale(-1, 1)
    }
    walkingCat(kind, Math.floor(age / 100) % 4)
  } else {
    const bob = !reduce.matches && phase % 12 < 5 ? 1 : 0
    at([8, 2, 6, 4, 8, 12][index], index === 5 ? 18 - bob : 1 - bob, still[index])
    if (walking) {
      rect(20, 2, 7, 3, '#ff6081')
      rect(22, 5, 3, 2, '#ff6081')
    }
  }
  ctx.restore()
}

const pets = ['Calico', 'Gray tabby', 'Cream', 'Tuxedo', 'Midnight', 'Ginger'].map(
  (name, index) => {
    const button = document.createElement('button')
    const el = canvas(46, 34)
    button.className = 'pet'
    button.setAttribute('aria-label', 'Walk the ' + name.toLowerCase() + ' cat')
    button.title = 'Send this cat for a walk'
    button.hidden = true
    button.append(el)
    document.getElementById('pets').append(button)
    const pet = { button, el, index, kind: [0, 1, 2, 3, 3, 4][index], start: -1, duration: 0 }
    button.onclick = () => {
      const distance = Math.abs(pet.home.end - pet.home.x)
      pet.start = performance.now()
      pet.duration = reduce.matches ? 1400 : Math.max(1500, Math.min(4300, distance * 15))
      function move(time) {
        if (!pet.home) return
        paintPet(pet, time)
        if (time - pet.start < pet.duration) pet.animation = requestAnimationFrame(move)
      }
      cancelAnimationFrame(pet.animation)
      pet.animation = requestAnimationFrame(move)
    }
    return pet
  },
)
reduce.addEventListener('change', () => {
  for (const pet of pets) {
    cancelAnimationFrame(pet.animation)
    pet.duration = 0
    paintPet(pet, performance.now())
  }
})
setInterval(() => {
  if (
    document.hidden ||
    reduce.matches ||
    document.querySelector('main').classList.contains('list')
  )
    return
  const now = performance.now()
  for (const pet of pets) if (now >= pet.start + pet.duration) paintPet(pet, now)
}, 180)

function place(pet, home) {
  pet.home = home
  pet.button.hidden = !home
  if (home) paintPet(pet, performance.now())
}
function arrangeCats(section, w) {
  const desks = [...section.children]
  const vacancies = new Set(desks.filter((d) => !d.dataset.state))
  const bounds = document.querySelector('main').getBoundingClientRect()
  const width = section.clientWidth
  const preferred = width <= 680 ? [0, 3, 6, 11] : [0, 6, 9, 11]
  const positions = desks.map((d) => d.getBoundingClientRect())
  // Walk across the open part of this row, stopping before any occupied desk.
  for (let i = 0; i < 4; i++) {
    const first = desks[preferred[i]]
    const desk = vacancies.has(first) ? first : vacancies.values().next().value
    if (!desk) {
      place(pets[i], null)
      continue
    }
    vacancies.delete(desk)
    const n = desks.indexOf(desk),
      pos = positions[n]
    const safe = (k) => positions[k]?.top === pos.top && !desks[k].dataset.state
    let a = n,
      b = n
    while (safe(a - 1)) a--
    while (safe(b + 1)) b++
    const scale = width < 680 ? 0.85 : 1
    const size = 92 * scale
    const left = positions[a].left - bounds.left
    const right = positions[b].right - bounds.left - size
    const x = pos.left - bounds.left + (pos.width - size) * (i % 2 ? 0.21 : 0.79)
    const end = x + Math.max(-245, Math.min(245, (x - left > right - x ? left : right) - x))
    place(pets[i], { x, end, y: pos.bottom - bounds.top - 68, scale, drop: 0 })
  }
  const offset = w >= 270 ? Math.floor(w * (w > 520 ? 0.29 : 0.27)) : 89
  const h = document.getElementById('wall').clientHeight
  const scale = Math.min(1.1, h / 136)
  for (const i of [4, 5]) {
    const center = w / 2 + (i === 4 ? -offset : offset) + (i === 4 ? -3 : -16)
    const x = Math.max(
      0,
      Math.min(bounds.width - 92 * scale, (center / w) * bounds.width - 46 * scale),
    )
    const end = x + (i === 4 ? 1 : -1) * Math.min(bounds.width * 0.36, 300)
    const y = (h * 49) / 68 - 64 * scale
    place(pets[i], { x, end, y, scale, drop: h * 0.25 })
  }
}
function landscape(cat, sky) {
  const dark = sky.phase === 'night'
  const low = sky.phase === 'dawn' || sky.phase === 'dusk'
  const warm = sky.phase === 'morning' || sky.phase === 'evening'
  const colors = dark
    ? ['#151b48', '#303371', '#675897', '#292b59', '#ffc675', '#254155', '#51717b']
    : low
      ? ['#625591', '#dc7d9a', '#ffbd82', '#604f79', '#fff6a6', '#3e5964', '#708678']
      : warm
        ? ['#8cb9dc', '#ffd0a1', '#fff2b5', '#98839a', '#ffedbb', '#7e914e', '#ffd47f']
        : ['#76cdeb', '#96def3', '#c7eae3', '#76adc3', '#daefe0', '#85b954', '#d6e770']
  box(4, 4, 102, 40, colors[0], '#6f6565')
  for (let j = 0; j < 5; j++) {
    rect(5, 9 + j * 3, 100, 34 - j * 3, colors[1] + '55')
    rect(5, 21 + j * 3, 100, 22 - j * 3, colors[2] + '55')
  }
  if (dark || low) {
    for (let j = 0; j < 18; j++)
      rect(
        7 + ((j * 31 + (cat ? 17 : 0)) % 95),
        6 + ((j * j * 3 + j * 7 + (cat ? 5 : 0)) % 17),
        1,
        1,
        j % 2 ? '#ffe8b4' : '#a4bdfc',
      )
    if (cat && dark) {
      round(62, 16, 9, 9, '#fff3c6', 3)
      round(65, 15, 8, 8, '#333573', 3)
    }
  } else {
    for (const [x, y] of [
      [9, 17],
      [37, 22],
      [68, 13],
    ]) {
      round(x, y, 29, 4, '#fffcdf')
      round(x + 5, y - 3, 16, 6, '#fffcdf')
      round(x + 8, y - 6, 8, 7, '#fffcdf')
    }
  }
  if (sky.altitude >= -0.83 && cat === sky.progress >= 50) {
    const x = Math.round(12 + (sky.progress % 50) * 1.6)
    const y = Math.round(27 - Math.min(18, sky.altitude * 0.42))
    glow(x, y, 15, '#ffe080ee')
    round(x - 4, y - 4, 9, 9, '#fff7af', 3)
  }
  for (let x = 6; x < 98; x += 8) {
    const y = 24 + ((x * 5 + (cat ? 7 : 1)) % 12)
    rect(x, y, 7, 42 - y, colors[3])
    rect(x + 1, y - 2, 4, 2, colors[3])
    for (let j = y + 2; j < 38; j += 4) {
      if (!dark || (x + j) % 3) rect(x + 2, j, 2, 2, colors[4])
    }
  }
  for (let j = 0; j < 16; j++) {
    const x = 5 + j * 6,
      y = 34 + ((j * 5 + (cat ? 3 : 0)) % 6)
    round(x, y, 10, 43 - y, colors[5], 2)
    rect(x + 2, y, 5, 2, colors[6])
    rect(x, y + 4, 10, 39 - y, dark || low ? '#172c48' : '#4a9b74')
  }
}

function windowFrame(cat, sky) {
  rect(1, 3, 110, 50, '#70aaa1')
  box(0, 0, 110, 48, '#f2b175', walnut)
  box(2, 2, 106, 44, '#fff0bf', walnut)
  ctx.save()
  ctx.beginPath()
  ctx.rect(4, 4, 102, 40)
  ctx.clip()
  landscape(cat, sky)
  ctx.restore()
  for (const x of [12, 22, 60, 90]) {
    for (let y = 5; y < 30; y++)
      rect(
        x + 7 - Math.floor(y / 4),
        y,
        x === 22 ? 2 : 5,
        1,
        sky.altitude < 4 ? '#ffffff12' : '#ffffff42',
      )
  }
  for (const x of [28, 53, 78]) {
    rect(x, 4, 4, 40, '#887265')
    rect(x + 1, 4, 2, 40, cream)
  }
  rect(4, 13, 102, 3, '#976757')
  rect(4, 13, 102, 2, cream)
  box(-3, 45, 116, 5, '#df8051', walnut)
  rect(-2, 46, 114, 1, '#ffdb99')
  if (!cat) plant(79, 29)
  const x = cat ? 106 : 0
  leaves(x, 7)
  vine(x + 1, 9, 6)
  vine(x - 6, 6, 3)
}
function board() {
  rect(2, 2, 61, 36, '#649f91')
  box(0, 0, 61, 36, tan, walnut)
  box(2, 2, 57, 32, '#bb7452', walnut)
  for (const [x, y, w, h, c] of [
    [6, 6, 15, 21, cream],
    [25, 8, 9, 9, '#ffdf61'],
    [37, 5, 16, 12, '#9ad7ce'],
    [21, 20, 16, 11, cream],
    [41, 21, 11, 9, '#ff9784'],
  ]) {
    rect(x + 1, y + 1, w, h, '#925441')
    rect(x, y, w, h, c)
    for (let j = 4; j < h - 1; j += 3) rect(x + 2, y + j, w - 5, 1, '#98646470')
    rect(x + Math.floor(w / 2), y - 1, 2, 3, '#b53940')
  }
}
function clock() {
  round(1, 2, 31, 31, '#69a49c', 9)
  round(0, 0, 31, 31, walnut, 9)
  round(1, 1, 29, 29, wood, 8)
  round(3, 3, 25, 25, walnut, 7)
  round(4, 4, 23, 23, cream, 6)
  for (const [x, y] of [
    [15, 5],
    [15, 24],
    [5, 15],
    [24, 15],
  ])
    rect(x, y, 2, 2, walnut)
  const now = new Date()
  for (const [value, len] of [
    [now.getMinutes() / 60, 9],
    [(now.getHours() + now.getMinutes() / 60) / 12, 6],
  ]) {
    for (let j = 0; j < len; j++)
      rect(
        15 + Math.round(Math.sin(value * 2 * Math.PI) * j),
        15 - Math.round(Math.cos(value * 2 * Math.PI) * j),
        2,
        2,
        ink,
      )
  }
  rect(15, 15, 2, 2, '#cf4f45')
}
function picture() {
  rect(2, 2, 50, 36, '#649f91')
  box(0, 0, 50, 36, tan, walnut)
  box(2, 2, 46, 32, cream, walnut)
  rect(5, 5, 40, 26, '#ffb273')
  round(28, 8, 10, 10, '#fff1a2', 3)
  for (let j = 0; j < 16; j++) {
    rect(19 - j, 14 + j, 2 * j + 1, 1, j < 4 ? cream : '#9c647d')
    rect(32 - j, 19 + j, 2 * j + 1, 1, '#514e71')
    if (j === 14) break
  }
  rect(4, 5, 1, 26, cream)
  rect(45, 5, 2, 26, cream)
  rect(5, 28, 40, 3, '#69bbb3')
}
function wall(w, sky) {
  const el = canvas(w, 68)
  rect(0, 0, w, 68, '#a6dbca')
  for (let j = 0; j < w; j += 9) {
    rect(j, 0, 1, 62, '#91d0bb')
    rect(j + 1, 0, 1, 62, '#b3e3d0')
  }
  rect(0, 43, w, 18, '#76b6a1')
  for (let j = 0; j < w; j += 9) {
    rect(j, 43, 1, 18, '#56958c')
    rect(j + 1, 43, 1, 18, '#9bd1ad')
  }
  for (const y of [41, 58]) {
    rect(0, y, w, 5, walnut)
    rect(0, y + 1, w, 1, tan)
    rect(0, y + 2, w, 2, wood)
  }
  rect(0, 63, w, 5, '#9d5c43')
  rect(0, 63, w, 2, '#ca784e')
  const center = Math.floor(w / 2)
  at(center - 15, 8, clock)
  if (w >= 270) {
    const offset = w > 520 ? Math.floor(w * 0.29) : Math.floor(w * 0.27)
    at(center - offset - 55, 4, () => windowFrame(false, sky))
    at(center + offset - 55, 4, () => windowFrame(true, sky))
    if (w >= 520) {
      at(12, 1, bookshelf)
      at(w - 66, 1, bookshelf)
      at(center - 94, 8, board)
      at(center + 38, 8, picture)
    }
    if (w > 660) {
      for (const x of [center - 122, center + 118]) {
        rect(x, 0, 1, 12, walnut)
        box(x - 6, 12, 13, 7, wood, walnut)
        leaves(x, 11)
        vine(x + 5, 14, 5)
        vine(x - 4, 16, 3)
      }
    }
  } else {
    at(center - 144, 4, () => windowFrame(false, sky))
    at(center + 34, 4, () => windowFrame(true, sky))
  }
  if (sky.phase !== 'day') {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, 68)
    const offset = w >= 270 ? Math.floor(w * (w > 520 ? 0.29 : 0.27)) : 89
    for (const pos of [center - offset, center + offset]) ctx.rect(pos - 50, 9, 100, 38)
    ctx.clip('evenodd')
    rect(
      0,
      0,
      w,
      68,
      sky.phase === 'night' ? '#131d54a1' : sky.altitude < 4 ? '#58366773' : '#ff985128',
    )
    ctx.restore()
  }
  return el
}
function floor(w, h, sky) {
  const el = canvas(w, h)
  let seed = 3
  const random = (n) => {
    seed = (seed * 16807) % 2147483647
    return seed % n
  }
  rect(0, 0, w, h, '#db9868')
  for (let y = 0; y < h; y += 15) {
    for (let x = -random(70); x < w; x += 70) {
      rect(x, y, 69, 14, ['#f4c58c', '#f4c18a', '#efbb83', '#f6c591'][random(4)])
      rect(x, y, 69, 1, '#ffda9f')
      for (let j = 0; j < 5; j++) {
        rect(
          x + random(53),
          y + random(11) + 2,
          random(13) + 2,
          1,
          j % 2 ? '#ffffff25' : '#c07a452c',
        )
      }
      rect(x + 2, y + 6, 1, 1, '#cd804c99')
    }
  }
  rect(0, 0, w, 4, '#ad573d40')
  if (sky.phase !== 'day') {
    const night = sky.phase === 'night'
    rect(0, 0, w, h, night ? '#12183ddb' : sky.altitude < 4 ? '#53375b94' : '#ff943e36')
    const wash = ctx.createLinearGradient(0, 0, 0, Math.min(h, 200))
    wash.addColorStop(0, night ? '#7c83fd33' : '#ffc15b55')
    wash.addColorStop(1, night ? '#7c83fd00' : '#ffc15b00')
    rect(0, 0, w, h, wash)
  }
  return el
}
// Keep the neighboring palettes while scrubbing.
const frames = new Map()
function scenery(w, width, height, sky) {
  const rows = Math.ceil(height / 128) * 128
  const key = [
    w,
    width,
    rows,
    sky.phase,
    sky.progress,
    sky.altitude,
    Math.floor(Date.now() / 60000),
  ].join()
  if (!frames.has(key)) {
    if (frames.size >= 4) frames.delete(frames.keys().next().value)
    frames.set(key, [wall(w, sky), floor(width, rows, sky)])
  }
  return frames.get(key)
}
export function decorate() {
  const backdrop = document.getElementById('wall')
  if (!backdrop.clientHeight) return
  const w = Math.max(200, Math.round((backdrop.clientWidth * 68) / backdrop.clientHeight))
  const section = document.querySelector('section')
  const width = Math.round(backdrop.clientWidth / 2)
  const height = Math.ceil(section.clientHeight / 2)
  const base = scenery(w, width, height, sky)
  const next = blend && scenery(w, width, height, nextSky)
  if (!backdrop.childElementCount) backdrop.append(canvas(w, 68), canvas(width, height))
  for (const [i, el] of [...backdrop.children].entries()) {
    const h = i ? height : 68
    if (el.width !== base[i].width) el.width = base[i].width
    if (el.height !== h) el.height = h
    const target = el.getContext('2d')
    target.drawImage(base[i], 0, 0)
    if (blend) {
      target.globalAlpha = blend
      target.drawImage(next[i], 0, 0)
      target.globalAlpha = 1
    }
  }
  arrangeCats(section, w)
}

// Same hair, glasses, headphones and shirt as the seated worker.
export function standing(i) {
  const el = canvas(52, 73)
  const [, , skin, shade, shirt, accent] = outfits[i]
  round(4, 65, 44, 7, '#73473036', 3)
  ctx.save()
  ctx.translate(59, 2)
  ctx.scale(-1, 1)
  for (const x of [22, 34]) {
    box(x, 45, 11, 19, navy)
    rect(x + 1, 49, 2, 12, '#626687')
    round(x - 1, 60, 14, 7, ink, 2)
    rect(x, 62, 11, 3, cream)
    rect(x + 1, 61, 7, 2, accent)
  }
  round(20, 30, 26, 22, ink, 5)
  round(21, 31, 24, 20, shirt, 4)
  round(24, 32, 18, 16, accent, 3)
  rect(26, 46, 14, 3, shirt)
  rect(32, 34, 1, 10, cream)
  rect(37, 34, 1, 10, cream)
  for (const x of [17, 42]) {
    round(x, 35, 8, 15, ink, 3)
    round(x + 1, 36, 6, 11, shirt, 2)
    round(x, 46, 8, 8, ink)
    round(x + 1, 47, 6, 6, skin, 1)
    rect(x + 1, 50, 1, 2, shade)
  }
  head(i, false)
  ctx.restore()
  return el
}

// Pixel art shared by the controls and the toys on the floor.
function yarn(turn = 0) {
  round(2, 2, 14, 14, ink, 4)
  round(3, 3, 12, 12, '#eb5277', 4)
  for (let i = 0; i < 4; i++) {
    const y = 5 + i * 2
    rect(5 + (turn + i) % 3, y, 4, 1, '#ffb69b')
    rect(10 + (turn + 3 - i) % 3, y + 1, 2, 1, '#a62859')
  }
  rect(5, 13, 6, 1, '#ad3659')
}
function bowl(water, full = true) {
  round(1, 8, 16, 8, ink, 2)
  rect(0, 13, 18, 3, ink)
  rect(2, 10, 14, 4, water ? '#418ad4' : '#eb604b')
  rect(3, 10, 12, 1, water ? '#98eeff' : '#ffb674')
  rect(8, 11, 2, 2, cream)
  if (!full) return
  if (water) {
    rect(3, 7, 12, 2, '#59cfff')
    rect(5, 7, 5, 1, '#ecffff')
  } else {
    for (const [x, y] of [[3, 5], [7, 3], [11, 5], [7, 6]]) {
      box(x, y, 5, 4, '#bc6639')
      rect(x + 1, y + 1, 2, 1, '#ffcd61')
    }
  }
}
function icon(type) {
  const el = canvas(18, 18)
  el.style.height = 'auto'
  if (type === 'play' || type === 'yarn') {
    yarn()
    rect(10, 14, 7, 2, ink)
    rect(15, 12, 2, 3, ink)
  } else if (type === 'laser') {
    for (let i = 0; i < 8; i++) box(1 + i, 12 - i, 5, 5, i < 5 ? navy : '#f46272')
    rect(12, 3, 3, 2, '#ff395d')
    rect(15, 0, 3, 3, '#ff395d')
    rect(16, 1, 1, 1, cream)
  } else {
    bowl(type === 'water')
    if (type === 'water') {
      round(7, 2, 5, 4, '#238ace', 1)
      rect(9, 0, 1, 3, '#238ace')
      rect(8, 3, 1, 1, '#fff')
    }
  }
  return el
}

// The cat faces right. Its front paw meets the target at (42, 29).
function actionCat(kind, time, running, strike, meal, drinking) {
  const [fur, patch] = coats[kind]
  const phase = reduce.matches ? 0 : time / 58
  const stride = running ? Math.sin(phase) : 0
  const beat = Math.sin(phase * (drinking ? 1.5 : .82))
  const dip = meal ? Math.round(3 + 2 * beat) : Math.round(3 * strike)
  const lift = Math.round((running ? Math.abs(stride) * 3 : 0) + 6 * strike)
  for (let i = 0; i < 6; i++) {
    const x = 10 - i * 2
    const y = 17 - lift - i + Math.round(i * Math.sin(phase / 3 + i * .4) * .75)
    round(x, y, 6, 6, ink)
    round(x + 1, y + 1, 4, 4, i > 3 ? patch : fur, 1)
  }
  for (const [x, side] of [[10, -1], [16, 1], [24, -1], [29, 1]]) {
    const reach = x > 20 ? Math.round(strike * 9) : 0
    const dx = Math.round(side * stride * 5) + reach
    const foot = 27 - Math.round(Math.max(0, side * stride) * 4 + strike * (x < 20 ? 5 : 1))
    for (let i = 0; i <= 4; i++) {
      const px = x + Math.round(dx * i / 4)
      const py = Math.round(20 - lift + (foot - 20 + lift) * i / 4)
      rect(px, py, 5, 5, ink)
      rect(px + 1, py, 3, 4, fur)
    }
    round(x + dx - 1, foot, 7, 5, ink, 1)
    rect(x + dx, foot + 1, 5, 3, cream)
  }
  round(7, 14 - lift, 27, 12, ink, 4)
  round(8, 15 - lift, 25, 10, fur, 3)
  round(12, 15 - lift, 7, 6, patch, 2)
  const head = 5 + dip - Math.floor(lift / 2)
  at(22, head, () => catFace(kind, meal))
  if (meal && beat > 0) rect(31, head + 16, 3, drinking ? 4 : 2, '#fb7994')
}
function happyHeart(y) {
  for (const [x, dy, w] of [[18, 0, 4], [24, 0, 4], [17, 2, 12], [19, 4, 8], [21, 6, 4]]) {
    rect(x, y + dy, w, 2, '#ee3b68')
  }
  rect(19, y + 1, 2, 1, cream)
}


const catFloor = document.querySelector('main')
const tools = document.getElementById('cat-tools')
const stop = document.getElementById('cat-stop')
const marker = canvas(18, 18)
marker.id = 'cat-target'
marker.style.width = '36px'
marker.hidden = true
document.getElementById('pets').append(marker)
let menu
let game
let frame
let nextPair = 0

function showMenu(button) {
  if (menu) {
    menu.setAttribute('aria-expanded', 'false')
    document.getElementById(menu.getAttribute('aria-controls')).hidden = true
  }
  menu = button
  if (button) {
    button.setAttribute('aria-expanded', 'true')
    const card = document.getElementById(button.getAttribute('aria-controls'))
    card.hidden = false
    card.querySelector('button').focus({ preventScroll: true })
  }
  stop.hidden = !!menu || !game || game.returning
}
for (const button of tools.querySelectorAll('button[data-menu], button[data-action]')) {
  const { action, menu: group } = button.dataset
  button.prepend(icon(action || group))
  button.onclick = () => {
    if (group) return showMenu(menu === button ? null : button)
    const trigger = menu
    showMenu(null)
    startGame(action, trigger)
  }
}
document.addEventListener('pointerdown', event => {
  if (!tools.contains(event.target)) showMenu(null)
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  if (menu) {
    menu.focus({ preventScroll: true })
    showMenu(null)
  } else if (game && !game.returning) finishGame()
})
stop.onclick = () => finishGame()
new MutationObserver(() => {
  if (catFloor.classList.contains('list')) {
    showMenu(null)
    clearGame()
  }
}).observe(catFloor, { attributes: true, attributeFilter: ['class'] })

function clearGame() {
  cancelAnimationFrame(frame)
  catFloor.classList.remove('cat-game')
  marker.hidden = stop.hidden = true
  game = null
  for (const pet of pets) {
    if (!pet.player) continue
    pet.player = null
    pet.button.classList.remove('playing')
    pet.button.disabled = false
    paintPet(pet, performance.now())
  }
}
function finishGame() {
  if (!game || game.returning) return
  if (stop === document.activeElement) game.trigger.focus({ preventScroll: true })
  game.returning = true
  catFloor.classList.remove('cat-game')
  marker.hidden = stop.hidden = true
  if (reduce.matches || game.meal) clearGame()
}
const clampPet = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
function startGame(mode, trigger) {
  clearGame()
  const available = pets.filter(p => p.home)
  if (!available.length) return
  const now = performance.now()
  const meal = mode === 'feed' || mode === 'water'
  const bounds = catFloor.getBoundingClientRect()
  const top = Math.max(40, document.querySelector('header').offsetHeight - bounds.top + 40)
  const bottom = Math.min(bounds.height - 30, innerHeight - bounds.top - 30)
  game = {
    mode, trigger, meal, start: now, last: now, x: bounds.width / 2, y: (top + bottom) / 2,
    vx: 0, vy: 0, hit: -Infinity, angle: 0,
  }
  const count = meal ? available.length : Math.min(2, available.length)
  for (let i = 0; i < count; i++) {
    const pet = available[(i + nextPair) % available.length]
    cancelAnimationFrame(pet.animation)
    pet.duration = 0
    const { x, y, scale } = pet.home
    pet.player = {
      x: x + 46 * scale, y: y + 58 * scale,
      side: meal ? (x > bounds.width / 2 ? 1 : -1) : (i ? 1 : -1),
      strike: -Infinity, order: i,
    }
    pet.button.disabled = true
    pet.button.classList.add('playing')
  }
  if (!meal) nextPair = (nextPair + count) % available.length
  catFloor.classList.toggle('cat-game', !meal)
  marker.hidden = meal
  stop.querySelector('span').textContent = {
    feed: 'Feeding', water: 'Water break', laser: 'Move to aim', yarn: 'Move or click to toss',
  }[mode]
  stop.hidden = false
  stop.focus({ preventScroll: true })
  frame = requestAnimationFrame(playFrame)
}

function aim(event) {
  if (!game || game.meal || game.returning || !event.isPrimary) return
  const r = catFloor.getBoundingClientRect()
  const x = event.clientX - r.left
  const y = event.clientY - r.top
  if (game.mode === 'yarn' && event.type === 'pointerdown' && !reduce.matches) {
    const nearby = Math.hypot(x - game.x, y - game.y) < 32
    game.vx = nearby ? (x < r.width / 2 ? 650 : -650) : clampPet((x - game.x) * 3, -840, 840)
    game.vy = nearby ? (y < r.height / 2 ? 220 : -220) : clampPet((y - game.y) * 3, -840, 840)
    game.hit = performance.now()
  } else {
    game.angle += Math.hypot(game.x - x, game.y - y) / 6
    game.x = x
    game.y = y
    game.vx = game.vy = 0
  }
}
catFloor.addEventListener('pointermove', aim)
catFloor.addEventListener('pointerdown', aim)

function moveTarget(g, dt, width, height, now) {
  const ball = g.mode === 'yarn'
  const margin = ball ? 18 : 6
  for (const [axis, limit] of [['x', width], ['y', height]]) {
    const velocity = 'v' + axis
    const value = g[axis] + g[velocity] * dt
    g[axis] = clampPet(value, margin, limit - margin)
    if (value !== g[axis]) g[velocity] *= -.74
    g[velocity] *= Math.exp(-3 * dt)
  }
  ctx = marker.getContext('2d')
  ctx.clearRect(0, 0, 18, 18)
  if (ball) {
    g.angle += Math.hypot(g.vx, g.vy) * dt / 6
    yarn(reduce.matches ? 0 : Math.floor(g.angle) % 3)
  } else {
    const pulse = !reduce.matches && now % 420 < 210 ? 1 : 0
    round(2 - pulse, 2 - pulse, 14 + pulse * 2, 14 + pulse * 2, '#ff003644', 5)
    round(5, 5, 8, 8, '#ff0036', 3)
    rect(7, 7, 4, 4, '#fff5dd')
  }
  marker.style.transform = 'translate(' + Math.round(g.x - 18) + 'px,' + Math.round(g.y - 18) + 'px)'
}

function playFrame(now) {
  const g = game
  const dt = Math.max(0, Math.min(.05, (now - g.last) / 1000))
  g.last = now
  const width = catFloor.clientWidth
  const height = catFloor.clientHeight
  const age = now - g.start
  if (!g.meal && !g.returning) moveTarget(g, dt, width, height, now)
  let arrived = true
  for (const pet of pets) {
    if (!pet.player || !pet.home) continue
    const { player: p, home, button, el, kind } = pet
    const scale = home.scale
    const resting = g.meal || g.returning
    let dx = home.x + 46 * scale - p.x
    let dy = home.y + 58 * scale - p.y
    if (!resting) {
      // Flank the toy. At a wall, the second cat waits a paw's length behind.
      const edge = g.x < 90 || g.x > width - 90
      const side = edge ? (g.x < 72 ? 1 : -1) : p.side
      const offset = edge && p.order !== 0 ? 132 : 46
      dx = clampPet(g.x + offset * side * scale, 46 * scale, width - 46 * scale) - p.x
      dy = clampPet(g.y, 58 * scale, height - 10 * scale) - p.y
    }
    const distance = Math.hypot(dx, dy)
    const speed = g.returning ? 500 : Math.min(720, 230 + distance * 2)
    const travel = reduce.matches || !distance ? 1 : Math.min(1, dt * speed / distance)
    p.x += dx * travel
    p.y += dy * travel
    if (travel < 1) arrived = false
    const running = travel < 1 && distance > 9
    const left = running && Math.abs(dx) > 4 ? dx < 0 : g.meal ? p.side > 0 : p.x > g.x
    if (!resting && distance < 10 && now - g.hit > 410 && now - p.strike > 680) {
      p.strike = g.hit = now
      if (g.mode === 'yarn' && !reduce.matches) {
        g.vx = (left ? -1 : 1) * 530
        g.vy = (g.y > height / 2 ? -1 : 1) * (100 + 150 * Math.random())
      }
    }
    const strike = reduce.matches || resting ? 0 : Math.sin(Math.PI * Math.min(1, (now - p.strike) / 300))
    const x = Math.round(p.x - 46 * scale + (left ? -1 : 1) * strike * 6 * scale)
    const y = Math.round(p.y - 58 * scale)
    button.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'
    ctx = el.getContext('2d')
    ctx.clearRect(0, 0, 46, 34)
    ctx.save()
    if (left) {
      ctx.translate(46, 0)
      ctx.scale(-1, 1)
    }
    round(2, 28, 42, 6, '#964f3840', 3)
    blink = false
    const eating = g.meal && age < 3400
    actionCat(kind, now + 71 * pet.index, running, strike, eating, g.mode === 'water')
    if (g.meal) {
      at(24, 18, () => bowl(g.mode === 'water', eating))
      if (!eating) happyHeart(reduce.matches ? 1 : Math.max(0, 5 - Math.floor((age - 3400) / 150)))
    }
    ctx.restore()
  }
  if ((g.returning && arrived) || (g.meal && age > 4750)) return finishAndClear()
  frame = requestAnimationFrame(playFrame)
}

function finishAndClear() {
  if (stop === document.activeElement) game.trigger.focus({ preventScroll: true })
  clearGame()
}
