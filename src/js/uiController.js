/**
 * UIController
 * Bertanggung jawab me-render seluruh antarmuka Client View secara real-time
 * (Header, Hero/Beranda, Katalog Alat, Syarat & Ketentuan, Kontak, Media Sosial Opsional,
 * Footer, dan Tema Terang/Gelap) berdasarkan state dari DataManager.
 */

import {
  CATEGORIES,
  DEFAULT_EXTRAS_CONFIG,
  calculateCartTotals,
  escapeHtml,
  filterProducts,
  formatPhoneDisplay,
  formatRupiah,
  getActiveSocialLinks,
  hasAboutContent,
  normalizeExtras,
  normalizeGoogleMapsUrl,
} from './logic.js';
import { DEFAULT_ASSETS, getCategoryFallbackAsset } from './assets.js';
import {
  getStoredLanguage,
  normalizeLanguage,
  setStoredLanguage,
  t,
  translateCategory,
  translateDefaultText,
  translateStatus,
} from './i18n.js';

const FAVICON_CACHE_KEY = 'dexx_digital_favicon_v1';
const ACTIVE_LANG_CLASSES = ['bg-emerald-900', 'text-white', 'shadow-xs', 'dark:bg-emerald-700'];
const INACTIVE_LANG_CLASSES = [
  'text-slate-600',
  'hover:text-zinc-900',
  'dark:text-zinc-400',
  'dark:hover:text-zinc-100',
];

const SOCIAL_ICON_SVGS = {
  instagram: `<svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
  tiktok: `<svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>`,
  facebook: `<svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
  youtube: `<svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3v6Z"/></svg>`,
  whatsapp: `<svg aria-hidden="true" class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`,
};

const STAR_SVG = (filled) =>
  `<svg aria-hidden="true" class="h-4 w-4 ${filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-zinc-700'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>`;

export class UIController {
  /**
   * @param {import('./dataManager.js').DataManager} dataManager
   */
  constructor(dataManager) {
    this.dataManager = dataManager;
    this.activeCategory = 'Semua';
    this.searchQuery = '';
    this.currentLang = getStoredLanguage();
    this.onLanguageChange = null;
    this.lastSettingsKey = '';
    this.lastTermsKey = '';
    this.lastProductsKey = '';
    this.lastTestimonialsKey = '';
    this.lastGalleryKey = '';
    this.tabsInitialized = false;

    this.lastFaviconUrl = null;

    this.elements = {
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      brandLogoImg: document.getElementById('brand-logo-img'),
      brandNameText: document.getElementById('brand-name-text'),
      cartBadgeCount: document.getElementById('cart-badge-count'),

      heroBgImg: document.getElementById('hero-bg-img'),
      heroEyebrow: document.getElementById('hero-eyebrow'),
      heroHeadline: document.getElementById('hero-headline'),
      heroTagline: document.getElementById('hero-tagline'),
      heroCtaRow: document.getElementById('hero-cta-row'),
      heroPrimaryCtaLink: document.getElementById('hero-primary-cta-link'),
      heroPrimaryCtaText: document.getElementById('hero-primary-cta-text'),
      heroSecondaryCtaLink: document.getElementById('hero-secondary-cta-link'),

      aboutSection: document.getElementById('tentang-kami'),
      aboutCopyCol: document.getElementById('about-copy-col'),
      aboutTitle: document.getElementById('about-title'),
      aboutSubtitle: document.getElementById('about-subtitle'),
      aboutDescription: document.getElementById('about-description'),
      aboutHighlightsCol: document.getElementById('about-highlights-col'),
      aboutHighlightsList: document.getElementById('about-highlights-list'),

      catalogTitle: document.getElementById('catalog-title'),
      catalogSubtitle: document.getElementById('catalog-subtitle'),
      categoryFilterBar: document.getElementById('category-filter-bar'),
      searchInput: document.getElementById('catalog-search-input'),
      productGrid: document.getElementById('product-grid'),
      catalogCountLabel: document.getElementById('catalog-count-label'),
      catalogEmptyState: document.getElementById('catalog-empty-state'),
      resetFilterBtn: document.getElementById('reset-filter-btn'),

      gallerySection: document.getElementById('galeri'),
      galleryTitle: document.getElementById('gallery-title'),
      gallerySubtitle: document.getElementById('gallery-subtitle'),
      galleryGrid: document.getElementById('gallery-grid'),

      testimonialsSection: document.getElementById('testimoni'),
      testimonialsTitle: document.getElementById('testimonials-title'),
      testimonialsSubtitle: document.getElementById('testimonials-subtitle'),
      testimonialsGrid: document.getElementById('testimonials-grid'),

      termsColumn: document.getElementById('terms-column'),
      termsTitle: document.getElementById('terms-title'),
      termsSubtitle: document.getElementById('terms-subtitle'),
      termsList: document.getElementById('terms-list'),

      kontakCol: document.getElementById('kontak'),
      contactTitle: document.getElementById('contact-title'),
      contactSubtitle: document.getElementById('contact-subtitle'),
      contactAddressGroup: document.getElementById('contact-address-group'),
      contactAddress: document.getElementById('contact-address-text'),
      contactHoursGroup: document.getElementById('contact-hours-group'),
      contactHours: document.getElementById('contact-hours-text'),
      contactWaDisplay: document.getElementById('contact-wa-display'),
      contactWaLink: document.getElementById('contact-wa-link'),
      contactWaCtaLabel: document.getElementById('contact-wa-cta-label'),
      contactMapsLink: document.getElementById('contact-maps-link'),
      contactMapsLabel: document.getElementById('contact-maps-label'),
      contactSocialSection: document.getElementById('contact-social-section'),
      contactSocialLinks: document.getElementById('contact-social-links'),

      footerBrandName: document.getElementById('footer-brand-name'),
      footerNoteText: document.getElementById('footer-note-text'),
      footerSocialLinks: document.getElementById('footer-social-links'),

      mobileMenuToggle: document.getElementById('mobile-menu-toggle'),
      mobileNavDrawer: document.getElementById('mobile-nav-drawer'),
      toastContainer: document.getElementById('toast-container'),
    };

    this.applyStaticTranslations();
    this.syncLanguageButtons();
    this.bindEvents();
  }

