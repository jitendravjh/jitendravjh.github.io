import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { html } from 'satori-html';
import { SITE_HANDLE, SITE_TITLE } from '../consts';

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

// Each cut matches the theme it is shown in: ivory and drab dark brown, with celtic blue
// and vanilla from the same matcha palette.
const ACCENT = {
    light: {
        bg: '#FBFCEE', title: '#343B1B', muted: '#636A45', dots: '#D3DCAF',
        pill: '#F6E6A5', rule: '#3971B8',
    },
    dark: {
        bg: '#1B1F0F', title: '#FBFCEE', muted: '#A9B086', dots: '#3D4520',
        pill: 'rgba(246, 230, 165, 0.14)', rule: '#F6E6A5',
    },
} as const;

const BLUE = '#3971B8';
const VANILLA = '#F6E6A5';

// the favicon's JV, for the badge
const MONOGRAM = `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M11 8v12.5a3.6 3.6 0 0 1-6.6 2M16.5 8 22 23.5 27.5 8" fill="none" stroke="${VANILLA}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
).toString('base64')}`;

export type OgTheme = keyof typeof ACCENT;

// satori does not tile gradients, so the footer's dot grid is drawn as its own image
const dotGrid = (color: string) =>
    `data:image/svg+xml;base64,${Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><pattern id="d" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="2" fill="${color}"/></pattern><rect width="1200" height="630" fill="url(#d)"/></svg>`,
    ).toString('base64')}`;

// 1040px of width fits roughly 21 characters a line at 88px, and the block is
// three lines tall, so longer titles step down instead of running past it.
const titleSize = (title: string) =>
    title.length <= 34 ? 88 : title.length <= 50 ? 76 : title.length <= 68 ? 64 : 54;

export async function generateOgImage(
    title: string,
    subtitle: string,
    theme: OgTheme = 'dark',
) {
    const accent = ACCENT[theme];
    const safeTitle = plain(title);
    const safeSubtitle = plain(subtitle);
    const site = new URL(import.meta.env.SITE).host;
    // the home card's headline is the handle itself, set like the footer's
    const isHandle = safeTitle === SITE_HANDLE;
    const textToLoad = safeTitle + safeSubtitle + safeSubtitle.toUpperCase() + SITE_TITLE + SITE_HANDLE + site;
    const [sansMedium, sansExtraBold, monoSemiBold, monoBold] = await Promise.all([
        loadGoogleFont("Plus+Jakarta+Sans:wght@500", textToLoad),
        loadGoogleFont("Plus+Jakarta+Sans:wght@800", textToLoad),
        loadGoogleFont("JetBrains+Mono:wght@600", textToLoad),
        loadGoogleFont("JetBrains+Mono:wght@700", textToLoad),
    ]);

    // satori paints absolute elements last, so the content is the layer above the dots
    const markupString = `
        <div style="background-color: ${accent.bg}; width: 100%; height: 100%; display: flex; flex-direction: column; font-family: 'Plus Jakarta Sans';">
            <img src="${dotGrid(accent.dots)}" width="1200" height="630" />
            <div style="position: absolute; top: 0; left: 0; width: 1200px; height: 630px; display: flex; flex-direction: column;">
                <div style="display: flex; flex-direction: column; justify-content: space-between; padding: 72px 80px; flex: 1;">
                    <div style="display: flex;">
                        <div style="display: flex; align-items: center; padding: 12px 26px; background-color: ${accent.pill}; border-radius: 999px; border: 2px solid ${accent.rule};">
                            <div style="display: flex; width: 14px; height: 14px; margin-right: 16px; background-color: ${BLUE}; border-radius: 4px;"></div>
                            <span style="font-family: 'JetBrains Mono'; color: ${accent.title}; font-size: 24px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;">${safeSubtitle}</span>
                        </div>
                    </div>

                    <div style="display: flex; font-family: '${isHandle ? 'JetBrains Mono' : 'Plus Jakarta Sans'}'; color: ${accent.title}; font-size: ${isHandle ? 112 : titleSize(safeTitle)}px; font-weight: ${isHandle ? 700 : 800}; line-height: 1.14; letter-spacing: -0.02em; max-width: 1040px; max-height: 330px; overflow: hidden;">
                        ${safeTitle}
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center;">
                            <div style="display: flex; align-items: center; justify-content: center; width: 84px; height: 84px; margin-right: 24px; background-color: ${BLUE}; border-radius: 20px;">
                                <img src="${MONOGRAM}" width="84" height="84" />
                            </div>
                            <div style="display: flex; flex-direction: column;">
                                <span style="color: ${accent.title}; font-size: 32px; font-weight: 500;">${SITE_TITLE}</span>
                                <span style="font-family: 'JetBrains Mono'; color: ${accent.muted}; font-size: 24px; font-weight: 600;">${site}</span>
                            </div>
                        </div>
                        ${isHandle ? '' : `<span style="font-family: 'JetBrains Mono'; color: ${accent.title}; font-size: 30px; font-weight: 700;">${SITE_HANDLE}</span>`}
                    </div>
                </div>
                <div style="display: flex; height: 16px; background-color: ${BLUE}; width: 100%;"></div>
            </div>
        </div>
    `;

    const svg = await satori(html(markupString), {
        width: 1200,
        height: 630,
        fonts: [
            { name: "Plus Jakarta Sans", data: sansMedium, weight: 500, style: "normal" },
            { name: "Plus Jakarta Sans", data: sansExtraBold, weight: 800, style: "normal" },
            { name: "JetBrains Mono", data: monoSemiBold, weight: 600, style: "normal" },
            { name: "JetBrains Mono", data: monoBold, weight: 700, style: "normal" }
        ],
    });

    // satori already emits every glyph as a path, so scanning the machine's fonts
    // only costs time: about 1.3s per poster against 10ms, for the same bytes.
    const resvg = new Resvg(svg, { font: { loadSystemFonts: false } });
    const pngData = resvg.render();
    return new Uint8Array(pngData.asPng());
}
