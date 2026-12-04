// draws the day's pictures. server.js starts it once a day
const fs = require('fs'), { execFileSync } = require('child_process')

const now = Date.now()
const quality = { wide: 68, mid: 62, tall: 84, tablet: 68 } // phones zoom in more

function draw(sky) {
	const out = (process.env.OUT || '/day') + (sky == 'trans' ? '/trans' : ''), parts = {}
	fs.mkdirSync(out + '/new', { recursive: true })
	for (const page of ['home', 'musings', 'travel', 'projects']) for (const shape in quality) {
		// drawing needs a lot of memory and so does avifgainmaputil, so one ends before the other starts
		const drawn = JSON.parse(execFileSync('node', ['--expose-gc', 'draw/page.js', page, shape, now, sky]))
		parts[page + '-' + shape] = drawn.parts
		for (const name of drawn.names) {
			const file = `${name}-${shape}.avif`
			// one normal picture and one hdr picture become one file, and screens pick what they can show
			execFileSync('avifgainmaputil', ['combine', `/tmp/${name}.png`, `/tmp/${name}-hdr.png`, `${out}/new/${file}`, '--cicp-base', '1/13/1', '--cicp-alternate', '1/16/1', '-q', quality[shape], '--qgain-map', '66', '--yuv-gain-map', '400', '-y', '444', '-d', '10', '-s', '6'])
			if (!fs.existsSync(`${out}/${file}`)) fs.renameSync(`${out}/new/${file}`, `${out}/${file}`) // the first time ever there's nothing older to show
			console.log(sky, file)
		}
	}
	fs.writeFileSync(out + '/parts.json', JSON.stringify(parts))
	// all at once, so the pages never have different colours
	for (const f of fs.readdirSync(out + '/new')) fs.renameSync(`${out}/new/${f}`, `${out}/${f}`)
}
process.argv.slice(2).forEach(draw)
