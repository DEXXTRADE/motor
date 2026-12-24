/**
 * Pure Business Logic & Helper Functions (Framework-free, Node-testable)
 * Dipisahkan dari DOM & localStorage agar mudah diuji secara unit-test
 * dan siap diintegrasikan dengan backend seperti Firestore atau Supabase.
 */

export const CATEGORIES = [
  'Semua',
  'Matic Harian',
  'Maxi Scooter',
  'Sport & Klasik',
  'Trail',
  'Aksesoris',
];

export const DEFAULT_CHECKOUT_CONFIG = Object.freeze({
  modalTitle: 'Keranjang Sewa Unit & Pemesanan',
  modalSubtitle: 'Atur jumlah unit, durasi hari sewa, dan lengkapi data penyewa.',
  formTitle: 'Formulir Pemesanan',
  customerNameLabel: 'Nama Pemesan',
  customerNamePlaceholder: 'Contoh: Budi Santoso',
  customerWaLabel: 'Nomor WhatsApp Pemesan',
  customerWaPlaceholder: 'Contoh: 081234567890',
  pickupDateLabel: 'Tanggal Ambil',
  returnDateLabel: 'Tanggal Kembali',
  pickupMethodLabel: 'Metode Pengambilan',
  pickupMethods: ['Ambil di Garasi Dexx Digital', 'Antar Unit (Stasiun / Hotel / Area Kota)'],
  notesEnabled: false,
  notesRequired: false,
  notesLabel: 'Catatan / Lokasi Pengantaran',
  notesPlaceholder: 'Tuliskan alamat hotel, stasiun, atau permintaan helm tambahan...',
  maxRentalDays: 60,
  submitButtonLabel: 'Pesan Sekarang via WhatsApp',
  waMessageIntro: 'Saya ingin mengajukan pemesanan sewa motor dengan detail berikut:',
  waMessageClosing: 'Mohon konfirmasi ketersediaan unit untuk jadwal tersebut. Terima kasih.',
});

function clampText(value, maxLen, fallback = '') {
  const str = String(value ?? '').trim();
  if (!str && fallback) return String(fallback).slice(0, maxLen);
  return str.slice(0, maxLen);
}

/**
 * Menormalkan daftar opsi metode pengambilan (1 hingga 10 opsi unik).
 * @param {string[]|string} rawMethods
 * @param {string[]} [fallback]
 * @returns {string[]}
 */
export function normalizePickupMethods(rawMethods, fallback = DEFAULT_CHECKOUT_CONFIG.pickupMethods) {
  const sourceList = Array.isArray(rawMethods)
    ? rawMethods
    : typeof rawMethods === 'string'
      ? rawMethods.split(/\r?\n/)
      : [];

  const seen = new Set();
  const result = [];
  for (const item of sourceList) {
    const cleaned = String(item ?? '').trim().slice(0, 100);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 10) break;
  }

  return result.length > 0 ? result : [...fallback];
}

function clampOptionalText(value, maxLen, baseValue = '') {
  if (value === undefined || value === null) {
    return String(baseValue ?? '').trim().slice(0, maxLen);
  }
  return String(value).trim().slice(0, maxLen);
}

/**
 * Menormalkan konfigurasi modal Keranjang Sewa & Formulir Pemesanan agar sesuai batas skema Firestore.
 * @param {Object} rawConfig
 * @param {Object} [base]
 * @returns {Object}
 */
export function normalizeCheckoutConfig(rawConfig, base = DEFAULT_CHECKOUT_CONFIG) {
  const src = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  const notesEnabled = Boolean(src.notesEnabled ?? base.notesEnabled);
  const notesRequired = notesEnabled && Boolean(src.notesRequired ?? base.notesRequired);
  const rawMaxDays = Number(src.maxRentalDays ?? base.maxRentalDays);
  const maxRentalDays = Number.isFinite(rawMaxDays)
    ? Math.max(1, Math.min(365, Math.round(rawMaxDays)))
    : base.maxRentalDays;

  return {
    modalTitle: clampText(src.modalTitle, 120, base.modalTitle),
    modalSubtitle: clampOptionalText(src.modalSubtitle, 300, base.modalSubtitle),
    formTitle: clampText(src.formTitle, 100, base.formTitle),
    customerNameLabel: clampText(src.customerNameLabel, 80, base.customerNameLabel),
    customerNamePlaceholder: clampOptionalText(
      src.customerNamePlaceholder,
      120,
      base.customerNamePlaceholder
    ),
    customerWaLabel: clampText(src.customerWaLabel, 80, base.customerWaLabel),
    customerWaPlaceholder: clampOptionalText(
      src.customerWaPlaceholder,
      120,
      base.customerWaPlaceholder
    ),
    pickupDateLabel: clampText(src.pickupDateLabel, 80, base.pickupDateLabel),
    returnDateLabel: clampText(src.returnDateLabel, 80, base.returnDateLabel),
    pickupMethodLabel: clampText(src.pickupMethodLabel, 80, base.pickupMethodLabel),
    pickupMethods: normalizePickupMethods(src.pickupMethods, base.pickupMethods),
    notesEnabled,
    notesRequired,
    notesLabel: clampText(src.notesLabel, 80, base.notesLabel),
    notesPlaceholder: clampOptionalText(src.notesPlaceholder, 200, base.notesPlaceholder),
    maxRentalDays,
    submitButtonLabel: clampText(src.submitButtonLabel, 80, base.submitButtonLabel),
    waMessageIntro: clampOptionalText(src.waMessageIntro, 300, base.waMessageIntro),
    waMessageClosing: clampOptionalText(src.waMessageClosing, 300, base.waMessageClosing),
  };
}

