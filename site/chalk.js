// the chalk everything is drawn with. the 404 draws itself in the browser, the server draws the rest, see draw/
let seed = 11
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rr = (a, b) => a + rnd() * (b - a)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = t => t * t * (3 - 2 * t)
const pick = a => a[rnd() * a.length | 0]
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const blend = (a, b, t) => {
	const q = rgb(b)
	return '#' + rgb(a).map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, '0')).join('')
}

const grid = Float32Array.from({ length: 65536 }, rnd)
const hash = (a, b) => grid[(a * 7919 + b * 104729) & 65535]
function noise(x, y) {
	const ix = Math.floor(x), iy = Math.floor(y), u = ease(x - ix), v = ease(y - iy)
	const at = (a, b) => grid[((b & 255) << 8) + (a & 255)]
	return mix(mix(at(ix, iy), at(ix + 1, iy), u), mix(at(ix, iy + 1), at(ix + 1, iy + 1), u), v)
}
function fbm(x, y, n = 4) {
	let s = 0, a = .5, t = 0
	for (let i = 0; i < n; i++) {
		s += a * noise(x, y); t += a
		x = x * 2.03 + 17; y = y * 2.03 + 5; a *= .5
	}
	return s / t
}

// paper grain. ranked, so a cover of .3 fills 30% of the pixels
const T = 256, tooth = new Float32Array(T * T)
const pit = (x, y, cx, cy, f) => {
	const nx = T / cx, ny = T / cy, ix = x / cx | 0, iy = y / cy | 0, u = ease(x / cx - ix), v = ease(y / cy - iy)
	const at = (a, b) => grid[((b % ny) * nx + a % nx + f) & 65535]
	return mix(mix(at(ix, iy), at(ix + 1, iy), u), mix(at(ix, iy + 1), at(ix + 1, iy + 1), u), v)
}
const rank = t => (Uint32Array.from(t.keys()).sort((a, b) => t[a] - t[b]).forEach((p, i) => t[p] = i / T / T), t)
for (let i = 0; i < tooth.length; i++) {
	const x = i % T, y = i / T | 0
	tooth[i] = pit(x, y, 2, 2, 0) * .55 + pit(x, y, 4, 4, 999) * .16 + rnd() * .3 + pit(x, y, 32, 32, 77) * .14
}
rank(tooth)

// coarse pits for the sky, long fibres for the sea, the fine one is for everything else
const papers = [null,
	(x, y) => pit(x, y, 4, 4, 5) * .42 + pit(x, y, 2, 2, 802) * .3 + pit(x, y, 8, 8, 301) * .1 + pit(x, y, 32, 16, 77) * .22,
	(x, y) => pit(x, y, 16, 2, 11) * .5 + pit(x, y, 32, 4, 411) * .3 + pit(x, y, 4, 2, 902) * .2
]
const teeth = [tooth]
const paper = kind => teeth[kind] ||= rank(Float32Array.from({ length: T * T }, (_, i) => papers[kind](i % T, i / T | 0)))

let tiles = {}
const grain = [[], [], []]
function chalk(colour, cover, kind = 0) {
	cover = Math.round(clamp(cover) * 12)
	const [R, G, B] = rgb(colour).map(v => Math.round(v / 6) * 6) // near enough, and far fewer tiles
	const k = R + ',' + G + ',' + B + ',' + cover + ',' + kind
	if (tiles[k]) return tiles[k]
	if (!grain[kind][cover]) {
		const m = grain[kind][cover] = layer(T, T), im = m.createImageData(T, T), t = paper(kind)
		for (let i = 0; i < T * T; i++) im.data[i * 4 + 3] = 255 * clamp((cover / 12 - t[i]) * (kind ? 5 : 4) + .5 * (cover > 0))
		m.putImageData(im, 0, 0)
	}
	const c = layer(T, T)
	c.drawImage(grain[kind][cover].canvas, 0, 0)
	c.globalCompositeOperation = 'source-in'
	c.fillStyle = `rgb(${R},${G},${B})`
	c.fillRect(0, 0, T, T)
	tiles[k] = c.createPattern(c.canvas, 'repeat')
	c.canvas.width = 0 // the pattern has its own copy, and there are a thousand of these
	return tiles[k]
}

