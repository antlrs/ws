const mixed = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

// night sky, horizon, clouds, glow of the launch, its light
function colours(top, low, cloud, glow, light) {
	const sea = mixed(top, '#07060a', .35)
	return {
		sky: [top, mixed(top, low, .35), low], thin: [mixed(top, cloud, .15), mixed(low, cloud, .4)],
		thick: [mixed(top, cloud, .3), mixed(top, cloud, .7), mixed(cloud, glow, .6)],
		lit: [mixed(cloud, glow, .2), mixed(cloud, glow, .5), glow, mixed(glow, light, .4), mixed(glow, light, .75)], glow: .21,
		trail: [glow, mixed(glow, light, .3), mixed(glow, light, .55), mixed(light, '#ffffff', .3), mixed(light, '#ffffff', .65), '#ffffff'],
		mirror: [mixed(light, '#ffffff', .4), glow, mixed(cloud, glow, .5)], fade: mixed(glow, cloud, .5), dust: [light, glow, cloud], glint: [light, glow, cloud],
		icon: [cloud, mixed(cloud, glow, .45), glow, mixed(glow, light, .4)],
		sea, ripple: [.25, .35, .1, .5].map(t => mixed(sea, cloud, t)), sheen: [.5, .3, .65].map(t => mixed(sea, glow, t))
	}
}

const skies = [
	colours('#0f0718', '#381640', '#632556', '#ffa52e', '#ffeaa8'), // amber and plum
	colours('#1a1228', '#5c3c66', '#94689c', '#ffb090', '#ffe8d4'), // mauve and peach
	colours('#100e24', '#3c2e64', '#6a529c', '#ffa88c', '#ffe2d0'), // lilac
	colours('#100c16', '#37203a', '#5e3a58', '#ffa878', '#ffe4c4'), // nearly black
	colours('#080e28', '#6a4040', '#4a3c68', '#ffb840', '#fff0b4'), // gold and midnight
	colours('#0e0f34', '#7a4a50', '#54407c', '#ffbe50', '#fff2bc'), // gold and indigo
	{ ...colours('#04121c', '#143a48', '#1f505c', '#f08a50', '#ffdcb4'), thick: ['#0a2430', '#184854', '#c06a40'], lit: ['#1f6070', '#3c7c80', '#d06c40', '#f09458', '#ffd0a0'] } // petrol and copper
]

// one sky a day, all seven in seven days, in a new order every time
function order(week) {
	let s = week * 48271 % 2147483647
	const a = skies.map((_, i) => i)
	for (let i = a.length - 1; i > 0; i--) {
		s = s * 16807 % 2147483647
		const j = s % (i + 1)
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

// a new day starts at 5 in the morning in london
const now = new Date(Date.now()), hour = now.toLocaleString('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/London' })
const summer = hour != now.getUTCHours(), day = Math.floor((now - (summer ? 4 : 5) * 36e5) / 864e5), week = Math.floor(day / 7), turn = order(week)
if (turn[0] == order(week - 1).pop()) [turn[0], turn[1]] = [turn[1], turn[0]] // not the same one two days in a row

// tfem.dev is always trans. the server says so itself when it draws that one
const flag = { ...colours('#12142c', '#3d3a5e', '#5bcefa', '#f5a9b8', '#ffffff'), glow: .24, stripes: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'] }
const today = turn[day % 7], look = globalThis.trans ?? location.hostname == 'tfem.dev' ? flag : skies[today]

if (globalThis.document) { // the server only wants the colours
	document.querySelector('meta[name=theme-color]').content = look.sky[0]

	// the tab icon takes the day's colours too
	fetch('/icon.svg').then(r => r.text()).then(svg => {
		const c = [...look.icon]
		document.querySelector('link[rel=icon]').href = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/#[0-9a-f]{6}/g, () => c.shift()))
	})
}
