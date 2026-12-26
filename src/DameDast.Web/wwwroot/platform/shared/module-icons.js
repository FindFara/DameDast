const artwork = Object.freeze({
  damedast: "/icons/modules/damedast.webp",
  dastpor: "/icons/modules/dastpor.webp",
  sarosamoon: "/icons/modules/sarosamoon.webp",
  sarzaboon: "/icons/modules/sarzaboon.webp",
});

/** Shared artwork for product identity; section and action icons stay independent. */
export function moduleIcon(key, fallback = () => "", glyph = key) {
  const src = Object.hasOwn(artwork, key) ? artwork[key] : null;
  return src
    ? `<img class="module-artwork" src="${src}" width="44" height="44" alt="" aria-hidden="true" decoding="async">`
    : fallback(glyph);
}
