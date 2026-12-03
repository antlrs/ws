const wing = require('./wing')

// where it took off and a point it flies through
const views = {
	home: { wide: [.83, .36, .1], phone: [.95, .1, .14] },
	travel: { wide: [.66, .86, .12], phone: [.95, .25, .14] } // from a plane
}

let plane, up, dashes, sparks

function paint(page) {
	if (page == 'travel') plane = wing()
	const [pad, x, y] = views[page][tall ? 'phone' : 'wide']
	const room = !tall && W < H * 2 && x > pad ? .07 : 0 // laptops are narrower, the curve shouldn't be
	flight(W * (pad - room), W * (x - pad + room * .7), H * y)
}

function flight(pad, dx, ty) {
	const h = sea - ty
	const P = [[pad, sea - 3], [pad + dx * .06, sea - h * .6], [pad + dx * .42, ty - h * .03], [pad + dx, ty]]
	const at = t => {
		const u = 1 - t
		return [0, 1].map(i => u ** 3 * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t ** 3 * P[3][i])
	}
	up = Array.from({ length: 111 }, (_, i) => at(i / 88))

	// how far the light from the trail reaches
	mask.globalCompositeOperation = 'lighter'
	const r0 = Math.min(H * .3, W * .36) / 8
	for (let i = 0; i < 111; i += 4) {
		const k = i / 111, [x, y] = up[i], r = r0 - H * .1 / 8 * k
		const q = mask.createRadialGradient(x / 8, y / 8, 0, x / 8, y / 8, r)
		q.addColorStop(0, `rgba(255,255,255,${look.glow * (1 - k * .55)})`)
		q.addColorStop(1, 'rgba(255,255,255,0)')
		mask.fillStyle = q
		mask.fillRect(x / 8 - r, y / 8 - r, r * 2, r * 2)
	}

	dashes = Array.from({ length: 320 }, (_, id) => {
		const d = rnd() ** 1.15, off = rr(-1, 1), i = d * 1.05 * 57 * 1.5 | 0
		const warm = d + rr(-.18, .18)
		return { id, d, off, row: d * 14 | 0, c: look.mirror[warm < .45 ? 0 : warm < .75 ? 1 : 2], len: rr(.4, 1.2), x: mix(pad, up[Math.min(i, 110)][0], .08 * Math.min(1, W / 4 / Math.abs(dx))) + off * (3 + d * H * .03) }
	}).filter(({ id, row }) => hash(row, 5) >= .28 || id % 3 == 0)
	sparks = Array.from({ length: 12 }, () => {
		const i = rr(2, 62) | 0
		return { x: up[i][0] + pick([-1, 1]) * rr(10, 48) * U, y: up[i][1] + rr(0, 40) * U, c: pick(look.dust) }
	})
}

// layers of broken chalk, apricot at the edges to white in the middle, so the dark shows through
const chalks = [[4.4, .15], [2.3, .26], [1.35, .34], [1.1, .42], [.95, .5], [.7, .6]].map((c, i) => [...c, look.trail[i]])
function trail(g) {
	for (let i = 1; i < up.length; i++) {
		const gap = clamp(.25 + Math.abs(i - 58) / 4) // it dims for a moment between stages
		const k = i / up.length, w = (i < 58 ? H / 128 : H / 180) * (1 - k) ** .8 * (.4 + gap * .6) + 1
		const s = hash((i / 5 | 0) + 600, 99) * T | 0, [a, b] = [up[i - 1], up[i]]
		chalks.forEach(([m, cover, c], n) => {
			const u = (s + n * 61) % T // every layer has its own grain
			g.save()
			g.translate(u, u)
			g.strokeStyle = chalk(blend(c, look.fade, Math.round(clamp(k * 1.5 - .6) * 5) / 5 * .8), cover * gap * (1 - k * .3) * (k > .85 ? (1 - k) / .15 : 1))
			g.lineWidth = w * m
			g.beginPath(); g.moveTo(a[0] - u, a[1] - u); g.lineTo(b[0] - u, b[1] - u); g.stroke()
			g.restore()
		})
	}
}

function reflection(g) {
	for (const { id, d, off, row, c, len, x } of dashes) {
		const y = sea + 3 + d * (H - sea), l = len * (6 + d * 26) * (.7 + .6 * hash(id, 3)) * (.75 + .5 * hash(id, 0))
		const u = x + (hash(row, 7) - .5) * 20 * (.2 + d) * U, by = (hash(id, 14) - .5) * l * .12
		g.strokeStyle = chalk(c, (1 - d * .7) * (1 - Math.abs(off) * .45), 2)
		g.lineWidth = (1 + d * 3) * (.5 + 1.1 * hash(id, 15))
		g.beginPath(); g.moveTo(u - l, y + by); g.lineTo(u + l, y - by); g.stroke()
	}
}

function draw(g, without) {
	drawSky(g)
	if (without != 'reflection') reflection(g)
	if (without != 'trail') trail(g)
	if (plane) {
		g.drawImage(plane.pic, 0, 0)
		g.fillStyle = '#e8b98c'
		g.beginPath(); g.arc(...plane.lamp, 2 * U, 0, 7); g.fill()
	}
	for (const { x, y, c } of sparks) {
		g.fillStyle = c
		g.fillRect(x, y, 1.6 * U, 1.6 * U)
	}
}

// how many times white they get on an hdr screen, by how bright they are
const steps = [[0, 1], [.5, 1], [.58, 1.1], [.62, 1.5], [.78, 2.5], [.9, 3.6], [.97, 4.5]]
const lights = {
	trail: y => {
		let i = 0
		while (i < steps.length - 2 && y > steps[i + 1][0]) i++
		const [a, b] = [steps[i], steps[i + 1]]
		return mix(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0])))
	},
	reflection: (y, row) => 1 + 1.4 * clamp((y - .35) / .5) * clamp(1 - (row - sea) / (H - sea))
}

// what move.js can move
function parts() {
	const box = (...b) => b.map(Math.round), xs = dashes.map(d => d.x), left = Math.min(...xs) - 20 * U, high = (H - sea) / 14
	const way = up.filter((_, i) => i % 5 == 2), out = {
		water: Array.from({ length: 11 }, (_, i) => box(left, sea + high * i, Math.max(...xs) - left + 40 * U, high * 2)),
		trail: way.slice(2).map((p, i) => {
			const [x, y] = [0, 1].map(k => way.slice(i, i + 3).map(p => p[k]))
			return box(Math.min(...x) - 14 * U, Math.min(...y) - 8 * U, Math.max(...x) - Math.min(...x) + 28 * U, Math.max(...y) - Math.min(...y) + 16 * U)
		})
	}
	if (plane) {
		const [x, y] = plane.lamp
		out.wing = [box(x, y - 230 * U, plane.pic.width - x, 230 * U)]
		out.lamp = [box(x - 3 * U, y - 3 * U, 6 * U, 6 * U)]
	}
	return out
}

module.exports = { paint, draw, lights, parts }
