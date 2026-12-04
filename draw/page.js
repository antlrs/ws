// draws one page in one shape
const fs = require('fs'), vm = require('vm'), { Canvas } = require('@napi-rs/canvas')
const { past, brighten, save } = require('./hdr')

const [page, shape, now, colours] = process.argv.slice(2)
Date.now = () => +now // so they all get the same colours, also when midnight is in between
globalThis.trans = colours == 'trans'

// the chalk is the same as on the 404, so it comes from there
globalThis.OffscreenCanvas = Canvas
for (const f of ['sky', 'chalk']) vm.runInThisContext(fs.readFileSync(`site/${f}.js`, 'utf8'))

const launch = require('./launch'), shore = require('./shore'), names = require('./names')

const shapes = { wide: [3440, 1440], mid: [2880, 1800], tall: [880, 1640], tablet: [1640, 2212] }

// left, top, right and bottom of the words. the sky is calmer there, and the photos start after them
const words = { wide: [.08, .31, .27, .5], mid: [.08, .31, .39, .51], tall: [.06, .65, .94, .85], tablet: [.08, .65, .73, .85] }
// the second horizon is for phones. from is how far along the shore it is
const pages = {
	home: { by: launch, horizon: [.79, .7], words },
	musings: { by: shore, horizon: [.79, .7], from: 1, words },
	projects: { by: shore, horizon: [.79, .58], from: 3, words: { ...words, tall: [.06, .61, .94, .8], tablet: [.08, .61, .73, .8] } },
	travel: { by: launch, horizon: [.74, .66], words: { wide: [.08, .31, .14, .5], mid: [.08, .31, .17, .51], tall: [.06, .69, .29, .88], tablet: [.08, .69, .27, .88] } }
}

async function draw() {
	const { by, horizon, from = 0, words } = pages[page], [left, top, right, bottom] = words[shape]
	size(...shapes[shape])
	sea = H * horizon[tall ? 1 : 0] | 0
	const text = { left: left * W, top: top * H, right: right * W, bottom: bottom * H }
	clouds(text, { from: from * W })
	await tidy()
	water(page == 'travel')
	await by.paint(page, text)
	const parts = { w: W, h: H, u: U, clouds: patches(), ...by.parts?.() }

	const all = await picture(by.draw)
	// again without each light, to see which pixels are its
	for (const light in by.lights) brighten(all, by.lights[light], await picture(g => by.draw(g, light)))
	mask.clearRect(0, 0, W, H)
	brighten(all, past(.32, .67, .85), await picture(by.draw))
	await tidy()
	save(page, all)

	// the ones you see when you point at a link
	const others = page == 'projects' ? names.names : []
	for (const name of others) {
		const all = await picture(g => names.draw(g, name, text))
		brighten(all, past(.45, .9, .9))
		await tidy()
		save(name, all)
	}
	console.log(JSON.stringify({ names: [page, ...others], parts }))
}

// on new canvases every time, the old ones remember everything that was drawn on them
async function picture(draw) {
	await tidy()
	const g = layer(W, H)
	glow = layer(W, sea)
	await draw(g)
	return g.getImageData(0, 0, W, H).data
}

// canvases nobody needs only go away between two turns of the loop
async function tidy() {
	tiles = {}
	gc()
	await new Promise(setImmediate)
}

// pieces of cloud that move.js can move
function patches() {
	const cells = {}
	lively().forEach(s => cells[s.patch] ||= [s.x - 60 * U, s.y - 17 * U, 120 * U, 34 * U].map(Math.round))
	return Object.values(cells).filter((_, i) => i % 2 == 0)
}

draw()