/**
 * Memformat angka ke mata uang Rupiah tanpa desimal (contoh: Rp 55.000).
 * @param {number} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
  const numeric = Number(amount);
  const safe = Number.isFinite(numeric) && numeric >= 0 ? Math.round(numeric) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

/**
 * Menormalkan nomor WhatsApp Indonesia ke format internasional `628xxx`.
 * @param {string} rawPhone
 * @returns {string}
 */
export function normalizeWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return '62' + digits.slice(1);
  }
  if (digits.startsWith('8')) {
    return '62' + digits;
  }
  return digits;
}

/**
 * Memformat nomor WhatsApp `628xxx` menjadi tampilan yang mudah dibaca (`+62 812-3456-7890`).
 * @param {string} rawPhone
 * @returns {string}
 */
export function formatPhoneDisplay(rawPhone) {
  const digits = normalizeWhatsAppNumber(rawPhone);
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) {
    const local = digits.slice(2);
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return `+62 ${p1}-${p2}${p3 ? '-' + p3 : ''}`;
  }
  return '+' + digits;
}

/**
 * Memformat objek Date menjadi string YYYY-MM-DD sesuai zona waktu lokal browser.
 * @param {Date} [date]
 * @returns {string}
 */
export function formatLocalDateInput(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Menghitung selisih hari sewa antara tanggal ambil dan tanggal kembali (minimal 1 hari).
 * @param {string} pickupDateStr - Format YYYY-MM-DD
 * @param {string} returnDateStr - Format YYYY-MM-DD
 * @returns {number}
 */
export function calculateRentalDays(pickupDateStr, returnDateStr) {
  if (!pickupDateStr || !returnDateStr) return 1;
  const start = new Date(pickupDateStr + 'T00:00:00Z');
  const end = new Date(returnDateStr + 'T00:00:00Z');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return diffDays >= 1 ? diffDays : 1;
}

/**
 * Menyaring produk berdasarkan kategori aktif dan kata kunci pencarian.
 * @param {Array<Object>} products
 * @param {string} category
 * @param {string} query
 * @returns {Array<Object>}
 */
export function filterProducts(products, category = 'Semua', query = '') {
  const list = Array.isArray(products) ? products : [];
  const normalizedQuery = String(query || '').trim().toLowerCase();

  return list.filter((item) => {
    const matchesCategory = category === 'Semua' || item.category === category;
    if (!matchesCategory) return false;

    if (!normalizedQuery) return true;
    const haystack = `${item.name || ''} ${item.category || ''}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

/**
 * Menghitung total biaya harian dan total estimasi keseluruhan keranjang.
 * @param {Array<{productId: string, name: string, pricePerDay: number, qty: number}>} cartItems
 * @param {number} rentalDays
 * @returns {{ totalItems: number, dailySubtotal: number, grandTotal: number, rentalDays: number }}
 */
export function calculateCartTotals(cartItems, rentalDays = 1, maxRentalDays = 60) {
  const items = Array.isArray(cartItems) ? cartItems : [];
  const safeMax = Math.max(1, Math.min(365, Math.floor(Number(maxRentalDays) || 60)));
  const safeDays = Math.max(1, Math.min(safeMax, Math.floor(Number(rentalDays) || 1)));

  let totalItems = 0;
  let dailySubtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(Number(item.qty) || 0));
    const price = Math.max(0, Number(item.pricePerDay) || 0);
    totalItems += qty;
    dailySubtotal += qty * price;
  }

  return {
    totalItems,
    dailySubtotal,
    grandTotal: dailySubtotal * safeDays,
    rentalDays: safeDays,
  };
}

/**
 * Memvalidasi input formulir checkout pemesanan sebelum mengirim ke WhatsApp.
 * @param {Object} form
 * @param {Array<Object>} cartItems
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateCheckoutForm(form, cartItems, checkoutConfig = {}, messages = {}) {
  const errors = [];
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    errors.push(messages.emptyCart || 'Keranjang sewa masih kosong.');
  }

  const name = String(form?.customerName || '').trim();
  const wa = normalizeWhatsAppNumber(form?.customerWa || '');
  const pickupDate = String(form?.pickupDate || '').trim();
  const returnDate = String(form?.returnDate || '').trim();
  const pickupMethod = String(form?.pickupMethod || '').trim();
  const notes = String(form?.notes || '').trim();
  const rentalDays = Number(form?.rentalDays || 0);

  if (name.length < 2) {
    errors.push(messages.nameShort || 'Nama pemesan wajib diisi minimal 2 karakter.');
  }
  if (wa.length < 10) {
    errors.push(messages.waInvalid || 'Nomor WhatsApp pemesan tidak valid (minimal 10 digit).');
  }
  if (!pickupDate) {
    errors.push(messages.pickupDateRequired || 'Tanggal ambil wajib ditentukan.');
  }
  if (!returnDate) {
    errors.push(messages.returnDateRequired || 'Tanggal kembali wajib ditentukan.');
  }
  if (pickupDate && returnDate && returnDate < pickupDate) {
    errors.push(messages.dateOrder || 'Tanggal kembali tidak boleh lebih awal dari tanggal ambil.');
  }
  if (!pickupMethod) {
    errors.push(messages.pickupMethodRequired || 'Metode pengambilan wajib dipilih.');
  }
  if (checkoutConfig?.notesEnabled && checkoutConfig?.notesRequired && !notes) {
    const label = String(checkoutConfig.notesLabel || 'Catatan').trim();
    const msg = messages.notesRequired
      ? String(messages.notesRequired).replaceAll('{label}', label)
      : `${label} wajib diisi.`;
    errors.push(msg);
  }
  if (!Number.isFinite(rentalDays) || rentalDays < 1) {
    errors.push(messages.minDays || 'Jumlah hari sewa minimal 1 hari.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Merangkum detail pesanan menjadi pesan WhatsApp terstruktur (tanpa emoji) dan URL `wa.me`.
 * @param {Object} params
 * @returns {{ message: string, url: string }}
 */
export function buildWhatsAppOrder({
  brandName,
  adminPhone,
  cartItems,
  rentalDays,
  maxRentalDays = 60,
  customerName,
  customerWa,
  pickupDate,
  returnDate,
  pickupMethod,
  notes = '',
  notesLabel = 'Catatan',
  waMessageIntro = DEFAULT_CHECKOUT_CONFIG.waMessageIntro,
  waMessageClosing = DEFAULT_CHECKOUT_CONFIG.waMessageClosing,
  labels = {},
}) {
  const totals = calculateCartTotals(cartItems, rentalDays, maxRentalDays);
  const normalizedAdmin = normalizeWhatsAppNumber(adminPhone) || '6281234567890';
  const normalizedCustomer = normalizeWhatsAppNumber(customerWa);
  const introText = String(waMessageIntro || '').trim() || DEFAULT_CHECKOUT_CONFIG.waMessageIntro;
  const closingText = String(waMessageClosing || '').trim() || DEFAULT_CHECKOUT_CONFIG.waMessageClosing;
  const trimmedNotes = String(notes || '').trim();
  const brandUpper = String(brandName || 'DEXX DIGITAL').toUpperCase();
  const daysWord = labels.daysWord || 'hari';
  const perDayUnit = labels.perDayUnit || '/ hari';

  const greetingLine = labels.greetingHeader
    ? String(labels.greetingHeader).replaceAll('{brand}', brandUpper)
    : `HALO ADMIN ${brandUpper}`;

  const lines = [
    greetingLine,
    introText,
    ``,
    labels.sectionCustomer || `DATA PEMESAN`,
    `- ${labels.fieldName || 'Nama Pemesan'}: ${customerName.trim()}`,
    `- ${labels.fieldWa || 'No. WhatsApp'}: ${normalizedCustomer}`,
    `- ${labels.fieldPickupDate || 'Tanggal Ambil'}: ${pickupDate}`,
    `- ${labels.fieldReturnDate || 'Tanggal Kembali'}: ${returnDate}`,
    `- ${labels.fieldDuration || 'Durasi Sewa'}: ${totals.rentalDays} ${daysWord}`,
    `- ${labels.fieldMethod || 'Metode Pengambilan'}: ${pickupMethod}`,
  ];

  if (trimmedNotes) {
    lines.push(`- ${String(notesLabel || labels.defaultNotesLabel || 'Catatan').trim()}: ${trimmedNotes}`);
  }

  lines.push(``, labels.sectionItems || `RINCIAN UNIT & PERLENGKAPAN`);

  cartItems.forEach((item, index) => {
    const itemDaily = item.pricePerDay * item.qty;
    const itemTotal = itemDaily * totals.rentalDays;
    const line = labels.itemLine
      ? String(labels.itemLine)
          .replaceAll('{index}', String(index + 1))
          .replaceAll('{name}', item.name)
          .replaceAll('{qty}', String(item.qty))
          .replaceAll('{price}', formatRupiah(item.pricePerDay))
          .replaceAll('{total}', formatRupiah(itemTotal))
      : `${index + 1}. ${item.name} (${item.qty} unit x ${formatRupiah(item.pricePerDay)}/hari) = ${formatRupiah(itemTotal)}`;
    lines.push(line);
  });

  const totalLabel = labels.fieldTotal
    ? String(labels.fieldTotal).replaceAll('{days}', String(totals.rentalDays))
    : `Total Estimasi (${totals.rentalDays} hari)`;

  lines.push(
    ``,
    labels.sectionSummary || `RINGKASAN BIAYA`,
    `- ${labels.fieldDailyRate || 'Tarif Harian'}: ${formatRupiah(totals.dailySubtotal)} ${perDayUnit}`,
    `- ${totalLabel}: ${formatRupiah(totals.grandTotal)}`,
    ``,
    closingText
  );

  const message = lines.join('\n');
  const url = `https://wa.me/${normalizedAdmin}?text=${encodeURIComponent(message)}`;

  return { message, url };
}

/**
 * Mengamankan teks dinamis sebelum disisipkan ke innerHTML.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'whatsapp', label: 'WhatsApp' },
];

/**
 * Menormalkan input tautan atau username media sosial menjadi URL https yang aman.
 * Mengembalikan string kosong jika input kosong atau memakai skema berbahaya (mis. javascript:).
 * @param {string} platform
 * @param {string} rawValue
 * @returns {string}
 */
export function normalizeSocialUrl(platform, rawValue) {
  const val = String(rawValue || '').trim();
  if (!val) return '';

  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return '';
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return val;
  }

  const cleanHandle = val.replace(/^@+/, '').trim();
  if (!cleanHandle) return '';

  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'tiktok':
      return `https://www.tiktok.com/@${cleanHandle}`;
    case 'facebook':
      return `https://facebook.com/${cleanHandle}`;
    case 'youtube':
      return `https://youtube.com/@${cleanHandle}`;
    case 'whatsapp': {
      const digits = normalizeWhatsAppNumber(val);
      return digits.length >= 8 ? `https://wa.me/${digits}` : '';
    }
    default:
      return `https://${cleanHandle}`;
  }
}

/**
 * Mengembalikan daftar tautan media sosial aktif (hanya platform yang diisi admin).
 * @param {Record<string, string>} socialLinks
 * @returns {Array<{ key: string, label: string, url: string }>}
 */
export function getActiveSocialLinks(socialLinks) {
  const source = socialLinks && typeof socialLinks === 'object' ? socialLinks : {};
  const result = [];
  for (const item of SOCIAL_PLATFORMS) {
    const url = normalizeSocialUrl(item.key, source[item.key]);
    if (url) {
      result.push({ key: item.key, label: item.label, url });
    }
  }
  return result;
}

export const DEFAULT_GARAGE_ADDRESS = 'Jl. Ringroad Utara No. 88, Sleman, Daerah Istimewa Yogyakarta 55283';

/**
 * Membangun tautan Google Maps otomatis dari alamat toko/garasi.
 * @param {string} address
 * @returns {string}
 */
export function buildGoogleMapsSearchUrl(address) {
  const cleaned = String(address || '').trim();
  if (!cleaned) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleaned)}`;
}

/**
 * Menormalkan tautan Google Maps agar aman dibuka di tab baru (hanya http/https).
 * Mengembalikan string kosong jika kosong atau memakai skema berbahaya.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeGoogleMapsUrl(rawUrl) {
  const val = String(rawUrl || '').trim();
  if (!val) return '';

  const lower = val.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return '';
  }

  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    return val.slice(0, 500);
  }

  if (/^(maps\.app\.goo\.gl|goo\.gl|www\.google\.|maps\.google\.|google\.)/i.test(val)) {
    return `https://${val}`.slice(0, 500);
  }

  return buildGoogleMapsSearchUrl(val).slice(0, 500);
}

