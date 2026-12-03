// traced from a photo of a real doe
const face = [[352, 1100], [350, 900], [346, 760], [338, 640], [326, 545], [304, 492], [300, 440], [336, 384], [388, 353], [430, 344], [500, 341], [560, 345], [594, 353], [644, 385], [684, 440], [668, 492], [648, 548], [648, 640], [646, 760], [650, 880], [668, 1000], [690, 1100]]
const ears = [
	[[430, 420], [388, 356], [352, 312], [326, 252], [285, 205], [232, 167], [186, 150], [152, 164], [141, 212], [136, 282], [156, 342], [186, 396], [228, 432], [290, 455], [360, 480]],
	[[550, 420], [592, 356], [624, 322], [640, 272], [690, 211], [744, 169], [800, 151], [834, 164], [846, 222], [846, 292], [820, 360], [774, 414], [738, 432], [690, 452], [620, 480]]
]

const cv = document.querySelector('canvas'), g = cv.getContext('2d')
let dx, dy, k, field, stems, poses, awake

function ridge(x) {
	return sea + (Math.sin(x / W * 4.2 + 1) * 9 + fbm(x / 260 / U, 3) * 14 - 8) * U
}

const bright = (x, y) => Math.exp(-(((x - dx - 40 * U) / (tall ? W * .55 : H * .55)) ** 2)) * clamp(1 - (y - sea) / (H * .17))

function smooth(pts) {
	const p = new Path2D()
	p.moveTo(...pts[0])
	for (let i = 0; i < pts.length - 1; i++) {
		const q = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]
		p.bezierCurveTo(b[0] + (c[0] - q[0]) / 6, b[1] + (c[1] - q[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c)
	}
	p.closePath()
	return p
}

// a shape whose edge sits on the grain, with light along its right and top
function cut(parts, colour, inside) {
	const s = 1000 * k, at = ([x, y]) => [x * k, y * k], c = layer(s, s), [R, G, B] = rgb(colour)
	c.filter = `blur(${.8 * U}px)`
	parts.forEach(p => c.fill(smooth(p.map(at))))
	c.filter = 'none'
	const im = c.getImageData(0, 0, s, s), d = im.data, w = c.canvas.width
	for (let i = 0; i < d.length; i += 4) {
		const a = d[i + 3] / 255, q = i / 4
		if (!a) continue
		d[i] = R; d[i + 1] = G; d[i + 2] = B
		if (a < .99) d[i + 3] = 255 * clamp((a - .5 + (tooth[(q / w | 0) % T * T + q % w % T] - .5) * .6) * 2.6 + .5)
	}
	c.putImageData(im, 0, 0)
	const body = layer(s, s)
	body.drawImage(c.canvas, 0, 0)
	c.globalCompositeOperation = 'source-atop'
	inside(c, at)
	const rim = (colour, cover, dx, dy) => {
		const r = layer(s, s)
		r.drawImage(body.canvas, 0, 0)
		r.globalCompositeOperation = 'destination-out'
		r.drawImage(body.canvas, dx * U, dy * U)
		r.globalCompositeOperation = 'source-in'
		r.fillStyle = chalk(colour, cover)
		r.fillRect(0, 0, s, s)
		c.drawImage(r.canvas, 0, 0)
	}
	rim(look.lit[2], .6, 2, 1.8)
	rim(look.lit[2], .7, -2.6, 2)
	rim(look.lit[3], .8, -1.3, 1.8)
	rim(look.lit[4], .9, -1, .8)
	return c.canvas
}

// her ears turn, so she's drawn once for every way they can be
function doe(...turn) {
	const key = turn.join()
	if (poses[key]) return poses[key]
	const ink = '#100c14', fur = blend(ink, look.lit[0], .42), warm = blend(ink, look.lit[2], .5)
	const turned = (p, i) => {
		const [rx, ry] = i ? [640, 420] : [352, 420], s = Math.sin(turn[i]), c = Math.cos(turn[i]), [x, y] = [p[0] - rx, p[1] - ry]
		return [rx + x * c - y * s, ry + x * s + y * c]
	}
	return poses[key] = cut([face, ...ears.map((e, i) => e.map(p => turned(p, i)))], ink, (c, at) => {
		const line = (pts, w, colour, cover) => {
			c.strokeStyle = chalk(colour, cover)
			c.lineWidth = w * k
			c.beginPath(); c.moveTo(...at(pts[0])); c.quadraticCurveTo(...at(pts[1]), ...at(pts[2])); c.stroke()
		}
		for (let i = 0; i < 2; i++) for (let n = 0; n < 30; n++) { // the sun comes through them a little
			const u = n / 30, v = hash(n, 47 + i), x = v => i ? 992 - v : v
			const a = [x(mix(176, 318, u)), mix(350, 262, u) - Math.sin(u * 3) * 62 + v * 30], b = [x(mix(300, 352, u)), mix(416, 350, u)]
			line([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12], b].map(p => turned(p, i)), 5 + v * 9, v > 1.15 - u * .5 ? warm : fur, .25 + v * .45)
		}
		for (let n = 0; n < 110; n++) {
			const side = n % 2 ? 1 : -1, y = mix(345, 640, hash(n, 3)), x = 496 + side * mix(0, 150, hash(n, 4)), l = mix(30, 70, hash(n, 5))
			line([[x, y], [x - side * 2, y + l / 2], [x - side * l * .2, y + l]], 8, fur, .15 + hash(n, 7) * .3)
		}
		for (const x of [368, 620]) {
			c.fillStyle = '#060508'
			c.beginPath(); c.ellipse(...at([x, 504]), 36 * k, 29 * k, x > 500 ? -.25 : .25, 0, 7); c.fill()
			c.fillStyle = look.lit[4]
			c.beginPath(); c.arc(...at([x + 9, 494]), 7 * k, 0, 7); c.fill()
		}
	})
}

