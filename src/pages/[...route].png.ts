import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { generateOgImage, type OgTheme } from "../utils/generateOgImage";
import type { OgGraphic } from "../utils/ogGraphics";
import { INTRO } from "../consts";

type OgPage = { route: string; title: string; subtitle: string; graphic: OgGraphic; lines?: string[] };

const graphicFor = (tags: string[] = []): OgGraphic =>
    tags.includes('julia') ? 'mesh' : tags.includes('flutter') ? 'phone' : 'blog';

export async function getStaticPaths() {
    const posts = await getCollection('blog');

    // Base static pages
    const staticPages: OgPage[] = [
        // words in [brackets] get the vanilla highlight, as in the home page headline
        { route: 'og', title: INTRO.name, subtitle: 'Software Developer', graphic: 'home', lines: ['I build mobile and web apps,', 'and contribute to [open source].'] },
        { route: 'projects', title: 'Projects', subtitle: 'Work', graphic: 'projects', lines: ['Apps, games and', 'open-source work.'] },
        { route: 'blog', title: 'Blog', subtitle: 'Writing', graphic: 'blog', lines: ['Notes, tutorials and articles', "on what I'm building."] },
    ];

    // Dynamic blog posts
    const blogPages: OgPage[] = posts.map((post) => ({
        route: `blog/${post.id}`,
        title: post.data.title,
        subtitle: 'Blog Post',
        graphic: graphicFor(post.data.tags),
    }));

    // Each card has a dark cut, `<name>.png`, and a light one, `<name>-light.png`,
    // which is what social previews get.
    return [...staticPages, ...blogPages].flatMap((page) =>
        (['dark', 'light'] as const).map((theme) => ({
            params: { route: theme === 'dark' ? page.route : `${page.route}-light` },
            props: { ...page, theme },
        })),
    );
}

export const GET: APIRoute<OgPage & { theme: OgTheme }> = async ({ props }) => {
    return new Response(await generateOgImage(props), { headers: { "Content-Type": "image/png" } });
};
