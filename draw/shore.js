const redraw = require('./photo'), { past } = require('./hdr')

// the same shore as on the home page, further along
const photos = {
	// artemis 2 coming home, nasa KSC-20260410-PH-JNV01_0001
	musings: {
		file: 'capsule.png', light: [.74, .5, .6, .75],
		x: 389, y: 996, across: .74, zoom: .56, small: .347, cut: true, water: true, bright: 3,
		tone: r => r / 255 * 1.2
	},
	// apollo 17 on the pad, nasa S72-54813
	projects: {
		file: 'pad.jpg', light: [.7, .4, .55, .6],
		x: 490, y: 1122, across: .72, zoom: 1.13, water: true, bright: 3,
		get small() { return W < 1000 ? .79 : .9 }, // phones, tablets
		beams: x => x > 215 && x < 690, // the moon and the searchlights
		sky: (r, g, b, x, y) => y < 1040 && (b > r * 1.12 || r + g + b < 60 || x < 415 || x > 690),
		tone: (r, g, b, x, y) => (r * .42 + g * .38 + b * .2) / 255 * (y > 1050 ? 1.25 : 1.02)
	}
}
let picture

async function paint(page, words) {
	const [x, y, r, a] = photos[page].light
	shine(W * (tall ? .6 : x), H * y, H * r, H * r, a)
	picture = await redraw(photos[page], words)
}

function draw(g, without) {
	drawSky(g)
	if (without != 'photo') g.drawImage(picture, 0, 0)
}

module.exports = { paint, draw, lights: { photo: past(.45, .9, .9) } }