function blade(c, x, y, h, lean, w, colour, cover) {
	const mx = x + lean * .25, my = y - h * .6
	c.fillStyle = chalk(colour, cover)
	c.beginPath()
	c.moveTo(x - w, y)
	c.quadraticCurveTo(mx - w * .8, my, x + lean, y - h)
	c.quadraticCurveTo(mx + w * .8, my, x + w, y)
	c.fill()
}

function stem(c, s, sway) {
	const lean = s.lean + sway, at = t => [s.x + lean * t * t, s.y - s.h * t]
	c.strokeStyle = chalk(s.colour, s.cover)
	c.lineWidth = s.w
	c.beginPath(); c.moveTo(s.x, s.y); c.quadraticCurveTo(s.x, s.y - s.h * .5, ...at(1)); c.stroke()
	c.strokeStyle = chalk(s.seed, s.cover)
	for (let i = 0; i < s.n; i++) { // seeds, pointing up and out
		const t = 1.02 - i / s.n * s.ear, [x, y] = at(t), side = i % 2 ? 1 : -1, l = (2 + 2.2 * Math.sin((i + 1) / s.n * 3)) * s.w
		c.lineWidth = s.w * 1.5
		c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * l * .42 + lean * .03, y - l); c.stroke()
	}
}

function paint() {
	sea = H * (tall ? .56 : .72) | 0
	document.documentElement.style.setProperty('--sea', sea / H * cv.clientHeight + 'px') // on phones the words sit at the horizon
	dx = W * (tall ? .56 : W > H * 2 ? .7 : .72)
	k = .28 * U
	dy = ridge(dx) - 625 * k
	const r = document.querySelector('main').getBoundingClientRect(), z = W / innerWidth
	clouds({ left: r.left * z, top: r.top * z, right: r.right * z, bottom: r.bottom * z }, { to: sea + 30 * U | 0, n: W * sea / .79 / 520 })
	// the last of the sun, low down behind her
	for (let i = 0; i < 90; i++) {
		const a = rr(-1, 1), y = sea - 4 * U - rnd() ** 1.5 * 120 * U, x = dx + 60 * U + a * Math.abs(a) ** .3 * H * .62
		mark(lit, i + 5e4, x, y, rr(60, 260) * U, rr(3, 7) * U, look.lit[pick(Math.abs(a) < .5 ? [2, 3, 4, 4] : [1, 2, 3])], rr(.3, .7), .05)
	}
	shine(dx + 40 * U, sea - 20 * U, H * (tall ? .3 : .66), H * (tall ? .17 : .27), 1)
	shine(dx, sea, H * (tall ? .5 : 1.2), H * .11, .5)

	const ink = blend(look.sky[0], '#07060a', .55), L = look.lit
	field = layer(W, H)
	field.fillStyle = ink
	field.beginPath()
	field.moveTo(0, H)
	for (let x = 0; x <= W + 8; x += 8) field.lineTo(x, ridge(x) + 8 * U)
	field.lineTo(W, H)
	field.fill()

	const rows = Array.from({ length: W / U * 4.4 | 0 }, () => [rnd() ** 1.7, rr(-20, W + 20)]).sort((a, b) => a[0] - b[0])
	for (const [d, x] of rows) {
		const y = ridge(x) + (16 + d * 290) * U, tuft = fbm(x / 60 / U + d * 9, d * 14 + 3, 2)
		const t = bright(x, y - 26 * U) * (rnd() < .42 ? rr(.5, 1.2) : rr(.05, .4)) * clamp((tuft - .28) * 3)
		const colour = t > .72 ? L[3] : t > .5 ? L[2] : t > .28 ? L[1] : t > .1 ? blend(ink, L[0], .7) : blend(ink, look.thick[1], rr(0, .5) * (1 - d))
		blade(field, x, y, (rr(14, 34) + d * 90 + tuft * 22) * U, rr(-14, 22) * (.5 + d) * U, rr(.8, 1.8) * (1 + d) * U, colour, rr(.55, 1))
	}
	const deep = field.createLinearGradient(0, sea + H * .03, 0, sea + H * (tall ? .16 : .3))
	deep.addColorStop(0, ink + '00'); deep.addColorStop(1, ink)
	field.globalCompositeOperation = 'source-atop'
	field.fillStyle = deep
	field.fillRect(0, sea, W, H)

	stems = Array.from({ length: W / U / 7 | 0 }, () => {
		const x = rr(0, W), y = ridge(x) + rr(14, 40) * U, t = bright(x, sea) * rr(.4, 1.1), far = blend(ink, look.thick[1], .6)
		return {
			x, y, h: rr(38, 92) * U, lean: rr(-8, 24) * U, w: rr(.9, 1.5) * U, cover: rr(.75, 1), patch: 'g' + (x / W * 18 | 0), n: 8 + rnd() * 8 | 0, ear: rr(.22, .4),
			colour: blend(far, L[1], Math.round(clamp(t * 2) * 4) / 4), seed: t > .7 ? L[4] : t > .45 ? L[3] : blend(far, L[2], Math.round(clamp(t * 2.6) * 6) / 6)
		}
	}).filter(s => fbm(s.x / 120 / U, 60, 2) > .42 && Math.abs(s.x - dx) > 46 * U) // not in her eyes
	poses = {}
}

