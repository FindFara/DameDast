const artwork = Object.freeze({
  damedast: "/icons/modules/damedast.png",
  dastpor: "/icons/modules/dastpor.png",
  sarosamoon: "/icons/modules/sarosamoon.jpg",
  sarzaboon: "/icons/modules/sarzaboon.png",
});

/** Shared artwork for product identity; section and action icons stay independent. */
export function moduleIcon(key, fallback = () => "", glyph = key) {
  const src = Object.hasOwn(artwork, key) ? artwork[key] : null;
  return src
    ? `<img class="module-artwork" src="${src}" width="44" height="44" alt="" aria-hidden="true" decoding="async">`
    : fallback(glyph);
}
