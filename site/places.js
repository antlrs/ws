// point at a place or a project and it's drawn over the sea, stroke by stroke
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, rr = (a, b) => a + Math.random() * (b - a)
const places = {}
let over, o, shown, want, timer, brush

// one end fatter than the other, and a bit of a bow
function stroke(x, y, len, w, fill) {
	const a = len / 2, h = w * .68, l = rr(.4, .9), r = rr(.4, .9), bow = rr(-6, 6), at = (k, up) => [x + k * a, y - k * a * .05 + up * h + bow * (1 - k * k)]
	o.fillStyle = fill
	o.beginPath()
	o.moveTo(...at(-1, 0))
	o.bezierCurveTo(...at(-l, -1), ...at(r, -1), ...at(1, 0))
	o.bezierCurveTo(...at(r, 1), ...at(-l, 1), ...at(-1, 0))
	o.fill()
}

function show(name) {
	if (name == want) return
	want = name
	clearTimeout(timer)
	timer = setTimeout(swap, name ? 90 : 450)
}

async function swap() {
	if (want == shown) return
	shown = want
	const img = places[shown], W = over.width, H = over.height, U = H / 900
	let fill = '#000', n = 0
	if (img) {
		await img.decode()
		const s = Math.max(W / img.width, H / img.height), horizon = parseFloat(getComputedStyle(over.parentNode.querySelector('.sky')).objectPosition.split(' ')[1]) / 100
		fill = o.createPattern(img, 'no-repeat')
		fill.setTransform(new DOMMatrix([s, 0, 0, s, (W - img.width * s) / 2, (H - img.height * s) * horizon]))
	}
	clearInterval(brush)
	brush = setInterval(() => {
		o.globalCompositeOperation = img ? 'source-over' : 'destination-out'
		for (let i = 0; i < 130; i++) stroke(rr(-.05, 1.05) * W, (n % 3 + rr(0, 8)) / 10 * H, rr(160, 620) * U, rr(14, 46) * U * (1 + n / 5), fill)
		if (++n < 11 && !still) return
		clearInterval(brush)
		o.fillStyle = fill
		o.fillRect(0, 0, W, H)
	}, 60)
}

function fit() {
	over.width = innerWidth * devicePixelRatio
	over.height = innerHeight * devicePixelRatio
	shown = undefined
}
addEventListener('resize', fit)

// every time the page comes in
export default function start(page) {
	clearInterval(brush)
	over = page.querySelector('canvas')
	o = over.getContext('2d')
	want = undefined
	fit()
	for (const a of page.querySelectorAll('[data-place]')) {
		const name = a.dataset.place
		a.onmouseenter = a.onfocus = () => show(name)
		a.onmouseleave = a.onblur = () => show()
		if (innerWidth < innerHeight || places[name]) continue
		places[name] = new Image() // fetched ahead of time, so it's there when you point at it
		places[name].src = `/day/${name}-${innerWidth >= innerHeight * 2 ? 'wide' : 'mid'}.avif`
	}
}
