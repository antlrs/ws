const { loadImage } = require('@napi-rs/canvas')

// photos redrawn in chalk, in the colours of the day
// the pixel x, y of the photo goes 'across' the screen, at the water unless there's a 'down'
async function read(p) {
	const img = await loadImage('draw/' + p.file), w = p.w = img.width, h = p.h = img.height, c = layer(w, h)
	c.drawImage(img, 0, 0)
	const im = c.getImageData(0, 0, w, h), d = im.data, out = new Uint8Array(w * h)
	const ask = (f, i) => f(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], i % w, i / w | 0)
	p.t = new Float32Array(w * h)
	for (let i = 0; i < out.length; i++) {
		p.t[i] = clamp(ask(p.tone, i))
		out[i] = d[i * 4 + 3] < 128
	}
	// everything that looks like sky and can be reached from the top
	const todo = p.sky ? Array.from({ length: w }, (_, x) => w * 4 + x) : []
	while (todo.length) {
		const i = todo.pop(), x = i % w
		if (out[i] || !ask(p.sky, i)) continue
		out[i] = 1
		if (x) todo.push(i - 1)
		if (x < w - 1) todo.push(i + 1)
		if (i >= w) todo.push(i - w)
		if (i < w * (h - 1)) todo.push(i + w)
	}
	// red is how bright, green is what to draw, blue is lights in the sky
	for (let i = 0; i < out.length; i++) {
		d[i * 4] = p.t[i] * 255
		d[i * 4 + 1] = out[i] || p.water && i > p.y * w ? 0 : 255
		d[i * 4 + 2] = out[i] && p.beams?.(i % w) ? 255 : 0
	}
	c.putImageData(im, 0, 0)
	p.map = c.canvas
}

// which way the edges run, so the strokes can follow them
function along(p, x, y, r) {
	let a = 0, b = 0, c = 0
	for (let v = Math.max(1, y - r); v <= Math.min(p.h - 2, y + r); v++) for (let u = Math.max(1, x - r); u <= Math.min(p.w - 2, x + r); u++) {
		const i = v * p.w + u, gx = p.t[i + 1] - p.t[i - 1], gy = p.t[i + p.w] - p.t[i - p.w]
		a += gx * gx; b += gy * gy; c += gx * gy
	}
	return a + b < .02 ? -.05 : .5 * Math.atan2(2 * c, a - b) + Math.PI / 2
}

// words is where the text ends, the photo starts after it
module.exports = async function redraw(p, words) {
	await read(p)
	const s = H / p.h * (tall && p.small || p.zoom), oy = (p.down ? H * p.down : sea) - p.y * s, photo = layer(W, H), marks = layer(W, H)
	let ox = W * (tall ? .5 : p.across) - p.x * s
	if (p.fill) ox = Math.max(ox, W - p.w * s)
	photo.imageSmoothingQuality = 'high'
	photo.drawImage(p.map, ox, oy, p.w * s, p.h * s)
	if (p.fill) photo.drawImage(p.map, 2, 0, 1, p.h, 0, oy, Math.max(0, ox + 2), p.h * s)
	if (p.ground) { // goes on past the edges of the photo
		photo.drawImage(p.map, 2, p.y, 1, p.h - p.y, 0, oy + p.y * s, ox + 1, (p.h - p.y) * s)
		photo.drawImage(p.map, p.w - 3, p.y, 1, p.h - p.y, ox + p.w * s - 1, oy + p.y * s, W, (p.h - p.y) * s)
		photo.drawImage(p.map, 0, p.h - 2, p.w, 1, ox, oy + p.h * s - 1, p.w * s, H)
	}

	marks.fillStyle = '#808080'
	marks.fillRect(0, 0, W, H)
	for (let i = 0, n = W * H / 90 / U / U; i < n; i++) {
		const x = rr(0, W), y = rr(0, H), v = rnd() * 255 | 0, px = (x - ox) / s | 0, py = (y - oy) / s | 0, far = py < p.far
		if (far && i % 4) continue
		const a = far ? -.05 : along(p, px, py, 3)
		marks.save()
		marks.translate(x, y); marks.rotate(Math.cos(a) < 0 ? a + Math.PI : a)
		lens(marks, 0, 0, (far ? rr(60, 240) : rr(14, 44)) * U, (far ? rr(3, 9) : rr(2, 5)) * U, `rgba(${v},${v},${v},.8)`, 0, .7, .6, 0)
		marks.restore()
	}

	const colours = [blend(look.sea, '#07060a', .3), blend(look.sea, look.thick[1], .22), blend(look.sky[0], look.thick[1], .6), blend(look.thick[1], look.lit[1], .5), look.lit[1], look.lit[2], look.lit[3], look.trail[p.bright || 2]].map(rgb)
	const im = photo.createImageData(W, H), a = im.data, b = photo.getImageData(0, 0, W, H).data, m = marks.getImageData(0, 0, W, H).data, grain = paper(1), fibre = paper(2)
	const put = (i, v) => {
		const c = colours[clamp(v * 8 | 0, 0, 7)]
		a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255
	}
	const left = Math.max(ox, words.right), right = p.fill ? W * 9 : ox + p.w * s
	for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
		const t = y % T * T + x % T, fine = tooth[t] - .5, rough = m[i] / 255 - .5
		const lamp = tall ? 1 : ease(clamp((x / W - .24) / .28)) // it's night on the side with the words
		const up = p.far && y < oy + p.far * s
		let there = 1 // less towards the edges of the photo
		if (tall && !p.cut) there = Math.min(1, ox > 0 ? (x - ox) / W / .08 : 1, right < W ? (right - x) / W / .08 : 1)
		else if (up) there = ease(clamp((x / W - .16) / .34))
		else if (!p.cut && !p.fill && !(p.ground && y > oy + p.y * s)) there = Math.min(ease(clamp((x - left) / W / .12)), clamp((right - x) / W / .08))
		const v = Math.max(b[i] / 255 * mix(.25, 1, lamp), up ? .19 : 0) + rough * (up ? .34 : .2) + fine * .07 + (grain[t] - .5) * .16
		if (b[i + 1] / 255 * there + fine * .4 + rough * .5 * (there < 1) > .5) put(i, v)
		else if (b[i + 2] > 128 && v * there > .27) put(i, v)
		else if (p.water && y > sea) { // upside down, in pieces
			const d = y - sea, row = y / (3 + d / H * 30) | 0, u = clamp(x + (hash(row, 3) - .5) * (4 + d * .16) * U | 0, 0, W - 1), j = (Math.round(sea - d * (p.beams ? 2.2 : 1.15)) * W + u) * 4
			const clear = tall && y > words.top - 20 * U ? ease(clamp((x - words.right) / 60 / U)) : 1 // none under the words
			const v = b[j] / 255 * (b[j + 1] > 128) * there * lamp * clear
			if (v > .12 && fibre[t] < v * .9 - d / H * 1.6 + (hash(row, 8) - .5) * .5) put(i, v * .92)
		}
	}
	photo.putImageData(im, 0, 0)
	return photo.canvas
}
