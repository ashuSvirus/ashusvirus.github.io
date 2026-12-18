import {getCollection, type CollectionEntry} from 'astro:content';

/** The site's base path: '' at the root, '/portfolio' for the preview. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** A root-relative path with the base in front. */
export const href = (path: string) => `${base}${path}`;

export type Post = CollectionEntry<'posts'>;
/** A post's path without the base: its old Jekyll URL if it has one. */
export const postPath = (p: Post) => p.data.url ?? `/writing/${p.id}/`;
/** All posts, newest first. */
export const allPosts = async () => (await getCollection('posts')).sort((a, b) => +b.data.date - +a.data.date);
/** Dates as the reader sees them, in India time, where they were written. */
export const longDate = (d: Date) => d.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'});
