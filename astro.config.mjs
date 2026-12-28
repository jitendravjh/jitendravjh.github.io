// @ts-check
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

// https://astro.build/config
export default defineConfig({
	site: 'https://jitendravjh.in',
	integrations: [mdx(), sitemap({ filter: (page) => !/\/(about|blog\/\d+)\/?$/.test(page) })],
	// about now lives on the homepage, old links still land somewhere useful
	redirects: {
		'/about': '/',
		// the blog used to be paginated
		'/blog/2': '/blog',
		'/blog/3': '/blog',
	},
	markdown: {
		shikiConfig: {
			themes: {
				light: 'github-light-default',
				dark: 'github-dark-default',
			},
		},
		processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
	},
	build: {
		inlineStylesheets: 'always',
	},
	vite: {
		// adds -webkit-backdrop-filter, which Safari needs before version 18
		build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
	},
});
