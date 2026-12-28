// The menu bar's liquid glass, from the Just a Thanks card finish (src/lib/liquid-glass.ts there).
// The bar bends what passes under its rim as light bends through thick glass, through a lens map in
// an SVG displacement filter that its backdrop filter uses.

/** The glass's height across its rim, 0 at the edge to 1 where it turns flat: a convex squircle. */
function profile(x: number) {
	return (1 - (1 - Math.min(Math.max(x, 0), 1)) ** 4) ** 0.25;
}

/** How wide the curved rim is: bigger glass is thicker. */
function rimWidth(width: number, height: number) {
	return Math.min(34, Math.max(12, Math.min(width, height) * 0.2));
}

/** How far the glass looks inward at a point `t` across a rim `band` wide, by Snell's law at 1.5. */
function bend(t: number, band: number) {
	const thick = band * 2.2;
	const slope = Math.min(((profile(t + 0.01) - profile(t - 0.01)) / 0.02) * (thick / band), 10);
	const n = Math.hypot(slope, 1);
	const nx = slope / n;
	const nz = 1 / n;
	const eta = 1 / 1.5;
	const coef = eta * nz - Math.sqrt(Math.max(1 - eta * eta * (1 - nz * nz), 0));
	const rx = coef * nx;
	const rz = -eta + coef * nz;
	return (-rx / Math.max(-rz, 0.1)) * (profile(t) * thick + 2);
}

/**
 * The lens map for an SVG displacement filter: red and green say how far each pixel looks across
 * and down, 128 for not at all. `scale` is the filter's matching scale.
 */
export function lensMap(width: number, height: number, radius: number) {
	const w = Math.max(1, Math.round(width));
	const h = Math.max(1, Math.round(height));
	const r = Math.min(radius, w / 2, h / 2);
	const band = rimWidth(w, h);
	const sd = (x: number, y: number) => {
		const qx = Math.abs(x - w / 2) - w / 2 + r;
		const qy = Math.abs(y - h / 2) - h / 2 + r;
		return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
	};
	const offsets = new Float32Array(w * h * 2);
	let most = 0.001;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const px = x + 0.5;
			const py = y + 0.5;
			const t = -sd(px, py) / band;
			if (t <= 0 || t >= 1) continue;
			const gx = sd(px + 0.5, py) - sd(px - 0.5, py);
			const gy = sd(px, py + 0.5) - sd(px, py - 0.5);
			const g = Math.hypot(gx, gy) || 1;
			const inward = bend(t, band);
			const ox = (-gx / g) * inward;
			const oy = (-gy / g) * inward;
			offsets[(y * w + x) * 2] = ox;
			offsets[(y * w + x) * 2 + 1] = oy;
			most = Math.max(most, Math.abs(ox), Math.abs(oy));
		}
	}
	const data = new Uint8ClampedArray(w * h * 4);
	for (let i = 0; i < w * h; i++) {
		data[i * 4] = Math.round(128 + ((offsets[i * 2] ?? 0) / most) * 127);
		data[i * 4 + 1] = Math.round(128 + ((offsets[i * 2 + 1] ?? 0) / most) * 127);
		data[i * 4 + 2] = 128;
		data[i * 4 + 3] = 255;
	}
	return { width: w, height: h, data, scale: most * 2 };
}

/** A computed colour as red, green and blue from 0 to 1 and its alpha. */
function rgbaOf(color: string): [number, number, number, number] | null {
	const srgb = color.match(/color\(srgb ([^)]+)\)/);
	if (srgb) {
		const v = (srgb[1] ?? '').split(/[\s/]+/).filter(Boolean).map(Number);
		return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 1];
	}
	const rgb = color.match(/rgba?\(([^)]+)\)/);
	if (!rgb) return null;
	const v = (rgb[1] ?? '').split(/[\s,/]+/).filter(Boolean).map(Number);
	return [(v[0] ?? 0) / 255, (v[1] ?? 0) / 255, (v[2] ?? 0) / 255, v[3] ?? 1];
}

const luminance = (c: readonly number[]) => 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);

/** How often the bar looks again at what passes under it while the page moves. */
const TONE_EVERY = 120;

/** Each picture's pixels, small, read once it has loaded. A picture from another site cannot be read. */
const probes = new WeakMap<HTMLImageElement, ImageData | null>();

/** The copy on this site of a picture shown from another one, fetched when the bar first meets it. */
const copies = new WeakMap<HTMLImageElement, HTMLImageElement>();
let onCopy = () => {};

function readable(img: HTMLImageElement) {
	if (!img.dataset.saved) return img;
	let copy = copies.get(img);
	if (!copy) {
		copy = new Image();
		copy.onload = () => onCopy();
		copy.src = img.dataset.saved;
		copies.set(img, copy);
	}
	return copy;
}

function probeOf(img: HTMLImageElement) {
	if (probes.has(img)) return probes.get(img) ?? null;
	const pic = readable(img);
	if (!pic.complete || !pic.naturalWidth) return null;
	let data: ImageData | null = null;
	try {
		const c = document.createElement('canvas');
		c.width = 48;
		c.height = Math.max(1, Math.round((48 * pic.naturalHeight) / pic.naturalWidth));
		const g = c.getContext('2d', { willReadFrequently: true });
		g?.drawImage(pic, 0, 0, c.width, c.height);
		data = g?.getImageData(0, 0, c.width, c.height) ?? null;
	} catch {
		data = null;
	}
	probes.set(img, data);
	return data;
}

