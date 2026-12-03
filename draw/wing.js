const { Path2D } = require('@napi-rs/canvas')

// a real wing from a window seat, measured off "Sunset on a Jet Plane" by prayitnophotography (CC BY 2.0)
// https://www.flickr.com/photos/prayitnophotography/15634331688
module.exports = function wing() {
	const tip = [[138, 60.5], [132.8, 50.4], [133.4, 45.4], [138.5, 43.8], [151, 44.6], [162.5, 47.5], [174, 52.8], [182, 60.8], [187, 67]]
	const front = [[293, 194], [300.5, 202.3], [308.5, 210], [318, 218], [329.5, 226], [344, 233.6], [370, 240.6], [400, 245.8], [460, 255.2], [520, 264], [620, 277.6], [720, 289.8], [820, 300.6], [920, 309.6], [1024, 317.6], [1140, 325.8], [1320, 337.5]]
	const back = [[1320, 463], [1140, 430.5], [1024, 409], [903, 386.8], [820, 371.6], [687, 345.4], [570, 321.6], [520, 310.5], [470, 298], [420, 285], [340, 263.8], [300, 253.6], [275, 247], [258, 242.6]]
	const bend = [[251, 243.6], [243.6, 243], [241, 240.5], [240.5, 235.5], [232, 228], [225, 220.6], [217, 211.2], [210.5, 202.5], [205, 193]]
	const pods = [
		[[600, 318], [571, 321.6], [547.5, 327], [540, 331], [547, 335], [580, 339.8], [620, 344.4], [653, 347], [673, 347.2], [692, 346], [700, 330]],
		[[910, 378], [880, 382.8], [855, 391.6], [845, 397], [855, 402], [887, 404.8], [937, 409.6], [970, 412.4], [1007, 413], [1036, 411.2], [1045, 395]],
		[[488, 289.8], [470, 292.2], [443, 295], [440, 297], [443, 299], [470, 298.2], [486, 292]]
	]
	const gaps = [[[288, 239.8], [345, 251.6], [420, 268.3], [497, 283.2]], [[487, 289.5], [560, 303.2], [633, 316.8], [727, 332.6]], [[732, 333.6], [786, 342.2], [842, 351]], [[846, 351.8], [910, 361.8], [974, 371.6]], [[978, 372.2], [1024, 378.4], [1140, 395], [1320, 421]]]

	const [size, jx, jy] = tall ? [.9, 170, .6] : [1.32, 480, .735]
	const s = size * U, x0 = jx * U, y0 = jy * H, w = Math.ceil(x0 + 230 * s)
	const at = ([x, y]) => [x0 - (x - 344) * s, y0 + (y - 233.6) * s] // the other way round, coming in from the left
	const smooth = (p, pts) => {
		const a = pts.map(at)
		p.lineTo(...a[0])
		for (let i = 0; i < a.length - 1; i++) {
			const q = a[Math.max(0, i - 1)], b = a[i], c = a[i + 1], d = a[Math.min(a.length - 1, i + 2)]
			p.bezierCurveTo(b[0] + (c[0] - q[0]) / 6, b[1] + (c[1] - q[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c)
		}
	}
	// edges sit on the grain of the paper
	const rough = (parts, colour) => {
		const c = layer(w, H), p = new Path2D(), [R, G, B] = rgb(colour)
		parts.forEach(part => { part.forEach(l => smooth(p, l)); p.closePath() })
		c.filter = `blur(${U}px)`
		c.fill(p)
		const im = c.getImageData(0, 0, w, H), d = im.data
		for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < w; x++, i += 4) {
			const a = d[i + 3] / 255
			if (!a) continue
			d[i] = R; d[i + 1] = G; d[i + 2] = B
			if (a < .99) d[i + 3] = 255 * clamp((a - .5 + (tooth[y % T * T + x % T] - .5) * .5) * 2.6 + .5)
		}
		c.putImageData(im, 0, 0)
		return c.canvas
	}
	const under = rough(pods.map(p => [p]), '#120e13'), body = rough([[tip, front, back, bend]], '#0c0a0e')

	const c = layer(w, H)
	const line = (pts, colour, cover, wide) => {
		c.strokeStyle = chalk(colour, cover)
		c.lineWidth = wide * U
		c.beginPath(); pts.forEach(p => c.lineTo(...at(p))); c.stroke()
	}
	c.drawImage(under, 0, 0)
	c.drawImage(body, 0, 0)
	c.globalCompositeOperation = 'source-atop'

	const yOn = (l, x) => {
		const i = Math.max(1, l.findIndex(p => p[0] >= x)), [a, b] = [l[i - 1], l[i]]
		return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
	}
	const low = back.toReversed(), mid = gaps.flat().sort((a, b) => a[0] - b[0])
	const along = (n, a, b, colours) => {
		for (let i = 0; i < n; i++) {
			const x = rr(300, 1200), k = rr(.12, .9), l = rr(20, 90)
			line([x, x + l / 2, x + l].map(v => [v, mix(yOn(a, v), yOn(b, v), k)]), pick(colours), rr(.25, .6), rr(2, 6))
		}
	}
	along(60, mid, low, ['#181318', '#1e171c', '#241b20'])
	along(80, front, mid, ['#16121a', '#1c171e', '#241b21'])
	for (let i = 0; i < 34; i++) { // up the tip
		const k = rr(.12, .85), a = rr(0, .6), b = a + rr(.15, .4)
		line([a, b].map(u => [mix(mix(205, 136, u), mix(293, 186, u), k), mix(mix(193, 56, u), mix(194, 67, u), k)]), pick(['#1c171e', '#2d2126', '#241b21']), rr(.3, .6), rr(2, 6))
	}

	// the rocket is off to the right, so that's where the light comes from
	const rim = (colour, cover, dx, dy, root) => {
		const r = layer(w, H), f = r.createLinearGradient(0, 0, w, 0)
		r.drawImage(body, 0, 0)
		r.globalCompositeOperation = 'destination-out'
		r.drawImage(body, dx * U, dy * U)
		r.globalCompositeOperation = 'source-in'
		r.fillStyle = chalk(colour, cover)
		r.fillRect(0, 0, w, H)
		r.globalCompositeOperation = 'destination-in'
		f.addColorStop(0, `rgba(0,0,0,${root})`); f.addColorStop(.85, '#000')
		r.fillStyle = f
		r.fillRect(0, 0, w, H)
		c.drawImage(r.canvas, 0, 0)
	}
	rim('#b9745f', .7, 0, 2.2, .3)
	rim('#ffd9ae', .95, -3.4, 1.2, 0)
	for (const l of gaps) line(l, '#b9745f', .7, 1.5)
	for (let i = 0, x = 400; i < 11; i++, x += 24 + i * 3.3) { // little fins along the front edge
		c.fillStyle = blend('#f0cfae', '#4a3335', i / 12)
		c.beginPath(); c.arc(...at([x, yOn(front, x) + 5]), 1.5 * U, 0, 7); c.fill()
	}
	return { pic: c.canvas, lamp: at([244, 239]) }
}
