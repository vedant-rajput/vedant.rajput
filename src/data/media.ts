/*
  Optional media. Drop files in and they appear; leave them out and the site
  uses what it has. Nothing is requested at runtime that might not exist.

  src/assets/portrait.(jpg|png|webp)   a photo, drawn in particles in About
  src/assets/clips/<project id>.(mp4|webm)   a short silent loop for a project card
  src/assets/clips/<project id>.(jpg|png|webp)   its poster frame
*/
const portraits = import.meta.glob<string>("../assets/portrait.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

export const PORTRAIT_URL: string | undefined = Object.values(portraits)[0];

const videos = import.meta.glob<string>("../assets/clips/*.{mp4,webm}", {
  eager: true,
  query: "?url",
  import: "default",
});
const posters = import.meta.glob<string>("../assets/clips/*.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

const byName = (files: Record<string, string>, id: string) =>
  Object.entries(files).find(([path]) => path.split("/").pop()?.split(".")[0] === id)?.[1];

export function clipFor(id: string): { src: string; poster?: string } | null {
  const src = byName(videos, id);
  return src ? { src, poster: byName(posters, id) } : null;
}
