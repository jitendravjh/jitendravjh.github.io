// Flat graphics for the preview cards, drawn in a 430 x 430 box from the site's palette and shapes:
// round corners, thick round strokes and a solid block set off behind.
const TEA = '#C8D69B';
const VANILLA = '#F6E6A5';
const BLUE = '#3971B8';
const IVORY = '#FBFCEE';
const OLIVE = '#343B1B';

const box = (x: number, y: number, w: number, h: number, r: number, fill: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const stroke = (d: string, color: string, width: number) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const raised = (x: number, y: number, w: number, h: number, r: number, fill: string, behind = TEA, by = 18) =>
    box(x + by, y + by, w, h, r, behind) + box(x, y, w, h, r, fill);

// a browser window, a phone and a branch: web, mobile and open source
const home = [
    raised(6, 24, 350, 256, 30, BLUE),
    dot(42, 58, 8, VANILLA), dot(68, 58, 8, TEA), dot(94, 58, 8, IVORY),
    stroke('M98 128 58 168l40 40M206 128l40 40-40 40', VANILLA, 18), stroke('M168 116 136 220', IVORY, 18),
    raised(286, 150, 122, 236, 28, VANILLA, OLIVE, 0),
    box(304, 176, 86, 66, 14, BLUE), box(304, 258, 86, 14, 7, OLIVE), box(304, 284, 56, 14, 7, TEA), box(304, 330, 86, 32, 16, BLUE),
    stroke('M22 392H250M74 392c34 0 26-50 60-50h10c34 0 26 50 60 50', BLUE, 10),
    ...[[22, 392], [139, 342], [250, 392]].map(([x, y]) => dot(x, y, 17, BLUE) + dot(x, y, 9, VANILLA)),
].join('');

const projects = [
    raised(6, 10, 184, 184, 38, BLUE, TEA, 14),
    box(44, 68, 74, 68, 16, VANILLA), shape('M126 94l28-18a4 4 0 0 1 6 4v44a4 4 0 0 1-6 4l-28-18z', VANILLA),
    raised(222, 10, 184, 184, 38, VANILLA, TEA, 14),
    shape('M314 148c-34-24-52-42-52-62 0-34 40-38 52-12 12-26 52-22 52 12 0 20-18 38-52 62z', BLUE),
    raised(6, 226, 184, 184, 38, TEA, VANILLA, 14),
    stroke('M72 316v-20a26 26 0 0 1 52 0v20', OLIVE, 14), box(52, 308, 92, 68, 18, OLIVE), dot(98, 342, 10, TEA),
    raised(222, 226, 184, 184, 38, BLUE, TEA, 14),
    shape('M290 276a8 8 0 0 1 12-7l68 41a9 9 0 0 1 0 16l-68 41a8 8 0 0 1-12-7z', VANILLA),
].join('');

const blog = [
    raised(26, 10, 300, 390, 32, VANILLA),
    box(62, 52, 170, 30, 15, BLUE),
    ...[[112, 228], [142, 196], [172, 214]].map(([y, w]) => box(62, y, w, 14, 7, OLIVE)),
    box(62, 212, 228, 96, 18, TEA), shape('M62 290l56-42 44 30 52-44 76 58a18 18 0 0 1-18 16H80a18 18 0 0 1-18-18z', BLUE), dot(112, 236, 11, IVORY),
    box(62, 330, 120, 14, 7, OLIVE),
    `<g transform="rotate(38 320 280)">${box(292, 120, 56, 206, 14, BLUE)}${box(292, 120, 56, 38, 14, OLIVE)}${shape('M292 316h56l-28 62z', IVORY)}${shape('M309 354h22l-11 24z', OLIVE)}</g>`,
].join('');

const mesh = (() => {
    const at = (r: number, deg: number) => [205 + r * Math.cos((deg * Math.PI) / 180), 205 + r * Math.sin((deg * Math.PI) / 180)];
    const o = [-90, -30, 30, 90, 150, 210].map((deg) => at(196, deg));
    const i = [30, 150, 270].map((deg) => at(112, deg));
    const faces: [number[][], string][] = [
        [[i[0], i[1], i[2]], VANILLA],
        [[i[2], i[0], o[1]], BLUE], [[i[0], i[1], o[3]], BLUE], [[i[1], i[2], o[5]], TEA],
        [[o[0], o[1], i[2]], TEA], [[o[1], o[2], i[0]], VANILLA], [[o[2], o[3], i[0]], OLIVE],
        [[o[3], o[4], i[1]], VANILLA], [[o[4], o[5], i[1]], OLIVE], [[o[5], o[0], i[2]], BLUE],
    ];
    const path = (points: number[][]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
    return [
        `<path d="${path(o)}" transform="translate(20 20)" fill="${TEA}" stroke="${TEA}" stroke-width="12" stroke-linejoin="round"/>`,
        ...faces.map(([points, fill]) => `<path d="${path(points)}" fill="${fill}" stroke="${IVORY}" stroke-width="9" stroke-linejoin="round"/>`),
        ...[...o, ...i].map(([x, y]) => dot(x, y, 15, IVORY) + dot(x, y, 9, BLUE)),
    ].join('');
})();

const phone = [
    raised(92, 6, 216, 400, 44, BLUE),
    box(110, 26, 180, 360, 28, IVORY), box(168, 40, 64, 14, 7, BLUE),
    box(128, 76, 144, 88, 18, VANILLA), dot(160, 120, 18, BLUE), box(190, 104, 62, 12, 6, OLIVE), box(190, 126, 40, 12, 6, OLIVE),
    box(128, 180, 64, 64, 18, TEA), box(208, 180, 64, 64, 18, BLUE),
    box(128, 262, 144, 14, 7, OLIVE), box(128, 288, 96, 14, 7, TEA), box(128, 328, 144, 40, 20, BLUE),
    raised(270, 236, 136, 68, 34, VANILLA, OLIVE, 0), dot(370, 270, 24, BLUE),
    box(6, 132, 126, 84, 28, VANILLA), shape('M40 206h44l-36 34z', VANILLA), dot(40, 174, 9, OLIVE), dot(69, 174, 9, OLIVE), dot(98, 174, 9, OLIVE),
].join('');

export const GRAPHICS = { home, projects, blog, mesh, phone };
export type OgGraphic = keyof typeof GRAPHICS;
