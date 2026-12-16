/**
 * DataManager (Firebase Firestore + Real-Time Sync)
 * Mengelola seluruh data CMS website (Beranda, Branding, Katalog Alat, Syarat & Ketentuan,
 * Kontak Basecamp, Media Sosial Opsional, dan Tema Default) di Firebase Firestore secara real-time,
 * serta menyimpan keranjang sementara dan preferensi tema pengunjung lokal di browser.
 */

import {
  DEFAULT_ASSETS,
  getCategoryFallbackAsset,
  resolveAssetUrl,
  toStorableAssetValue,
} from './assets.js';
import {
  CATEGORIES,
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_EXTRAS_CONFIG,
  hasAboutContent,
  normalizeCheckoutConfig,
  normalizeExtras,
  normalizeWhatsAppNumber,
} from './logic.js';
import {
  auth,
  db,
  googleProvider,
  OperationType,
  handleFirestoreError,
  testConnection,
  checkIsAdminUser,
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  writeBatch,
  serverTimestamp,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from './firebase.js';

export const CART_STORAGE_KEY = 'kala_rimba_outdoor_cart_v1';
export const THEME_STORAGE_KEY = 'kala_rimba_outdoor_theme_v1';
export const ADMIN_PIN_SESSION_KEY = 'kala_rimba_admin_pin_v1';

const ALLOWED_CATEGORIES = CATEGORIES.filter((c) => c !== 'Semua');

function clampString(value, maxLen, fallback = '') {
  const str = String(value ?? '').trim();
  if (!str && fallback) return String(fallback).slice(0, maxLen);
  return str.slice(0, maxLen);
}

function clampOptionalField(value, maxLen, fallbackIfMissing = '') {
  if (value === undefined || value === null) {
    return String(fallbackIfMissing ?? '').trim().slice(0, maxLen);
  }
  return String(value).trim().slice(0, maxLen);
}

function sanitizeId(rawId, prefix = 'item') {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 120);
  if (cleaned && /^[a-zA-Z0-9_\-]+$/.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const LEGACY_CAMPING_CATEGORIES = new Set(['Tenda', 'Carrier', 'Cooking Set', 'Sleeping Gear']);
const LEGACY_CAMPING_IDS = new Set([
  'gear-tenda-01',
  'gear-carrier-02',
  'gear-cook-03',
  'gear-sleep-04',
  'gear-pole-05',
  'gear-lamp-06',
  'gear-tenda-07',
]);
const LEGACY_CAMPING_ASSET_TOKENS = new Set([
  'asset:tentDome',
  'asset:carrier',
  'asset:cookingSet',
  'asset:sleepingBag',
  'asset:trekkingPoles',
  'asset:lanternLamp',
]);

function normalizeAllowedCategory(rawCategory) {
  const cleaned = String(rawCategory || '').trim().toLowerCase();
  const matched = ALLOWED_CATEGORIES.find((cat) => cat.toLowerCase() === cleaned);
  return matched || 'Matic Harian';
}

function parseCloudPrice(rawPrice) {
  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice)) {
    return Math.min(100000000, Math.max(1000, Math.round(rawPrice)));
  }
  const digits = String(rawPrice ?? '').replace(/[^0-9]/g, '');
  const parsed = Number(digits);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.min(100000000, Math.max(1000, Math.round(parsed)));
  }
  return 10000;
}

function isLegacyCampingSettings(data) {
  const brand = String(data?.brandName || '').trim();
  const heroImg = String(data?.heroImage || '');
  return brand === 'Kala Rimba Outdoor' || heroImg.includes('hero_camping_expedition');
}

function isLegacyCampingProduct(docId, data) {
  const img = String(data?.image || '');
  return (
    LEGACY_CAMPING_CATEGORIES.has(data?.category) ||
    LEGACY_CAMPING_IDS.has(String(docId || '')) ||
    LEGACY_CAMPING_ASSET_TOKENS.has(img) ||
    img.includes('gear_tent_') ||
    img.includes('gear_carrier_') ||
    img.includes('gear_cooking_') ||
    img.includes('gear_sleeping_') ||
    img.includes('gear_trekking_') ||
    img.includes('gear_lantern_')
  );
}

/**
 * Mengembalikan data awal (template default) Dexx Digital Rental Motor untuk tampilan pertama
 * sebelum database diinisialisasi maupun saat Admin melakukan reset pengaturan ke standar awal.
 */
export function createDefaultState() {
  return {
    settings: {
      brandName: 'Dexx Digital',
      logoDataUrl: '',
      heroImage: DEFAULT_ASSETS.heroBanner,
      heroEyebrow: 'Persewaan Motor Harian & Touring Terawat',
      heroHeadline: 'Sewa Motor Nyaman, Terawat, dan Siap Jalan Setiap Hari',
      heroTagline:
        'Armada matic harian, maxi scooter, trail, hingga motor klasik dengan servis rutin berkala, pajak aktif, serta bonus 2 helm SNI dan jas hujan. Pesan cepat langsung via WhatsApp.',
      heroPrimaryCta: 'Lihat Daftar Motor',
      heroSecondaryCta: 'Cek Syarat Sewa',
      catalogTitle: 'Katalog Armada Motor',
      catalogSubtitle: 'Pilih unit motor sesuai kebutuhan perjalanan Anda. Tarif berlaku per 24 jam masa sewa.',
      termsTitle: 'Syarat & Ketentuan Sewa',
      termsSubtitle: 'Ketentuan standar demi keamanan berkendara dan kenyamanan seluruh penyewa.',
      contactTitle: 'Garasi & Kontak Resmi',
      contactSubtitle: 'Konsultasi ketersediaan unit, layanan antar stasiun/hotel, atau pengambilan langsung di garasi Dexx Digital.',
      contactAddress: 'Jl. Ringroad Utara No. 88, Sleman, Daerah Istimewa Yogyakarta 55283',
      contactHours: 'Setiap hari, pukul 07.00 – 21.00 WIB',
      adminWhatsApp: '6281234567890',
      contactCtaLabel: 'Chat Admin Dexx Digital',
      footerNote: 'Seluruh hak cipta dilindungi.',
      defaultTheme: 'light',
      socialLinks: {
        instagram: '',
        tiktok: '',
        facebook: '',
        youtube: '',
        whatsapp: '',
      },
      checkoutConfig: normalizeCheckoutConfig(DEFAULT_CHECKOUT_CONFIG),
      extras: normalizeExtras(DEFAULT_EXTRAS_CONFIG),
    },
    testimonials: [
      {
        id: 'testi-01',
        sortOrder: 1,
        authorName: 'Raka Pratama',
        rentedUnit: 'Yamaha NMAX 155 Connected ABS',
        rating: 5,
        comment:
          'Unit NMAX bersih, tarikan halus, dan bannya masih tebal. Diantar tepat waktu ke Stasiun Tugu dan proses serah terimanya cepat sekali.',
      },
      {
        id: 'testi-02',
        sortOrder: 2,
        authorName: 'Siti Rahmawati',
        rentedUnit: 'Vespa Primavera 150 i-Get Retro',
        rating: 5,
        comment:
          'Helmnya bersih wangi dan dapat jas hujan lengkap. Nyaman banget buat keliling kota seharian tanpa khawatir kendala mesin.',
      },
      {
        id: 'testi-03',
        sortOrder: 3,
        authorName: 'Dimas Wijaya',
        rentedUnit: 'Honda Vario 125 CBS-ISS',
        rating: 5,
        comment:
          'Tarif transparan sesuai website, admin ramah dan responsif di WhatsApp. Sudah tiga kali sewa di Dexx Digital dan selalu puas.',
      },
    ],
    gallery: [
      {
        id: 'gal-01',
        sortOrder: 1,
        image: DEFAULT_ASSETS.galleryVespa,
        clientName: 'Nadia & Bagas',
        rentedUnit: 'Vespa Primavera 150 i-Get',
        caption:
          'Keliling kawasan kota sore hari pakai Vespa dari Dexx Digital. Unit super mulus, bersih, dan enak banget buat foto bareng!',
      },
      {
        id: 'gal-02',
        sortOrder: 2,
        image: DEFAULT_ASSETS.galleryNmax,
        clientName: 'Fajar Hidayat',
        rentedUnit: 'Yamaha NMAX 155 Connected',
        caption:
          'Touring santai rute perbukitan tanpa pegal. Suspensi empuk, bagasi lega, dan konsumsi BBM tetap irit.',
      },
      {
        id: 'gal-03',
        sortOrder: 3,
        image: DEFAULT_ASSETS.galleryTrail,
        clientName: 'Reno & Aditya',
        rentedUnit: 'Yamaha WR 155R Dual-Sport',
        caption:
          'Akhir pekan seru jelajah jalur alam bersama armada trail Dexx Digital yang terawat dan siap tempur.',
      },
    ],
    terms: [
      {
        id: 'term-01',
        sortOrder: 1,
        title: '01. Identitas & SIM C Aktif',
        description:
          'Menyerahkan e-KTP asli yang masih berlaku sebagai jaminan serta menunjukkan SIM C aktif saat serah terima unit motor.',
      },
      {
        id: 'term-02',
        sortOrder: 2,
        title: '02. Hitungan Durasi 24 Jam',
        description:
          'Tarif sewa dihitung per hari (24 jam sejak pengambilan). Keterlambatan pengembalian melebihi toleransi 2 jam dikenakan biaya tambahan sesuai ketentuan garasi.',
      },
      {
        id: 'term-03',
        sortOrder: 3,
        title: '03. Cek Kondisi & Kelengkapan',
        description:
          'Penyewa dan tim Dexx Digital memeriksa kondisi bodi, rem, lampu, ban, posisi BBM, STNK, serta kelengkapan 2 helm SNI dan jas hujan bersama sebelum jalan.',
      },
      {
        id: 'term-04',
        sortOrder: 4,
        title: '04. Booking & Pembayaran',
        description:
          'Konfirmasi jadwal melalui WhatsApp dengan uang muka minimal 30%–50% untuk mengamankan unit pada akhir pekan atau musim liburan.',
      },
    ],
    products: [
      {
        id: 'motor-matic-01',
        sortOrder: 1,
        name: 'Honda Vario 125 CBS-ISS (Matic Harian)',
        category: 'Matic Harian',
        pricePerDay: 85000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.maticHarian,
      },
      {
        id: 'motor-maxi-02',
        sortOrder: 2,
        name: 'Yamaha NMAX 155 Connected ABS',
        category: 'Maxi Scooter',
        pricePerDay: 140000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.maxiScooter,
      },
      {
        id: 'motor-klasik-03',
        sortOrder: 3,
        name: 'Vespa Primavera 150 i-Get Retro',
        category: 'Sport & Klasik',
        pricePerDay: 190000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.sportKlasik,
      },
      {
        id: 'motor-trail-04',
        sortOrder: 4,
        name: 'Yamaha WR 155R / Trail Dual-Sport',
        category: 'Trail',
        pricePerDay: 210000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.trailAdventure,
      },
      {
        id: 'motor-matic-05',
        sortOrder: 5,
        name: 'Honda Beat Street 110cc eSP',
        category: 'Matic Harian',
        pricePerDay: 70000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.beatStreet,
      },
      {
        id: 'motor-gear-06',
        sortOrder: 6,
        name: 'Helm Full Face + Intercom Bluetooth & Sarung Tangan',
        category: 'Aksesoris',
        pricePerDay: 35000,
        status: 'Tersedia',
        image: DEFAULT_ASSETS.helmIntercom,
      },
      {
        id: 'motor-maxi-07',
        sortOrder: 7,
        name: 'Honda ADV 160 Touring Edition',
        category: 'Maxi Scooter',
        pricePerDay: 160000,
        status: 'Habis',
        image: DEFAULT_ASSETS.advTouring,
      },
    ],
  };
}

