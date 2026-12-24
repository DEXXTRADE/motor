import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRupiah,
  normalizeWhatsAppNumber,
  formatPhoneDisplay,
  calculateRentalDays,
  filterProducts,
  calculateCartTotals,
  validateCheckoutForm,
  buildWhatsAppOrder,
  escapeHtml,
  normalizeSocialUrl,
  getActiveSocialLinks,
  normalizePickupMethods,
  normalizeCheckoutConfig,
  buildGoogleMapsSearchUrl,
  normalizeGoogleMapsUrl,
  normalizeAboutHighlights,
  normalizeExtras,
  hasAboutContent,
  formatLocalDateInput,
} from './logic.js';

test('formatRupiah memformat nominal IDR dengan pemisah ribuan', () => {
  assert.equal(formatRupiah(55000), 'Rp 55.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(-100), 'Rp 0');
});

test('normalizeWhatsAppNumber menormalkan awalan 08 dan 8 menjadi 628', () => {
  assert.equal(normalizeWhatsAppNumber('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWhatsAppNumber('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWhatsAppNumber('81234567890'), '6281234567890');
});

test('formatPhoneDisplay memformat nomor WhatsApp agar mudah dibaca', () => {
  assert.equal(formatPhoneDisplay('6281234567890'), '+62 812-3456-7890');
  assert.equal(formatPhoneDisplay('081234567890'), '+62 812-3456-7890');
});

test('calculateRentalDays menghitung selisih hari dengan batas minimal 1 hari', () => {
  assert.equal(calculateRentalDays('2026-11-15', '2026-11-18'), 3);
  assert.equal(calculateRentalDays('2026-11-15', '2026-11-15'), 1);
  assert.equal(calculateRentalDays('2026-11-18', '2026-11-15'), 1);
});

test('filterProducts menyaring berdasarkan kategori dan kata kunci', () => {
  const sample = [
    { id: '1', name: 'Honda Vario 125 CBS', category: 'Matic Harian' },
    { id: '2', name: 'Yamaha NMAX 155', category: 'Maxi Scooter' },
    { id: '3', name: 'Honda Beat Street 110', category: 'Matic Harian' },
  ];

  assert.equal(filterProducts(sample, 'Semua', '').length, 3);
  assert.equal(filterProducts(sample, 'Matic Harian', '').length, 2);
  assert.equal(filterProducts(sample, 'Matic Harian', 'beat').length, 1);
  assert.equal(filterProducts(sample, 'Maxi Scooter', 'beat').length, 0);
});

test('calculateCartTotals menghitung total item, tarif harian, dan total sewa', () => {
  const cart = [
    { productId: '1', name: 'Honda Vario 125', pricePerDay: 85000, qty: 2 },
    { productId: '2', name: 'Yamaha NMAX 155', pricePerDay: 140000, qty: 1 },
  ];
  const totals = calculateCartTotals(cart, 3);
  assert.equal(totals.totalItems, 3);
  assert.equal(totals.dailySubtotal, 310000);
  assert.equal(totals.grandTotal, 930000);
});

test('validateCheckoutForm menolak input kosong atau tanggal terbalik', () => {
  const cart = [{ productId: '1', name: 'Honda Vario 125', pricePerDay: 85000, qty: 1 }];
  const invalidResult = validateCheckoutForm(
    {
      customerName: 'A',
      customerWa: '123',
      pickupDate: '2026-11-20',
      returnDate: '2026-11-18',
      pickupMethod: 'Ambil di Garasi Dexx Digital',
      rentalDays: 2,
    },
    cart
  );
  assert.equal(invalidResult.valid, false);
  assert.ok(invalidResult.errors.length >= 3);

  const validResult = validateCheckoutForm(
    {
      customerName: 'Raka Pratama',
      customerWa: '081234567890',
      pickupDate: '2026-11-18',
      returnDate: '2026-11-20',
      pickupMethod: 'Ambil di Garasi Dexx Digital',
      rentalDays: 2,
    },
    cart
  );
  assert.equal(validResult.valid, true);
});

test('buildWhatsAppOrder menghasilkan URL wa.me terencode yang memuat ringkasan pesanan', () => {
  const result = buildWhatsAppOrder({
    brandName: 'Dexx Digital',
    adminPhone: '081299988877',
    cartItems: [{ productId: '1', name: 'Yamaha NMAX 155', pricePerDay: 140000, qty: 1 }],
    rentalDays: 2,
    customerName: 'Dina Lestari',
    customerWa: '081122334455',
    pickupDate: '2026-11-20',
    returnDate: '2026-11-22',
    pickupMethod: 'Antar Unit',
  });

  assert.ok(result.url.startsWith('https://wa.me/6281299988877?text='));
  assert.ok(result.message.includes('DEXX DIGITAL'));
  assert.ok(result.message.includes('Dina Lestari'));
  assert.ok(result.message.includes('Yamaha NMAX 155'));
  assert.ok(result.message.includes('Rp 280.000'));
});

test('escapeHtml menetralkan karakter berbahaya XSS', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
});

test('normalizeSocialUrl menormalkan username, nomor WA, dan menolak skema berbahaya', () => {
  assert.equal(normalizeSocialUrl('instagram', '@dexxdigital'), 'https://instagram.com/dexxdigital');
  assert.equal(normalizeSocialUrl('tiktok', 'https://www.tiktok.com/@dexxdigital'), 'https://www.tiktok.com/@dexxdigital');
  assert.equal(normalizeSocialUrl('whatsapp', '081234567890'), 'https://wa.me/6281234567890');
  assert.equal(normalizeSocialUrl('instagram', 'javascript:alert(1)'), '');
  assert.equal(normalizeSocialUrl('youtube', '   '), '');
});

test('getActiveSocialLinks hanya mengembalikan media sosial yang diisi', () => {
  const active = getActiveSocialLinks({
    instagram: '@dexxdigital',
    tiktok: '',
    facebook: 'https://facebook.com/dexxdigital',
    youtube: '',
    whatsapp: '',
  });
  assert.equal(active.length, 2);
  assert.equal(active[0].key, 'instagram');
  assert.equal(active[1].key, 'facebook');
});

test('asset token portabel menjaga gambar bawaan tetap valid lintas domain', async () => {
  const { DEFAULT_ASSETS, getCategoryFallbackAsset, toStorableAssetValue, resolveAssetUrl } =
    await import('./assets.js');

  assert.equal(
    toStorableAssetValue('http://localhost:3000/assets/hero_rental_motor_1797389766724-Abc123.jpg'),
    'asset:heroBanner'
  );
  assert.equal(
    toStorableAssetValue('https://dexxtrade.github.io/camp-1/assets/motor_maxi_scooter_1797389766991-Xyz.jpg'),
    'asset:maxiScooter'
  );
  assert.equal(
    toStorableAssetValue('data:image/jpeg;base64,abc123'),
    'data:image/jpeg;base64,abc123'
  );
  assert.equal(resolveAssetUrl('asset:heroBanner', ''), DEFAULT_ASSETS.heroBanner);
  assert.equal(
    resolveAssetUrl('http://localhost:3000/src/assets/images/motor_matic_harian_1797389766314.jpg', ''),
    DEFAULT_ASSETS.maticHarian
  );
  assert.equal(resolveAssetUrl('asset:beatStreet', ''), DEFAULT_ASSETS.beatStreet);
  assert.equal(resolveAssetUrl('asset:advTouring', ''), DEFAULT_ASSETS.advTouring);
  assert.equal(
    resolveAssetUrl('asset:tentDome', getCategoryFallbackAsset('Matic Harian')),
    DEFAULT_ASSETS.maticHarian
  );
  assert.equal(
    toStorableAssetValue('https://dexx.digital/assets/motor_adv_touring_sim_1797390224928-Abc.jpg'),
    'asset:advTouring'
  );
});

test('normalizePickupMethods dan normalizeCheckoutConfig menormalkan opsi serta batas field', () => {
  const methods = normalizePickupMethods(['  Ambil di Garasi ', 'ambil di garasi', '', 'Antar Stasiun', 'Antar Hotel']);
  assert.deepEqual(methods, ['Ambil di Garasi', 'Antar Stasiun', 'Antar Hotel']);

  const fallbackMethods = normalizePickupMethods([]);
  assert.ok(fallbackMethods.length >= 2);

  const cfg = normalizeCheckoutConfig({
    modalTitle: '   Keranjang Unit Motor   ',
    pickupMethods: ['Ambil di Garasi', 'Antar Stasiun Tugu'],
    notesEnabled: true,
    notesRequired: true,
    maxRentalDays: 500,
    waMessageIntro: 'Halo tim Dexx Digital, berikut pesanan sewa motor saya:',
  });
  assert.equal(cfg.modalTitle, 'Keranjang Unit Motor');
  assert.deepEqual(cfg.pickupMethods, ['Ambil di Garasi', 'Antar Stasiun Tugu']);
  assert.equal(cfg.notesEnabled, true);
  assert.equal(cfg.notesRequired, true);
  assert.equal(cfg.maxRentalDays, 365);
});

test('validateCheckoutForm dan buildWhatsAppOrder mendukung kolom catatan wajib & template pesan kustom', () => {
  const cart = [{ productId: '1', name: 'Honda Vario 125', pricePerDay: 85000, qty: 1 }];
  const missingNotes = validateCheckoutForm(
    {
      customerName: 'Raka',
      customerWa: '081234567890',
      pickupDate: '2026-11-18',
      returnDate: '2026-11-20',
      pickupMethod: 'Antar Unit',
      rentalDays: 2,
      notes: '',
    },
    cart,
    { notesEnabled: true, notesRequired: true, notesLabel: 'Lokasi Pengantaran' }
  );
  assert.equal(missingNotes.valid, false);
  assert.ok(missingNotes.errors.some((e) => e.includes('Lokasi Pengantaran')));

  const order = buildWhatsAppOrder({
    brandName: 'Dexx Digital',
    adminPhone: '6281234567890',
    cartItems: cart,
    rentalDays: 2,
    customerName: 'Raka',
    customerWa: '081234567890',
    pickupDate: '2026-11-18',
    returnDate: '2026-11-20',
    pickupMethod: 'Antar Unit',
    notes: 'Stasiun Tugu Pintu Selatan',
    notesLabel: 'Lokasi Pengantaran',
    waMessageIntro: 'Permisi, saya ingin menyewa motor berikut:',
    waMessageClosing: 'Ditunggu konfirmasinya ya.',
  });
  assert.ok(order.message.includes('Permisi, saya ingin menyewa motor berikut:'));
  assert.ok(order.message.includes('- Lokasi Pengantaran: Stasiun Tugu Pintu Selatan'));
  assert.ok(order.message.includes('Ditunggu konfirmasinya ya.'));
});

test('buildGoogleMapsSearchUrl dan normalizeGoogleMapsUrl menangani alamat, link aman, dan skema berbahaya', () => {
  const autoUrl = buildGoogleMapsSearchUrl('Jl. Ringroad Utara No. 88, Sleman');
  assert.ok(autoUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.equal(buildGoogleMapsSearchUrl('   '), '');

  assert.equal(normalizeGoogleMapsUrl('https://maps.app.goo.gl/abc123'), 'https://maps.app.goo.gl/abc123');
  assert.equal(normalizeGoogleMapsUrl('maps.app.goo.gl/xyz'), 'https://maps.app.goo.gl/xyz');
  assert.equal(normalizeGoogleMapsUrl('javascript:alert(1)'), '');
  assert.equal(normalizeGoogleMapsUrl('   '), '');
});

test('normalizeAboutHighlights, normalizeExtras, dan hasAboutContent mempertahankan field kosong sebagai opsional', () => {
  const highlights = normalizeAboutHighlights([
    { value: '20+ Unit', label: 'Armada Siap' },
    { value: '', label: '' },
    { value: '24 Jam', label: 'Layanan Darurat' },
  ]);
  assert.equal(highlights.length, 2);

  const cleared = normalizeExtras({
    aboutTitle: '',
    aboutSubtitle: '',
    aboutDescription: '',
    aboutHighlights: [],
    googleMapsUrl: '',
    testimonialsTitle: '',
    galleryTitle: '',
  });
  assert.equal(cleared.aboutTitle, '');
  assert.equal(cleared.googleMapsUrl, '');
  assert.equal(cleared.testimonialsTitle, '');
  assert.equal(cleared.galleryTitle, '');
  assert.equal(hasAboutContent(cleared), false);

  const filled = normalizeExtras({ aboutTitle: 'Tentang Dexx Digital', aboutHighlights: [] });
  assert.equal(hasAboutContent(filled), true);
});

test('asset token galeri penyewa dipetakan dan di-resolve dengan portabel', async () => {
  const { DEFAULT_ASSETS, toStorableAssetValue, resolveAssetUrl } = await import('./assets.js');

  assert.equal(
    toStorableAssetValue('http://localhost:3000/assets/gallery_client_vespa_1797425333956-A1.jpg'),
    'asset:galleryVespa'
  );
  assert.equal(
    toStorableAssetValue('https://dexx.digital/src/assets/images/gallery_client_nmax_1797425333401.jpg'),
    'asset:galleryNmax'
  );
  assert.equal(
    toStorableAssetValue('https://dexx.digital/assets/gallery_client_trail_1797425336516-Z9.jpg'),
    'asset:galleryTrail'
  );
  assert.equal(resolveAssetUrl('asset:galleryVespa', ''), DEFAULT_ASSETS.galleryVespa);
  assert.equal(resolveAssetUrl('asset:galleryNmax', ''), DEFAULT_ASSETS.galleryNmax);
  assert.equal(resolveAssetUrl('asset:galleryTrail', ''), DEFAULT_ASSETS.galleryTrail);
});

test('formatLocalDateInput memformat tanggal lokal YYYY-MM-DD dan assets menolak skema berbahaya', async () => {
  const sampleDate = new Date(2026, 11, 5, 23, 59, 0);
  assert.equal(formatLocalDateInput(sampleDate), '2026-12-05');

  const { toStorableAssetValue, resolveAssetUrl } = await import('./assets.js');
  assert.equal(toStorableAssetValue('javascript:alert(1)'), '');
  assert.equal(toStorableAssetValue('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(toStorableAssetValue('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(resolveAssetUrl('javascript:alert(1)', 'fallback.jpg'), 'fallback.jpg');
  assert.equal(resolveAssetUrl('data:text/html;base64,PGgxPg==', 'fallback.jpg'), 'fallback.jpg');
});

test('i18n mendukung id/en/es/fr, fallback aman ke id, dan mempertahankan teks kustom Admin', async () => {
  const {
    SUPPORTED_LANGUAGES,
    normalizeLanguage,
    t,
    translateCategory,
    translateStatus,
    translateDefaultText,
  } = await import('./i18n.js');

  assert.deepEqual([...SUPPORTED_LANGUAGES], ['id', 'en', 'es', 'fr']);
  assert.equal(normalizeLanguage('EN-US'), 'en');
  assert.equal(normalizeLanguage('es'), 'es');
  assert.equal(normalizeLanguage('fr-FR'), 'fr');
  assert.equal(normalizeLanguage('jp'), 'id');
  assert.equal(normalizeLanguage(''), 'id');

  assert.equal(t('en', 'catalog.countLabel', { count: 5 }), 'Showing 5 units');
  assert.equal(t('es', 'catalog.countLabel', { count: 3 }), 'Mostrando 3 unidades');
  assert.equal(t('fr', 'catalog.countLabel', { count: 2 }), '2 véhicules affichés');
  assert.equal(t('id', 'catalog.countLabel', { count: 4 }), 'Menampilkan 4 unit');

  assert.equal(translateCategory('en', 'Semua'), 'All');
  assert.equal(translateCategory('es', 'Aksesoris'), 'Accesorios');
  assert.equal(translateCategory('fr', 'Sport & Klasik'), 'Sport & Classique');
  assert.equal(translateStatus('en', 'Tersedia'), 'Available');
  assert.equal(translateStatus('en', 'Habis'), 'Rented Out');
  assert.equal(translateStatus('fr', 'Habis'), 'Loué');

  assert.equal(translateDefaultText('en', 'Lihat Daftar Motor'), 'Browse Motorbikes');
  assert.equal(translateDefaultText('es', 'Kunjungi Google Maps'), 'Ver en Google Maps');
  assert.equal(translateDefaultText('fr', 'Seluruh hak cipta dilindungi.'), 'Tous droits réservés.');
  assert.equal(translateDefaultText('en', 'Promo Khusus Akhir Pekan Bali'), 'Promo Khusus Akhir Pekan Bali');
  assert.equal(translateDefaultText('id', 'Lihat Daftar Motor'), 'Lihat Daftar Motor');
});

test('validateCheckoutForm dan buildWhatsAppOrder mendukung pesan dan label terjemahan opsional', () => {
  const cart = [{ productId: '1', name: 'Honda Vario 125', pricePerDay: 85000, qty: 1 }];
  const invalid = validateCheckoutForm(
    {
      customerName: 'A',
      customerWa: '123',
      pickupDate: '2026-11-20',
      returnDate: '2026-11-18',
      pickupMethod: '',
      rentalDays: 0,
    },
    cart,
    {},
    {
      nameShort: 'Name is too short.',
      waInvalid: 'Invalid WhatsApp number.',
      dateOrder: 'Return date must be after pickup date.',
      pickupMethodRequired: 'Pickup method is required.',
      minDays: 'Minimum 1 day.',
    }
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.includes('Name is too short.'));
  assert.ok(invalid.errors.includes('Invalid WhatsApp number.'));

  const order = buildWhatsAppOrder({
    brandName: 'Dexx Digital',
    adminPhone: '6281234567890',
    cartItems: cart,
    rentalDays: 2,
    customerName: 'Alex Morgan',
    customerWa: '081234567890',
    pickupDate: '2026-11-18',
    returnDate: '2026-11-20',
    pickupMethod: 'Pickup at Dexx Digital Garage',
    waMessageIntro: 'I would like to book:',
    waMessageClosing: 'Please confirm.',
    labels: {
      greetingHeader: 'HELLO {brand} ADMIN',
      sectionCustomer: 'CUSTOMER DETAILS',
      fieldName: 'Full Name',
      fieldWa: 'WhatsApp No.',
      fieldPickupDate: 'Pickup Date',
      fieldReturnDate: 'Return Date',
      fieldDuration: 'Rental Duration',
      fieldMethod: 'Pickup Method',
      sectionItems: 'SELECTED UNITS & GEAR',
      itemLine: '{index}. {name} ({qty} unit x {price}/day) = {total}',
      sectionSummary: 'COST SUMMARY',
      fieldDailyRate: 'Daily Rate',
      fieldTotal: 'Estimated Total ({days} days)',
      daysWord: 'days',
      perDayUnit: '/ day',
    },
  });
  assert.ok(order.message.includes('HELLO DEXX DIGITAL ADMIN'));
  assert.ok(order.message.includes('CUSTOMER DETAILS'));
  assert.ok(order.message.includes('Estimated Total (2 days)'));
});