export const DEFAULT_EXTRAS_CONFIG = Object.freeze({
  aboutTitle: 'Tentang Dexx Digital',
  aboutSubtitle: 'Partner mobilitas harian dan wisata Anda dengan standar servis bengkel resmi.',
  aboutDescription:
    'Dexx Digital hadir untuk memberikan pengalaman sewa motor yang praktis, aman, dan transparan. Seluruh unit menjalani pengecekan rem, ban, oli, dan kelistrikan secara berkala sebelum diserahkan ke penyewa, lengkap dengan 2 helm SNI bersih dan jas hujan.',
  aboutHighlights: [
    { value: '20+ Unit', label: 'Armada Siap Pakai' },
    { value: 'Servis Rutin', label: 'Cek Mesin & Ban Berkala' },
    { value: 'Antar-Jemput', label: 'Stasiun, Terminal & Hotel' },
  ],
  testimonialsTitle: 'Apa Kata Penyewa Kami',
  testimonialsSubtitle: 'Ulasan nyata dari pelanggan yang telah menggunakan armada Dexx Digital.',
  galleryTitle: 'Galeri Penyewa & Momen Perjalanan',
  gallerySubtitle: 'Dokumentasi serah terima unit dan cerita perjalanan bersama Dexx Digital.',
  googleMapsUrl: buildGoogleMapsSearchUrl(DEFAULT_GARAGE_ADDRESS),
  googleMapsLabel: 'Kunjungi Google Maps',
});

