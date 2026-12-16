/**
 * Bundled Local Visual Assets
 * Menggunakan standard Web API `new URL(..., import.meta.url).href` agar kompatibel
 * dengan ES Module browser murni maupun bundler Vite (`vite build`).
 * Token `asset:*` digunakan saat menyimpan gambar bawaan ke Firestore agar tetap
 * portabel lintas domain (localhost, AI Studio, GitHub Pages, dan Vercel).
 */

export const DEFAULT_ASSETS = {
  heroBanner: new URL('../assets/images/hero_dexx_garage_1797390222489.jpg', import.meta.url).href,
  maticHarian: new URL('../assets/images/motor_vario_sim_1797390221112.jpg', import.meta.url).href,
  maxiScooter: new URL('../assets/images/motor_nmax_sim_1797390223367.jpg', import.meta.url).href,
  beatStreet: new URL('../assets/images/motor_beat_street_sim_1797390224756.jpg', import.meta.url).href,
  advTouring: new URL('../assets/images/motor_adv_touring_sim_1797390224928.jpg', import.meta.url).href,
  sportKlasik: new URL('../assets/images/motor_sport_klasik_1797389769029.jpg', import.meta.url).href,
  trailAdventure: new URL('../assets/images/motor_trail_adventure_1797389768268.jpg', import.meta.url).href,
  helmIntercom: new URL('../assets/images/gear_helm_intercom_1797389768024.jpg', import.meta.url).href,
  galleryVespa: new URL('../assets/images/gallery_client_vespa_1797425333956.jpg', import.meta.url).href,
  galleryNmax: new URL('../assets/images/gallery_client_nmax_1797425333401.jpg', import.meta.url).href,
  galleryTrail: new URL('../assets/images/gallery_client_trail_1797425336516.jpg', import.meta.url).href,
};

const ASSET_FILENAME_MATCHERS = [
  ['hero_dexx_garage_1797390222489', 'heroBanner'],
  ['hero_rental_motor_1797389766724', 'heroBanner'],
  ['motor_vario_sim_1797390221112', 'maticHarian'],
  ['motor_matic_harian_1797389766314', 'maticHarian'],
  ['motor_nmax_sim_1797390223367', 'maxiScooter'],
  ['motor_maxi_scooter_1797389766991', 'maxiScooter'],
  ['motor_beat_street_sim_1797390224756', 'beatStreet'],
  ['motor_adv_touring_sim_1797390224928', 'advTouring'],
  ['motor_sport_klasik_1797389769029', 'sportKlasik'],
  ['motor_trail_adventure_1797389768268', 'trailAdventure'],
  ['gear_helm_intercom_1797389768024', 'helmIntercom'],
  ['gallery_client_vespa_1797425333956', 'galleryVespa'],
  ['gallery_client_nmax_1797425333401', 'galleryNmax'],
  ['gallery_client_trail_1797425336516', 'galleryTrail'],
];

export function getCategoryFallbackAsset(category) {
  switch (category) {
    case 'Maxi Scooter':
      return DEFAULT_ASSETS.maxiScooter;
    case 'Sport & Klasik':
      return DEFAULT_ASSETS.sportKlasik;
    case 'Trail':
      return DEFAULT_ASSETS.trailAdventure;
    case 'Aksesoris':
      return DEFAULT_ASSETS.helmIntercom;
    case 'Matic Harian':
    default:
      return DEFAULT_ASSETS.maticHarian;
  }
}

function isSafeDataImageUrl(value) {
  return /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(value);
}

function isDangerousScheme(value) {
  const lower = value.toLowerCase();
  return lower.startsWith('javascript:') || lower.startsWith('vbscript:') || (lower.startsWith('data:') && !isSafeDataImageUrl(value));
}

/**
 * Mengubah nilai URL aset runtime menjadi token portabel `asset:<key>` jika merupakan aset bawaan.
 * @param {string} src
 * @returns {string}
 */
export function toStorableAssetValue(src) {
  const value = String(src || '').trim();
  if (!value || isDangerousScheme(value)) return '';
  if (value.startsWith('data:')) return value;

  for (const [key, runtimeUrl] of Object.entries(DEFAULT_ASSETS)) {
    if (value === `asset:${key}` || value === runtimeUrl) {
      return `asset:${key}`;
    }
  }
  for (const [prefix, key] of ASSET_FILENAME_MATCHERS) {
    if (value.includes(prefix)) {
      return `asset:${key}`;
    }
  }
  return value;
}

const LEGACY_CAMPING_ASSET_PREFIXES = [
  'hero_camping_expedition_',
  'gear_tent_dome_',
  'gear_carrier_backpack_',
  'gear_cooking_set_',
  'gear_sleeping_bag_',
  'gear_trekking_poles_',
  'gear_lantern_lamp_',
];

/**
 * Menyelesaikan token `asset:<key>` atau URL aset lama ke URL aset aktif pada domain saat ini.
 * @param {string} storedValue
 * @param {string} fallbackUrl
 * @returns {string}
 */
export function resolveAssetUrl(storedValue, fallbackUrl = '') {
  const value = String(storedValue || '').trim();
  if (!value || isDangerousScheme(value)) return fallbackUrl;
  if (value.startsWith('data:')) return value;

  if (value.startsWith('asset:')) {
    const key = value.slice('asset:'.length);
    if (DEFAULT_ASSETS[key]) return DEFAULT_ASSETS[key];
    return fallbackUrl;
  }
  for (const [prefix, key] of ASSET_FILENAME_MATCHERS) {
    if (value.includes(prefix) && DEFAULT_ASSETS[key]) {
      return DEFAULT_ASSETS[key];
    }
  }
  if (LEGACY_CAMPING_ASSET_PREFIXES.some((prefix) => value.includes(prefix))) {
    return fallbackUrl;
  }
  return value;
}
