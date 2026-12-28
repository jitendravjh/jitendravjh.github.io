import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { generateOgImage, type OgTheme } from "../utils/generateOgImage";
import { SITE_HANDLE } from "../consts";

type OgPage = { route: string; title: string; subtitle: string };

export async function getStaticPaths() {
    const posts = await getCollection('blog');

    // Base static pages
    const staticPages: OgPage[] = [
        // the card already signs off with "Portfolio / Jitendra Verma", so the
        // headline and pill carry something else
        { route: 'og', title: SITE_HANDLE, subtitle: 'Software Developer' },
        { route: 'projects', title: 'Projects', subtitle: 'Selected Work' },
        { route: 'blog', title: 'Blog', subtitle: 'Writing' },
    ];

    // Dynamic blog posts
    const blogPages: OgPage[] = posts.map((post) => ({
        route: `blog/${post.id}`,
        title: post.data.title,
        subtitle: 'Blog Post',
    }));

    // Each image is rendered twice so the poster's accent can follow the site
    // theme: `<name>.png` is the dark/yellow one (also what social previews get)
    // and `<name>-light.png` is the green one shown in light mode.
    return [...staticPages, ...blogPages].flatMap((page) =>
        (['dark', 'light'] as const).map((theme) => ({
            params: { route: theme === 'dark' ? page.route : `${page.route}-light` },
            props: { title: page.title, subtitle: page.subtitle, theme },
        })),
    );
}

export const GET: APIRoute = async ({ props }) => {
    return new Response(
        await generateOgImage(props.title as string, props.subtitle as string, props.theme as OgTheme),
        { headers: { "Content-Type": "image/png" } },
    );
};