function draw() {
	drawSky(g)
	g.drawImage(doe(...[0, 1].map(i => Math.round(shift('ear' + i) / U * 1.5) * .04)), dx - 496 * k, dy)
	g.drawImage(field.canvas, 0, 0)
	for (const s of stems) stem(g, s, shift(s.patch) * 1.6)
}

function start() {
	// small screens get drawn bigger than they are, so the chalk stays fine
	const dpr = innerHeight > innerWidth ? 2 : clamp(1440 / innerHeight, Math.min(devicePixelRatio, 2), 2)
	cv.width = innerWidth * dpr
	cv.height = innerHeight * dpr
	g.lineCap = g.lineJoin = 'round'
	size(cv.width, cv.height)
	paint()
	awake = lively()
	tiles = {}
	draw()
}
start()

let width = innerWidth
addEventListener('resize', () => {
	if (innerWidth == width && innerWidth < 600) return // phones resize when the address bar hides
	width = innerWidth
	start()
})

function move(patches, by, most = 4.4) {
	for (const p of patches) {
		const s = spots[p] ||= { from: 0, to: 0, n: 0, k: 1 }
		s.from = shift(p) / U
		s.to = s.from + (Math.abs(s.from + by) > most ? -by : by)
		s.n++; s.k = 0
	}
}
const any = n => Math.random() * n | 0
const nudge = () => mix(1.3, 2.2, Math.random()) * (any(2) ? 1 : -1)

function stir() {
	const r = Math.random()
	if (r < .45) awake.length && move([awake[any(awake.length)].patch], nudge())
	else if (r < .88) {
		const j = any(18)
		move(['g' + j, 'g' + (j + 1)], nudge())
	} else move(['ear' + any(2)], nudge() * 1.6)
	setTimeout(stir, 340 + any(1020))
}

// draws again when something has moved
function step() {
	if (document.hidden) return
	const going = Object.values(spots).filter(s => s.k < 1)
	going.forEach(s => s.k = Math.min(1, s.k + .2))
	if (going.length) draw()
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
	stir()
	setInterval(step, 110)
}