/** How light a picture is at a point on screen, where it fills its box as `object-fit: cover` does. */
function pictureLight(img: HTMLImageElement, x: number, y: number) {
	const probe = probeOf(img);
	if (!probe) return null;
	const r = img.getBoundingClientRect();
	let [left, top, width, height] = [r.left, r.top, r.width, r.height];
	if (getComputedStyle(img).objectFit === 'cover') {
		const s = Math.max(r.width / probe.width, r.height / probe.height);
		width = probe.width * s;
		height = probe.height * s;
		left = r.left + (r.width - width) / 2;
		top = r.top + (r.height - height) / 2;
	}
	const u = Math.min(probe.width - 1, Math.max(0, Math.floor(((x - left) / width) * probe.width)));
	const v = Math.min(probe.height - 1, Math.max(0, Math.floor(((y - top) / height) * probe.height)));
	const i = (v * probe.width + u) * 4;
	const d = probe.data;
	return luminance([(d[i] ?? 0) / 255, (d[i + 1] ?? 0) / 255, (d[i + 2] ?? 0) / 255]);
}

/**
 * Turns `bar` into liquid glass. Chromium takes an SVG filter in a backdrop filter, so there the
 * lens map is drawn to the bar's size, again whenever it changes. Elsewhere the bar is the same
 * clear glass without the bend at its rim. On a light page the bar turns dark over dark content,
 * as small glass does, and back once it passes.
 */
export function startLiquidGlass(bar: HTMLElement, lens: SVGFilterElement) {
	const root = document.documentElement;
	// Solid for people who turned transparency off, so nothing shows through to change its tone.
	const solid = matchMedia('(prefers-reduced-transparency: reduce)');
	const map = lens.querySelector('feImage');
	const displace = lens.querySelector('feDisplacementMap');
	const lensable = 'chrome' in window && !!map && !!displace;
	bar.dataset.glass = '';

	const shape = () => {
		if (!lensable || !map || !displace) return;
		const r = bar.getBoundingClientRect();
		if (!r.width || !r.height) return;
		const radius = Number.parseFloat(getComputedStyle(bar).borderTopLeftRadius) || r.height / 2;
		const m = lensMap(r.width, r.height, radius);
		const canvas = document.createElement('canvas');
		canvas.width = m.width;
		canvas.height = m.height;
		canvas.getContext('2d')?.putImageData(new ImageData(m.data, m.width, m.height), 0, 0);
		for (const n of [lens, map]) {
			n.setAttribute('width', String(m.width));
			n.setAttribute('height', String(m.height));
		}
		map.setAttribute('href', canvas.toDataURL());
		displace.setAttribute('scale', m.scale.toFixed(2));
		bar.dataset.glass = 'lens';
	};

	/** How light the page is at a point under the bar: a picture there, or the first solid background. */
	const lightAt = (x: number, y: number) => {
		const under = document.elementsFromPoint(x, y).find((el) => !el.closest('.header-wrap'));
		for (let el: Element | null = under ?? null; el && el !== root; el = el.parentElement) {
			if (el instanceof HTMLImageElement) {
				const l = pictureLight(el, x, y);
				if (l !== null) return l;
			}
			const c = rgbaOf(getComputedStyle(el).backgroundColor);
			if (c && c[3] > 0.5) return luminance(c);
		}
		return luminance(rgbaOf(getComputedStyle(document.body).backgroundColor) ?? [1, 1, 1]);
	};

	/** Whether what passes under the bar is dark, waiting for a clear change before it flips. */
	const tone = () => {
		if (root.dataset.theme === 'dark' || solid.matches) {
			delete bar.dataset.tone;
			return;
		}
		// The bar spans the page, so it looks at seven points and goes by the middle one: a gap between
		// two dark pictures does not keep it light.
		const r = bar.getBoundingClientRect();
		const seen = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((f) => lightAt(r.left + r.width * f, r.top + r.height / 2));
		const lum = seen.sort((a, b) => a - b)[3] ?? 1;
		const now = lum < 0.32 ? 'dark' : lum > 0.45 ? 'light' : (bar.dataset.tone ?? 'light');
		if (bar.dataset.tone !== now) bar.dataset.tone = now;
	};

	// Finding what is under the bar asks the page for its elements, too much for every frame. The last
	// look comes after the page stops, so the bar ends on what is under it then.
	let toning = 0;
	const toneSoon = () => {
		if (toning) return;
		toning = window.setTimeout(() => {
			toning = 0;
			tone();
		}, TONE_EVERY);
	};
	onCopy = toneSoon;
	addEventListener('scroll', toneSoon, { passive: true });
	addEventListener('load', toneSoon);
	new MutationObserver(toneSoon).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

	let last = '';
	new ResizeObserver(() => {
		const r = bar.getBoundingClientRect();
		const size = `${Math.round(r.width)}x${Math.round(r.height)}`;
		if (size === last) return;
		last = size;
		shape();
		toneSoon();
	}).observe(bar);
	tone();
}