function layer(w, h) {
	const c = new OffscreenCanvas(Math.ceil(w), Math.ceil(h)).getContext('2d')
	c.lineCap = c.lineJoin = 'round'
	return c
}

// one end fatter than the other, and a bit of a bow
function lens(c, x, y, len, w, style, tilt, l, r, sag) {
	const a = len / 2 + w / 2, h = w * .68, at = (k, up) => [x + k * a, y - k * a * tilt + up * h + sag * (1 - k * k)]
	c.fillStyle = style
	c.beginPath()
	c.moveTo(...at(-1, 0))
	c.bezierCurveTo(...at(-l, -1), ...at(r, -1), ...at(1, 0))
	c.bezierCurveTo(...at(r, 1), ...at(-l, 1), ...at(-1, 0))
	c.fill()
}

// one chalk mark. leant on somewhere along it, with its own length, weight and angle
function mark(c, id, x, y, len, w, colour, cover, tilt) {
	const h = n => hash(id, n), bow = (h(1) - .5) * w * 1.6, l = .4 + .55 * h(2), r = .4 + .55 * h(3)
	tilt += (noise(x / 700 / U, y / 170 / U + 40) - .5) * .16 + (h(4) - .5) * .07 + (h(5) < .06 ? (h(6) - .5) * .4 : 0)
	len *= .5 + 1.05 * h(7)
	w *= .75 + .65 * h(8)
	cover = clamp(cover + (noise(x / 240 / U, y / 110 / U + 90) - .5) * .34, .12)
	lens(c, x, y, len, w, chalk(colour, cover * .85, 1), tilt, l, r, bow)
	if (h(9) > .3) lens(c, x + (h(10) - .5) * len * .4, y, len * (.3 + .4 * h(11)), w * .8, chalk(colour, Math.min(1, cover * 1.5), 1), tilt, l, r, bow * .5)
	if (h(12) < .025) { // rubbed with a finger
		c.globalAlpha = .16
		lens(c, x, y, len * .9, w * 2.6, colour, tilt, .7, .7, bow)
		c.globalAlpha = 1
	}
}

// a longer, flatter mark for the water, with calm places in between
function swell(c, id, x, y, len, w, colour, cover) {
	if (noise(x / 420 / U, y / 30 / U + 12) < .4) return
	const h = n => hash(id, n)
	lens(c, x, y, len * (.45 + 1.5 * h(1) ** 2), w * (.55 + .9 * h(2)), chalk(colour, cover * 1.25, 2), (h(3) - .5) * .035, .5 + .4 * h(4), .5 + .4 * h(5), (h(6) - .5) * w)
}

let W, H, U, tall, sea, sky, lit, loose, pool, glow, mask

function size(w, h) {
	seed = 11
	W = w
	H = h
	U = Math.min(H / 900, W / 620)
	tall = H > W
}

// stripes from the top to the horizon that run into each other, only the trans sky has them
function stripe(d) {
	const s = look.stripes, p = clamp(d) * (s.length - 1), i = Math.min(p | 0, s.length - 2)
	return blend(s[i], s[i + 1], Math.round((p - i) * 4) / 4)
}
const glowing = (tone, d) => !look.stripes ? look.lit[tone] : tone == 4 ? blend(stripe(d), '#ffffff', .25) : blend(look.sky[0], stripe(d), [.5, .7, .85, 1][tone])

