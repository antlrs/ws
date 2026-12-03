// bits of the picture move a pixel or two. each one is the same picture again, cut down to that bit
const any = n => Math.random() * n | 0

function stir(parts) {
	setTimeout(stir, 340 + any(1020), parts)
	const sky = [...document.querySelectorAll('.sky:not(.bit)')].pop(), p = parts[sky.currentSrc.split('/').pop().replace('.avif', '')]
	if (!p?.trail || document.hidden || document.querySelectorAll('.bit').length > 3) return // only where a rocket is flying
	const r = Math.random(), want = r < .5 ? 'clouds' : r < .72 ? 'water' : r < .94 ? 'trail' : r < .97 ? 'wing' : 'lamp'
	const kind = p[want] ? want : 'clouds', [x, y, w, h] = p[kind][any(p[kind].length)]

	// where that is on the screen
	const s = Math.max(innerWidth / p.w, innerHeight / p.h), down = parseFloat(getComputedStyle(sky).objectPosition.split(' ')[1]) / 100
	const left = (innerWidth - p.w * s) / 2 + x * s, top = (sky.clientHeight - p.h * s) * down + y * s
	const bit = sky.cloneNode()
	bit.className = 'sky bit'
	bit.src = sky.currentSrc
	bit.style.clipPath = `inset(${top}px ${innerWidth - left - w * s}px ${sky.clientHeight - top - h * s}px ${left}px)`
	sky.parentNode.after(bit)

	const by = (1.3 + Math.random() * .9) * (any(2) ? 1 : -1) * p.u * s
	const there = kind == 'lamp' ? { filter: 'brightness(1.8)' } : { transform: kind == 'wing' ? `translateY(${by}px)` : `translateX(${by}px)` }
	// five steps there, a wait, five steps back
	bit.animate([{ easing: 'steps(5)' }, { ...there, offset: .2 }, { ...there, offset: .8, easing: 'steps(5)' }, {}], kind == 'lamp' ? 600 : 2700).onfinish = () => bit.remove()
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fetch('/day/parts.json').then(r => r.json()).then(p => setTimeout(stir, 1500, p))
