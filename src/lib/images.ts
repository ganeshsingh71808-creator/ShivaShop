export const STORE_IMAGES = {
  hero: '/src/assets/images/hero_indian_grocery_1798476053589.jpg',
  grainsAtta: '/src/assets/images/cat_grains_atta_1798476053503.jpg',
  dalSpices: '/src/assets/images/cat_dal_spices_1798476054612.jpg',
  oilGhee: '/src/assets/images/cat_oil_ghee_1798476055209.jpg',
  teaSnacks: '/src/assets/images/cat_tea_snacks_1798476055291.jpg',
  homeDairy: '/src/assets/images/cat_home_dairy_1798476055864.jpg',
} as const;

export function safeImageSrc(src: string | undefined, fallback: string = STORE_IMAGES.grainsAtta): string {
  if (!src) return fallback;
  const trimmed = src.trim();
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') return trimmed;
  } catch {
    // ignore invalid url
  }
  return fallback;
}