// every stroke twice, once dark and once as if something bright is next to it. from is how far along the shore we are
function clouds(words, { to = sea, n = W * H / 520, from = 0 } = {}) {
	const c = sky = layer(W, to), f = c.createLinearGradient(0, 0, 0, sea)
	look.sky.forEach((c, i) => f.addColorStop([0, .6, 1][i], c))
	c.fillStyle = f
	c.fillRect(0, 0, W, to)
	lit = layer(W, to)
	glow = layer(W, to)
	loose = []

	const quiet = (x, y) => { // thinner chalk behind the words
		const dx = Math.max(words.left - x, x - words.right, 0), dy = Math.max(words.top - y, y - words.bottom, 0)
		return mix(.1, 1, ease(clamp(Math.hypot(dx, dy * 2) / (190 * U))))
	}
	// it's night on the side with the words, and on phones at the top
	const dark = look.sky[0]
	const night = (x, y) => 1 - ease(clamp(tall ? (y / sea - .35) / .3 : (x / W - .3) / .4))
	const dim = (colour, x, y) => blend(colour, dark, Math.round(night(x, y) * 5) / 5 * .62)
	const dusk = tall ? c.createLinearGradient(0, sea * .35, 0, sea * .65) : c.createLinearGradient(W * .3, 0, W * .7, 0)
	dusk.addColorStop(0, dark + 'a0'); dusk.addColorStop(1, dark + '00')
	c.fillStyle = dusk
	c.fillRect(0, 0, W, to)

	for (let i = 0; i < (n | 0); i++) {
		const x = rr(-60, W + 60), y = rr(-10, to - 4), d = Math.min(1, y / sea), q = quiet(x, y)
		const c = fbm((x + from) / 700 + 3, (y + (x + from) * .05) / 95 + 8, 3) - .5
		const w = rr(3, 9) * (1.15 - d * .5), len = rr(50, 260) * (1.1 - d * .3)
		// the stripes wander up and down, and every stroke strays a bit
		const s = d + (fbm((x + from) / 600 + 9, y / 170 + 4, 2) - .5) * .7 + (hash(i, 77) - .5) * .2
		const striped = k => blend(dark, stripe(s), .12 + k * .42)
		if (c < 0) {
			if (rnd() < .2) mark(sky, i, x, y, len, w, dim(look.stripes ? striped(0) : blend(...look.thin, d * d), x, y), .3 * q, .05)
			if (rnd() < .35) mark(lit, i, x, y, len, w, glowing(0, s), .3 * q, .05)
			continue
		}
		const k = clamp(c * 5.5 + rr(-.15, .15))
		const shade = (k, d) => look.stripes ? striped(k) : blend(blend(look.thick[0], look.thick[1], k), look.thick[2], d ** 3 * .75)
		const tone = k > .7 ? 4 : k > .35 ? 3 : 2
		if (k > .4 && i % 3 == 0) { // some stay loose, so they can move
			const patch = 'c' + Math.floor(x / 150 / U) + ',' + Math.floor(y / 45 / U)
			loose.push({ id: i, patch, x, y, len, w, q, dark: dim(shade(Math.round(k * 4) / 4, Math.round(d * 5) / 5), x, y), tone, s })
			continue
		}
		mark(sky, i, x, y, len, w, dim(shade(k, d), x, y), (.3 + k * .5) * q, .05)
		if (k > .3) { // a glow underneath, so the gaps aren't black
			lit.globalCompositeOperation = 'destination-over'
			mark(lit, i, x, y, len, w * 1.7, glowing(1, s), .8 * q, .05)
			lit.globalCompositeOperation = 'source-over'
		}
		mark(lit, i, x, y, len, w, glowing(tone, s), (.35 + k * .5) * q, .05)
	}
	mask = layer(W >> 3, H >> 3)
}

