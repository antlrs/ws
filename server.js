const http = require('http'), fs = require('fs/promises'), { gzipSync } = require('zlib'), { spawn } = require('child_process')

const day = process.env.OUT || '/day' // the day's pictures
const types = {
	html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', txt: 'text/plain; charset=utf-8', json: 'application/json',
	svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', avif: 'image/avif', woff2: 'font/woff2'
}

async function answer(req, res, url, status) {
	const path = new URL(url, 'http://x').pathname // this takes any .. out
	const trans = req.headers['x-forwarded-host'] == 'tfem.dev'
	const file = (path.startsWith('/day/') ? day + (trans ? '/trans' : '') + path.slice(4) : 'site' + path) + (path.endsWith('/') ? 'index.html' : '')
	const info = await fs.stat(file), tag = `W/"${info.size}-${info.mtimeMs}"`, type = types[file.split('.').pop()] || 'application/octet-stream'
	// browsers keep files but ask if they changed. without private cloudflare turns it into 4 hours
	res.setHeader('Cache-Control', 'private, no-cache')
	if (info.isDirectory()) return res.writeHead(308, { Location: path + '/' }).end()

	res.setHeader('ETag', tag)
	if (status == 200 && req.headers['if-none-match'] == tag) return res.writeHead(304).end()

	let body = await fs.readFile(file)
	const gzip = /text|json|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'])
	// its own link preview
	if (trans && file.endsWith('.html')) body = `${body}`.replace(/(og:(url|image)" content="https:\/\/)mia.ws/g, '$1tfem.dev').replace('og.png', 'trans.png')
	res.statusCode = status
	res.setHeader('Content-Type', type)
	if (gzip) res.setHeader('Content-Encoding', 'gzip')
	res.end(gzip ? gzipSync(body) : body)
}

const server = http.createServer((req, res) => answer(req, res, req.url, 200).catch(() => answer(req, res, '/404.html', 404)))
server.keepAliveTimeout = 3e5 // the proxy keeps connections open, 5 seconds is too short for it
server.listen(8080)

// the next time it's 5 in the morning in london, that's when the colours change
function morning() {
	let t = Math.floor(Date.now() / 36e5 + 1) * 36e5
	while (new Date(t).toLocaleString('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/London' }) != 5) t += 36e5
	return t + 1000
}

let skies = ['today', 'trans']
function draw() {
	const next = morning()
	// on its own, so the pages stay quick and its memory is free again afterwards
	spawn('nice', ['-n', '19', 'node', 'draw/draw.js', ...skies], { stdio: 'inherit' })
		.on('exit', code => {
			if (code == 0) skies = ['today'] // the trans one never changes
			setTimeout(draw, code == 0 ? next - Date.now() : 6e5)
		})
}
draw()

process.on('SIGTERM', () => process.exit())
