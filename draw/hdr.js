const fs = require('fs'), zlib = require('zlib')

const lin = Float64Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4)
// every brightness at every gain, the way hdr files store it. white is 203 nits
const pq = Uint16Array.from({ length: 65536 }, (_, i) => {
	const y = (lin[i & 255] * 2 ** ((i >> 8) / 255 * 2.3) * 203 / 10000) ** .1593017578125
	return Math.round(((.8359375 + 18.8515625 * y) / (1 + 18.6875 * y)) ** 78.84375 * 65535)
})

const past = (from, to, most) => y => 1 + most * clamp((y - from) / (to - from))

// how far past white each pixel may go on an hdr screen. goes where the alpha was, which is 255 until then
function brighten(d, gain, without) {
	for (let i = 0; i < d.length; i += 4) {
		if (d[i + 3] < 255) continue
		// without is the picture without this light, to see which pixels are its
		if (without && Math.max(Math.abs(d[i] - without[i]), Math.abs(d[i + 1] - without[i + 1]), Math.abs(d[i + 2] - without[i + 2])) <= 6) continue
		const y = .2126 * lin[d[i]] + .7152 * lin[d[i + 1]] + .0722 * lin[d[i + 2]]
		d[i + 3] = Math.round(Math.min(1, Math.log2(gain(y, i / 4 / W | 0)) / 2.3) * 255)
	}
}

// one normal picture and one hdr picture, draw.js makes them one file
function save(name, d) {
	const sdr = Buffer.alloc(H * (1 + W * 3)), hdr = Buffer.alloc(H * (1 + W * 6))
	for (let y = 0, i = 0, a = 0, b = 0; y < H; y++) {
		a++; b++
		for (let x = 0; x < W; x++, i += 4) for (let c = 0; c < 3; c++, b += 2) {
			sdr[a++] = d[i + c]
			hdr.writeUInt16BE(pq[d[i + 3] % 255 << 8 | d[i + c]], b)
		}
	}
	png(`/tmp/${name}.png`, 8, sdr)
	png(`/tmp/${name}-hdr.png`, 16, hdr)
}

function png(file, depth, raw) {
	const chunk = (type, data) => {
		const b = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4)
		len.writeUInt32BE(data.length)
		crc.writeUInt32BE(zlib.crc32(b))
		return Buffer.concat([len, b, crc])
	}
	const head = Buffer.alloc(13)
	head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4)
	head[8] = depth; head[9] = 2
	fs.writeFileSync(file, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 1 })), chunk('IEND', Buffer.alloc(0))]))
}

module.exports = { past, brighten, save }