export class DataManager {
  constructor() {
    this.state = createDefaultState();
    this.cart = this.loadCart();
    this.theme = this.loadTheme();
    this.listeners = new Set();

    // Status autentikasi & sinkronisasi Firestore
    this.authUser = null;
    this.isGoogleAdmin = false;
    this.isPinAdmin = false;
    this.adminPin = '';
    this.authReady = false;
    this.hasCloudSettings = false;
    this.hasCloudCheckout = false;
    this.hasCloudExtras = false;
    this.isLegacyCloudSeed = false;
    this.cloudPermissionDenied = false;
    this.cloudSettingsCreatedAt = null;
    this.cloudExtrasCreatedAt = null;
    this.cloudProductMap = new Map();
    this.cloudTermMap = new Map();
    this.cloudTestimonialMap = new Map();
    this.cloudGalleryMap = new Map();
    this.unsubscribers = [];
    this.dataUnsubscribers = [];

    this.initFirebaseSync();
  }

  get isAdmin() {
    return this.isGoogleAdmin || this.isPinAdmin;
  }

  handlePublicListenerError(error, operationType, path) {
    const code = String(error?.code || '');
    const msg = String(error?.message || error || '');
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      if (!this.cloudPermissionDenied) {
        this.cloudPermissionDenied = true;
        console.warn(
          `[Dexx Digital] Akses baca Firestore (${path}) ditolak. Publikasikan aturan firestore.rules di Firebase Console proyek motor-cd697 agar sinkronisasi cloud aktif.`
        );
      }
      return;
    }
    handleFirestoreError(error, operationType, path);
  }

  initFirebaseSync() {
    testConnection();

    // 1. Pantau status login Google Auth (opsional) & pulihkan sesi PIN tab aktif
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      this.authUser = user || null;
      this.isGoogleAdmin = user ? await checkIsAdminUser(user) : false;
      this.authReady = true;

      if (this.isAdmin) {
        try {
          await this.ensureCloudSeeded();
          if (this.cloudPermissionDenied) {
            this.attachDataListeners();
          }
        } catch (err) {
          console.warn('Gagal menginisialisasi data awal Firestore:', err?.message || err);
        }
      }
      this.notify();
    });
    this.unsubscribers.push(unsubAuth);

    try {
      const savedPin = window.sessionStorage.getItem(ADMIN_PIN_SESSION_KEY);
      if (savedPin && savedPin.length >= 4) {
        this.signInWithPin(savedPin, true).catch(() => {
          try {
            window.sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
          } catch {
            // Abaikan
          }
        });
      }
    } catch {
      // Abaikan
    }

    this.attachDataListeners();
  }

  attachDataListeners() {
    this.dataUnsubscribers.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // Abaikan
      }
    });
    this.dataUnsubscribers = [];
    this.cloudPermissionDenied = false;

    // 2. Real-time listener: Pengaturan situs (settings/main)
    const settingsRef = doc(db, 'settings', 'main');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (!snap.exists()) {
          this.hasCloudSettings = false;
          this.cloudSettingsCreatedAt = null;
          this.isLegacyCloudSeed = false;
          return;
        }
        const prevDefaultTheme = this.state.settings.defaultTheme;
        const data = snap.data();
        const defaults = createDefaultState().settings;

        this.hasCloudSettings = true;
        this.cloudSettingsCreatedAt = data.createdAt || null;

        if (isLegacyCampingSettings(data)) {
          this.isLegacyCloudSeed = true;
          const defaultsState = createDefaultState();
          this.state.settings = defaultsState.settings;
          this.state.products = defaultsState.products;
          this.state.terms = defaultsState.terms;
          this.notify();
          return;
        }
        this.isLegacyCloudSeed = false;

        this.state.settings = {
          ...defaults,
          brandName: clampString(data.brandName, 100, defaults.brandName),
          logoDataUrl: clampOptionalField(data.logoDataUrl, 350000, ''),
          heroImage:
            data.heroImage === ''
              ? ''
              : resolveAssetUrl(clampOptionalField(data.heroImage, 450000, defaults.heroImage), defaults.heroImage),
          heroEyebrow: clampOptionalField(data.heroEyebrow, 120, ''),
          heroHeadline: clampOptionalField(data.heroHeadline, 200, defaults.heroHeadline),
          heroTagline: clampOptionalField(data.heroTagline, 500, ''),
          heroPrimaryCta: clampOptionalField(data.heroPrimaryCta, 60, defaults.heroPrimaryCta),
          heroSecondaryCta: clampOptionalField(data.heroSecondaryCta, 60, defaults.heroSecondaryCta),
          catalogTitle: clampOptionalField(data.catalogTitle, 120, defaults.catalogTitle),
          catalogSubtitle: clampOptionalField(data.catalogSubtitle, 300, ''),
          termsTitle: clampOptionalField(data.termsTitle, 120, defaults.termsTitle),
          termsSubtitle: clampOptionalField(data.termsSubtitle, 300, ''),
          contactTitle: clampOptionalField(data.contactTitle, 120, defaults.contactTitle),
          contactSubtitle: clampOptionalField(data.contactSubtitle, 300, ''),
          contactAddress: clampOptionalField(data.contactAddress, 300, defaults.contactAddress),
          contactHours: clampOptionalField(data.contactHours, 120, defaults.contactHours),
          adminWhatsApp: normalizeWhatsAppNumber(data.adminWhatsApp) || defaults.adminWhatsApp,
          contactCtaLabel: clampOptionalField(data.contactCtaLabel, 80, defaults.contactCtaLabel),
          footerNote: clampOptionalField(data.footerNote, 200, ''),
          defaultTheme: data.defaultTheme === 'dark' ? 'dark' : 'light',
          socialLinks: {
            instagram: clampOptionalField(data.socialLinks?.instagram, 300, ''),
            tiktok: clampOptionalField(data.socialLinks?.tiktok, 300, ''),
            facebook: clampOptionalField(data.socialLinks?.facebook, 300, ''),
            youtube: clampOptionalField(data.socialLinks?.youtube, 300, ''),
            whatsapp: clampOptionalField(data.socialLinks?.whatsapp, 300, ''),
          },
          checkoutConfig: this.state.settings.checkoutConfig,
          extras: this.state.settings.extras,
        };

        // Ikuti defaultTheme dari cloud jika pengunjung belum memilih preferensi lokal
        // atau jika admin baru saja mengubah defaultTheme
        const hasVisitorPref = this.hasVisitorThemePreference();
        if (!hasVisitorPref || this.state.settings.defaultTheme !== prevDefaultTheme) {
          if (!hasVisitorPref) {
            this.theme = this.state.settings.defaultTheme;
          }
        }
        this.notify();
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.GET, 'settings/main');
      }
    );
    this.dataUnsubscribers.push(unsubSettings);

    // 2b. Real-time listener: Pengaturan Keranjang & Formulir Pemesanan (settings/checkout)
    const checkoutRef = doc(db, 'settings', 'checkout');
    const unsubCheckout = onSnapshot(
      checkoutRef,
      (snap) => {
        if (snap.exists()) {
          this.hasCloudCheckout = true;
          const data = snap.data();
          if (
            this.isLegacyCloudSeed &&
            data?.waMessageIntro === 'Saya ingin mengajukan pemesanan sewa alat camping dengan detail berikut:'
          ) {
            return;
          }
          this.state.settings.checkoutConfig = normalizeCheckoutConfig(
            data,
            DEFAULT_CHECKOUT_CONFIG
          );
          this.notify();
        } else {
          this.hasCloudCheckout = false;
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.GET, 'settings/checkout');
      }
    );
    this.dataUnsubscribers.push(unsubCheckout);

    // 2c. Real-time listener: Pengaturan Fitur Opsional (settings/extras)
    const extrasRef = doc(db, 'settings', 'extras');
    const unsubExtras = onSnapshot(
      extrasRef,
      (snap) => {
        if (snap.exists()) {
          this.hasCloudExtras = true;
          const data = snap.data();
          this.cloudExtrasCreatedAt = data.createdAt || null;
          this.state.settings.extras = normalizeExtras(data, DEFAULT_EXTRAS_CONFIG);
          this.notify();
        } else {
          this.hasCloudExtras = false;
          this.cloudExtrasCreatedAt = null;
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.GET, 'settings/extras');
      }
    );
    this.dataUnsubscribers.push(unsubExtras);

    // 3. Real-time listener: Koleksi Produk (/products)
    const productsQuery = query(
      collection(db, 'products'),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc')
    );
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        this.cloudProductMap.clear();
        const items = [];
        let hasLegacyItems = false;
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          this.cloudProductMap.set(docSnap.id, d);
          if (isLegacyCampingProduct(docSnap.id, d)) {
            hasLegacyItems = true;
          }
          const category = normalizeAllowedCategory(d.category);
          const rawImage = clampString(d.image, 450000, '');
          const upgradedImage =
            docSnap.id === 'motor-matic-05' && rawImage === 'asset:maticHarian'
              ? 'asset:beatStreet'
              : docSnap.id === 'motor-maxi-07' && rawImage === 'asset:maxiScooter'
                ? 'asset:advTouring'
                : rawImage;
          const statusNormalized =
            String(d.status || '').trim().toLowerCase() === 'habis' ? 'Habis' : 'Tersedia';
          items.push({
            id: docSnap.id,
            sortOrder: Number(d.sortOrder) || 0,
            name: clampString(d.name, 140, 'Unit Motor'),
            category,
            pricePerDay: parseCloudPrice(d.pricePerDay),
            status: statusNormalized,
            image: resolveAssetUrl(upgradedImage, getCategoryFallbackAsset(category)),
          });
        });

        if (hasLegacyItems) {
          this.isLegacyCloudSeed = true;
          this.state.products = createDefaultState().products;
          this.notify();
          return;
        }

        if (this.hasCloudSettings || items.length > 0) {
          this.state.products = items;
          // Sinkronkan keranjang: perbarui detail unit dan hapus item yang dihapus admin atau berstatus Habis
          const productMap = new Map(items.map((p) => [p.id, p]));
          let cartChanged = false;
          const nextCartItems = [];
          for (const cartItem of this.cart.items) {
            const latest = productMap.get(cartItem.productId);
            if (!latest || latest.status !== 'Tersedia') {
              cartChanged = true;
              continue;
            }
            if (
              cartItem.name !== latest.name ||
              cartItem.pricePerDay !== latest.pricePerDay ||
              cartItem.category !== latest.category ||
              cartItem.image !== latest.image
            ) {
              cartChanged = true;
              nextCartItems.push({
                ...cartItem,
                name: latest.name,
                category: latest.category,
                pricePerDay: latest.pricePerDay,
                image: latest.image,
              });
            } else {
              nextCartItems.push(cartItem);
            }
          }
          if (cartChanged) {
            this.cart.items = nextCartItems;
            this.saveCart();
          }
          this.notify();
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.LIST, 'products');
      }
    );
    this.dataUnsubscribers.push(unsubProducts);

    // 4. Real-time listener: Koleksi Syarat & Ketentuan (/terms)
    const termsQuery = query(
      collection(db, 'terms'),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc')
    );
    const unsubTerms = onSnapshot(
      termsQuery,
      (snap) => {
        this.cloudTermMap.clear();
        const items = [];
        let hasLegacyTerms = false;
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          this.cloudTermMap.set(docSnap.id, d);
          const descLower = String(d.description || '').toLowerCase();
          if (
            (d.title === '01. Jaminan Identitas' && descLower.includes('kartu mahasiswa aktif')) ||
            descLower.includes('alat camping') ||
            descLower.includes('basecamp')
          ) {
            hasLegacyTerms = true;
          }
          items.push({
            id: docSnap.id,
            sortOrder: Number(d.sortOrder) || 0,
            title: clampString(d.title, 120, 'Ketentuan'),
            description: clampString(d.description, 600, '-'),
          });
        });

        if (hasLegacyTerms || this.isLegacyCloudSeed) {
          this.state.terms = createDefaultState().terms;
          this.notify();
          return;
        }

        if (this.hasCloudSettings || items.length > 0) {
          this.state.terms = items;
          this.notify();
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.LIST, 'terms');
      }
    );
    this.dataUnsubscribers.push(unsubTerms);

    // 5. Real-time listener: Koleksi Testimoni (/testimonials)
    const testimonialsQuery = query(
      collection(db, 'testimonials'),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc')
    );
    const unsubTestimonials = onSnapshot(
      testimonialsQuery,
      (snap) => {
        this.cloudTestimonialMap.clear();
        const items = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          this.cloudTestimonialMap.set(docSnap.id, d);
          const rating = Math.max(1, Math.min(5, Math.round(Number(d.rating) || 5)));
          items.push({
            id: docSnap.id,
            sortOrder: Number(d.sortOrder) || 0,
            authorName: clampString(d.authorName, 100, 'Penyewa'),
            rentedUnit: clampOptionalField(d.rentedUnit, 120, ''),
            rating,
            comment: clampString(d.comment, 600, ''),
          });
        });

        if (this.hasCloudExtras || items.length > 0) {
          this.state.testimonials = items;
          this.notify();
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.LIST, 'testimonials');
      }
    );
    this.dataUnsubscribers.push(unsubTestimonials);

    // 6. Real-time listener: Koleksi Galeri Penyewa (/gallery)
    const galleryQuery = query(
      collection(db, 'gallery'),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc')
    );
    const unsubGallery = onSnapshot(
      galleryQuery,
      (snap) => {
        this.cloudGalleryMap.clear();
        const items = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          this.cloudGalleryMap.set(docSnap.id, d);
          const rawImg = clampOptionalField(d.image, 450000, '');
          items.push({
            id: docSnap.id,
            sortOrder: Number(d.sortOrder) || 0,
            image: resolveAssetUrl(rawImg, ''),
            clientName: clampOptionalField(d.clientName, 100, ''),
            rentedUnit: clampOptionalField(d.rentedUnit, 120, ''),
            caption: clampOptionalField(d.caption, 500, ''),
          });
        });

        if (this.hasCloudExtras || items.length > 0) {
          this.state.gallery = items;
          this.notify();
        }
      },
      (error) => {
        this.handlePublicListenerError(error, OperationType.LIST, 'gallery');
      }
    );
    this.dataUnsubscribers.push(unsubGallery);
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    for (const cb of this.listeners) {
      cb(this.getSnapshot());
    }
  }

  getSnapshot() {
    const extras = normalizeExtras(this.state.settings.extras, DEFAULT_EXTRAS_CONFIG);
    return {
      theme: this.theme,
      auth: {
        ready: this.authReady,
        isAdmin: this.isAdmin,
        mode: this.isPinAdmin ? 'pin' : this.isGoogleAdmin ? 'google' : '',
        email: this.authUser?.email || '',
        displayName: this.authUser?.displayName || '',
      },
      settings: {
        ...this.state.settings,
        socialLinks: { ...(this.state.settings.socialLinks || {}) },
        checkoutConfig: normalizeCheckoutConfig(this.state.settings.checkoutConfig),
        extras,
        hasAboutContent: hasAboutContent(extras),
      },
      terms: this.state.terms.map((t) => ({ ...t })),
      products: this.state.products.map((p) => ({ ...p })),
      testimonials: (this.state.testimonials || []).map((item) => ({ ...item })),
      gallery: (this.state.gallery || []).map((item) => ({ ...item })),
      cart: {
        items: this.cart.items.map((item) => ({ ...item })),
        rentalDays: this.cart.rentalDays,
      },
    };
  }

  // ==================== AUTENTIKASI ADMIN (SANDI/PIN & GOOGLE OPSIONAL) ====================

  attachPinSessionToBatch(batch) {
    if (this.isPinAdmin && this.adminPin) {
      batch.set(doc(db, 'admin_sessions', 'active'), {
        pin: this.adminPin,
        updatedAt: serverTimestamp(),
      });
    }
  }

  async signInWithPin(rawPin, silent = false) {
    const pin = String(rawPin || '').trim();
    if (pin.length < 4 || pin.length > 64) {
      throw new Error('Sandi atau PIN Admin minimal 4 karakter.');
    }

    try {
      await setDoc(doc(db, 'admin_sessions', 'active'), {
        pin,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (!silent) {
        console.warn('PIN verification rejected by Firestore rules.');
      }
      if (this.cloudPermissionDenied) {
        throw new Error(
          'Akses Firestore proyek motor-cd697 masih terkunci. Tempel dan Publish isi file firestore.rules di Firebase Console -> Firestore Database -> Rules terlebih dahulu.'
        );
      }
      throw new Error('Sandi atau PIN Admin tidak sesuai.');
    }

    this.adminPin = pin;
    this.isPinAdmin = true;
    this.authReady = true;
    try {
      window.sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, pin);
    } catch {
      // Abaikan
    }

    try {
      await this.ensureCloudSeeded();
      if (this.cloudPermissionDenied) {
        this.attachDataListeners();
      }
    } catch (err) {
      console.warn('Gagal menginisialisasi data awal Firestore:', err?.message || err);
    }
    this.notify();
    return { ok: true };
  }

  async changeAdminPin(currentPinInput, newPinInput) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    const newPin = String(newPinInput || '').trim();
    if (newPin.length < 4 || newPin.length > 64) {
      throw new Error('Sandi/PIN baru harus terdiri dari 4 hingga 64 karakter.');
    }

    const typedCurrent = String(currentPinInput || '').trim();
    if (!this.isGoogleAdmin && (typedCurrent.length < 4 || typedCurrent.length > 64)) {
      throw new Error('Masukkan sandi/PIN saat ini dengan benar.');
    }
    const activePin = typedCurrent;

    const batch = writeBatch(db);
    if (!this.isGoogleAdmin) {
      batch.set(doc(db, 'admin_sessions', 'active'), {
        pin: activePin,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'admin_config', 'security'), {
      pin: newPin,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      if (!this.isGoogleAdmin || this.isPinAdmin) {
        this.adminPin = newPin;
        this.isPinAdmin = true;
        try {
          window.sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, newPin);
        } catch {
          // Abaikan
        }
      }
      this.notify();
      return true;
    } catch (error) {
      if (String(error?.code || '').includes('permission-denied')) {
        throw new Error('Sandi/PIN saat ini tidak sesuai.');
      }
      handleFirestoreError(error, OperationType.WRITE, 'admin_config/security');
      return false;
    }
  }

  async signInWithGoogle() {
    const cred = await signInWithPopup(auth, googleProvider);
    const isAdmin = await checkIsAdminUser(cred.user);
    this.authUser = cred.user;
    this.isGoogleAdmin = isAdmin;

    if (isAdmin) {
      await this.ensureCloudSeeded();
    }
    this.notify();
    return { user: cred.user, isAdmin };
  }

  async signOutAdmin() {
    this.isPinAdmin = false;
    this.adminPin = '';
    this.isGoogleAdmin = false;
    try {
      window.sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
    } catch {
      // Abaikan
    }
    if (this.authUser) {
      await signOut(auth);
      this.authUser = null;
    }
    this.notify();
  }

  // ==================== SANITASI PAYLOAD SESUAI BLUEPRINT FIRESTORE ====================

  buildSettingsPayload(rawSettings) {
    const defaults = createDefaultState().settings;
    const cleanedWa = normalizeWhatsAppNumber(rawSettings.adminWhatsApp || defaults.adminWhatsApp);
    if (!/^62[0-9]{6,16}$/.test(cleanedWa)) {
      throw new Error('Nomor WhatsApp Admin harus format 628xxx (minimal 8 digit angka).');
    }

    const rawHero =
      rawSettings.heroImage === ''
        ? ''
        : clampOptionalField(toStorableAssetValue(rawSettings.heroImage), 450000, 'asset:heroBanner');

    return {
      brandName: clampString(rawSettings.brandName, 100, defaults.brandName),
      logoDataUrl: clampOptionalField(rawSettings.logoDataUrl, 350000, ''),
      heroImage: rawHero,
      heroEyebrow: clampOptionalField(rawSettings.heroEyebrow, 120, ''),
      heroHeadline: clampOptionalField(rawSettings.heroHeadline, 200, ''),
      heroTagline: clampOptionalField(rawSettings.heroTagline, 500, ''),
      heroPrimaryCta: clampOptionalField(rawSettings.heroPrimaryCta, 60, ''),
      heroSecondaryCta: clampOptionalField(rawSettings.heroSecondaryCta, 60, ''),
      catalogTitle: clampOptionalField(rawSettings.catalogTitle, 120, ''),
      catalogSubtitle: clampOptionalField(rawSettings.catalogSubtitle, 300, ''),
      termsTitle: clampOptionalField(rawSettings.termsTitle, 120, ''),
      termsSubtitle: clampOptionalField(rawSettings.termsSubtitle, 300, ''),
      contactTitle: clampOptionalField(rawSettings.contactTitle, 120, ''),
      contactSubtitle: clampOptionalField(rawSettings.contactSubtitle, 300, ''),
      contactAddress: clampOptionalField(rawSettings.contactAddress, 300, ''),
      contactHours: clampOptionalField(rawSettings.contactHours, 120, ''),
      adminWhatsApp: cleanedWa,
      contactCtaLabel: clampOptionalField(rawSettings.contactCtaLabel, 80, ''),
      footerNote: clampOptionalField(rawSettings.footerNote, 200, ''),
      defaultTheme: rawSettings.defaultTheme === 'dark' ? 'dark' : 'light',
      socialLinks: {
        instagram: clampOptionalField(rawSettings.socialLinks?.instagram, 300, ''),
        tiktok: clampOptionalField(rawSettings.socialLinks?.tiktok, 300, ''),
        facebook: clampOptionalField(rawSettings.socialLinks?.facebook, 300, ''),
        youtube: clampOptionalField(rawSettings.socialLinks?.youtube, 300, ''),
        whatsapp: clampOptionalField(rawSettings.socialLinks?.whatsapp, 300, ''),
      },
    };
  }

  buildExtrasPayload(rawExtras) {
    return normalizeExtras(rawExtras, DEFAULT_EXTRAS_CONFIG);
  }

  buildProductPayload(rawProduct, sortOrderFallback = 1) {
    const price = Math.min(100000000, Math.max(1000, Math.round(Number(rawProduct.pricePerDay) || 10000)));
    return {
      name: clampString(rawProduct.name, 140, 'Unit Motor'),
      category: ALLOWED_CATEGORIES.includes(rawProduct.category) ? rawProduct.category : 'Matic Harian',
      pricePerDay: price,
      status: rawProduct.status === 'Habis' ? 'Habis' : 'Tersedia',
      image: clampOptionalField(toStorableAssetValue(rawProduct.image), 450000, ''),
      sortOrder: Math.max(0, Math.min(1000000, Number(rawProduct.sortOrder ?? sortOrderFallback) || 0)),
    };
  }

  buildTermPayload(rawTerm, sortOrderFallback = 1) {
    return {
      title: clampString(rawTerm.title, 120, 'Ketentuan Sewa'),
      description: clampString(rawTerm.description, 600, '-'),
      sortOrder: Math.max(0, Math.min(1000000, Number(rawTerm.sortOrder ?? sortOrderFallback) || 0)),
    };
  }

  buildTestimonialPayload(rawTestimonial, sortOrderFallback = 1) {
    const rating = Math.max(1, Math.min(5, Math.round(Number(rawTestimonial.rating) || 5)));
    return {
      authorName: clampString(rawTestimonial.authorName, 100, 'Penyewa'),
      rentedUnit: clampOptionalField(rawTestimonial.rentedUnit, 120, ''),
      rating,
      comment: clampString(rawTestimonial.comment, 600, 'Pelayanan memuaskan.'),
      sortOrder: Math.max(0, Math.min(1000000, Number(rawTestimonial.sortOrder ?? sortOrderFallback) || 0)),
    };
  }

  buildGalleryPayload(rawItem, sortOrderFallback = 1) {
    return {
      image: clampOptionalField(toStorableAssetValue(rawItem.image), 450000, ''),
      clientName: clampOptionalField(rawItem.clientName, 100, ''),
      rentedUnit: clampOptionalField(rawItem.rentedUnit, 120, ''),
      caption: clampOptionalField(rawItem.caption, 500, ''),
      sortOrder: Math.max(0, Math.min(1000000, Number(rawItem.sortOrder ?? sortOrderFallback) || 0)),
    };
  }

  /**
   * Mengisi dokumen awal Firestore secara otomatis apabila koleksi di database masih kosong
   * atau masih berisi template camping lama saat Admin masuk.
   */
  async ensureCloudSeeded() {
    if (!this.isAdmin) return false;
    const settingsRef = doc(db, 'settings', 'main');
    const checkoutRef = doc(db, 'settings', 'checkout');
    const extrasRef = doc(db, 'settings', 'extras');
    let settingsExists = false;
    let checkoutExists = false;
    let extrasExists = false;
    let productsEmpty = false;
    let termsEmpty = false;
    let testimonialsEmpty = false;
    let galleryEmpty = false;
    let extrasReadable = true;
    let legacyDetected = false;

    try {
      const [existingSnap, existingCheckoutSnap, existingProductsSnap, existingTermsSnap] =
        await Promise.all([
          getDoc(settingsRef),
          getDoc(checkoutRef),
          getDocs(query(collection(db, 'products'), where('sortOrder', '>=', 0))),
          getDocs(query(collection(db, 'terms'), where('sortOrder', '>=', 0))),
        ]);
      settingsExists = existingSnap.exists();
      checkoutExists = existingCheckoutSnap.exists();
      productsEmpty = existingProductsSnap.empty;
      termsEmpty = existingTermsSnap.empty;
      if (settingsExists) {
        this.hasCloudSettings = true;
        this.cloudSettingsCreatedAt = existingSnap.data()?.createdAt || null;
        if (isLegacyCampingSettings(existingSnap.data())) {
          legacyDetected = true;
          this.isLegacyCloudSeed = true;
        }
      }
      if (existingProductsSnap.docs.some((docItem) => isLegacyCampingProduct(docItem.id, docItem.data()))) {
        legacyDetected = true;
        this.isLegacyCloudSeed = true;
      }
      if (checkoutExists) {
        this.hasCloudCheckout = true;
      }

      try {
        const [existingExtrasSnap, existingTestimonialsSnap, existingGallerySnap] = await Promise.all([
          getDoc(extrasRef),
          getDocs(query(collection(db, 'testimonials'), where('sortOrder', '>=', 0))),
          getDocs(query(collection(db, 'gallery'), where('sortOrder', '>=', 0))),
        ]);
        extrasExists = existingExtrasSnap.exists();
        testimonialsEmpty = existingTestimonialsSnap.empty;
        galleryEmpty = existingGallerySnap.empty;
        if (extrasExists) {
          this.hasCloudExtras = true;
          this.cloudExtrasCreatedAt = existingExtrasSnap.data()?.createdAt || null;
        }
      } catch {
        extrasReadable = false;
      }

      if (legacyDetected) {
        const seed = createDefaultState();
        this.isLegacyCloudSeed = false;
        return this.replaceCloudDataset(
          seed.settings,
          seed.products,
          seed.terms,
          seed.testimonials,
          seed.gallery
        );
      }
      if (
        settingsExists &&
        checkoutExists &&
        !productsEmpty &&
        !termsEmpty &&
        (!extrasReadable || extrasExists)
      ) {
        return true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'settings/main');
    }

    const seed = createDefaultState();
    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);

    if (!settingsExists) {
      batch.set(settingsRef, {
        ...this.buildSettingsPayload(seed.settings),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!checkoutExists) {
      batch.set(checkoutRef, normalizeCheckoutConfig(seed.settings.checkoutConfig));
    }

    if (productsEmpty) {
      seed.products.forEach((p, idx) => {
        const id = sanitizeId(p.id, 'motor');
        batch.set(doc(db, 'products', id), {
          ...this.buildProductPayload(p, idx + 1),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    if (termsEmpty) {
      seed.terms.forEach((t, idx) => {
        const id = sanitizeId(t.id, 'term');
        batch.set(doc(db, 'terms', id), {
          ...this.buildTermPayload(t, idx + 1),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    if (extrasReadable && !extrasExists) {
      batch.set(extrasRef, {
        ...this.buildExtrasPayload(seed.settings.extras),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (testimonialsEmpty) {
        seed.testimonials.forEach((item, idx) => {
          const id = sanitizeId(item.id, 'testi');
          batch.set(doc(db, 'testimonials', id), {
            ...this.buildTestimonialPayload(item, idx + 1),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }
      if (galleryEmpty) {
        seed.gallery.forEach((item, idx) => {
          const id = sanitizeId(item.id, 'gal');
          batch.set(doc(db, 'gallery', id), {
            ...this.buildGalleryPayload(item, idx + 1),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }
    }

    try {
      await batch.commit();
      this.hasCloudSettings = true;
      this.hasCloudCheckout = true;
      if (extrasReadable) this.hasCloudExtras = true;
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/main');
      return false;
    }
  }

  /**
   * Menyinkronkan seluruh state aplikasi (pengaturan, katalog, syarat & ketentuan, fitur opsional)
   * ke Firebase Firestore, atau membuat data awal jika koleksi masih kosong.
   */
  async syncAllToCloud() {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      return this.ensureCloudSeeded();
    }
    return this.replaceCloudDataset(
      this.state.settings,
      this.state.products,
      this.state.terms,
      this.state.testimonials,
      this.state.gallery
    );
  }

  // ==================== TEMA TERANG / GELAP ====================

  hasVisitorThemePreference() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' || saved === 'light';
    } catch {
      return false;
    }
  }

  loadTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Abaikan
    }
    return this.state.settings.defaultTheme === 'dark' ? 'dark' : 'light';
  }

  setTheme(mode, persistVisitorPref = true) {
    const next = mode === 'dark' ? 'dark' : 'light';
    this.theme = next;
    if (persistVisitorPref) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Abaikan
      }
    }
    this.notify();
    return next;
  }

  toggleTheme() {
    return this.setTheme(this.theme === 'dark' ? 'light' : 'dark', true);
  }

  // ==================== KERANJANG BELANJA PENGUNJUNG ====================

  loadCart() {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return { items: [], rentalDays: 1 };
      const parsed = JSON.parse(raw);
      const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
      const items = rawItems
        .filter((item) => item && typeof item === 'object' && item.productId)
        .map((item) => {
          const category = normalizeAllowedCategory(item.category);
          return {
            ...item,
            category,
            qty: Math.max(1, Math.floor(Number(item.qty) || 1)),
            pricePerDay: Math.max(0, Number(item.pricePerDay) || 0),
            image: resolveAssetUrl(item.image, getCategoryFallbackAsset(category)),
          };
        });
      return {
        items,
        rentalDays: Math.max(1, Number(parsed.rentalDays) || 1),
      };
    } catch {
      return { items: [], rentalDays: 1 };
    }
  }

  saveCart() {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.cart));
    } catch {
      // Abaikan
    }
  }

  // ==================== OPERASI SETTINGS / BRANDING / KONTEN (FIRESTORE) ====================

  throwFriendlyWriteError(error, operationType, path) {
    const code = String(error?.code || '');
    const msg = String(error?.message || error || '');
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      throw new Error(
        'Simpan ke Firestore ditolak oleh aturan lama. Tempel & Publish ulang isi file firestore.rules terbaru di Firebase Console proyek motor-cd697.'
      );
    }
    handleFirestoreError(error, operationType, path);
  }

  reviveCloudListenersIfNeeded() {
    if (this.cloudPermissionDenied) {
      this.attachDataListeners();
    }
  }

  async updateSettings(partialSettings) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const hasCheckoutUpdate = partialSettings && partialSettings.checkoutConfig !== undefined;
    const hasExtrasUpdate = partialSettings && partialSettings.extras !== undefined;
    const otherKeys = Object.keys(partialSettings || {}).filter(
      (k) => k !== 'checkoutConfig' && k !== 'extras'
    );
    const hasMainSettingsUpdate = otherKeys.length > 0;

    if (!hasCheckoutUpdate && !hasMainSettingsUpdate && !hasExtrasUpdate) {
      return true;
    }

    const prevDefaultTheme = this.state.settings.defaultTheme;
    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);

    let mainPayload = null;
    let nextMainState = null;
    if (hasMainSettingsUpdate) {
      const mergedRaw = {
        ...this.state.settings,
        ...partialSettings,
        socialLinks: partialSettings.socialLinks
          ? {
              ...(this.state.settings.socialLinks || {}),
              ...partialSettings.socialLinks,
            }
          : this.state.settings.socialLinks,
      };
      mainPayload = this.buildSettingsPayload(mergedRaw);
      const settingsRef = doc(db, 'settings', 'main');
      if (this.hasCloudSettings && this.cloudSettingsCreatedAt) {
        batch.update(settingsRef, {
          ...mainPayload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(settingsRef, {
          ...mainPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      nextMainState = {
        ...this.state.settings,
        ...mainPayload,
        heroImage:
          mainPayload.heroImage === ''
            ? ''
            : resolveAssetUrl(mainPayload.heroImage, DEFAULT_ASSETS.heroBanner),
      };
    }

    let nextCheckout = null;
    if (hasCheckoutUpdate) {
      nextCheckout = normalizeCheckoutConfig(
        {
          ...(this.state.settings.checkoutConfig || DEFAULT_CHECKOUT_CONFIG),
          ...partialSettings.checkoutConfig,
        },
        DEFAULT_CHECKOUT_CONFIG
      );
      batch.set(doc(db, 'settings', 'checkout'), nextCheckout);
    }

    let nextExtras = null;
    if (hasExtrasUpdate) {
      nextExtras = this.buildExtrasPayload({
        ...(this.state.settings.extras || DEFAULT_EXTRAS_CONFIG),
        ...partialSettings.extras,
      });
      const extrasRef = doc(db, 'settings', 'extras');
      if (this.hasCloudExtras && this.cloudExtrasCreatedAt) {
        batch.update(extrasRef, {
          ...nextExtras,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(extrasRef, {
          ...nextExtras,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    try {
      await batch.commit();
      if (nextMainState) {
        this.state.settings = nextMainState;
        this.hasCloudSettings = true;
      }
      if (nextCheckout) {
        this.state.settings.checkoutConfig = nextCheckout;
        this.hasCloudCheckout = true;
      }
      if (nextExtras) {
        this.state.settings.extras = nextExtras;
        this.hasCloudExtras = true;
      }
      this.reviveCloudListenersIfNeeded();
    } catch (error) {
      const targetPath = hasExtrasUpdate && !hasMainSettingsUpdate
        ? 'settings/extras'
        : hasCheckoutUpdate && !hasMainSettingsUpdate
          ? 'settings/checkout'
          : 'settings/main';
      this.throwFriendlyWriteError(error, OperationType.UPDATE, targetPath);
    }

    if (
      mainPayload &&
      (mainPayload.defaultTheme === 'dark' || mainPayload.defaultTheme === 'light') &&
      mainPayload.defaultTheme !== prevDefaultTheme
    ) {
      this.setTheme(mainPayload.defaultTheme, true);
    } else {
      this.notify();
    }

    return true;
  }

  // ==================== OPERASI CRUD SYARAT & KETENTUAN (FIRESTORE) ====================

  async addTerm(termInput) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const maxOrder = this.state.terms.reduce((max, t) => Math.max(max, Number(t.sortOrder) || 0), 0);
    const id = sanitizeId('term-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), 'term');
    const payload = this.buildTermPayload(
      { ...termInput, sortOrder: maxOrder + 1 },
      maxOrder + 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.set(doc(db, 'terms', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, term: { id, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.CREATE, `terms/${id}`);
      return { ok: false };
    }
  }

  async updateTerm(termId, updates) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const existingTerm = this.state.terms.find((t) => t.id === termId);
    if (!existingTerm) return { ok: false };

    const payload = this.buildTermPayload(
      {
        title: updates.title ?? existingTerm.title,
        description: updates.description ?? existingTerm.description,
        sortOrder: existingTerm.sortOrder ?? 1,
      },
      existingTerm.sortOrder ?? 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    const termRef = doc(db, 'terms', termId);
    if (this.cloudTermMap.get(termId)?.createdAt) {
      batch.update(termRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(termRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, term: { id: termId, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.UPDATE, `terms/${termId}`);
      return { ok: false };
    }
  }

  async deleteTerm(termId) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.delete(doc(db, 'terms', termId));

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.DELETE, `terms/${termId}`);
      return false;
    }
  }

  // ==================== OPERASI CRUD PRODUK (FIRESTORE) ====================

  async addProduct(productInput) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    // Tempatkan produk terbaru di posisi teratas dengan sortOrder paling kecil (atau 0)
    const minOrder = this.state.products.reduce(
      (min, p) => Math.min(min, Number(p.sortOrder) || 1),
      1
    );
    const id = sanitizeId('motor-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), 'motor');
    const payload = this.buildProductPayload(
      { ...productInput, sortOrder: Math.max(0, minOrder - 1) },
      0
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.set(doc(db, 'products', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, product: { id, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.CREATE, `products/${id}`);
      return { ok: false };
    }
  }

  async updateProduct(productId, updates) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const existingProduct = this.state.products.find((p) => p.id === productId);
    if (!existingProduct) return { ok: false };

    const payload = this.buildProductPayload(
      {
        ...existingProduct,
        ...updates,
      },
      existingProduct.sortOrder ?? 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    const productRef = doc(db, 'products', productId);
    if (this.cloudProductMap.get(productId)?.createdAt) {
      batch.update(productRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(productRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();

      const resolvedImg = resolveAssetUrl(payload.image, getCategoryFallbackAsset(payload.category));
      if (payload.status !== 'Tersedia') {
        this.cart.items = this.cart.items.filter((item) => item.productId !== productId);
      } else {
        this.cart.items = this.cart.items.map((item) =>
          item.productId === productId
            ? {
                ...item,
                name: payload.name,
                category: payload.category,
                pricePerDay: payload.pricePerDay,
                image: resolvedImg,
              }
            : item
        );
      }
      this.saveCart();
      this.notify();
      return { ok: true, product: { id: productId, ...payload, image: resolvedImg } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.UPDATE, `products/${productId}`);
      return { ok: false };
    }
  }

  async deleteProduct(productId) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.delete(doc(db, 'products', productId));

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      this.cart.items = this.cart.items.filter((item) => item.productId !== productId);
      this.saveCart();
      this.notify();
      return true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.DELETE, `products/${productId}`);
      return false;
    }
  }

  // ==================== OPERASI CRUD TESTIMONI CLIENT (FIRESTORE) ====================

  async ensureExtrasSeededBeforeItemWrite() {
    if (this.hasCloudExtras) return;
    const extrasRef = doc(db, 'settings', 'extras');
    const nextExtras = this.buildExtrasPayload(this.state.settings.extras);
    try {
      const batch = writeBatch(db);
      this.attachPinSessionToBatch(batch);
      batch.set(extrasRef, {
        ...nextExtras,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      this.hasCloudExtras = true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.WRITE, 'settings/extras');
    }
  }

  async addTestimonial(testimonialInput) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const maxOrder = (this.state.testimonials || []).reduce(
      (max, item) => Math.max(max, Number(item.sortOrder) || 0),
      0
    );
    const id = sanitizeId('testi-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), 'testi');
    const payload = this.buildTestimonialPayload(
      { ...testimonialInput, sortOrder: maxOrder + 1 },
      maxOrder + 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.set(doc(db, 'testimonials', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, testimonial: { id, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.CREATE, `testimonials/${id}`);
      return { ok: false };
    }
  }

  async updateTestimonial(testimonialId, updates) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const existingItem = (this.state.testimonials || []).find((t) => t.id === testimonialId);
    if (!existingItem) return { ok: false };

    const payload = this.buildTestimonialPayload(
      {
        ...existingItem,
        ...updates,
        sortOrder: existingItem.sortOrder ?? 1,
      },
      existingItem.sortOrder ?? 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    const docRef = doc(db, 'testimonials', testimonialId);
    if (this.cloudTestimonialMap.get(testimonialId)?.createdAt) {
      batch.update(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, testimonial: { id: testimonialId, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.UPDATE, `testimonials/${testimonialId}`);
      return { ok: false };
    }
  }

  async deleteTestimonial(testimonialId) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.delete(doc(db, 'testimonials', testimonialId));

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      this.state.testimonials = (this.state.testimonials || []).filter((t) => t.id !== testimonialId);
      this.notify();
      return true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.DELETE, `testimonials/${testimonialId}`);
      return false;
    }
  }

  // ==================== OPERASI CRUD GALERI PENYEWA (FIRESTORE) ====================

  async addGalleryItem(galleryInput) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const minOrder = (this.state.gallery || []).reduce(
      (min, item) => Math.min(min, Number(item.sortOrder) || 1),
      1
    );
    const id = sanitizeId('gal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), 'gal');
    const payload = this.buildGalleryPayload(
      { ...galleryInput, sortOrder: Math.max(0, minOrder - 1) },
      0
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.set(doc(db, 'gallery', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, item: { id, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.CREATE, `gallery/${id}`);
      return { ok: false };
    }
  }

  async updateGalleryItem(galleryId, updates) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const existingItem = (this.state.gallery || []).find((g) => g.id === galleryId);
    if (!existingItem) return { ok: false };

    const payload = this.buildGalleryPayload(
      {
        ...existingItem,
        ...updates,
        sortOrder: existingItem.sortOrder ?? 1,
      },
      existingItem.sortOrder ?? 1
    );

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    const docRef = doc(db, 'gallery', galleryId);
    if (this.cloudGalleryMap.get(galleryId)?.createdAt) {
      batch.update(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      return { ok: true, item: { id: galleryId, ...payload } };
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.UPDATE, `gallery/${galleryId}`);
      return { ok: false };
    }
  }

  async deleteGalleryItem(galleryId) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }
    if (!this.hasCloudSettings) {
      await this.ensureCloudSeeded();
    }
    await this.ensureExtrasSeededBeforeItemWrite();

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    batch.delete(doc(db, 'gallery', galleryId));

    try {
      await batch.commit();
      this.reviveCloudListenersIfNeeded();
      this.state.gallery = (this.state.gallery || []).filter((g) => g.id !== galleryId);
      this.notify();
      return true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.DELETE, `gallery/${galleryId}`);
      return false;
    }
  }

  // ==================== OPERASI KERANJANG ====================

  addToCart(productId) {
    const product = this.state.products.find((p) => p.id === productId);
    if (!product || product.status !== 'Tersedia') return false;

    const existing = this.cart.items.find((item) => item.productId === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      this.cart.items.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        pricePerDay: product.pricePerDay,
        image: product.image,
        qty: 1,
      });
    }
    this.saveCart();
    this.notify();
    return true;
  }

  updateCartItemQty(productId, delta) {
    const item = this.cart.items.find((i) => i.productId === productId);
    if (!item) return;

    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
      this.cart.items = this.cart.items.filter((i) => i.productId !== productId);
    } else {
      item.qty = nextQty;
    }
    this.saveCart();
    this.notify();
  }

  removeCartItem(productId) {
    this.cart.items = this.cart.items.filter((i) => i.productId !== productId);
    this.saveCart();
    this.notify();
  }

  setRentalDays(days) {
    const maxDays = Math.max(
      1,
      Math.min(365, Number(this.state.settings.checkoutConfig?.maxRentalDays) || 60)
    );
    this.cart.rentalDays = Math.max(1, Math.min(maxDays, Math.floor(Number(days) || 1)));
    this.saveCart();
    this.notify();
  }

  clearCart() {
    this.cart.items = [];
    this.cart.rentalDays = 1;
    this.saveCart();
    this.notify();
  }

  // ==================== RESET & BACKUP JSON (FIRESTORE BATCH) ====================

  exportJsonString() {
    return JSON.stringify(this.state, null, 2);
  }

  async replaceCloudDataset(
    nextSettings,
    nextProducts,
    nextTerms,
    nextTestimonials = this.state.testimonials || [],
    nextGallery = this.state.gallery || []
  ) {
    if (!this.isAdmin) {
      throw new Error('Silakan masuk sebagai Admin terlebih dahulu.');
    }

    const batch = writeBatch(db);
    this.attachPinSessionToBatch(batch);
    const settingsRef = doc(db, 'settings', 'main');
    const settingsPayload = this.buildSettingsPayload(nextSettings);

    if (this.hasCloudSettings && this.cloudSettingsCreatedAt) {
      batch.update(settingsRef, {
        ...settingsPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(settingsRef, {
        ...settingsPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(
      doc(db, 'settings', 'checkout'),
      normalizeCheckoutConfig(nextSettings.checkoutConfig, DEFAULT_CHECKOUT_CONFIG)
    );

    const extrasRef = doc(db, 'settings', 'extras');
    const extrasPayload = this.buildExtrasPayload(nextSettings.extras);
    if (this.hasCloudExtras && this.cloudExtrasCreatedAt) {
      batch.update(extrasRef, {
        ...extrasPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(extrasRef, {
        ...extrasPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Hapus dokumen lama yang tidak ada di dataset baru (gunakan query sortOrder >= 0 sesuai aturan list)
    let existingProductsSnap;
    try {
      existingProductsSnap = await getDocs(
        query(collection(db, 'products'), where('sortOrder', '>=', 0))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'products');
      return false;
    }
    const nextProductIds = new Set();
    const preparedProducts = nextProducts.map((p, idx) => {
      const id = sanitizeId(p.id, `motor-${idx + 1}`);
      nextProductIds.add(id);
      return { id, payload: this.buildProductPayload({ ...p, sortOrder: idx + 1 }, idx + 1) };
    });

    existingProductsSnap.forEach((docSnap) => {
      if (!nextProductIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
      }
    });

    preparedProducts.forEach(({ id, payload }) => {
      const existingData = this.cloudProductMap.get(id);
      if (existingData && existingData.createdAt) {
        batch.update(doc(db, 'products', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'products', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    let existingTermsSnap;
    try {
      existingTermsSnap = await getDocs(
        query(collection(db, 'terms'), where('sortOrder', '>=', 0))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'terms');
      return false;
    }
    const nextTermIds = new Set();
    const preparedTerms = nextTerms.map((t, idx) => {
      const id = sanitizeId(t.id, `term-${idx + 1}`);
      nextTermIds.add(id);
      return { id, payload: this.buildTermPayload({ ...t, sortOrder: idx + 1 }, idx + 1) };
    });

    existingTermsSnap.forEach((docSnap) => {
      if (!nextTermIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
      }
    });

    preparedTerms.forEach(({ id, payload }) => {
      const existingData = this.cloudTermMap.get(id);
      if (existingData && existingData.createdAt) {
        batch.update(doc(db, 'terms', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'terms', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    let existingTestimonialsSnap = null;
    let existingGallerySnap = null;
    try {
      [existingTestimonialsSnap, existingGallerySnap] = await Promise.all([
        getDocs(query(collection(db, 'testimonials'), where('sortOrder', '>=', 0))),
        getDocs(query(collection(db, 'gallery'), where('sortOrder', '>=', 0))),
      ]);
    } catch {
      // Abaikan jika koleksi testimoni/galeri belum dibuka di rules lama
    }

    if (existingTestimonialsSnap) {
      const nextTestimonialIds = new Set();
      const preparedTestimonials = (Array.isArray(nextTestimonials) ? nextTestimonials : []).map(
        (t, idx) => {
          const id = sanitizeId(t.id, `testi-${idx + 1}`);
          nextTestimonialIds.add(id);
          return { id, payload: this.buildTestimonialPayload({ ...t, sortOrder: idx + 1 }, idx + 1) };
        }
      );
      existingTestimonialsSnap.forEach((docSnap) => {
        if (!nextTestimonialIds.has(docSnap.id)) {
          batch.delete(docSnap.ref);
        }
      });
      preparedTestimonials.forEach(({ id, payload }) => {
        const existingData = this.cloudTestimonialMap.get(id);
        if (existingData && existingData.createdAt) {
          batch.update(doc(db, 'testimonials', id), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(doc(db, 'testimonials', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    }

    if (existingGallerySnap) {
      const nextGalleryIds = new Set();
      const preparedGallery = (Array.isArray(nextGallery) ? nextGallery : []).map((g, idx) => {
        const id = sanitizeId(g.id, `gal-${idx + 1}`);
        nextGalleryIds.add(id);
        return { id, payload: this.buildGalleryPayload({ ...g, sortOrder: idx + 1 }, idx + 1) };
      });
      existingGallerySnap.forEach((docSnap) => {
        if (!nextGalleryIds.has(docSnap.id)) {
          batch.delete(docSnap.ref);
        }
      });
      preparedGallery.forEach(({ id, payload }) => {
        const existingData = this.cloudGalleryMap.get(id);
        if (existingData && existingData.createdAt) {
          batch.update(doc(db, 'gallery', id), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(doc(db, 'gallery', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    }

    try {
      await batch.commit();
      this.hasCloudSettings = true;
      this.hasCloudCheckout = true;
      this.hasCloudExtras = true;
      this.reviveCloudListenersIfNeeded();
      return true;
    } catch (error) {
      this.throwFriendlyWriteError(error, OperationType.WRITE, 'settings/main');
      return false;
    }
  }

  async importFromJsonString(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !parsed.settings || !Array.isArray(parsed.products)) {
      throw new Error('Format JSON tidak valid.');
    }
    const defaults = createDefaultState();
    const mergedSettings = {
      ...defaults.settings,
      ...parsed.settings,
      socialLinks: {
        ...defaults.settings.socialLinks,
        ...((parsed.settings && parsed.settings.socialLinks) || {}),
      },
      checkoutConfig: normalizeCheckoutConfig(
        parsed.settings && parsed.settings.checkoutConfig,
        defaults.settings.checkoutConfig
      ),
      extras: normalizeExtras(
        parsed.settings && parsed.settings.extras,
        defaults.settings.extras
      ),
    };
    const nextTerms = Array.isArray(parsed.terms) ? parsed.terms : defaults.terms;
    const nextTestimonials = Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : defaults.testimonials;
    const nextGallery = Array.isArray(parsed.gallery) ? parsed.gallery : defaults.gallery;
    return this.replaceCloudDataset(
      mergedSettings,
      parsed.products,
      nextTerms,
      nextTestimonials,
      nextGallery
    );
  }

  async resetToDefault() {
    const defaults = createDefaultState();
    await this.replaceCloudDataset(
      defaults.settings,
      defaults.products,
      defaults.terms,
      defaults.testimonials,
      defaults.gallery
    );
    this.cart = { items: [], rentalDays: 1 };
    this.saveCart();
    this.setTheme(defaults.settings.defaultTheme, true);
    return true;
  }

  /**
   * Membaca file gambar lokal (FileReader API + kompresi Canvas) agar aman disimpan
   * pada dokumen Firestore tanpa melebihi batas ukuran field.
   * Mendukung PNG transparan (latar putih otomatis jika jatuh ke JPEG) & penyesuaian ukuran bertahap.
   * @param {File} file
   * @param {number} maxDimension
   * @param {number} maxDataUrlLength
   * @returns {Promise<string>}
   */
  readImageAsBase64(file, maxDimension = 960, maxDataUrlLength = 340000) {
    return new Promise((resolve, reject) => {
      const looksLikeImage =
        file &&
        (String(file.type || '').startsWith('image/') ||
          /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(String(file.name || '')));
      if (!looksLikeImage) {
        reject(new Error('File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = (event) => {
        const rawDataUrl = String(event.target?.result || '');
        const img = new Image();
        img.onload = () => {
          const naturalW = img.naturalWidth || img.width || 1;
          const naturalH = img.naturalHeight || img.height || 1;
          const longest = Math.max(naturalW, naturalH);
          const baseScale = longest > maxDimension ? maxDimension / longest : 1;
          const isPng = file.type === 'image/png' || /\.png$/i.test(String(file.name || ''));

          const renderEncoded = (scaleMultiplier, mimeType, quality, fillWhiteBg) => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(naturalW * baseScale * scaleMultiplier));
            canvas.height = Math.max(1, Math.round(naturalH * baseScale * scaleMultiplier));
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;
            if (fillWhiteBg) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL(mimeType, quality);
          };

          // 1. Jika PNG, pertahankan transparansi lebih dulu (PNG atau WebP jika kecil)
          if (isPng) {
            const pngEncoded = renderEncoded(1, 'image/png', 0.9, false);
            if (!pngEncoded) {
              reject(new Error('Browser gagal memproses kanvas gambar.'));
              return;
            }
            if (pngEncoded.length <= maxDataUrlLength) {
              resolve(pngEncoded);
              return;
            }
            const webpEncoded = renderEncoded(1, 'image/webp', 0.82, false);
            if (webpEncoded && webpEncoded.startsWith('data:image/webp') && webpEncoded.length <= maxDataUrlLength) {
              resolve(webpEncoded);
              return;
            }
          }

          // 2. Kompresi bertahap ke JPEG dengan latar putih agar PNG transparan tidak menghitam
          const attempts = [
            [1, 0.82],
            [1, 0.68],
            [1, 0.52],
            [0.78, 0.6],
            [0.62, 0.52],
          ];
          for (const [scaleMult, quality] of attempts) {
            const encoded = renderEncoded(scaleMult, 'image/jpeg', quality, true);
            if (!encoded) {
              reject(new Error('Browser gagal memproses kanvas gambar.'));
              return;
            }
            if (encoded.length <= maxDataUrlLength) {
              resolve(encoded);
              return;
            }
          }

          reject(new Error('Ukuran gambar terlalu besar untuk dokumen database. Gunakan gambar dengan resolusi lebih kecil.'));
        };
        img.onerror = () => reject(new Error('Format gambar tidak dapat diproses. Gunakan file JPG, PNG, atau WebP.'));
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }
}
