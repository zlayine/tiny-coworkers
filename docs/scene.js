// A dedicated illustration. No live activity is loaded on this page.
const office = document.querySelector('#office')
const display = office.getContext('2d')
const backdrop = document.createElement('canvas')
const sprites = new Image()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let ctx,
  w,
  h,
  compact,
  desks,
  cats,
  lastFrame = -1
const ink = '#30213e'
const rect = (x, y, width, height, color) => {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}
function pixelDisc(x, y, r, c) {
  for (let j = -r; j <= r; j++) {
    const dx = Math.round(Math.sqrt(r * r - j * j))
    rect(x - dx, y + j, dx * 2 + 1, 1, c)
  }
}
function moon(x, y, r) {
  // Crater positions and sizes are relative to the disc at every pixel scale.
  const craters = [
    [-0.4, -0.27, 0.24],
    [-0.18, -0.45, 0.12],
    [-0.55, 0.1, 0.09],
    [0.38, 0.23, 0.17],
    [0.51, -0.36, 0.09],
    [-0.15, 0.57, 0.13],
  ]
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      const distance = Math.hypot(i, j)
      if (distance > r + 0.45) continue
      const u = i / r,
        v = j / r
      const shade = Math.hypot(u + 0.16, v + 0.2)
      let color =
        shade > 1.14 ? '#afa9e4' : shade > 1 ? '#d4ceef' : shade > 0.9 ? '#eee5f4' : '#fff9dd'
      if (distance > r - 0.6 && shade < 1) color = '#fffff6'
      for (const [cx, cy, size] of craters) {
        const a = (u - cx) / size,
          b = (v - cy) / size
        if (a * a + b * b > 1) continue
        color = a + b < -0.55 ? '#b6afd7' : a + b > 0.72 ? '#fffef2' : '#dcd4e6'
      }
      rect(x + i, y + j, 1, 1, color)
    }
  }
}
function star(x, y, r, c) {
  rect(x - r, y, 2 * r + 1, 1, c)
  rect(x, y - r, 1, 2 * r + 1, c)
  if (r >= 3) rect(x - 1, y - 1, 3, 3, c)
}
function wordmark() {
  const letters = {
    T: '1111111/1111111/0011100/0011100/0011100/0011100/0011100/0011100',
    i: '11/11/00/11/11/11/11/11',
    n: '000000/000000/110110/111111/110011/110011/110011/110011',
    y: '000000/000000/110011/110011/110011/110011/111111/011111/000011/011110',
    C: '0111110/1111111/1100011/1100000/1100000/1100011/1111111/0111110',
    o: '000000/000000/011110/111111/110011/110011/111111/011110',
    w: '000000000/000000000/110000011/110010011/110111011/111111111/111101111/011000110',
    r: '00000/00000/11011/11111/11100/11000/11000/11000',
    k: '110000/110000/110011/110110/111100/111110/110111/110011',
    e: '000000/000000/011110/110011/111111/110000/111111/011110',
    s: '000000/000000/011111/110000/111110/011111/000011/111110',
  }
  const title = document.querySelector('#wordmark')
  title.width = 276
  title.height = 94
  ctx = title.getContext('2d')
  function line(word, y, base, shade) {
    const glyphs = [...word].map((c) => letters[c].split('/'))
    let x = 139 - glyphs.reduce((a, g) => a + 2 * (g[0].length + 1), 0)
    const pixels = []
    for (const glyph of glyphs) {
      glyph.forEach((row, j) =>
        [...row].forEach((cell, i) => {
          if (cell === '1') pixels.push([x + i * 4, y + j * 4])
        }),
      )
      x += (glyph[0].length + 1) * 4
    }
    for (const [a, b] of pixels) rect(a - 4, b - 4, 12, 18, ink)
    for (const [a, b] of pixels) rect(a, b + 4, 4, 4, '#965574')
    for (const [a, b] of pixels) rect(a, b, 4, 4, b - y >= 24 ? shade : base)
    for (const [a, b] of pixels)
      if (!pixels.some(([p, q]) => a === p && q === b - 4)) rect(a, b, 4, 1, '#fffdeb')
  }
  line('Coworkers', 50, '#fffbda', '#ffcd79')
  line('Tiny', 4, '#78ffde', '#40c8b2')
  for (const [x, y, r] of [
    [65, 24, 9],
    [206, 16, 8],
    [222, 30, 4],
    [50, 12, 3],
  ]) {
    star(x, y, r + 2, ink)
    star(x, y, r, '#ffda65')
    rect(x - 1, y - 1, 3, 3, 'white')
  }
}
function randomSequence() {
  let seed = 342
  return (limit) => {
    seed = (seed * 16807) % 2147483647
    return Math.floor((seed / 2147483647) * limit)
  }
}
function cloud(x, y, k, shade) {
  for (const [a, b, c, d] of [
    [0, 0, 74, 3],
    [6, -4, 58, 5],
    [15, -9, 38, 7],
    [21, -14, 21, 9],
    [26, -17, 10, 6],
    [46, -7, 15, 5],
    [65, -2, 5, 3],
  ])
    rect(x + a * k, y + b * k, c * k, d * k, shade)
}
function skyline(night, sill, rand) {
  const sky = ctx.createLinearGradient(0, 0, 0, sill)
  const color = night ? ['#151338', '#363776', '#9962a2'] : ['#62c5ed', '#9be1f6', '#ffedd0']
  color.forEach((c, i) => sky.addColorStop(i / 2, c))
  rect(0, 0, w, sill, sky)
  const orbX = w * (night ? (compact ? 0.85 : 0.87) : 0.13),
    orbY = compact ? Math.max(night ? 34 : 0, sill * 0.21) : sill * 0.34
  const radius = Math.round(Math.min(w * 0.048, sill * 0.115))
  const glow = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, radius * 3.8)
  glow.addColorStop(0, night ? '#c1afff77' : '#ffff84ee')
  glow.addColorStop(1, night ? '#b693ff00' : '#ffffaa00')
  rect(0, 0, w, sill, glow)
  if (night) {
    for (let i = 0; i < w * 0.28; i++) {
      const x = rand(w),
        y = rand(sill * 0.68)
      if (Math.hypot(x - orbX, y - orbY) > radius * 1.3)
        star(x, y, i % 11 === 0 ? 2 : 0, i % 2 ? '#bab2f8' : '#fff6c6')
    }
    moon(orbX, orbY, radius + 1)
  } else {
    pixelDisc(orbX, orbY, radius + 2, '#ffdb83')
    pixelDisc(orbX, orbY, radius, '#ffffce')
  }
  for (let i = 0; i < 12; i++) {
    const x = rand(w + 60) - 60,
      y = sill * 0.45 + rand(sill * 0.44)
    cloud(x, y, 0.6 + rand(8) / 10, night ? '#7e63a544' : '#fffff2bc')
  }
  for (let layer = 0; layer < 3; layer++) {
    const base = night ? ['#575087', '#39386a', '#222948'] : ['#9fc4d5', '#78aec7', '#557fa1']
    const side = night ? ['#4a4779', '#31305d', '#1e1d41'] : ['#85b4cf', '#6ba0b9', '#45698a']
    for (let x = -10; x < w; ) {
      const width = rand(16) + 12
      const y = Math.round(sill * (0.63 + layer * 0.105) - rand(sill * 0.19))
      rect(x, y, width, sill - y, base[layer])
      rect(x, y, width * 0.24, sill - y, side[layer])
      rect(x + 2, y - 3, width * 0.6, 3, side[layer])
      if (rand(4) === 0) {
        rect(x + 4, y - 13, 1, 12, side[layer])
        rect(x + 4, y - 14, 1, 1, night ? '#ff9477' : '#fffcef')
      }
      for (let i = x + 4; i < x + width - 2; i += 5)
        for (let j = y + 3; j < sill - 1; j += 6) {
          if (rand(4)) rect(i, j, 2, 3, night ? (rand(3) ? '#7368a4' : '#ffcb77') : '#c2e3e9')
        }
      x += width + rand(5)
    }
  }
}
function windows(night, sill) {
  const frame = night ? '#251e3e' : '#683c3e',
    face = night ? '#484069' : '#da8052',
    edge = night ? '#786598' : '#ffbd78'
  for (const frac of compact ? [0.005, 0.32, 0.68, 0.995] : [0.012, 0.235, 0.5, 0.765, 0.988]) {
    const x = Math.round(w * frac) - 5
    rect(x, 0, 10, sill, frame)
    rect(x + 2, 0, 6, sill, face)
    rect(x + 2, 0, 2, sill, edge)
    for (let y = 0; y < sill; y++)
      rect(x + 12 + (sill - y) * 0.32, y, 6, 1, night ? '#d8dfff0c' : '#ffffff24')
  }
  for (const y of [0, sill - 2]) {
    rect(0, y, w, 10, frame)
    rect(0, y + 1, w, 6, face)
    rect(0, y + 1, w, 2, edge)
  }
  rect(0, sill + 8, w, 12, night ? '#343059' : '#7dbba4')
  for (let x = 0; x < w; x += 8) rect(x, sill + 8, 1, 12, night ? '#252142' : '#4b887f')
  rect(0, sill + 18, w, 6, frame)
  rect(0, sill + 19, w, 3, face)
}
function floor(night, top, rand) {
  const colors = night
    ? ['#383859', '#403d63', '#3b365c', '#443f68']
    : ['#edab69', '#f5b976', '#efaf73', '#f9be7d']
  rect(0, top, w, h - top, night ? '#292746' : '#bd714c')
  for (let y = top; y < h; y += 16) {
    for (let x = -rand(72); x < w; x += 72) {
      rect(x, y + 1, 71, 15, colors[rand(4)])
      rect(x, y + 1, 71, 1, night ? '#585077' : '#ffda98')
      for (let j = 0; j < 6; j++)
        rect(x + rand(53), y + rand(12) + 2, rand(14) + 3, 1, night ? '#27284b44' : '#b1613f32')
      rect(x + 3, y + 7, 1, 1, night ? '#262647' : '#b2764c')
    }
  }
  rect(0, top, w, 6, '#3618412e')
  for (let n = 0; n < h - top; n++) {
    const fade = 1 - n / (h - top)
    ctx.globalAlpha = fade * 0.22
    const pane = compact ? w * 0.34 : w * 0.25
    for (let x = 0; x <= w + pane; x += pane)
      rect(x - n * 0.36 + 4, top + n, pane - 16, 1, night ? '#ab9aff' : '#fffca3')
  }
  ctx.globalAlpha = 1
}
function tile(sx, sy, sw, sh, x, y, scale, flip = false) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (flip) ctx.scale(-1, 1)
  const width = Math.round(sw * scale)
  ctx.drawImage(sprites, sx, sy, sw, sh, flip ? -width : 0, 0, width, Math.round(sh * scale))
  ctx.restore()
}
function room(night) {
  const rand = randomSequence()
  const sill = Math.round(h * (compact ? 0.395 : 0.345))
  skyline(night, sill, rand)
  windows(night, sill)
  floor(night, sill + 24, rand)
  ctx.save()
  if (night) ctx.filter = 'brightness(0.73) hue-rotate(18deg)'
  for (const x of [0, w - 22]) tile(280, 328, 45, 62, x - 9, -6, compact ? 0.65 : 1)
  if (!compact) {
    for (const x of [w * 0.235, w * 0.765]) tile(280, 328, 45, 62, x - 19, -12, 0.85, true)
    for (const x of [w * 0.044, w * 0.26, w * 0.74, w * 0.92])
      tile(252, 328, 22, 22, x, sill - 17, 1)
    tile(190, 328, 58, 68, w - 42, sill - 30, 0.89)
    tile(190, 328, 58, 68, -12, h - 85, 1.15)
  }
  ctx.restore()
}
const seam = (y) => w * (0.76 - (0.52 * y) / h)
function setup() {
  compact = innerWidth <= innerHeight
  const unit = compact ? Math.max(1.25, innerWidth / 285) : Math.max(1, innerHeight / 410)
  w = office.width = backdrop.width = Math.round(innerWidth / unit)
  h = office.height = backdrop.height = Math.round(innerHeight / unit)
  ctx = backdrop.getContext('2d')
  ctx.imageSmoothingEnabled = false
  room(false)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(seam(0), 0)
  ctx.lineTo(w, 0)
  ctx.lineTo(w, h)
  ctx.lineTo(seam(h), h)
  ctx.closePath()
  ctx.clip()
  room(true)
  ctx.restore()
  for (let y = 0; y < h; y++) {
    rect(seam(y) - 2, y, 4, 1, '#30203d')
    rect(seam(y) - 1, y, 2, 1, '#fff1c7')
  }
  const scale = Math.min((w * (compact ? 0.435 : 0.215)) / 110, (h * 0.228) / 82)
  desks = compact
    ? [
        [0, 0.24, 0.666],
        [2, 0.755, 0.793],
      ]
    : [
        [0, 0.114, 0.595],
        [1, 0.292, 0.745],
        [2, 0.693, 0.777],
        [3, 0.88, 0.652],
      ]
  desks = desks.map(([n, x, y]) => ({ n, x: x * w - 55 * scale, y: y * h - 82 * scale, scale }))
  cats = [
    { kind: 0, offset: 0.04, speed: 22 },
    { kind: 1, offset: 0.38, speed: 25 },
  ]
  lastFrame = -1
  draw(0)
}
function actor({ n, x, y, scale }, frame) {
  const right = n >= 2
  const bottom = y + scale * 78
  const middle = x + scale * 55
  const tint = right ? (n === 2 ? '#61ebed32' : '#ffbf6033') : '#ffefa82d'
  const g = ctx.createRadialGradient(middle, bottom, 3, middle, bottom, 58 * scale)
  g.addColorStop(0, tint)
  g.addColorStop(1, '#fff00000')
  rect(x - 4, bottom - 60 * scale, 120 * scale, 120 * scale, g)
  rect(x + 9 * scale, bottom - 1, 90 * scale, 4 * scale, '#31193338')
  tile((frame % 12) * 110, n * 82, 110, 82, x, y, scale, right)
}
function cat({ kind, offset, speed }, time) {
  const scale = Math.min(w / 310, h * 0.0025, 1.1)
  const t = (time / 1000 / speed + offset) % 1
  const progress = t < 0.5 ? t * 2 : 2 - 2 * t
  const x = w * (0.8 - 0.62 * progress) - scale * 23
  const y = h * (kind === 0 ? 0.965 : 0.87) - scale * 34
  const step = Math.floor(time / 135) % 4
  ctx.save()
  if (x + 23 * scale > seam(y)) ctx.filter = 'brightness(.88)'
  rect(x + 9 * scale, y + 29 * scale, 33 * scale, 4 * scale, '#331d4140')
  tile(step * 46, 328 + kind * 34, 46, 34, x, y, scale, t < 0.5)
  ctx.restore()
}
function draw(time) {
  ctx = display
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(backdrop, 0, 0)
  for (const desk of desks) actor(desk, Math.floor(time / 225) + desk.n * 2)
  for (const pet of cats) cat(pet, time)
}
let animation
function animate(time) {
  if (reduced.matches) return
  if (time - lastFrame >= 50) {
    draw(time)
    lastFrame = time
  }
  animation = requestAnimationFrame(animate)
}
sprites.onload = () => {
  wordmark()
  setup()
  document.documentElement.dataset.ready = 'true'
  addEventListener('resize', setup)
  function motion() {
    cancelAnimationFrame(animation)
    if (reduced.matches) draw(0)
    else animation = requestAnimationFrame(animate)
  }
  reduced.addEventListener('change', motion)
  motion()
}
sprites.src = 'sprites.png'