  getLanguage() {
    return this.currentLang;
  }

  setOnLanguageChange(callback) {
    this.onLanguageChange = typeof callback === 'function' ? callback : null;
  }

  setLanguage(rawLang) {
    const next = setStoredLanguage(normalizeLanguage(rawLang));
    if (next === this.currentLang) {
      this.syncLanguageButtons();
      return;
    }
    this.currentLang = next;
    document.documentElement.lang = next;
    this.syncLanguageButtons();
    this.applyStaticTranslations();

    // Force full dynamic re-render in the newly selected language
    this.lastSettingsKey = '';
    this.lastTermsKey = '';
    this.lastProductsKey = '';
    this.lastTestimonialsKey = '';
    this.lastGalleryKey = '';
    this.tabsInitialized = false;

    const snapshot = this.dataManager.getSnapshot();
    this.renderAll(snapshot);
    this.onLanguageChange?.(next, snapshot);
  }

  syncLanguageButtons() {
    document.querySelectorAll('button[data-lang-btn]').forEach((btn) => {
      const code = btn.getAttribute('data-lang-btn');
      const isActive = code === this.currentLang;
      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) {
        btn.classList.remove(...INACTIVE_LANG_CLASSES);
        btn.classList.add(...ACTIVE_LANG_CLASSES);
      } else {
        btn.classList.remove(...ACTIVE_LANG_CLASSES);
        btn.classList.add(...INACTIVE_LANG_CLASSES);
      }
    });
  }

  applyStaticTranslations() {
    const lang = this.currentLang;
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(lang, key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(lang, key));
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria-label');
      if (key) el.setAttribute('aria-label', t(lang, key));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(lang, key));
    });
  }

  bindEvents() {
    // Delegasi tombol ganti bahasa (Header, Mobile Drawer, Footer)
    document.addEventListener('click', (e) => {
      const langBtn = e.target.closest('button[data-lang-btn]');
      if (!langBtn) return;
      const code = langBtn.getAttribute('data-lang-btn');
      if (code) this.setLanguage(code);
    });

    // Toggle Mode Terang / Gelap
    this.elements.themeToggleBtn?.addEventListener('click', () => {
      const next = this.dataManager.toggleTheme();
      this.showToast(
        next === 'dark' ? t(this.currentLang, 'theme.darkToast') : t(this.currentLang, 'theme.lightToast')
      );
    });

    // Live Search
    this.elements.searchInput?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.renderCatalog(this.dataManager.getSnapshot().products);
    });

    // Reset Filter pada Empty State
    this.elements.resetFilterBtn?.addEventListener('click', () => {
      this.activeCategory = 'Semua';
      this.searchQuery = '';
      if (this.elements.searchInput) this.elements.searchInput.value = '';
      this.renderCategoryTabs();
      this.renderCatalog(this.dataManager.getSnapshot().products);
    });

    // Mobile Menu Drawer Toggle
    this.elements.mobileMenuToggle?.addEventListener('click', () => {
      const drawer = this.elements.mobileNavDrawer;
      if (!drawer) return;
      const isHidden = drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', !isHidden);
      this.elements.mobileMenuToggle.setAttribute('aria-expanded', String(isHidden));
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        this.elements.mobileNavDrawer?.classList.add('hidden');
        this.elements.mobileMenuToggle?.setAttribute('aria-expanded', 'false');
      });
    });

    // Delegasi tombol "+ Tambah ke Keranjang" pada grid produk
    this.elements.productGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-add-to-cart]');
      if (!btn || btn.disabled) return;
      const productId = btn.getAttribute('data-add-to-cart');
      if (!productId) return;

      const added = this.dataManager.addToCart(productId);
      if (added) {
        const product = this.dataManager.getSnapshot().products.find((p) => p.id === productId);
        const name = product ? product.name : t(this.currentLang, 'catalog.defaultUnit');
        this.showToast(t(this.currentLang, 'catalog.addedToast', { name }));
      }
    });
  }

  renderAll(snapshot) {
    this.applyTheme(snapshot.theme);

    const extras = normalizeExtras(snapshot.settings?.extras, DEFAULT_EXTRAS_CONFIG);
    const settingsKey = JSON.stringify(snapshot.settings);
    const settingsChanged = settingsKey !== this.lastSettingsKey;
    if (settingsChanged) {
      this.lastSettingsKey = settingsKey;
      this.renderBrandingAndContent(snapshot.settings, extras);
      this.renderAbout(extras);
    }

    const termsKey = JSON.stringify(snapshot.terms);
    if (termsKey !== this.lastTermsKey || settingsChanged) {
      this.lastTermsKey = termsKey;
      this.renderTerms(snapshot.terms);
    }

    const galleryKey = JSON.stringify({
      items: snapshot.gallery || [],
      title: extras.galleryTitle,
      subtitle: extras.gallerySubtitle,
    });
    if (galleryKey !== this.lastGalleryKey) {
      this.lastGalleryKey = galleryKey;
      this.renderGallery(snapshot.gallery || [], extras);
    }

    const testimonialsKey = JSON.stringify({
      items: snapshot.testimonials || [],
      title: extras.testimonialsTitle,
      subtitle: extras.testimonialsSubtitle,
    });
    if (testimonialsKey !== this.lastTestimonialsKey) {
      this.lastTestimonialsKey = testimonialsKey;
      this.renderTestimonials(snapshot.testimonials || [], extras);
    }

    this.toggleOptionalNavLinks('tentang-kami', hasAboutContent(extras));
    this.toggleOptionalNavLinks('galeri', Array.isArray(snapshot.gallery) && snapshot.gallery.length > 0);
    this.toggleOptionalNavLinks(
      'testimoni',
      Array.isArray(snapshot.testimonials) && snapshot.testimonials.length > 0
    );
    this.toggleOptionalNavLinks('syarat-ketentuan', Array.isArray(snapshot.terms) && snapshot.terms.length > 0);

    this.renderCartBadge(snapshot.cart);

    if (!this.tabsInitialized) {
      this.tabsInitialized = true;
      this.renderCategoryTabs();
    }

    const productsKey = JSON.stringify(snapshot.products);
    if (productsKey !== this.lastProductsKey) {
      this.lastProductsKey = productsKey;
      this.renderCatalog(snapshot.products);
    }
  }

  toggleOptionalNavLinks(targetId, visible) {
    document.querySelectorAll(`[data-nav-target="${targetId}"]`).forEach((el) => {
      el.classList.toggle('hidden', !visible);
    });
  }

  setOptionalText(el, value) {
    if (!el) return false;
    const text = String(value ?? '').trim();
    el.textContent = text;
    el.classList.toggle('hidden', !text);
    return Boolean(text);
  }

  applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    if (this.elements.themeToggleBtn) {
      this.elements.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
      this.elements.themeToggleBtn.setAttribute(
        'aria-label',
        isDark ? t(this.currentLang, 'theme.toLightAria') : t(this.currentLang, 'theme.toDarkAria')
      );
    }
  }

  updateFavicon(logoUrl) {
    const raw = String(logoUrl || '').trim();
    const isSafeCustom =
      raw &&
      (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(raw) ||
        /^https?:\/\//i.test(raw) ||
        raw.startsWith('./') ||
        raw.startsWith('/'));

    const nextHref = isSafeCustom ? raw : '';
    if (this.lastFaviconUrl === nextHref) return;
    this.lastFaviconUrl = nextHref;

    document.head
      .querySelectorAll('link[data-dynamic-favicon], link[rel~="icon"], link[rel="apple-touch-icon"]')
      .forEach((node) => node.remove());

    try {
      if (nextHref) {
        window.localStorage.setItem(FAVICON_CACHE_KEY, nextHref);
      } else {
        window.localStorage.removeItem(FAVICON_CACHE_KEY);
      }
    } catch {
      // Abaikan bila localStorage penuh atau tidak tersedia
    }

    if (!nextHref) return;

    const mimeMatch = nextHref.match(/^data:(image\/[a-z0-9.+-]+);/i);
    const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : '';

    ['icon', 'shortcut icon', 'apple-touch-icon'].forEach((rel) => {
      const link = document.createElement('link');
      link.rel = rel;
      link.setAttribute('data-dynamic-favicon', '1');
      if (rel !== 'apple-touch-icon' && mimeType) {
        link.type = mimeType;
      }
      link.href = nextHref;
      document.head.appendChild(link);
    });
  }

  renderBrandingAndContent(settings, extras = DEFAULT_EXTRAS_CONFIG) {
    const lang = this.currentLang;
    document.title = `${settings.brandName} — ${t(lang, 'meta.titleSuffix')}`;

    if (this.elements.brandNameText) {
      this.elements.brandNameText.textContent = settings.brandName;
    }
    if (this.elements.footerBrandName) {
      this.elements.footerBrandName.textContent = settings.brandName;
    }
    this.setOptionalText(this.elements.footerNoteText, translateDefaultText(lang, settings.footerNote));

    if (this.elements.brandLogoImg) {
      if (settings.logoDataUrl) {
        this.elements.brandLogoImg.onerror = () => {
          this.elements.brandLogoImg?.classList.add('hidden');
          this.updateFavicon('');
        };
        this.elements.brandLogoImg.src = settings.logoDataUrl;
        this.elements.brandLogoImg.alt = `Logo ${settings.brandName}`;
        this.elements.brandLogoImg.classList.remove('hidden');
      } else {
        this.elements.brandLogoImg.removeAttribute('src');
        this.elements.brandLogoImg.classList.add('hidden');
      }
    }
    this.updateFavicon(settings.logoDataUrl);

    // Beranda / Hero (semua field teks & foto opsional)
    if (this.elements.heroBgImg) {
      if (settings.heroImage) {
        delete this.elements.heroBgImg.dataset.retriedFallback;
        this.elements.heroBgImg.onerror = () => {
          const imgEl = this.elements.heroBgImg;
          if (!imgEl) return;
          if (!imgEl.dataset.retriedFallback && imgEl.src !== DEFAULT_ASSETS.heroBanner) {
            imgEl.dataset.retriedFallback = '1';
            imgEl.src = DEFAULT_ASSETS.heroBanner;
          } else {
            imgEl.classList.add('hidden');
          }
        };
        this.elements.heroBgImg.src = settings.heroImage;
        this.elements.heroBgImg.classList.remove('hidden');
      } else {
        this.elements.heroBgImg.removeAttribute('src');
        this.elements.heroBgImg.classList.add('hidden');
      }
    }

    this.setOptionalText(this.elements.heroEyebrow, translateDefaultText(lang, settings.heroEyebrow));
    this.setOptionalText(this.elements.heroHeadline, translateDefaultText(lang, settings.heroHeadline));
    this.setOptionalText(this.elements.heroTagline, translateDefaultText(lang, settings.heroTagline));

    const primaryText = translateDefaultText(lang, String(settings.heroPrimaryCta ?? '').trim());
    if (this.elements.heroPrimaryCtaLink) {
      this.elements.heroPrimaryCtaLink.classList.toggle('hidden', !primaryText);
      if (this.elements.heroPrimaryCtaText) {
        this.elements.heroPrimaryCtaText.textContent = primaryText;
      }
    }

    const secondaryText = translateDefaultText(lang, String(settings.heroSecondaryCta ?? '').trim());
    if (this.elements.heroSecondaryCtaLink) {
      this.elements.heroSecondaryCtaLink.textContent = secondaryText;
      this.elements.heroSecondaryCtaLink.classList.toggle('hidden', !secondaryText);
    }

    if (this.elements.heroCtaRow) {
      this.elements.heroCtaRow.classList.toggle('hidden', !primaryText && !secondaryText);
    }

    // Seksi Katalog
    this.setOptionalText(this.elements.catalogTitle, translateDefaultText(lang, settings.catalogTitle));
    this.setOptionalText(this.elements.catalogSubtitle, translateDefaultText(lang, settings.catalogSubtitle));

    // Seksi Syarat & Ketentuan Header
    this.setOptionalText(this.elements.termsTitle, translateDefaultText(lang, settings.termsTitle));
    this.setOptionalText(this.elements.termsSubtitle, translateDefaultText(lang, settings.termsSubtitle));

    // Seksi Kontak, Garasi & Google Maps
    this.setOptionalText(this.elements.contactTitle, translateDefaultText(lang, settings.contactTitle));
    this.setOptionalText(this.elements.contactSubtitle, translateDefaultText(lang, settings.contactSubtitle));

    const addressText = String(settings.contactAddress ?? '').trim();
    if (this.elements.contactAddressGroup) {
      this.elements.contactAddressGroup.classList.toggle('hidden', !addressText);
      if (this.elements.contactAddress) {
        this.elements.contactAddress.textContent = addressText;
      }
    }

    const hoursText = translateDefaultText(lang, String(settings.contactHours ?? '').trim());
    if (this.elements.contactHoursGroup) {
      this.elements.contactHoursGroup.classList.toggle('hidden', !hoursText);
      if (this.elements.contactHours) {
        this.elements.contactHours.textContent = hoursText;
      }
    }

    if (this.elements.contactWaDisplay) {
      this.elements.contactWaDisplay.textContent = formatPhoneDisplay(settings.adminWhatsApp);
    }

    const waCtaText = translateDefaultText(lang, String(settings.contactCtaLabel ?? '').trim());
    if (this.elements.contactWaLink) {
      this.elements.contactWaLink.classList.toggle('hidden', !waCtaText);
      if (this.elements.contactWaCtaLabel) {
        this.elements.contactWaCtaLabel.textContent = waCtaText;
      }
      const greeting = encodeURIComponent(t(lang, 'contact.waGreeting', { brand: settings.brandName }));
      this.elements.contactWaLink.href = `https://wa.me/${settings.adminWhatsApp}?text=${greeting}`;
    }

    // Tombol Kunjungi Google Maps (Opsional)
    const mapsUrl = normalizeGoogleMapsUrl(extras?.googleMapsUrl);
    if (this.elements.contactMapsLink) {
      if (mapsUrl) {
        this.elements.contactMapsLink.href = mapsUrl;
        this.elements.contactMapsLink.classList.remove('hidden');
        if (this.elements.contactMapsLabel) {
          const rawMapsLabel = String(extras?.googleMapsLabel || '').trim();
          this.elements.contactMapsLabel.textContent = rawMapsLabel
            ? translateDefaultText(lang, rawMapsLabel)
            : t(lang, 'contact.mapsFallback');
        }
      } else {
        this.elements.contactMapsLink.href = '#';
        this.elements.contactMapsLink.classList.add('hidden');
      }
    }

    // Media Sosial Opsional
    this.renderSocialLinks(settings.socialLinks);
  }

  renderAbout(extras) {
    const section = this.elements.aboutSection;
    if (!section) return;
    const lang = this.currentLang;

    if (!hasAboutContent(extras)) {
      section.classList.add('hidden');
      return;
    }
    section.classList.remove('hidden');

    const hasTitle = this.setOptionalText(this.elements.aboutTitle, translateDefaultText(lang, extras.aboutTitle));
    const hasSubtitle = this.setOptionalText(
      this.elements.aboutSubtitle,
      translateDefaultText(lang, extras.aboutSubtitle)
    );
    const hasDesc = this.setOptionalText(
      this.elements.aboutDescription,
      translateDefaultText(lang, extras.aboutDescription)
    );
    const hasCopy = hasTitle || hasSubtitle || hasDesc;

    const highlights = Array.isArray(extras.aboutHighlights) ? extras.aboutHighlights : [];
    const hasHighlights = highlights.length > 0;

    if (this.elements.aboutCopyCol) {
      this.elements.aboutCopyCol.classList.toggle('hidden', !hasCopy);
      this.elements.aboutCopyCol.classList.toggle('lg:col-span-7', hasCopy && hasHighlights);
      this.elements.aboutCopyCol.classList.toggle('lg:col-span-12', hasCopy && !hasHighlights);
    }

    if (this.elements.aboutHighlightsCol && this.elements.aboutHighlightsList) {
      this.elements.aboutHighlightsCol.classList.toggle('hidden', !hasHighlights);
      this.elements.aboutHighlightsCol.classList.toggle('lg:col-span-5', hasCopy && hasHighlights);
      this.elements.aboutHighlightsCol.classList.toggle('lg:col-span-12', !hasCopy && hasHighlights);

      if (!hasCopy && hasHighlights) {
        this.elements.aboutHighlightsList.className = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4';
      } else {
        this.elements.aboutHighlightsList.className = 'grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1';
      }

      this.elements.aboutHighlightsList.innerHTML = highlights
        .map(
          (item) => `
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-zinc-800 dark:bg-zinc-900">
              ${
                item.value
                  ? `<p class="font-display text-lg font-bold text-emerald-900 dark:text-emerald-400">${escapeHtml(translateDefaultText(lang, item.value))}</p>`
                  : ''
              }
              ${
                item.label
                  ? `<p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">${escapeHtml(translateDefaultText(lang, item.label))}</p>`
                  : ''
              }
            </div>
          `
        )
        .join('');
    }
  }

  renderGallery(gallery, extras) {
    const section = this.elements.gallerySection;
    const grid = this.elements.galleryGrid;
    if (!section || !grid) return;

    const list = Array.isArray(gallery) ? gallery : [];
    if (list.length === 0) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }

    const lang = this.currentLang;
    section.classList.remove('hidden');
    this.setOptionalText(this.elements.galleryTitle, translateDefaultText(lang, extras?.galleryTitle));
    this.setOptionalText(this.elements.gallerySubtitle, translateDefaultText(lang, extras?.gallerySubtitle));

    grid.innerHTML = list
      .map((item) => {
        const hasPhoto = Boolean(item.image);
        const hasMeta = Boolean(item.clientName || item.rentedUnit || item.caption);
        const altText = item.clientName
          ? t(lang, 'gallery.momentAlt', { name: item.clientName })
          : item.rentedUnit || t(lang, 'gallery.altFallback');

        return `
          <article class="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            ${
              hasPhoto
                ? `
                  <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src="${escapeHtml(item.image)}"
                      alt="${escapeHtml(altText)}"
                      referrerpolicy="no-referrer"
                      loading="lazy"
                      onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden'); this.nextElementSibling.classList.add('flex');"
                      class="h-full w-full object-cover object-center transition-transform duration-300 hover:scale-[1.02]"
                    />
                    <div class="hidden h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 px-4 text-center dark:from-zinc-800 dark:to-zinc-900">
                      <svg aria-hidden="true" class="h-8 w-8 text-slate-400 dark:text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                      </svg>
                      <span class="mt-2 text-xs font-medium text-slate-500 dark:text-zinc-400">${escapeHtml(item.clientName || item.rentedUnit || t(lang, 'gallery.docFallback'))}</span>
                    </div>
                  </div>
                `
                : ''
            }
            ${
              hasMeta
                ? `
                  <div class="flex flex-1 flex-col p-5">
                    ${
                      item.caption
                        ? `<p class="text-sm leading-relaxed text-slate-700 dark:text-zinc-300">&ldquo;${escapeHtml(item.caption)}&rdquo;</p>`
                        : ''
                    }
                    ${
                      item.clientName || item.rentedUnit
                        ? `
                          <div class="${item.caption ? 'mt-auto pt-4 border-t border-slate-100 dark:border-zinc-800' : ''}">
                            ${
                              item.clientName
                                ? `<p class="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(item.clientName)}</p>`
                                : ''
                            }
                            ${
                              item.rentedUnit
                                ? `<p class="mt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-400">${escapeHtml(item.rentedUnit)}</p>`
                                : ''
                            }
                          </div>
                        `
                        : ''
                    }
                  </div>
                `
                : ''
            }
          </article>
        `;
      })
      .join('');
  }

  renderTestimonials(testimonials, extras) {
    const section = this.elements.testimonialsSection;
    const grid = this.elements.testimonialsGrid;
    if (!section || !grid) return;
    const lang = this.currentLang;

    const list = Array.isArray(testimonials) ? testimonials : [];
    if (list.length === 0) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    this.setOptionalText(
      this.elements.testimonialsTitle,
      translateDefaultText(lang, extras?.testimonialsTitle)
    );
    this.setOptionalText(
      this.elements.testimonialsSubtitle,
      translateDefaultText(lang, extras?.testimonialsSubtitle)
    );

    grid.innerHTML = list
      .map((item) => {
        const rating = Math.max(1, Math.min(5, Math.round(Number(item.rating) || 5)));
        const stars = Array.from({ length: 5 }, (_, idx) => STAR_SVG(idx < rating)).join('');

        return `
          <article class="flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div class="flex items-center gap-1" aria-label="${escapeHtml(t(lang, 'testimonials.ratingAria', { rating }))}">
              ${stars}
            </div>
            <blockquote class="mt-4 flex-1 text-sm leading-relaxed text-slate-700 dark:text-zinc-300">
              &ldquo;${escapeHtml(item.comment)}&rdquo;
            </blockquote>
            <div class="mt-5 border-t border-slate-100 pt-4 dark:border-zinc-800">
              <p class="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                ${escapeHtml(item.authorName)}
              </p>
              ${
                item.rentedUnit
                  ? `<p class="mt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-400">${escapeHtml(item.rentedUnit)}</p>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  renderSocialLinks(socialLinks) {
    const active = getActiveSocialLinks(socialLinks);

    // Bagian Kontak
    if (this.elements.contactSocialSection && this.elements.contactSocialLinks) {
      if (active.length === 0) {
        this.elements.contactSocialSection.classList.add('hidden');
        this.elements.contactSocialLinks.innerHTML = '';
      } else {
        this.elements.contactSocialSection.classList.remove('hidden');
        this.elements.contactSocialLinks.innerHTML = active
          .map(
            (item) => `
              <a
                href="${escapeHtml(item.url)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="${escapeHtml(item.label)}"
                class="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-700 hover:text-emerald-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
              >
                ${SOCIAL_ICON_SVGS[item.key] || ''}
                <span>${escapeHtml(item.label)}</span>
              </a>
            `
          )
          .join('');
      }
    }

    // Bagian Footer
    if (this.elements.footerSocialLinks) {
      if (active.length === 0) {
        this.elements.footerSocialLinks.classList.add('hidden');
        this.elements.footerSocialLinks.classList.remove('flex');
        this.elements.footerSocialLinks.innerHTML = '';
      } else {
        this.elements.footerSocialLinks.classList.remove('hidden');
        this.elements.footerSocialLinks.classList.add('flex');
        this.elements.footerSocialLinks.innerHTML = active
          .map(
            (item) => `
              <a
                href="${escapeHtml(item.url)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="${escapeHtml(item.label)}"
                title="${escapeHtml(item.label)}"
                class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                ${SOCIAL_ICON_SVGS[item.key] || ''}
              </a>
            `
          )
          .join('');
      }
    }
  }

  renderTerms(terms) {
    const list = this.elements.termsList;
    const col = this.elements.termsColumn;
    const kontakCol = this.elements.kontakCol;
    if (!list) return;

    const hasTerms = Array.isArray(terms) && terms.length > 0;
    if (col) {
      col.classList.toggle('hidden', !hasTerms);
    }
    if (kontakCol) {
      kontakCol.classList.toggle('lg:col-span-5', hasTerms);
      kontakCol.classList.toggle('lg:col-span-12', !hasTerms);
      kontakCol.classList.toggle('mx-auto', !hasTerms);
      kontakCol.classList.toggle('w-full', !hasTerms);
      kontakCol.classList.toggle('max-w-xl', !hasTerms);
    }

    if (!hasTerms) {
      list.innerHTML = '';
      return;
    }

    const lang = this.currentLang;
    list.innerHTML = terms
      .map(
        (term) => `
          <div class="py-5 sm:grid sm:grid-cols-3 sm:gap-4">
            <dt class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(translateDefaultText(lang, term.title))}</dt>
            <dd class="mt-1 text-sm leading-relaxed text-slate-600 dark:text-zinc-400 sm:col-span-2 sm:mt-0">
              ${escapeHtml(translateDefaultText(lang, term.description))}
            </dd>
          </div>
        `
      )
      .join('');
  }

  renderCartBadge(cart) {
    const totals = calculateCartTotals(cart.items, cart.rentalDays);
    if (this.elements.cartBadgeCount) {
      this.elements.cartBadgeCount.textContent = String(totals.totalItems);
    }
  }

  renderCategoryTabs() {
    const bar = this.elements.categoryFilterBar;
    if (!bar) return;
    const lang = this.currentLang;

    bar.innerHTML = CATEGORIES.map((cat) => {
      const isActive = this.activeCategory === cat;
      const classes = isActive
        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
        : 'text-slate-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100';
      return `
        <button
          type="button"
          data-category="${escapeHtml(cat)}"
          aria-pressed="${isActive}"
          class="whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${classes}"
        >
          ${escapeHtml(translateCategory(lang, cat))}
        </button>
      `;
    }).join('');

    bar.querySelectorAll('button[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.getAttribute('data-category') || 'Semua';
        this.renderCategoryTabs();
        this.renderCatalog(this.dataManager.getSnapshot().products);
      });
    });
  }

  renderCatalog(products) {
    const grid = this.elements.productGrid;
    const emptyState = this.elements.catalogEmptyState;
    const countLabel = this.elements.catalogCountLabel;
    if (!grid) return;
    const lang = this.currentLang;

    const filtered = filterProducts(products, this.activeCategory, this.searchQuery);

    if (countLabel) {
      countLabel.textContent = t(lang, 'catalog.countLabel', { count: filtered.length });
    }

    if (filtered.length === 0) {
      grid.innerHTML = '';
      emptyState?.classList.remove('hidden');
      return;
    }

    emptyState?.classList.add('hidden');

    grid.innerHTML = filtered
      .map((product) => {
        const isAvailable = product.status === 'Tersedia';
        const statusColor = isAvailable
          ? 'text-emerald-800 dark:text-emerald-400'
          : 'text-slate-500 dark:text-zinc-500';
        const buttonClasses = isAvailable
          ? 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 focus-visible:ring-emerald-700'
          : 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500';

        const fallbackImg = getCategoryFallbackAsset(product.category);
        const imgSrc = product.image || fallbackImg;

        return `
          <article class="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
            <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
              <img
                src="${escapeHtml(imgSrc)}"
                data-fallback="${escapeHtml(fallbackImg)}"
                alt="${escapeHtml(product.name)}"
                referrerpolicy="no-referrer"
                loading="lazy"
                onerror="if (!this.dataset.retriedFallback && this.dataset.fallback && this.src !== this.dataset.fallback) { this.dataset.retriedFallback = '1'; this.src = this.dataset.fallback; } else { this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden'); this.nextElementSibling.classList.add('flex'); }"
                class="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div class="hidden h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 px-4 text-center dark:from-zinc-800 dark:to-zinc-900">
                <svg aria-hidden="true" class="h-8 w-8 text-slate-400 dark:text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="5.5" cy="17.5" r="3.5" />
                  <circle cx="18.5" cy="17.5" r="3.5" />
                  <path d="M15 6h2l3 7.5M5.5 17.5L9 10h4l2 4" />
                </svg>
                <span class="mt-2 text-xs font-medium text-slate-500 dark:text-zinc-400">${escapeHtml(product.name)}</span>
              </div>
            </div>

            <div class="flex flex-1 flex-col p-5">
              <div class="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <span>${escapeHtml(translateCategory(lang, product.category))}</span>
                <span aria-hidden="true">&middot;</span>
                <span class="${statusColor}">${escapeHtml(translateStatus(lang, product.status))}</span>
              </div>

              <h3 class="mt-2 font-display text-base font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
                ${escapeHtml(product.name)}
              </h3>

              <div class="mt-auto pt-5">
                <div class="flex items-baseline justify-between border-t border-slate-100 pt-4 dark:border-zinc-800">
                  <span class="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    ${escapeHtml(formatRupiah(product.pricePerDay))}
                  </span>
                  <span class="text-xs text-slate-500 dark:text-zinc-400">${escapeHtml(t(lang, 'catalog.perDay'))}</span>
                </div>

                <button
                  type="button"
                  data-add-to-cart="${escapeHtml(product.id)}"
                  ${isAvailable ? '' : 'disabled'}
                  aria-label="${escapeHtml(t(lang, 'catalog.addAria', { name: product.name }))}"
                  class="mt-4 inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${buttonClasses}"
                >
                  ${escapeHtml(isAvailable ? t(lang, 'catalog.addToCart') : t(lang, 'catalog.rentedOut'))}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /**
   * Menampilkan notifikasi ringkas non-blocking (menggantikan window.alert).
   * @param {string} message
   * @param {'success'|'error'} variant
   */
  showToast(message, variant = 'success') {
    const container = this.elements.toastContainer;
    if (!container) return;

    const toast = document.createElement('div');
    const style =
      variant === 'error'
        ? 'border-red-300 bg-red-900 text-white'
        : 'border-emerald-800 bg-zinc-900 text-white dark:border-zinc-700 dark:bg-zinc-800';

    toast.className = `pointer-events-auto rounded-lg border px-4 py-3 text-xs font-medium shadow-lg transition-opacity duration-200 ${style}`;
    toast.textContent = message;
    container.appendChild(toast);

    const durationMs = variant === 'error' ? 5500 : 2800;
    window.setTimeout(() => {
      toast.classList.add('opacity-0');
      window.setTimeout(() => toast.remove(), 220);
    }, durationMs);
  }
}
