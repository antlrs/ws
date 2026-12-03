// the next page fades in on top of this one, under the tabs, so they always work
const tabs = [...document.querySelectorAll('#pages a')], still = matchMedia('(prefers-reduced-motion: reduce)').matches
const first = document.querySelector('.page')
const pages = { [location.pathname]: { page: first.cloneNode(true), title: document.title } }

async function load(path) {
	const html = new DOMParser().parseFromString(await (await fetch(path)).text(), 'text/html')
	const page = document.adoptNode(html.querySelector('.page'))
	await page.querySelector('.sky').decode()
	return { page, title: html.title }
}

const get = path => pages[path] ||= load(path).catch(e => {
	delete pages[path] // so the next click tries again
	throw e
})

async function show(path, signal) {
	tabs.forEach(a => a.ariaCurrent = a.pathname == path ? 'page' : null)
	const { page, title } = await get(path), now = page.cloneNode(true)
	await now.querySelector('.sky').decode()
	if (signal.aborted) return // clicked something else meanwhile
	const old = document.querySelectorAll('.page'), ms = still ? 0 : 700
	document.title = title
	now.style.opacity = 0 // the fade can start a moment late
	document.querySelector('#pages').before(now)
	// the old words go first, so they don't overlap
	old.forEach(p => p.querySelector('main').animate({ opacity: 0 }, { duration: ms / 4, fill: 'forwards' }))
	now.querySelector('main').animate({ opacity: [0, 0, 1], offset: [0, .25, 1] }, ms)
	const fade = now.animate({ opacity: [0, 1] }, { duration: ms, fill: 'forwards' })
	fade.onfinish = () => {
		now.style.opacity = ''
		fade.cancel()
		old.forEach(p => p.remove())
	}
	start(now)
}

function start(page) {
	if (page.querySelector('[data-place]')) import('/places.js').then(m => m.default(page))
}
start(first)

window.navigation?.addEventListener('navigate', e => {
	const tab = tabs.find(a => a.href == e.destination.url)
	if (tab && e.canIntercept && e.navigationType != 'reload') e.intercept({ handler: () => show(tab.pathname, e.signal), focusReset: 'manual' })
})
addEventListener('load', () => tabs.forEach(a => get(a.pathname).catch?.(() => {})))

// left and right go through them
const turn = by => tabs[tabs.findIndex(a => a.ariaCurrent) + by]?.click()
addEventListener('keydown', e => {
	const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
	if (by && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) turn(by) // alt+left is back
})

// so does scrolling sideways. one page per swipe, the momentum after it doesn't count
let last = 0, far = 0, turned
addEventListener('wheel', e => {
	if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
	if (e.timeStamp - last > 200) {
		far = 0
		turned = false
	}
	last = e.timeStamp
	far += e.deltaX
	if (turned || Math.abs(far) < 60) return
	turned = true
	turn(Math.sign(far))
})
