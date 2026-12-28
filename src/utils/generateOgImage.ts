import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { html } from 'satori-html';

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

// Each cut matches the theme it is shown in: ink on white for light, white on
// near-black for dark.
const ACCENT = {
    light: {
        solid: '#000000', soft: 'rgba(0, 0, 0, 0.06)',
        bg: '#ffffff', title: '#000000', name: '#000000', muted: '#747474',
        tileText: '#ffffff',
    },
    dark: {
        solid: '#ffffff', soft: 'rgba(255, 255, 255, 0.10)',
        bg: '#1a1a1a', title: '#ffffff', name: '#ffffff', muted: '#b3b3b3',
        tileText: '#000000',
    },
} as const;

export type OgTheme = keyof typeof ACCENT;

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
    const textToLoad = safeTitle + safeSubtitle + "Jitendra Verma Portfolio ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@";
    const [fontDataRegular, fontDataBold] = await Promise.all([
        loadGoogleFont("Nunito", textToLoad),
        loadGoogleFont("Nunito:wght@700", textToLoad),
    ]);

    const markupString = `
        <div style="background-color: ${accent.bg}; width: 100%; height: 100%; display: flex; flex-direction: column; font-family: 'Nunito';">
            <div style="display: flex; flex-direction: column; justify-content: space-between; padding: 80px; flex: 1;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; padding: 12px 28px; background-color: ${accent.soft}; border-radius: 999px; border: 2px solid ${accent.solid};">
                        <span style="color: ${accent.solid}; font-size: 26px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;">
                            ${safeSubtitle}
                        </span>
                    </div>
                </div>

                <div style="display: flex; color: ${accent.title}; font-size: ${titleSize(safeTitle)}px; font-weight: 700; line-height: 1.14; letter-spacing: -0.02em; max-width: 1040px; max-height: 330px; overflow: hidden;">
                    ${safeTitle}
                </div>

                <div style="display: flex; justify-content: space-between; align-items: flex-end;">
                    <div style="display: flex; flex-direction: column;">
                        <span style="color: ${accent.muted}; font-size: 28px; font-weight: 400;">Portfolio</span>
                        <span style="color: ${accent.name}; font-size: 34px; font-weight: 700;">Jitendra Verma</span>
                    </div>
                    <div style="display: flex; align-items: center; justify-content: center; width: 84px; height: 84px; background-color: ${accent.solid}; border-radius: 22px;">
                        <span style="color: ${accent.tileText}; font-size: 46px; font-weight: 700;">@</span>
                    </div>
                </div>
            </div>
            <div style="display: flex; height: 16px; background-color: ${accent.solid}; width: 100%;"></div>
        </div>
    `;

    const svg = await satori(html(markupString), {
        width: 1200,
        height: 630,
        fonts: [
            { name: "Nunito", data: fontDataRegular, weight: 400, style: "normal" },
            { name: "Nunito", data: fontDataBold, weight: 700, style: "normal" }
        ],
    });

    // satori already emits every glyph as a path, so scanning the machine's fonts
    // only costs time: about 1.3s per poster against 10ms, for the same bytes.
    const resvg = new Resvg(svg, { font: { loadSystemFonts: false } });
    const pngData = resvg.render();
    return new Uint8Array(pngData.asPng());
}
