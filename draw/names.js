const redraw = require('./photo')

// what the projects are named after, in the sky of the projects page
const pictures = {
	// by christian carl peters, in copenhagen. photo by dornum72 (CC BY-SA 3.0)
	// https://commons.wikimedia.org/wiki/File:Kopenhagen_Mai_2009_PD_294.JPG
	poseidon: {
		file: 'poseidon.png', light: [.72, .45, .6, .75],
		x: 336, y: 896, across: .735, zoom: .63, small: .5, cut: true, water: true, bright: 3,
		tone: r => (r / 255) ** .9 * 1.05
	},
	phoenix: { light: [.73, .4, .5, .55] }
}

async function draw(g, name, words) {
	const p = pictures[name], [x, y, r, a] = p.light
	mask.clearRect(0, 0, W, H)
	shine(W * (tall ? .6 : x), H * (tall ? .7 * y : y), H * r, H * r, a)
	drawSky(g)
	g.drawImage(p.file ? await redraw(p, words) : constellation(), 0, 0)
}

// phoenix, the real one. where its stars are (right ascension and declination in degrees), and how faint
const stars = {
	alpha: [6.57, -42.31, 2.4], beta: [16.52, -46.72, 3.3], gamma: [22.09, -43.32, 3.4], delta: [22.81, -49.07, 3.9], epsilon: [2.35, -45.75, 3.9], zeta: [17.1, -55.25, 4]
}
const others = [[6.55, -43.68, 3.9], [10.84, -57.46, 4.4], [28.41, -46.3, 4.4], [10.33, -46.09, 4.6], [-6.23, -42.62, 4.7], [7.85, -48.8, 4.8], [18.8, -45.53, 5]]
const links = [['alpha', 'beta'], ['beta', 'gamma'], ['alpha', 'epsilon'], ['epsilon', 'beta'], ['beta', 'zeta'], ['zeta', 'delta'], ['delta', 'gamma']]

function constellation() {
	const c = layer(W, H), size = (tall ? Math.min(W * .78, H * .42) : H * .56) / 14.5
	// north is up and east is left, like on a star map
	const at = ([ra, dec]) => [W * (tall ? .5 : .73) - (ra - 12.2) * Math.cos(dec * Math.PI / 180) * size, H * (tall ? .3 : .4) - (dec + 48.8) * size]
	const bit = (x, y, angle, len, w, colour, cover) => {
		c.save()
		c.translate(x, y); c.rotate(angle)
		lens(c, 0, 0, len, w, chalk(colour, cover), 0, .7, .6, 0)
		c.restore()
	}

	for (const [from, to] of links) {
		const [x, y] = at(stars[from]), [u, v] = at(stars[to]), a = Math.atan2(v - y, u - x), l = Math.hypot(u - x, v - y), gap = 20 * U
		for (let i = 0; i < l / U / 4.6; i++) {
			const t = rr(gap, l - gap), off = rr(-1.8, 1.8) * U
			bit(x + Math.cos(a) * t - Math.sin(a) * off, y + Math.sin(a) * t + Math.cos(a) * off, a + rr(-.02, .02), rr(10, 46) * U, rr(1.2, 3.4) * U, pick([look.lit[2], look.lit[3], look.trail[2]]), rr(.22, .62))
		}
	}

	const star = (s, n, r) => {
		const [x, y] = at(s)
		for (let i = 0; i < n; i++) bit(x + rr(-.25, .25) * r, y + rr(-.25, .25) * r, rnd() * 6.3, r * rr(.5, 1.1), r * rr(.3, .6), pick([look.trail[2], look.trail[3], look.trail[4]]), rr(.4, .9))
		bit(x, y, 0, r * .35, r * .8, look.trail[5], 1)
		return x
	}
	for (const s of others) star(s, 8, (5.4 - s[2]) * 2.2 * U)
	for (const s of Object.values(stars)) {
		const x = star(s, 34, (5.6 - s[2]) * 5 * U)
		if (!tall) for (let i = 0; i < 26; i++) { // in the water
			const d = rnd() ** 1.4
			lens(c, x + rr(-1, 1) * (4 + d * 26) * U, sea + 4 * U + d * (H - sea) * .75, rr(6, 26) * U * (.5 + d), (1 + d * 2) * U, chalk(pick([look.lit[2], look.trail[3]]), (1 - d) * .7, 2), 0, .7, .6, 0)
		}
	}
	return c.canvas
}

module.exports = { names: Object.keys(pictures), draw }
