import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { html } from 'satori-html';
import sharp from 'sharp';
import favicon from '../../public/favicon.svg?raw';
import { GRAPHICS, type OgGraphic } from './ogGraphics';

// Every page is rendered twice (dark + light) from the same text, so the two
// renders would otherwise fetch the same two fonts twice.
const fontCache = new Map<string, Promise<ArrayBuffer>>();

function loadGoogleFont(font: string, text: string) {
    // Google keys the subset on the characters asked for, so ordering and
    // repeats would split the cache between pages that need the same glyphs.
    const charset = [...new Set(text)].sort().join('');
    const API = `https://fonts.googleapis.com/css2?family=${font}&text=${encodeURIComponent(charset)}`;
    const cached = fontCache.get(API);
    if (cached) return cached;

    const pending = (async () => {
        const css = await (await fetch(API, {
            headers: { "User-Agent": "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1" }
        })).text();
        const resource = css.match(/src: url\((.+)\) format\('(opentype|truetype)'\)/);
        if (!resource) throw new Error("Failed to download dynamic font");
        const res = await fetch(resource[1]);
        return res.arrayBuffer();
    })();

    fontCache.set(API, pending);
    pending.catch(() => fontCache.delete(API));
    return pending;
}

// The markup below is assembled as a string and then parsed, so anything a
// value carries that the parser would read as a tag has to go first. Entities
// are no help: ultrahtml does not decode them, so `&lt;` would draw literally.
const plain = (value: string) => value.replace(/[<>]/g, '');

// the page's own colours in each theme, see global.css
const THEME = {
    light: { bg: '#FBFCEE', title: '#343B1B', text: '#474E2B', dots: '#D3DCAF', pill: '#F6E6A5', rule: '#3971B8', grain: 0.2 },
    dark: { bg: '#161614', title: '#FBFCEE', text: '#DEDFD3', dots: '#3A3B33', pill: '#2A2A25', rule: '#F6E6A5', grain: 0.4 },
} as const;
export type OgTheme = keyof typeof THEME;

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

// the page's paper, as shade over the flat colour. Each theme draws it once.
const drawPaper = (strength: number) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="5"/><feDiffuseLighting lighting-color="white" surfaceScale="1.6"><feDistantLight azimuth="45" elevation="60"/></feDiffuseLighting><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -${strength} 0 0 0 ${strength * 0.93}"/></filter><rect width="1200" height="630" filter="url(#p)"/></svg>`;
    return `data:image/png;base64,${Buffer.from(new Resvg(svg).render().asPng()).toString('base64')}`;
};
const papers = new Map<OgTheme, string>();
const paper = (theme: OgTheme) => {
    if (!papers.has(theme)) papers.set(theme, drawPaper(THEME[theme].grain));
    return papers.get(theme)!;
};

// The words get 600px beside the graphic, so longer titles step down to stay within four lines.
const titleSize = (title: string) =>
    title.length <= 16 ? 88 : title.length <= 34 ? 68 : title.length <= 50 ? 58 : title.length <= 68 ? 52 : 48;

// satori has no inline flow, so a line is a row of runs and [words] is the highlighted one
const line = (text: string) =>
    `<div style="display: flex; align-items: center;">${text
        .split(/(\[[^\]]+\])/)
        .filter(Boolean)
        .map((run, i) => run.startsWith('[')
            ? `<span style="padding: 0 8px 2px; margin-left: ${i ? 8 : 0}px; border-radius: 6px; background-color: #F6E6A5; color: #343B1B; font-weight: 800;">${run.slice(1, -1)}</span>`
            : `<span>${run}</span>`)
        .join('')}</div>`;

export async function generateOgImage({ title, subtitle, graphic, lines = [], theme }: {
    title: string;
    subtitle: string;
    graphic: OgGraphic;
    lines?: string[];
    theme: OgTheme;
}) {
    const color = THEME[theme];
    const safeTitle = plain(title);
    const site = new URL(import.meta.env.SITE).host;
    const textToLoad = safeTitle + subtitle.toUpperCase() + lines.join('') + site;
    const [medium, extraBold, mono] = await Promise.all([
        loadGoogleFont("Plus+Jakarta+Sans:wght@500", textToLoad),
        loadGoogleFont("Plus+Jakarta+Sans:wght@800", textToLoad),
        loadGoogleFont("JetBrains+Mono:wght@600", textToLoad),
    ]);

    // words on the left, the graphic is placed on the right below
    const markupString = `
        <div style="display: flex; width: 100%; height: 100%; font-family: 'Plus Jakarta Sans';">
            <div style="position: absolute; top: 60px; left: 72px; width: 600px; height: 492px; display: flex; flex-direction: column; justify-content: space-between;">
                <div style="display: flex;">
                    <div style="display: flex; align-items: center; padding: 11px 24px; border: 2px solid ${color.rule}; border-radius: 999px; background-color: ${color.pill};">
                        <div style="display: flex; width: 14px; height: 14px; margin-right: 14px; border-radius: 4px; background-color: #3971B8;"></div>
                        <span style="font-family: 'JetBrains Mono'; color: ${color.title}; font-size: 22px; font-weight: 600; letter-spacing: 0.08em;">${subtitle.toUpperCase()}</span>
                    </div>
                </div>
                <div style="display: flex; flex-direction: column;">
                    <div style="display: flex; color: ${color.title}; font-size: ${titleSize(safeTitle)}px; font-weight: 800; line-height: 1.08; letter-spacing: -0.035em;">${safeTitle}</div>
                    ${lines.length ? `<div style="display: flex; flex-direction: column; margin-top: 22px; color: ${color.text}; font-size: 32px; font-weight: 500; line-height: 1.4; letter-spacing: -0.01em;">${lines.map(line).join('')}</div>` : ''}
                </div>
                <div style="display: flex; align-items: center;">
                    <div style="display: flex; width: 56px; height: 56px;"></div>
                    <span style="margin-left: 16px; color: ${color.title}; font-size: 28px; font-weight: 800; letter-spacing: -0.01em;">${site}</span>
                </div>
            </div>
        </div>
    `;

    const words = await satori(html(markupString), {
        width: 1200,
        height: 630,
        fonts: [
            { name: "Plus Jakarta Sans", data: medium, weight: 500, style: "normal" },
            { name: "Plus Jakarta Sans", data: extraBold, weight: 800, style: "normal" },
            { name: "JetBrains Mono", data: mono, weight: 600, style: "normal" },
        ],
    });

    // The images go in after satori: its markup parser takes seconds on long data URIs.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
        <rect width="1200" height="630" fill="${color.bg}"/>
        <image xlink:href="${paper(theme)}" width="1200" height="630"/>
        <pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="2" fill="${color.dots}"/></pattern>
        <rect width="1200" height="630" fill="url(#dots)"/>
        <rect y="614" width="1200" height="16" fill="#3971B8"/>
        <g transform="translate(702 92)">${GRAPHICS[graphic]}</g>
        <image xlink:href="${dataUri(favicon)}" x="72" y="496" width="56" height="56"/>
        ${words}
    </svg>`;

    // satori already emits every glyph as a path, so scanning the machine's fonts
    // only costs time: about 1.3s per poster against 10ms, for the same bytes.
    const resvg = new Resvg(svg, { font: { loadSystemFonts: false } });
    const pngData = resvg.render();
    // the grain makes a full colour PNG about 600 KB, which some apps are slow to show or skip
    return new Uint8Array(await sharp(pngData.asPng()).png({ palette: true, quality: 90 }).toBuffer());
}
