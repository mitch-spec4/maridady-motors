/**
 * Car photos in public/images/(demo|representative)/<id>/<n>.webp ship pre-sized (<n>-320.webp, <n>-640.webp and the
 * full <n>.webp), so they are served straight from the CDN instead of going through image optimisation.
 */
const sized = /^\/images\/(demo|representative)\/[^/]+\/\d+\.webp$/;
const photoLoader = ({ src, width }: { src: string; width: number }) =>
  width <= 384 ? src.replace(/\.webp$/, "-320.webp") : width <= 640 ? src.replace(/\.webp$/, "-640.webp") : src;
export const loaderFor = (src: string) => (sized.test(src) ? photoLoader : undefined);
