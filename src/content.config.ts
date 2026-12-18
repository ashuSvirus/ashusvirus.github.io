// Posts. Posts moved from the old Jekyll site keep their old URLs in `url`; new posts get /writing/<file name>/.
import {defineCollection, z} from 'astro:content';
import {glob} from 'astro/loaders';

const posts = defineCollection({
  loader: glob({pattern: '*.md', base: './src/content/posts'}),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string(),
    categories: z.string().optional(),
    url: z.string().optional(),
  }),
});

export const collections = {posts};
