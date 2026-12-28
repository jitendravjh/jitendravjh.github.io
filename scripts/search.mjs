// Builds the search index in dist/pagefind. Posts published elsewhere have no page
// here to crawl, so they are added from their frontmatter.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import * as pagefind from 'pagefind';

const site = process.argv[2] ?? 'dist';
const posts = 'src/content/blog';

const check = ({ errors, ...rest }) => {
	if (errors.length) throw new Error(errors.join('\n'));
	return rest;
};

const { index } = check(await pagefind.createIndex());
const { page_count } = check(await index.addDirectory({ path: site }));

let external = 0;
for (const file of readdirSync(posts).filter((f) => /\.mdx?$/.test(f))) {
	const { frontmatter } = parseFrontmatter(readFileSync(join(posts, file), 'utf8'));
	if (!frontmatter.externalUrl) continue;
	const { title, description, externalUrl, tags = [] } = frontmatter;
	check(
		await index.addCustomRecord({
			url: externalUrl,
			content: [title, description, ...tags].join('. '),
			language: 'en',
			meta: { title },
		}),
	);
	external++;
}

check(await index.writeFiles({ outputPath: join(site, 'pagefind') }));
await pagefind.close();
console.log(`[search] indexed ${page_count} pages and ${external} external posts`);