/**
 * Menormalkan daftar sorotan/keunggulan Tentang Kami (maksimal 4 item { label, value }).
 * @param {Array<{label?: string, value?: string}>} rawList
 * @returns {Array<{label: string, value: string}>}
 */
export function normalizeAboutHighlights(rawList) {
  if (!Array.isArray(rawList)) return [];
  const result = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const value = String(item.value ?? '').trim().slice(0, 60);
    const label = String(item.label ?? '').trim().slice(0, 60);
    if (!value && !label) continue;
    result.push({ value, label });
    if (result.length >= 4) break;
  }
  return result;
}

/**
 * Menormalkan konfigurasi fitur opsional (Tentang Kami, Testimoni, Galeri, Google Maps).
 * String kosong dipertahankan secara eksplisit agar bagian yang dikosongkan Admin tersembunyi otomatis.
 * @param {Object} rawExtras
 * @param {Object} [base]
 * @returns {Object}
 */
export function normalizeExtras(rawExtras, base = DEFAULT_EXTRAS_CONFIG) {
  const src = rawExtras && typeof rawExtras === 'object' ? rawExtras : {};
  const highlights =
    src.aboutHighlights !== undefined
      ? normalizeAboutHighlights(src.aboutHighlights)
      : normalizeAboutHighlights(base.aboutHighlights);

  const rawMaps =
    src.googleMapsUrl === undefined || src.googleMapsUrl === null
      ? base.googleMapsUrl
      : src.googleMapsUrl;

  return {
    aboutTitle: clampOptionalText(src.aboutTitle, 120, base.aboutTitle),
    aboutSubtitle: clampOptionalText(src.aboutSubtitle, 300, base.aboutSubtitle),
    aboutDescription: clampOptionalText(src.aboutDescription, 1500, base.aboutDescription),
    aboutHighlights: highlights,
    testimonialsTitle: clampOptionalText(src.testimonialsTitle, 120, base.testimonialsTitle),
    testimonialsSubtitle: clampOptionalText(src.testimonialsSubtitle, 300, base.testimonialsSubtitle),
    galleryTitle: clampOptionalText(src.galleryTitle, 120, base.galleryTitle),
    gallerySubtitle: clampOptionalText(src.gallerySubtitle, 300, base.gallerySubtitle),
    googleMapsUrl: normalizeGoogleMapsUrl(rawMaps),
    googleMapsLabel: clampOptionalText(src.googleMapsLabel, 80, base.googleMapsLabel),
  };
}

/**
 * Mengecek apakah bagian Tentang Kami memiliki konten untuk ditampilkan.
 * @param {Object} extras
 * @returns {boolean}
 */
export function hasAboutContent(extras) {
  if (!extras || typeof extras !== 'object') return false;
  return Boolean(
    String(extras.aboutTitle || '').trim() ||
      String(extras.aboutSubtitle || '').trim() ||
      String(extras.aboutDescription || '').trim() ||
      (Array.isArray(extras.aboutHighlights) && extras.aboutHighlights.length > 0)
  );
}