function water(sheen) {
	const c = pool = layer(W, H)
	c.fillStyle = look.sea
	c.fillRect(0, sea, W, H)
	for (let i = 0; i < W * (H - sea) / 300; i++) {
		const d = rnd() ** 1.4, y = sea + 2 + d * (H - sea)
		swell(c, i, rr(0, W), y, rr(20, 120) * (.5 + d), 1 + d * 4, pick(look.ripple), rr(.2, .5) * (1 - d * .4))
	}
	if (sheen) for (let i = 0; i < W * 1.4; i++) {
		const d = rnd() ** 3.2
		swell(c, i + 9e4, rr(0, W), sea + 2 + d * (H - sea), rr(30, 160) * (.6 + d), 1 + d * 4, pick(look.sheen), rr(.25, .6) * (1 - d) ** 2)
	}
	// darker and quieter towards you
	const deep = c.createLinearGradient(0, mix(sea, H, .25), 0, H)
	deep.addColorStop(0, 'rgba(9,7,11,0)'); deep.addColorStop(1, 'rgba(9,7,11,.9)')
	c.fillStyle = deep
	c.fillRect(0, sea, W, H)
	c.fillStyle = '#0d0a0f'
	for (let x = 0; x < W; x += 3) {
		const h = .6 + fbm(x / 60, 4) * 4
		c.fillRect(x, sea - h, 4, h + 2)
	}
	for (let i = 0; i < W / 26; i++) {
		const x = rr(0, W)
		if (fbm(x / 160, 40) < .5) continue
		c.fillStyle = pick(look.glint)
		c.fillRect(x, sea - rr(2, 4), 1.6, 1.6)
	}
}

// where the light is. everything in 1/8 size
function shine(x, y, rx, ry, a) {
	const m = mask, q = m.createRadialGradient(0, 0, 0, 0, 0, 1)
	q.addColorStop(0, `rgba(255,255,255,${a})`)
	q.addColorStop(.45, `rgba(255,255,255,${a * .55})`)
	q.addColorStop(1, 'rgba(255,255,255,0)')
	m.save()
	m.globalCompositeOperation = 'lighter'
	m.translate(x / 8, y / 8)
	m.scale(rx / 8, ry / 8)
	m.fillStyle = q
	m.fillRect(-1, -1, 2, 2)
	m.restore()
}

function drawSky(g) {
	g.drawImage(sky.canvas, 0, 0)
	const moving = (c, colour, cover) => {
		for (const s of loose) {
			c.setTransform(1, 0, 0, 1, Math.round(shift(s.patch) * (.7 + .6 * hash(s.id, 9))), 0)
			mark(c, s.id, s.x, s.y + vary(s.patch, s.id) * U, s.len * (1 + vary(s.patch, s.id + 1) * .1), s.w, colour(s), cover(s), .05)
		}
		c.resetTransform()
	}
	moving(g, s => s.dark, s => .65 * s.q)
	glow.globalCompositeOperation = 'copy'
	glow.drawImage(lit.canvas, 0, 0)
	glow.globalCompositeOperation = 'source-over'
	moving(glow, c => glowing(c.tone, c.s), s => .7 * s.q)
	glow.globalCompositeOperation = 'destination-in'
	glow.drawImage(mask.canvas, 0, 0, W, H)
	g.drawImage(glow.canvas, 0, 0)
	if (pool) g.drawImage(pool.canvas, 0, sea - 6, W, H - sea + 6, 0, sea - 6, W, H - sea + 6)
}

// where each patch is, and where it's on its way to
const spots = {}
const shift = p => spots[p] ? mix(spots[p].from, spots[p].to, ease(spots[p].k)) * U : 0
const vary = (p, id) => spots[p] ? mix(hash(id, spots[p].n - 1), hash(id, spots[p].n), ease(spots[p].k)) - .5 : hash(id, 0) - .5

// the clouds that may move. nobody sees the dark ones
function lively() {
	const w = mask.canvas.width, lights = mask.getImageData(0, 0, w, mask.canvas.height).data
	return loose.filter(s => s.x > 0 && s.x < W && lights[((s.y / 8 | 0) * w + (s.x / 8 | 0)) * 4 + 3] > 50)
}
