/**
 * Client-side Internationalization (i18n) Module
 * Supports Bahasa Indonesia (id), English (en), Español (es), and Français (fr).
 * Pure JS (Node-testable) with safe browser localStorage guards.
 */

export const SUPPORTED_LANGUAGES = Object.freeze(['id', 'en', 'es', 'fr']);
export const DEFAULT_LANGUAGE = 'id';
export const LANG_STORAGE_KEY = 'dexx_digital_lang_v1';

export const LANGUAGE_META = Object.freeze([
  { code: 'id', short: 'ID', label: 'Bahasa Indonesia' },
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'es', short: 'ES', label: 'Español' },
  { code: 'fr', short: 'FR', label: 'Français' },
]);

/**
 * Normalizes any input language code to one of the supported languages.
 * @param {string} rawLang
 * @returns {'id'|'en'|'es'|'fr'}
 */
export function normalizeLanguage(rawLang) {
  const code = String(rawLang || '').trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(code) ? code : DEFAULT_LANGUAGE;
}

/**
 * Reads the visitor's preferred language from localStorage (defaults to 'id').
 * @returns {'id'|'en'|'es'|'fr'}
 */
export function getStoredLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    return normalizeLanguage(window.localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/**
 * Persists the visitor's preferred language to localStorage.
 * @param {string} lang
 * @returns {'id'|'en'|'es'|'fr'}
 */
export function setStoredLanguage(lang) {
  const normalized = normalizeLanguage(lang);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return normalized;
}

const UI_STRINGS = {
  id: {
    'meta.titleSuffix': 'Rental Motor Terawat & Terpercaya',
    'lang.groupLabel': 'Pilih bahasa',
    'nav.aria': 'Navigasi utama',
    'nav.mobileAria': 'Navigasi seluler',
    'nav.home': 'Beranda',
    'nav.about': 'Tentang Kami',
    'nav.aboutShort': 'Tentang',
    'nav.catalog': 'Katalog Motor',
    'nav.catalogShort': 'Katalog',
    'nav.gallery': 'Galeri',
    'nav.galleryFull': 'Galeri Penyewa',
    'nav.testimonials': 'Testimoni',
    'nav.terms': 'Ketentuan',
    'nav.termsFull': 'Syarat & Ketentuan',
    'nav.contact': 'Kontak',
    'nav.cart': 'Keranjang',
    'nav.openCartAria': 'Buka keranjang sewa',
    'nav.openMenuAria': 'Buka menu navigasi',
    'theme.toDarkAria': 'Aktifkan mode gelap',
    'theme.toLightAria': 'Aktifkan mode terang',
    'theme.title': 'Ubah mode terang / gelap',
    'theme.darkToast': 'Mode gelap diaktifkan.',
    'theme.lightToast': 'Mode terang diaktifkan.',
    'catalog.searchLabel': 'Cari unit motor',
    'catalog.searchPlaceholder': 'Cari nama motor atau kategori...',
    'catalog.filterAria': 'Filter kategori motor',
    'catalog.countLabel': 'Menampilkan {count} unit',
    'catalog.emptyTitle': 'Unit motor tidak ditemukan',
    'catalog.emptyDesc': 'Coba ubah kata kunci pencarian atau pilih kategori Semua untuk melihat seluruh armada.',
    'catalog.resetBtn': 'Tampilkan Semua Unit',
    'catalog.perDay': '/ hari',
    'catalog.addToCart': '+ Tambah ke Keranjang',
    'catalog.rentedOut': 'Unit Sedang Disewa',
    'catalog.addAria': 'Tambah {name} ke keranjang',
    'catalog.addedToast': '{name} ditambahkan ke keranjang.',
    'catalog.defaultUnit': 'Unit',
    'gallery.altFallback': 'Galeri penyewa',
    'gallery.momentAlt': 'Momen sewa {name}',
    'gallery.docFallback': 'Dokumentasi Penyewa',
    'testimonials.ratingAria': 'Rating {rating} dari 5 bintang',
    'contact.addressLabel': 'Alamat Garasi',
    'contact.hoursLabel': 'Jam Operasional',
    'contact.waLabel': 'Nomor WhatsApp Admin',
    'contact.socialLabel': 'Kanal Resmi & Media Sosial',
    'contact.waGreeting': 'Halo Admin {brand}, saya ingin bertanya ketersediaan unit motor untuk disewa.',
    'contact.mapsFallback': 'Kunjungi Google Maps',
    'cart.closeAria': 'Tutup modal keranjang',
    'cart.emptyTitle': 'Keranjang sewa masih kosong',
    'cart.emptyDesc': 'Pilih unit motor dari katalog untuk mulai menghitung estimasi biaya sewa.',
    'cart.browseBtn': 'Lihat Daftar Motor',
    'cart.listTitle': 'Daftar Unit & Perlengkapan',
    'cart.clearBtn': 'Kosongkan Keranjang',
    'cart.rentalDaysLabel': 'Jumlah Hari Sewa',
    'cart.daysUnit': 'hari',
    'cart.dailySubtotalLabel': 'Tarif sewa per hari',
    'cart.grandTotalLabel': 'Total Estimasi Sewa',
    'cart.unitPerDay': '{price} / hari × {qty} = {subtotal}/hari',
    'cart.decAria': 'Kurangi jumlah {name}',
    'cart.incAria': 'Tambah jumlah {name}',
    'cart.removeAria': 'Hapus {name} dari keranjang',
    'cart.notesOptionalSuffix': '(Opsional)',
    'cart.successTitle': 'Ringkasan Pesanan Siap Dikirim ke WhatsApp Admin',
    'cart.openWaBtn': 'Buka WhatsApp Sekarang',
    'cart.copyOrderBtn': 'Salin Teks Pesanan',
    'cart.copySuccess': 'Ringkasan pesanan berhasil disalin.',
    'cart.copyError': 'Gagal menyalin teks ke clipboard.',
    'val.emptyCart': 'Keranjang sewa masih kosong.',
    'val.nameShort': 'Nama pemesan wajib diisi minimal 2 karakter.',
    'val.waInvalid': 'Nomor WhatsApp pemesan tidak valid (minimal 10 digit).',
    'val.pickupDateRequired': 'Tanggal ambil wajib ditentukan.',
    'val.returnDateRequired': 'Tanggal kembali wajib ditentukan.',
    'val.dateOrder': 'Tanggal kembali tidak boleh lebih awal dari tanggal ambil.',
    'val.pickupMethodRequired': 'Metode pengambilan wajib dipilih.',
    'val.notesRequired': '{label} wajib diisi.',
    'val.minDays': 'Jumlah hari sewa minimal 1 hari.',
    'wa.greetingHeader': 'HALO ADMIN {brand}',
    'wa.sectionCustomer': 'DATA PEMESAN',
    'wa.fieldName': 'Nama Pemesan',
    'wa.fieldWa': 'No. WhatsApp',
    'wa.fieldPickupDate': 'Tanggal Ambil',
    'wa.fieldReturnDate': 'Tanggal Kembali',
    'wa.fieldDuration': 'Durasi Sewa',
    'wa.fieldMethod': 'Metode Pengambilan',
    'wa.defaultNotesLabel': 'Catatan',
    'wa.sectionItems': 'RINCIAN UNIT & PERLENGKAPAN',
    'wa.itemLine': '{index}. {name} ({qty} unit x {price}/hari) = {total}',
    'wa.sectionSummary': 'RINGKASAN BIAYA',
    'wa.fieldDailyRate': 'Tarif Harian',
    'wa.fieldTotal': 'Total Estimasi ({days} hari)',
    'wa.daysWord': 'hari',
    'wa.perDayUnit': '/ hari',
  },
  en: {
    'meta.titleSuffix': 'Well-Maintained & Trusted Motorbike Rental',
    'lang.groupLabel': 'Select language',
    'nav.aria': 'Main navigation',
    'nav.mobileAria': 'Mobile navigation',
    'nav.home': 'Home',
    'nav.about': 'About Us',
    'nav.aboutShort': 'About',
    'nav.catalog': 'Motorbike Catalog',
    'nav.catalogShort': 'Catalog',
    'nav.gallery': 'Gallery',
    'nav.galleryFull': 'Rider Gallery',
    'nav.testimonials': 'Reviews',
    'nav.terms': 'Terms',
    'nav.termsFull': 'Terms & Conditions',
    'nav.contact': 'Contact',
    'nav.cart': 'Cart',
    'nav.openCartAria': 'Open rental cart',
    'nav.openMenuAria': 'Open navigation menu',
    'theme.toDarkAria': 'Enable dark mode',
    'theme.toLightAria': 'Enable light mode',
    'theme.title': 'Toggle light / dark mode',
    'theme.darkToast': 'Dark mode enabled.',
    'theme.lightToast': 'Light mode enabled.',
    'catalog.searchLabel': 'Search motorbikes',
    'catalog.searchPlaceholder': 'Search bike name or category...',
    'catalog.filterAria': 'Filter motorbike categories',
    'catalog.countLabel': 'Showing {count} units',
    'catalog.emptyTitle': 'No motorbikes found',
    'catalog.emptyDesc': 'Try a different keyword or select the All category to view our entire fleet.',
    'catalog.resetBtn': 'Show All Units',
    'catalog.perDay': '/ day',
    'catalog.addToCart': '+ Add to Cart',
    'catalog.rentedOut': 'Currently Rented',
    'catalog.addAria': 'Add {name} to cart',
    'catalog.addedToast': '{name} added to cart.',
    'catalog.defaultUnit': 'Unit',
    'gallery.altFallback': 'Rider gallery',
    'gallery.momentAlt': 'Rental moment with {name}',
    'gallery.docFallback': 'Rider Documentation',
    'testimonials.ratingAria': 'Rated {rating} out of 5 stars',
    'contact.addressLabel': 'Garage Address',
    'contact.hoursLabel': 'Operating Hours',
    'contact.waLabel': 'Admin WhatsApp Number',
    'contact.socialLabel': 'Official Channels & Social Media',
    'contact.waGreeting': 'Hello {brand} Admin, I would like to ask about motorbike availability for rent.',
    'contact.mapsFallback': 'Open Google Maps',
    'cart.closeAria': 'Close cart modal',
    'cart.emptyTitle': 'Your rental cart is empty',
    'cart.emptyDesc': 'Select a motorbike from the catalog to estimate your rental cost.',
    'cart.browseBtn': 'Browse Motorbikes',
    'cart.listTitle': 'Selected Units & Gear',
    'cart.clearBtn': 'Clear Cart',
    'cart.rentalDaysLabel': 'Rental Duration',
    'cart.daysUnit': 'days',
    'cart.dailySubtotalLabel': 'Daily rental rate',
    'cart.grandTotalLabel': 'Estimated Total',
    'cart.unitPerDay': '{price} / day × {qty} = {subtotal}/day',
    'cart.decAria': 'Decrease quantity of {name}',
    'cart.incAria': 'Increase quantity of {name}',
    'cart.removeAria': 'Remove {name} from cart',
    'cart.notesOptionalSuffix': '(Optional)',
    'cart.successTitle': 'Order Summary Ready to Send via WhatsApp',
    'cart.openWaBtn': 'Open WhatsApp Now',
    'cart.copyOrderBtn': 'Copy Order Text',
    'cart.copySuccess': 'Order summary copied to clipboard.',
    'cart.copyError': 'Failed to copy text to clipboard.',
    'val.emptyCart': 'Your rental cart is empty.',
    'val.nameShort': 'Please enter your name (at least 2 characters).',
    'val.waInvalid': 'Please enter a valid WhatsApp number (at least 10 digits).',
    'val.pickupDateRequired': 'Pickup date is required.',
    'val.returnDateRequired': 'Return date is required.',
    'val.dateOrder': 'Return date cannot be earlier than pickup date.',
    'val.pickupMethodRequired': 'Please select a pickup method.',
    'val.notesRequired': '{label} is required.',
    'val.minDays': 'Minimum rental duration is 1 day.',
    'wa.greetingHeader': 'HELLO {brand} ADMIN',
    'wa.sectionCustomer': 'CUSTOMER DETAILS',
    'wa.fieldName': 'Full Name',
    'wa.fieldWa': 'WhatsApp No.',
    'wa.fieldPickupDate': 'Pickup Date',
    'wa.fieldReturnDate': 'Return Date',
    'wa.fieldDuration': 'Rental Duration',
    'wa.fieldMethod': 'Pickup Method',
    'wa.defaultNotesLabel': 'Notes',
    'wa.sectionItems': 'SELECTED UNITS & GEAR',
    'wa.itemLine': '{index}. {name} ({qty} unit x {price}/day) = {total}',
    'wa.sectionSummary': 'COST SUMMARY',
    'wa.fieldDailyRate': 'Daily Rate',
    'wa.fieldTotal': 'Estimated Total ({days} days)',
    'wa.daysWord': 'days',
    'wa.perDayUnit': '/ day',
  },
  es: {
    'meta.titleSuffix': 'Alquiler de Motos Cuidada y Confiable',
    'lang.groupLabel': 'Seleccionar idioma',
    'nav.aria': 'Navegación principal',
    'nav.mobileAria': 'Navegación móvil',
    'nav.home': 'Inicio',
    'nav.about': 'Nosotros',
    'nav.aboutShort': 'Nosotros',
    'nav.catalog': 'Catálogo',
    'nav.catalogShort': 'Catálogo',
    'nav.gallery': 'Galería',
    'nav.galleryFull': 'Galería de Clientes',
    'nav.testimonials': 'Reseñas',
    'nav.terms': 'Términos',
    'nav.termsFull': 'Términos y Condiciones',
    'nav.contact': 'Contacto',
    'nav.cart': 'Carrito',
    'nav.openCartAria': 'Abrir carrito de alquiler',
    'nav.openMenuAria': 'Abrir menú de navegación',
    'theme.toDarkAria': 'Activar modo oscuro',
    'theme.toLightAria': 'Activar modo claro',
    'theme.title': 'Cambiar modo claro / oscuro',
    'theme.darkToast': 'Modo oscuro activado.',
    'theme.lightToast': 'Modo claro activado.',
    'catalog.searchLabel': 'Buscar motos',
    'catalog.searchPlaceholder': 'Buscar modelo o categoría...',
    'catalog.filterAria': 'Filtrar categorías de motos',
    'catalog.countLabel': 'Mostrando {count} unidades',
    'catalog.emptyTitle': 'No se encontraron motos',
    'catalog.emptyDesc': 'Prueba otra palabra clave o selecciona la categoría Todos para ver toda la flota.',
    'catalog.resetBtn': 'Mostrar Todas',
    'catalog.perDay': '/ día',
    'catalog.addToCart': '+ Añadir al Carrito',
    'catalog.rentedOut': 'Actualmente Alquilada',
    'catalog.addAria': 'Añadir {name} al carrito',
    'catalog.addedToast': '{name} añadido al carrito.',
    'catalog.defaultUnit': 'Unidad',
    'gallery.altFallback': 'Galería de clientes',
    'gallery.momentAlt': 'Momento de alquiler de {name}',
    'gallery.docFallback': 'Documentación de Clientes',
    'testimonials.ratingAria': 'Calificación {rating} de 5 estrellas',
    'contact.addressLabel': 'Dirección del Garaje',
    'contact.hoursLabel': 'Horario de Atención',
    'contact.waLabel': 'WhatsApp del Administrador',
    'contact.socialLabel': 'Canales Oficiales y Redes Sociales',
    'contact.waGreeting': 'Hola Admin de {brand}, quisiera consultar disponibilidad de motos para alquilar.',
    'contact.mapsFallback': 'Abrir Google Maps',
    'cart.closeAria': 'Cerrar carrito',
    'cart.emptyTitle': 'Tu carrito de alquiler está vacío',
    'cart.emptyDesc': 'Elige una moto del catálogo para calcular el costo estimado del alquiler.',
    'cart.browseBtn': 'Ver Motos',
    'cart.listTitle': 'Unidades y Accesorios',
    'cart.clearBtn': 'Vaciar Carrito',
    'cart.rentalDaysLabel': 'Días de Alquiler',
    'cart.daysUnit': 'días',
    'cart.dailySubtotalLabel': 'Tarifa diaria',
    'cart.grandTotalLabel': 'Total Estimado',
    'cart.unitPerDay': '{price} / día × {qty} = {subtotal}/día',
    'cart.decAria': 'Reducir cantidad de {name}',
    'cart.incAria': 'Aumentar cantidad de {name}',
    'cart.removeAria': 'Eliminar {name} del carrito',
    'cart.notesOptionalSuffix': '(Opcional)',
    'cart.successTitle': 'Resumen Listo para Enviar por WhatsApp',
    'cart.openWaBtn': 'Abrir WhatsApp Ahora',
    'cart.copyOrderBtn': 'Copiar Texto del Pedido',
    'cart.copySuccess': 'Resumen del pedido copiado.',
    'cart.copyError': 'No se pudo copiar el texto.',
    'val.emptyCart': 'Tu carrito de alquiler está vacío.',
    'val.nameShort': 'Ingresa tu nombre (mínimo 2 caracteres).',
    'val.waInvalid': 'Número de WhatsApp no válido (mínimo 10 dígitos).',
    'val.pickupDateRequired': 'La fecha de recogida es obligatoria.',
    'val.returnDateRequired': 'La fecha de devolución es obligatoria.',
    'val.dateOrder': 'La fecha de devolución no puede ser anterior a la de recogida.',
    'val.pickupMethodRequired': 'Debes elegir un método de entrega.',
    'val.notesRequired': '{label} es obligatorio.',
    'val.minDays': 'La duración mínima es de 1 día.',
    'wa.greetingHeader': 'HOLA ADMIN DE {brand}',
    'wa.sectionCustomer': 'DATOS DEL CLIENTE',
    'wa.fieldName': 'Nombre',
    'wa.fieldWa': 'N.º WhatsApp',
    'wa.fieldPickupDate': 'Fecha de Recogida',
    'wa.fieldReturnDate': 'Fecha de Devolución',
    'wa.fieldDuration': 'Duración',
    'wa.fieldMethod': 'Método de Entrega',
    'wa.defaultNotesLabel': 'Notas',
    'wa.sectionItems': 'UNIDADES Y ACCESORIOS',
    'wa.itemLine': '{index}. {name} ({qty} ud. x {price}/día) = {total}',
    'wa.sectionSummary': 'RESUMEN DE COSTOS',
    'wa.fieldDailyRate': 'Tarifa Diaria',
    'wa.fieldTotal': 'Total Estimado ({days} días)',
    'wa.daysWord': 'días',
    'wa.perDayUnit': '/ día',
  },
  fr: {
    'meta.titleSuffix': 'Location de Scooters et Motos Fiables',
    'lang.groupLabel': 'Choisir la langue',
    'nav.aria': 'Navigation principale',
    'nav.mobileAria': 'Navigation mobile',
    'nav.home': 'Accueil',
    'nav.about': 'À propos',
    'nav.aboutShort': 'À propos',
    'nav.catalog': 'Catalogue',
    'nav.catalogShort': 'Catalogue',
    'nav.gallery': 'Galerie',
    'nav.galleryFull': 'Galerie Clients',
    'nav.testimonials': 'Avis',
    'nav.terms': 'Conditions',
    'nav.termsFull': 'Conditions Générales',
    'nav.contact': 'Contact',
    'nav.cart': 'Panier',
    'nav.openCartAria': 'Ouvrir le panier de location',
    'nav.openMenuAria': 'Ouvrir le menu de navigation',
    'theme.toDarkAria': 'Activer le mode sombre',
    'theme.toLightAria': 'Activer le mode clair',
    'theme.title': 'Basculer mode clair / sombre',
    'theme.darkToast': 'Mode sombre activé.',
    'theme.lightToast': 'Mode clair activé.',
    'catalog.searchLabel': 'Rechercher une moto',
    'catalog.searchPlaceholder': 'Rechercher un modèle ou une catégorie...',
    'catalog.filterAria': 'Filtrer les catégories de motos',
    'catalog.countLabel': '{count} véhicules affichés',
    'catalog.emptyTitle': 'Aucun véhicule trouvé',
    'catalog.emptyDesc': 'Essayez un autre mot-clé ou sélectionnez la catégorie Tous pour voir toute la flotte.',
    'catalog.resetBtn': 'Afficher Tout',
    'catalog.perDay': '/ jour',
    'catalog.addToCart': '+ Ajouter au Panier',
    'catalog.rentedOut': 'Déjà Loué',
    'catalog.addAria': 'Ajouter {name} au panier',
    'catalog.addedToast': '{name} ajouté au panier.',
    'catalog.defaultUnit': 'Véhicule',
    'gallery.altFallback': 'Galerie clients',
    'gallery.momentAlt': 'Moment de location de {name}',
    'gallery.docFallback': 'Photos Clients',
    'testimonials.ratingAria': 'Note de {rating} sur 5 étoiles',
    'contact.addressLabel': 'Adresse du Garage',
    'contact.hoursLabel': 'Horaires d’Ouverture',
    'contact.waLabel': 'WhatsApp Admin',
    'contact.socialLabel': 'Réseaux Sociaux Officiels',
    'contact.waGreeting': 'Bonjour Admin {brand}, je souhaite vérifier la disponibilité des motos à louer.',
    'contact.mapsFallback': 'Ouvrir Google Maps',
    'cart.closeAria': 'Fermer le panier',
    'cart.emptyTitle': 'Votre panier de location est vide',
    'cart.emptyDesc': 'Sélectionnez une moto dans le catalogue pour estimer le coût de location.',
    'cart.browseBtn': 'Voir les Motos',
    'cart.listTitle': 'Véhicules & Équipements',
    'cart.clearBtn': 'Vider le Panier',
    'cart.rentalDaysLabel': 'Durée de Location',
    'cart.daysUnit': 'jours',
    'cart.dailySubtotalLabel': 'Tarif journalier',
    'cart.grandTotalLabel': 'Total Estimé',
    'cart.unitPerDay': '{price} / jour × {qty} = {subtotal}/jour',
    'cart.decAria': 'Diminuer la quantité de {name}',
    'cart.incAria': 'Augmenter la quantité de {name}',
    'cart.removeAria': 'Retirer {name} du panier',
    'cart.notesOptionalSuffix': '(Optionnel)',
    'cart.successTitle': 'Récapitulatif Prêt à Envoyer sur WhatsApp',
    'cart.openWaBtn': 'Ouvrir WhatsApp',
    'cart.copyOrderBtn': 'Copier la Commande',
    'cart.copySuccess': 'Récapitulatif copié dans le presse-papiers.',
    'cart.copyError': 'Échec de la copie du texte.',
    'val.emptyCart': 'Votre panier de location est vide.',
    'val.nameShort': 'Veuillez saisir votre nom (au moins 2 caractères).',
    'val.waInvalid': 'Numéro WhatsApp invalide (au moins 10 chiffres).',
    'val.pickupDateRequired': 'La date de retrait est requise.',
    'val.returnDateRequired': 'La date de retour est requise.',
    'val.dateOrder': 'La date de retour ne peut pas précéder la date de retrait.',
    'val.pickupMethodRequired': 'Veuillez choisir un mode de remise.',
    'val.notesRequired': '{label} est requis.',
    'val.minDays': 'La durée minimale est de 1 jour.',
    'wa.greetingHeader': 'BONJOUR ADMIN {brand}',
    'wa.sectionCustomer': 'INFORMATIONS CLIENT',
    'wa.fieldName': 'Nom',
    'wa.fieldWa': 'N° WhatsApp',
    'wa.fieldPickupDate': 'Date de Retrait',
    'wa.fieldReturnDate': 'Date de Retour',
    'wa.fieldDuration': 'Durée',
    'wa.fieldMethod': 'Mode de Remise',
    'wa.defaultNotesLabel': 'Notes',
    'wa.sectionItems': 'VÉHICULES & ÉQUIPEMENTS',
    'wa.itemLine': '{index}. {name} ({qty} unité x {price}/jour) = {total}',
    'wa.sectionSummary': 'RÉCAPITULATIF TARIFAIRE',
    'wa.fieldDailyRate': 'Tarif Journalier',
    'wa.fieldTotal': 'Total Estimé ({days} jours)',
    'wa.daysWord': 'jours',
    'wa.perDayUnit': '/ jour',
  },
};

const CATEGORY_MAP = {
  Semua: { id: 'Semua', en: 'All', es: 'Todos', fr: 'Tous' },
  'Matic Harian': { id: 'Matic Harian', en: 'Daily Scooters', es: 'Scooter Diario', fr: 'Scooter Urbain' },
  'Maxi Scooter': { id: 'Maxi Scooter', en: 'Maxi Scooter', es: 'Maxi Scooter', fr: 'Maxi Scooter' },
  'Sport & Klasik': { id: 'Sport & Klasik', en: 'Sport & Classic', es: 'Sport y Clásicas', fr: 'Sport & Classique' },
  Trail: { id: 'Trail', en: 'Trail / Dual-Sport', es: 'Trail', fr: 'Trail' },
  Aksesoris: { id: 'Aksesoris', en: 'Accessories', es: 'Accesorios', fr: 'Accessoires' },
};

const STATUS_MAP = {
  Tersedia: { id: 'Tersedia', en: 'Available', es: 'Disponible', fr: 'Disponible' },
  Habis: { id: 'Habis', en: 'Rented Out', es: 'Agotada', fr: 'Loué' },
};

/**
 * Lookup table for known default Indonesian Firestore copy so Admin-edited custom strings stay intact.
 */
const DEFAULT_TEXT_TRANSLATIONS = {
  'Persewaan Motor Harian & Touring Terawat': {
    en: 'Daily & Touring Motorbike Rental',
    es: 'Alquiler Diario y Touring de Motos',
    fr: 'Location Quotidienne et Touring de Motos',
  },
  'Sewa Motor Nyaman, Terawat, dan Siap Jalan Setiap Hari': {
    en: 'Comfortable, Well-Maintained Motorbikes Ready Every Day',
    es: 'Motos Cómodas, Cuidadas y Listas Cada Día',
    fr: 'Des Motos Confortables, Entretenues et Prêtes Chaque Jour',
  },
  'Armada matic harian, maxi scooter, trail, hingga motor klasik dengan servis rutin berkala, pajak aktif, serta bonus 2 helm SNI dan jas hujan. Pesan cepat langsung via WhatsApp.': {
    en: 'Daily scooters, maxi scooters, trail, and classic bikes with regular servicing, valid registration, plus 2 SNI helmets and raincoats included. Book quickly via WhatsApp.',
    es: 'Scooters diarios, maxi scooters, trail y motos clásicas con mantenimiento al día, papeles vigentes, más 2 cascos SNI e impermeables. Reserva rápido por WhatsApp.',
    fr: 'Scooters urbains, maxi scooters, trail et motos classiques régulièrement révisés, papiers à jour, avec 2 casques SNI et imperméables inclus. Réservez vite sur WhatsApp.',
  },
  'Lihat Daftar Motor': {
    en: 'Browse Motorbikes',
    es: 'Ver Motos',
    fr: 'Voir les Motos',
  },
  'Cek Syarat Sewa': {
    en: 'Check Rental Terms',
    es: 'Ver Requisitos',
    fr: 'Voir les Conditions',
  },
  'Tentang Dexx Digital': {
    en: 'About Dexx Digital',
    es: 'Sobre Dexx Digital',
    fr: 'À propos de Dexx Digital',
  },
  'Partner mobilitas harian dan wisata Anda dengan standar servis bengkel resmi.': {
    en: 'Your daily and travel mobility partner maintained to official workshop standards.',
    es: 'Tu aliado de movilidad diaria y turística con mantenimiento de taller oficial.',
    fr: 'Votre partenaire mobilité au quotidien et en voyage, entretenu selon les standards officiels.',
  },
  'Dexx Digital hadir untuk memberikan pengalaman sewa motor yang praktis, aman, dan transparan. Seluruh unit menjalani pengecekan rem, ban, oli, dan kelistrikan secara berkala sebelum diserahkan ke penyewa, lengkap dengan 2 helm SNI bersih dan jas hujan.': {
    en: 'Dexx Digital delivers a practical, safe, and transparent motorbike rental experience. Every bike passes routine brake, tire, oil, and electrical checks before handover, complete with 2 clean SNI helmets and raincoats.',
    es: 'Dexx Digital ofrece una experiencia de alquiler práctica, segura y transparente. Cada moto pasa revisiones periódicas de frenos, neumáticos, aceite y sistema eléctrico antes de la entrega, con 2 cascos SNI limpios e impermeables.',
    fr: 'Dexx Digital propose une location de moto pratique, sûre et transparente. Chaque véhicule subit des contrôles réguliers des freins, pneus, huile et électricité avant remise, avec 2 casques SNI propres et des imperméables.',
  },
  '20+ Unit': {
    en: '20+ Bikes',
    es: '20+ Motos',
    fr: '20+ Motos',
  },
  'Armada Siap Pakai': {
    en: 'Ready-to-Ride Fleet',
    es: 'Flota Lista',
    fr: 'Flotte Prête à Rouler',
  },
  'Servis Rutin': {
    en: 'Routine Service',
    es: 'Mantenimiento',
    fr: 'Entretien Régulier',
  },
  'Cek Mesin & Ban Berkala': {
    en: 'Engine & Tire Checks',
    es: 'Revisión Motor y Llantas',
    fr: 'Contrôle Moteur & Pneus',
  },
  'Antar-Jemput': {
    en: 'Pickup & Delivery',
    es: 'Entrega a Domicilio',
    fr: 'Livraison & Retrait',
  },
  'Stasiun, Terminal & Hotel': {
    en: 'Stations, Terminals & Hotels',
    es: 'Estaciones, Terminales y Hoteles',
    fr: 'Gares, Terminaux & Hôtels',
  },
  'Katalog Armada Motor': {
    en: 'Motorbike Fleet Catalog',
    es: 'Catálogo de Motos',
    fr: 'Catalogue de la Flotte',
  },
  'Pilih unit motor sesuai kebutuhan perjalanan Anda. Tarif berlaku per 24 jam masa sewa.': {
    en: 'Choose the motorbike that fits your trip. Rates apply per 24-hour rental period.',
    es: 'Elige la moto ideal para tu viaje. Las tarifas aplican por cada 24 horas de alquiler.',
    fr: 'Choisissez la moto adaptée à votre trajet. Les tarifs s’entendent par tranche de 24 heures.',
  },
  'Galeri Penyewa & Momen Perjalanan': {
    en: 'Rider Gallery & Travel Moments',
    es: 'Galería de Clientes y Viajes',
    fr: 'Galerie Clients & Moments de Route',
  },
  'Dokumentasi serah terima unit dan cerita perjalanan bersama Dexx Digital.': {
    en: 'Handover photos and travel stories shared by riders with Dexx Digital.',
    es: 'Fotos de entregas y momentos de viaje junto a Dexx Digital.',
    fr: 'Photos de remises et souvenirs de route avec Dexx Digital.',
  },
  'Apa Kata Penyewa Kami': {
    en: 'What Our Riders Say',
    es: 'Lo Que Dicen Nuestros Clientes',
    fr: 'Ce Que Disent Nos Clients',
  },
  'Ulasan nyata dari pelanggan yang telah menggunakan armada Dexx Digital.': {
    en: 'Real reviews from customers who have ridden with Dexx Digital.',
    es: 'Reseñas reales de clientes que han alquilado con Dexx Digital.',
    fr: 'Avis vérifiés de clients ayant loué chez Dexx Digital.',
  },
  'Syarat & Ketentuan Sewa': {
    en: 'Rental Terms & Conditions',
    es: 'Términos y Condiciones de Alquiler',
    fr: 'Conditions Générales de Location',
  },
  'Ketentuan standar demi keamanan berkendara dan kenyamanan seluruh penyewa.': {
    en: 'Standard guidelines for riding safety and comfort for every renter.',
    es: 'Normas estándar para la seguridad vial y comodidad de cada cliente.',
    fr: 'Règles standard pour la sécurité routière et le confort de tous.',
  },
  '01. Identitas & SIM C Aktif': {
    en: '01. Valid ID & Driver License',
    es: '01. Identificación y Licencia Vigente',
    fr: '01. Pièce d’Identité & Permis Valide',
  },
  'Menyerahkan e-KTP asli yang masih berlaku sebagai jaminan serta menunjukkan SIM C aktif saat serah terima unit motor.': {
    en: 'Provide a valid original ID (e-KTP / Passport) as deposit and present a valid motorbike license upon handover.',
    es: 'Entregar documento de identidad original vigente (e-KTP / Pasaporte) como garantía y mostrar licencia de moto activa al recoger la unidad.',
    fr: 'Déposer une pièce d’identité originale valide (e-KTP / Passeport) en garantie et présenter un permis moto valide lors de la remise.',
  },
  '02. Hitungan Durasi 24 Jam': {
    en: '02. 24-Hour Rental Cycle',
    es: '02. Cálculo de 24 Horas',
    fr: '02. Décompte par Tranche de 24h',
  },
  'Tarif sewa dihitung per hari (24 jam sejak pengambilan). Keterlambatan pengembalian melebihi toleransi 2 jam dikenakan biaya tambahan sesuai ketentuan garasi.': {
    en: 'Rates are calculated per 24 hours from pickup. Late returns beyond a 2-hour grace period incur additional charges per garage policy.',
    es: 'La tarifa se calcula por 24 horas desde la recogida. Los retrasos mayores a 2 horas de tolerancia generan cargos adicionales según política.',
    fr: 'Le tarif est calculé par tranche de 24 heures à compter du retrait. Tout retard au-delà de 2 heures entraîne un supplément.',
  },
  '03. Cek Kondisi & Kelengkapan': {
    en: '03. Condition & Gear Check',
    es: '03. Revisión de Estado y Accesorios',
    fr: '03. État des Lieux & Équipements',
  },
  'Penyewa dan tim Dexx Digital memeriksa kondisi bodi, rem, lampu, ban, posisi BBM, STNK, serta kelengkapan 2 helm SNI dan jas hujan bersama sebelum jalan.': {
    en: 'Both renter and staff inspect body, brakes, lights, tires, fuel level, registration, 2 SNI helmets, and raincoats together before departure.',
    es: 'El cliente y el equipo revisan juntos carrocería, frenos, luces, neumáticos, combustible, documentación, 2 cascos SNI e impermeables antes de salir.',
    fr: 'Le client et notre équipe vérifient ensemble carrosserie, freins, phares, pneus, carburant, papiers, 2 casques SNI et imperméables avant le départ.',
  },
  '04. Booking & Pembayaran': {
    en: '04. Booking & Payment',
    es: '04. Reserva y Pago',
    fr: '04. Réservation & Paiement',
  },
  'Konfirmasi jadwal melalui WhatsApp dengan uang muka minimal 30%–50% untuk mengamankan unit pada akhir pekan atau musim liburan.': {
    en: 'Confirm your dates via WhatsApp with a 30%–50% deposit to secure your motorbike on weekends or holidays.',
    es: 'Confirma fechas por WhatsApp con un anticipo del 30%–50% para asegurar tu moto en fines de semana o temporada alta.',
    fr: 'Confirmez vos dates sur WhatsApp avec un acompte de 30 % à 50 % pour réserver votre véhicule les week-ends et jours fériés.',
  },
  'Garasi & Kontak Resmi': {
    en: 'Garage & Official Contact',
    es: 'Garaje y Contacto Oficial',
    fr: 'Garage & Contact Officiel',
  },
  'Konsultasi ketersediaan unit, layanan antar stasiun/hotel, atau pengambilan langsung di garasi Dexx Digital.': {
    en: 'Ask about availability, station/hotel delivery, or direct pickup at the Dexx Digital garage.',
    es: 'Consulta disponibilidad, entrega en estación/hotel o recogida directa en el garaje de Dexx Digital.',
    fr: 'Renseignez-vous sur les disponibilités, la livraison gare/hôtel ou le retrait direct au garage Dexx Digital.',
  },
  'Setiap hari, pukul 07.00 – 21.00 WIB': {
    en: 'Daily, 07:00 – 21:00 WIB',
    es: 'Todos los días, 07:00 – 21:00 WIB',
    fr: 'Tous les jours, 07h00 – 21h00 WIB',
  },
  'Chat Admin Dexx Digital': {
    en: 'Chat Dexx Digital Admin',
    es: 'Chatear con Admin Dexx Digital',
    fr: 'Contacter l’Admin Dexx Digital',
  },
  'Kunjungi Google Maps': {
    en: 'Open Google Maps',
    es: 'Ver en Google Maps',
    fr: 'Voir sur Google Maps',
  },
  'Seluruh hak cipta dilindungi.': {
    en: 'All rights reserved.',
    es: 'Todos los derechos reservados.',
    fr: 'Tous droits réservés.',
  },
  'Keranjang Sewa Unit & Pemesanan': {
    en: 'Rental Cart & Booking',
    es: 'Carrito de Alquiler y Reserva',
    fr: 'Panier de Location & Réservation',
  },
  'Atur jumlah unit, durasi hari sewa, dan lengkapi data penyewa.': {
    en: 'Adjust quantities, rental days, and complete your booking details.',
    es: 'Ajusta unidades, días de alquiler y completa tus datos de reserva.',
    fr: 'Ajustez les quantités, la durée et complétez vos informations.',
  },
  'Formulir Pemesanan': {
    en: 'Booking Form',
    es: 'Formulario de Reserva',
    fr: 'Formulaire de Réservation',
  },
  'Nama Pemesan': {
    en: 'Full Name',
    es: 'Nombre Completo',
    fr: 'Nom Complet',
  },
  'Contoh: Budi Santoso': {
    en: 'e.g. Alex Morgan',
    es: 'Ej.: Carlos Pérez',
    fr: 'Ex. : Thomas Martin',
  },
  'Nomor WhatsApp Pemesan': {
    en: 'WhatsApp Number',
    es: 'Número de WhatsApp',
    fr: 'Numéro WhatsApp',
  },
  'Contoh: 081234567890': {
    en: 'e.g. +62 812-3456-7890',
    es: 'Ej.: +62 812-3456-7890',
    fr: 'Ex. : +62 812-3456-7890',
  },
  'Tanggal Ambil': {
    en: 'Pickup Date',
    es: 'Fecha de Recogida',
    fr: 'Date de Retrait',
  },
  'Tanggal Kembali': {
    en: 'Return Date',
    es: 'Fecha de Devolución',
    fr: 'Date de Retour',
  },
  'Metode Pengambilan': {
    en: 'Pickup Method',
    es: 'Método de Entrega',
    fr: 'Mode de Remise',
  },
  'Ambil di Garasi Dexx Digital': {
    en: 'Pickup at Dexx Digital Garage',
    es: 'Recoger en el Garaje Dexx Digital',
    fr: 'Retrait au Garage Dexx Digital',
  },
  'Antar Unit (Stasiun / Hotel / Area Kota)': {
    en: 'Delivery (Station / Hotel / City Area)',
    es: 'Entrega (Estación / Hotel / Zona Centro)',
    fr: 'Livraison (Gare / Hôtel / Centre-ville)',
  },
  'Catatan / Lokasi Pengantaran': {
    en: 'Notes / Delivery Location',
    es: 'Notas / Lugar de Entrega',
    fr: 'Notes / Lieu de Livraison',
  },
  'Tuliskan alamat hotel, stasiun, atau permintaan helm tambahan...': {
    en: 'Enter hotel address, station name, or extra helmet requests...',
    es: 'Escribe dirección del hotel, estación o solicitud de cascos adicionales...',
    fr: 'Indiquez l’adresse de l’hôtel, la gare ou vos besoins en casques supplémentaires...',
  },
  'Pesan Sekarang via WhatsApp': {
    en: 'Book Now via WhatsApp',
    es: 'Reservar por WhatsApp',
    fr: 'Réserver sur WhatsApp',
  },
  'Saya ingin mengajukan pemesanan sewa motor dengan detail berikut:': {
    en: 'I would like to request a motorbike rental booking with the following details:',
    es: 'Quisiera solicitar una reserva de alquiler de moto con los siguientes detalles:',
    fr: 'Je souhaite réserver une location de moto avec les détails suivants :',
  },
  'Mohon konfirmasi ketersediaan unit untuk jadwal tersebut. Terima kasih.': {
    en: 'Please confirm unit availability for these dates. Thank you.',
    es: 'Por favor confirma la disponibilidad para esas fechas. Gracias.',
    fr: 'Merci de confirmer la disponibilité pour ces dates.',
  },
};

/**
 * Translates a UI dictionary key with optional `{var}` interpolation.
 * @param {string} lang
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 * @returns {string}
 */
export function t(lang, key, vars = {}) {
  const code = normalizeLanguage(lang);
  const dict = UI_STRINGS[code] || UI_STRINGS[DEFAULT_LANGUAGE];
  let template = dict[key] ?? UI_STRINGS[DEFAULT_LANGUAGE][key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    template = template.replaceAll(`{${k}}`, String(v));
  }
  return template;
}

/**
 * Translates a product category label while keeping internal category value unchanged.
 * @param {string} lang
 * @param {string} category
 * @returns {string}
 */
export function translateCategory(lang, category) {
  const code = normalizeLanguage(lang);
  const entry = CATEGORY_MAP[category];
  if (!entry) return String(category ?? '');
  return entry[code] || entry.id;
}

/**
 * Translates a product status label ('Tersedia' | 'Habis').
 * @param {string} lang
 * @param {string} status
 * @returns {string}
 */
export function translateStatus(lang, status) {
  const code = normalizeLanguage(lang);
  const entry = STATUS_MAP[status];
  if (!entry) return String(status ?? '');
  return entry[code] || entry.id;
}

/**
 * Translates known default Indonesian Firestore copy into the selected language.
 * Leaves any custom Admin-edited text untouched.
 * @param {string} lang
 * @param {string} text
 * @returns {string}
 */
export function translateDefaultText(lang, text) {
  const raw = String(text ?? '');
  const trimmed = raw.trim();
  const code = normalizeLanguage(lang);
  if (code === 'id' || !trimmed) return raw;
  const entry = DEFAULT_TEXT_TRANSLATIONS[trimmed];
  return entry?.[code] || raw;
}
