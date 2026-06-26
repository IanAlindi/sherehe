// Return a small, fast-loading thumbnail for an event poster.
//
// Mookh/Ticketsasa posters are served full-resolution with no resize params, so
// dropping 100+ of them straight onto the map is slow and leaves pins blank
// while they load. We route those through the free wsrv.nl image proxy to get
// tiny WebP thumbnails. Unsplash already supports sizing via query params.
export function thumb(url: string | undefined, w: number, h?: number): string | undefined {
  if (!url) return undefined;
  if (url.includes("images.unsplash.com")) {
    return url.replace(/([?&])w=\d+/, `$1w=${w}`);
  }
  const size = `&w=${w}${h ? `&h=${h}` : ""}&fit=cover`;
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}${size}&output=webp&q=72`;
}
