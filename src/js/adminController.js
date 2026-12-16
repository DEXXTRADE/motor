/**
 * AdminController
 * Mengelola akses Dashboard Admin tersembunyi (Ctrl + Shift + A atau 5x klik copyright footer),
 * autentikasi Sandi/PIN & Firebase Google Sign-In terverifikasi, serta 6 tab CMS lengkap berbasis Firestore:
 * 1. Beranda & Branding (Logo, Hero Image, Teks Beranda, Mode Default Terang/Gelap, Footer)
 * 2. Katalog Alat (Judul Seksi Katalog + CRUD Produk & Upload Foto)
 * 3. Syarat & Ketentuan (Judul Seksi + CRUD Poin Ketentuan)
 * 4. Kontak & Medsos (Info Basecamp, Nomor WA Order, serta 5 Medsos Opsional: IG, TikTok, FB, YT, WA)
 * 5. Keranjang & Pemesanan (Judul Modal, Metode Pengambilan, Label Formulir, Catatan Opsional, Template WA)
 * 6. Reset & Export Data (Backup/Restore JSON, Reset Pengaturan Awal, & Ubah Sandi/PIN Admin)
 */

import {
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_EXTRAS_CONFIG,
  buildGoogleMapsSearchUrl,
  escapeHtml,
  formatRupiah,
  normalizeAboutHighlights,
  normalizeCheckoutConfig,
  normalizeExtras,
  normalizeGoogleMapsUrl,
  normalizePickupMethods,
} from './logic.js';

export class AdminController {
  /**
   * @param {import('./dataManager.js').DataManager} dataManager
   * @param {import('./uiController.js').UIController} uiController
   */
  constructor(dataManager, uiController) {
    this.dataManager = dataManager;
    this.uiController = uiController;
    this.activeTab = 'branding';
    this.isBusy = false;

    this.copyrightClickCount = 0;
    this.copyrightResetTimer = null;

    this.pendingLogoDataUrl = null;
    this.pendingHeroDataUrl = null;
    this.pendingProductImage = '';
    this.pendingGalleryImage = '';
    this.pendingDeleteId = null;
    this.pendingDeleteTermId = null;
    this.pendingDeleteTestimonialId = null;
    this.pendingDeleteGalleryId = null;
    this.editingPickupMethods = [...DEFAULT_CHECKOUT_CONFIG.pickupMethods];

    this.elements = {
      copyrightTrigger: document.getElementById('footer-copyright-trigger'),
      authModal: document.getElementById('admin-auth-modal'),
      pinForm: document.getElementById('admin-pin-form'),
      pinInput: document.getElementById('admin-pin-input'),
      togglePinBtn: document.getElementById('toggle-admin-pin-btn'),
      pinSubmitBtn: document.getElementById('admin-pin-submit-btn'),
      googleSignInBtn: document.getElementById('admin-google-signin-btn'),
      authSignOutBtn: document.getElementById('admin-auth-signout-btn'),
      authError: document.getElementById('admin-auth-error'),
      closeAuthBtn: document.getElementById('close-auth-btn'),

      dashboardModal: document.getElementById('admin-dashboard-modal'),
      adminUserEmail: document.getElementById('admin-user-email'),
      adminLogoutBtn: document.getElementById('admin-logout-btn'),
      closeDashboardBtn: document.getElementById('close-admin-dashboard-btn'),
      tabButtons: document.querySelectorAll('.admin-tab-btn'),
      panelBranding: document.getElementById('admin-panel-branding'),
      panelProducts: document.getElementById('admin-panel-products'),
      panelTerms: document.getElementById('admin-panel-terms'),
      panelContact: document.getElementById('admin-panel-contact'),
      panelCommunity: document.getElementById('admin-panel-community'),
      panelCheckout: document.getElementById('admin-panel-checkout'),
      panelData: document.getElementById('admin-panel-data'),

      // Tab 1: Beranda & Branding
      brandingForm: document.getElementById('admin-branding-form'),
      logoFileInput: document.getElementById('admin-logo-file'),
      logoPreview: document.getElementById('admin-logo-preview'),
      logoPlaceholder: document.getElementById('admin-logo-placeholder'),
      removeLogoBtn: document.getElementById('admin-remove-logo-btn'),
      heroFileInput: document.getElementById('admin-hero-file'),
      heroPreview: document.getElementById('admin-hero-preview'),
      heroPlaceholder: document.getElementById('admin-hero-placeholder'),
      removeHeroBtn: document.getElementById('admin-remove-hero-btn'),
      brandNameInput: document.getElementById('admin-brand-name'),
      heroEyebrowInput: document.getElementById('admin-hero-eyebrow'),
      defaultThemeSelect: document.getElementById('admin-default-theme'),
      heroHeadlineInput: document.getElementById('admin-hero-headline'),
      heroTaglineInput: document.getElementById('admin-hero-tagline'),
      heroPrimaryCtaInput: document.getElementById('admin-hero-primary-cta'),
      heroSecondaryCtaInput: document.getElementById('admin-hero-secondary-cta'),
      footerNoteInput: document.getElementById('admin-footer-note'),
      brandingStatus: document.getElementById('admin-branding-status'),

      // Tab 2: Katalog Alat
      catalogHeaderForm: document.getElementById('admin-catalog-header-form'),
      catalogTitleInput: document.getElementById('admin-catalog-title'),
      catalogSubtitleInput: document.getElementById('admin-catalog-subtitle'),
      productForm: document.getElementById('admin-product-form'),
      productFormTitle: document.getElementById('admin-product-form-title'),
      cancelEditBtn: document.getElementById('admin-cancel-edit-btn'),
      productIdInput: document.getElementById('admin-product-id'),
      productNameInput: document.getElementById('admin-product-name'),
      productCategorySelect: document.getElementById('admin-product-category'),
      productStatusSelect: document.getElementById('admin-product-status'),
      productPriceInput: document.getElementById('admin-product-price'),
      productFileInput: document.getElementById('admin-product-file'),
      productPreview: document.getElementById('admin-product-preview'),
      productPreviewPlaceholder: document.getElementById('admin-product-preview-placeholder'),
      removeProductImgBtn: document.getElementById('admin-remove-product-img-btn'),
      productError: document.getElementById('admin-product-error'),
      productCount: document.getElementById('admin-product-count'),
      productsList: document.getElementById('admin-products-list'),

      // Tab 3: Syarat & Ketentuan
      termsHeaderForm: document.getElementById('admin-terms-header-form'),
      termsTitleInput: document.getElementById('admin-terms-title'),
      termsSubtitleInput: document.getElementById('admin-terms-subtitle'),
      termForm: document.getElementById('admin-term-form'),
      termFormTitle: document.getElementById('admin-term-form-title'),
      cancelTermEditBtn: document.getElementById('admin-cancel-term-edit-btn'),
      termIdInput: document.getElementById('admin-term-id'),
      termTitleInput: document.getElementById('admin-term-title'),
      termDescInput: document.getElementById('admin-term-desc'),
      termError: document.getElementById('admin-term-error'),
      termCount: document.getElementById('admin-term-count'),
      termsList: document.getElementById('admin-terms-list'),

      // Tab 4: Kontak, Google Maps & Medsos Opsional
      contactForm: document.getElementById('admin-contact-form'),
      contactTitleInput: document.getElementById('admin-contact-title'),
      contactSubtitleInput: document.getElementById('admin-contact-subtitle'),
      addressInput: document.getElementById('admin-address'),
      hoursInput: document.getElementById('admin-hours'),
      waNumberInput: document.getElementById('admin-wa-number'),
      contactCtaInput: document.getElementById('admin-contact-cta'),
      googleMapsUrlInput: document.getElementById('admin-google-maps-url'),
      googleMapsLabelInput: document.getElementById('admin-google-maps-label'),
      autofillMapsBtn: document.getElementById('admin-autofill-maps-btn'),
      clearMapsBtn: document.getElementById('admin-clear-maps-btn'),
      socialInstagramInput: document.getElementById('admin-social-instagram'),
      socialTiktokInput: document.getElementById('admin-social-tiktok'),
      socialFacebookInput: document.getElementById('admin-social-facebook'),
      socialYoutubeInput: document.getElementById('admin-social-youtube'),
      socialWhatsappInput: document.getElementById('admin-social-whatsapp'),
      contactStatus: document.getElementById('admin-contact-status'),

      // Tab 4B: Tentang Kami, Testimoni & Galeri Penyewa
      aboutForm: document.getElementById('admin-about-form'),
      clearAboutBtn: document.getElementById('admin-clear-about-btn'),
      aboutTitleInput: document.getElementById('admin-about-title'),
      aboutSubtitleInput: document.getElementById('admin-about-subtitle'),
      aboutDescriptionInput: document.getElementById('admin-about-description'),
      highlightValueInputs: [0, 1, 2, 3].map((i) => document.getElementById(`admin-highlight-value-${i}`)),
      highlightLabelInputs: [0, 1, 2, 3].map((i) => document.getElementById(`admin-highlight-label-${i}`)),
      aboutStatus: document.getElementById('admin-about-status'),

      testimonialsHeaderForm: document.getElementById('admin-testimonials-header-form'),
      testimonialsTitleInput: document.getElementById('admin-testimonials-title'),
      testimonialsSubtitleInput: document.getElementById('admin-testimonials-subtitle'),
      testimonialForm: document.getElementById('admin-testimonial-form'),
      testimonialFormTitle: document.getElementById('admin-testimonial-form-title'),
      cancelTestimonialEditBtn: document.getElementById('admin-cancel-testimonial-edit-btn'),
      testimonialIdInput: document.getElementById('admin-testimonial-id'),
      testimonialAuthorInput: document.getElementById('admin-testimonial-author'),
      testimonialUnitInput: document.getElementById('admin-testimonial-unit'),
      testimonialRatingSelect: document.getElementById('admin-testimonial-rating'),
      testimonialCommentInput: document.getElementById('admin-testimonial-comment'),
      testimonialError: document.getElementById('admin-testimonial-error'),
      testimonialCount: document.getElementById('admin-testimonial-count'),
      testimonialsList: document.getElementById('admin-testimonials-list'),

      galleryHeaderForm: document.getElementById('admin-gallery-header-form'),
      galleryTitleInput: document.getElementById('admin-gallery-title'),
      gallerySubtitleInput: document.getElementById('admin-gallery-subtitle'),
      galleryForm: document.getElementById('admin-gallery-form'),
      galleryFormTitle: document.getElementById('admin-gallery-form-title'),
      cancelGalleryEditBtn: document.getElementById('admin-cancel-gallery-edit-btn'),
      galleryIdInput: document.getElementById('admin-gallery-id'),
      galleryFileInput: document.getElementById('admin-gallery-file'),
      galleryPreview: document.getElementById('admin-gallery-preview'),
      galleryPreviewPlaceholder: document.getElementById('admin-gallery-preview-placeholder'),
      removeGalleryImgBtn: document.getElementById('admin-remove-gallery-img-btn'),
      galleryClientInput: document.getElementById('admin-gallery-client'),
      galleryUnitInput: document.getElementById('admin-gallery-unit'),
      galleryCaptionInput: document.getElementById('admin-gallery-caption'),
      galleryError: document.getElementById('admin-gallery-error'),
      galleryCount: document.getElementById('admin-gallery-count'),
      galleryList: document.getElementById('admin-gallery-list'),

      // Tab 5: Keranjang Sewa & Formulir Pemesanan
      checkoutForm: document.getElementById('admin-checkout-form'),
      checkoutModalTitle: document.getElementById('admin-checkout-modal-title'),
      checkoutModalSubtitle: document.getElementById('admin-checkout-modal-subtitle'),
      checkoutFormTitle: document.getElementById('admin-checkout-form-title'),
      checkoutSubmitLabel: document.getElementById('admin-checkout-submit-label'),
      checkoutMaxDays: document.getElementById('admin-checkout-max-days'),
      addPickupMethodBtn: document.getElementById('admin-add-pickup-method-btn'),
      pickupMethodsList: document.getElementById('admin-pickup-methods-list'),
      checkoutNameLabel: document.getElementById('admin-checkout-name-label'),
      checkoutNamePlaceholder: document.getElementById('admin-checkout-name-placeholder'),
      checkoutWaLabel: document.getElementById('admin-checkout-wa-label'),
      checkoutWaPlaceholder: document.getElementById('admin-checkout-wa-placeholder'),
      checkoutPickupDateLabel: document.getElementById('admin-checkout-pickup-date-label'),
      checkoutReturnDateLabel: document.getElementById('admin-checkout-return-date-label'),
      checkoutMethodLabel: document.getElementById('admin-checkout-method-label'),
      checkoutNotesMode: document.getElementById('admin-checkout-notes-mode'),
      checkoutNotesLabel: document.getElementById('admin-checkout-notes-label'),
      checkoutNotesPlaceholder: document.getElementById('admin-checkout-notes-placeholder'),
      checkoutWaIntro: document.getElementById('admin-checkout-wa-intro'),
      checkoutWaClosing: document.getElementById('admin-checkout-wa-closing'),
      checkoutStatus: document.getElementById('admin-checkout-status'),

      // Tab 6: Data, Reset & Sandi Admin
      syncCloudBtn: document.getElementById('admin-sync-cloud-btn'),
      exportJsonBtn: document.getElementById('admin-export-json-btn'),
      importJsonInput: document.getElementById('admin-import-json-input'),
      dataFeedback: document.getElementById('admin-data-feedback'),
      resetTriggerBtn: document.getElementById('admin-reset-trigger-btn'),
      resetConfirmBar: document.getElementById('admin-reset-confirm-bar'),
      resetConfirmBtn: document.getElementById('admin-reset-confirm-btn'),
      resetCancelBtn: document.getElementById('admin-reset-cancel-btn'),
      changePinForm: document.getElementById('admin-change-pin-form'),
      currentPinInput: document.getElementById('admin-current-pin'),
      newPinInput: document.getElementById('admin-new-pin'),
      confirmPinInput: document.getElementById('admin-confirm-pin'),
      pinStatus: document.getElementById('admin-pin-status'),
    };

    this.bindHiddenTriggers();
    this.bindAuthEvents();
    this.bindDashboardEvents();
  }

  // ==================== PEMICU TERSEMBUNYI ====================

  bindHiddenTriggers() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        this.openAdminEntry();
      } else if (
        e.key === 'Escape' &&
        this.elements.authModal &&
        !this.elements.authModal.classList.contains('hidden')
      ) {
        this.closeAuthModal();
      }
    });

    this.elements.copyrightTrigger?.addEventListener('click', () => {
      this.copyrightClickCount += 1;
      window.clearTimeout(this.copyrightResetTimer);
      this.copyrightResetTimer = window.setTimeout(() => {
        this.copyrightClickCount = 0;
      }, 2800);

      if (this.copyrightClickCount >= 5) {
        this.copyrightClickCount = 0;
        window.clearTimeout(this.copyrightResetTimer);
        this.openAdminEntry();
      }
    });
  }

  openAdminEntry() {
    const snapshot = this.dataManager.getSnapshot();
    if (snapshot.auth?.isAdmin) {
      this.openDashboard();
    } else {
      this.openAuthModal();
    }
  }

  // ==================== AUTENTIKASI ADMIN (SANDI/PIN & GOOGLE OPSIONAL) ====================

  bindAuthEvents() {
    this.elements.closeAuthBtn?.addEventListener('click', () => this.closeAuthModal());
    this.elements.authModal?.addEventListener('click', (e) => {
      if (e.target === this.elements.authModal) this.closeAuthModal();
    });

    this.elements.togglePinBtn?.addEventListener('click', () => {
      if (!this.elements.pinInput) return;
      const isPassword = this.elements.pinInput.type === 'password';
      this.elements.pinInput.type = isPassword ? 'text' : 'password';
      this.elements.togglePinBtn.setAttribute('aria-pressed', String(isPassword));
      this.elements.togglePinBtn.setAttribute('aria-label', isPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi');
    });

    this.elements.pinForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.isBusy) return;
      const pin = this.elements.pinInput?.value || '';
      if (pin.trim().length < 4) {
        this.showAuthError('Masukkan sandi atau PIN Admin minimal 4 karakter.');
        return;
      }

      this.isBusy = true;
      if (this.elements.pinSubmitBtn) {
        this.elements.pinSubmitBtn.disabled = true;
        this.elements.pinSubmitBtn.textContent = 'Memverifikasi...';
      }
      this.elements.authError?.classList.add('hidden');

      try {
        await this.dataManager.signInWithPin(pin);
        if (this.elements.pinInput) {
          this.elements.pinInput.value = '';
          this.elements.pinInput.type = 'password';
        }
        this.closeAuthModal();
        this.openDashboard();
        this.uiController.showToast('Berhasil masuk ke Dashboard Admin.');
      } catch (err) {
        this.showAuthError(err?.message || 'Sandi atau PIN Admin tidak sesuai.');
      } finally {
        this.isBusy = false;
        if (this.elements.pinSubmitBtn) {
          this.elements.pinSubmitBtn.disabled = false;
          this.elements.pinSubmitBtn.textContent = 'Masuk ke Dashboard';
        }
      }
    });

    this.elements.googleSignInBtn?.addEventListener('click', async () => {
      if (this.isBusy) return;
      this.isBusy = true;
      if (this.elements.googleSignInBtn) this.elements.googleSignInBtn.disabled = true;
      this.elements.authError?.classList.add('hidden');

      try {
        const result = await this.dataManager.signInWithGoogle();
        if (result.isAdmin) {
          this.closeAuthModal();
          this.openDashboard();
          this.uiController.showToast(`Masuk sebagai Admin (${result.user.email}).`);
        } else {
          this.showAuthError(
            `Akun ${result.user.email || 'ini'} tidak terdaftar sebagai Admin pada database Firestore.`
          );
          this.elements.authSignOutBtn?.classList.remove('hidden');
          this.elements.authSignOutBtn?.classList.add('inline-flex');
        }
      } catch (err) {
        const message =
          err?.code === 'auth/popup-closed-by-user'
            ? 'Jendela login Google ditutup sebelum proses selesai.'
            : err?.code === 'auth/unauthorized-domain'
              ? 'Domain ini belum ditambahkan ke Authorized Domains di Firebase Console Authentication.'
              : err?.message || 'Gagal masuk dengan Google.';
        this.showAuthError(message);
      } finally {
        this.isBusy = false;
        if (this.elements.googleSignInBtn) this.elements.googleSignInBtn.disabled = false;
      }
    });

    this.elements.authSignOutBtn?.addEventListener('click', async () => {
      await this.dataManager.signOutAdmin();
      this.elements.authError?.classList.add('hidden');
      this.elements.authSignOutBtn?.classList.add('hidden');
      this.elements.authSignOutBtn?.classList.remove('inline-flex');
      this.uiController.showToast('Berhasil keluar dari akun Google.');
    });

    this.elements.adminLogoutBtn?.addEventListener('click', async () => {
      await this.dataManager.signOutAdmin();
      this.closeDashboard();
      this.uiController.showToast('Sesi Admin telah berakhir.');
    });
  }

  showAuthError(msg) {
    if (!this.elements.authError) return;
    this.elements.authError.textContent = msg;
    this.elements.authError.classList.remove('hidden');
  }

  openAuthModal() {
    const snapshot = this.dataManager.getSnapshot();
    this.elements.authError?.classList.add('hidden');
    if (this.elements.pinInput) {
      this.elements.pinInput.value = '';
      this.elements.pinInput.type = 'password';
    }
    this.elements.togglePinBtn?.setAttribute('aria-pressed', 'false');
    if (snapshot.auth?.email && !snapshot.auth?.isAdmin) {
      this.showAuthError(
        `Akun ${snapshot.auth.email} tidak memiliki izin Admin Google. Gunakan Sandi/PIN atau akun Admin terdaftar.`
      );
      this.elements.authSignOutBtn?.classList.remove('hidden');
      this.elements.authSignOutBtn?.classList.add('inline-flex');
    } else {
      this.elements.authSignOutBtn?.classList.add('hidden');
      this.elements.authSignOutBtn?.classList.remove('inline-flex');
    }
    this.elements.authModal?.classList.remove('hidden');
    this.elements.authModal?.classList.add('flex');
    window.setTimeout(() => this.elements.pinInput?.focus(), 50);
  }

  closeAuthModal() {
    this.elements.authModal?.classList.add('hidden');
    this.elements.authModal?.classList.remove('flex');
  }

  // ==================== SINKRONISASI REAKTIF ====================

  syncFromSnapshot(snapshot) {
    if (this.elements.adminUserEmail) {
      if (snapshot.auth?.mode === 'pin') {
        this.elements.adminUserEmail.textContent = ' — Mode Sandi/PIN Admin';
      } else if (snapshot.auth?.email) {
        this.elements.adminUserEmail.textContent = ` — ${snapshot.auth.email}`;
      } else {
        this.elements.adminUserEmail.textContent = '';
      }
    }
    this.renderProductsList(snapshot.products);
    this.renderTermsList(snapshot.terms);
    this.renderTestimonialsList(snapshot.testimonials || []);
    this.renderGalleryList(snapshot.gallery || []);

    const isDashboardOpen =
      this.elements.dashboardModal && !this.elements.dashboardModal.classList.contains('hidden');
    if (isDashboardOpen) {
      if (snapshot.auth?.ready && !snapshot.auth?.isAdmin) {
        this.closeDashboard();
      } else {
        this.syncNonFocusedFormInputs(snapshot);
      }
    }
  }

  syncNonFocusedFormInputs(snapshot) {
    const active = document.activeElement;
    const setIfIdle = (el, val) => {
      if (el && el !== active && el.value !== val) {
        el.value = val;
      }
    };
    const { settings } = snapshot;

    setIfIdle(this.elements.brandNameInput, settings.brandName);
    setIfIdle(this.elements.heroEyebrowInput, settings.heroEyebrow);
    setIfIdle(this.elements.defaultThemeSelect, settings.defaultTheme || 'light');
    setIfIdle(this.elements.heroHeadlineInput, settings.heroHeadline);
    setIfIdle(this.elements.heroTaglineInput, settings.heroTagline);
    setIfIdle(this.elements.heroPrimaryCtaInput, settings.heroPrimaryCta);
    setIfIdle(this.elements.heroSecondaryCtaInput, settings.heroSecondaryCta);
    setIfIdle(this.elements.footerNoteInput, settings.footerNote);
    if (this.pendingHeroDataUrl === null) {
      this.updateHeroPreview(settings.heroImage);
    }
    if (this.pendingLogoDataUrl === null) {
      this.updateLogoPreview(settings.logoDataUrl);
    }

    setIfIdle(this.elements.catalogTitleInput, settings.catalogTitle);
    setIfIdle(this.elements.catalogSubtitleInput, settings.catalogSubtitle);
    setIfIdle(this.elements.termsTitleInput, settings.termsTitle);
    setIfIdle(this.elements.termsSubtitleInput, settings.termsSubtitle);

    setIfIdle(this.elements.contactTitleInput, settings.contactTitle);
    setIfIdle(this.elements.contactSubtitleInput, settings.contactSubtitle);
    setIfIdle(this.elements.addressInput, settings.contactAddress);
    setIfIdle(this.elements.hoursInput, settings.contactHours);
    setIfIdle(this.elements.waNumberInput, settings.adminWhatsApp);
    setIfIdle(this.elements.contactCtaInput, settings.contactCtaLabel);

    const extras = normalizeExtras(settings.extras, DEFAULT_EXTRAS_CONFIG);
    setIfIdle(this.elements.googleMapsUrlInput, extras.googleMapsUrl || '');
    setIfIdle(this.elements.googleMapsLabelInput, extras.googleMapsLabel || '');

    setIfIdle(this.elements.aboutTitleInput, extras.aboutTitle || '');
    setIfIdle(this.elements.aboutSubtitleInput, extras.aboutSubtitle || '');
    setIfIdle(this.elements.aboutDescriptionInput, extras.aboutDescription || '');
    const highlights = Array.isArray(extras.aboutHighlights) ? extras.aboutHighlights : [];
    for (let i = 0; i < 4; i += 1) {
      setIfIdle(this.elements.highlightValueInputs[i], highlights[i]?.value || '');
      setIfIdle(this.elements.highlightLabelInputs[i], highlights[i]?.label || '');
    }
    setIfIdle(this.elements.testimonialsTitleInput, extras.testimonialsTitle || '');
    setIfIdle(this.elements.testimonialsSubtitleInput, extras.testimonialsSubtitle || '');
    setIfIdle(this.elements.galleryTitleInput, extras.galleryTitle || '');
    setIfIdle(this.elements.gallerySubtitleInput, extras.gallerySubtitle || '');

    const social = settings.socialLinks || {};
    setIfIdle(this.elements.socialInstagramInput, social.instagram || '');
    setIfIdle(this.elements.socialTiktokInput, social.tiktok || '');
    setIfIdle(this.elements.socialFacebookInput, social.facebook || '');
    setIfIdle(this.elements.socialYoutubeInput, social.youtube || '');
    setIfIdle(this.elements.socialWhatsappInput, social.whatsapp || '');
  }

  // ==================== DASHBOARD CMS ====================

  bindDashboardEvents() {
    this.elements.closeDashboardBtn?.addEventListener('click', () => this.closeDashboard());

    this.elements.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-admin-tab') || 'branding';
        this.switchTab(target);
      });
    });

    // ---------- TAB 1: BERANDA & BRANDING ----------
    this.elements.logoFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const base64 = await this.dataManager.readImageAsBase64(file, 512, 300000);
        this.pendingLogoDataUrl = base64;
        this.updateLogoPreview(base64);
      } catch (err) {
        e.target.value = '';
        this.uiController.showToast(err.message || 'Gagal memproses gambar logo.', 'error');
      }
    });

    this.elements.removeLogoBtn?.addEventListener('click', () => {
      this.pendingLogoDataUrl = '';
      if (this.elements.logoFileInput) this.elements.logoFileInput.value = '';
      this.updateLogoPreview('');
    });

    this.elements.heroFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const base64 = await this.dataManager.readImageAsBase64(file, 1120, 380000);
        this.pendingHeroDataUrl = base64;
        this.updateHeroPreview(base64);
      } catch (err) {
        e.target.value = '';
        this.uiController.showToast(err.message || 'Gagal memproses gambar hero.', 'error');
      }
    });

    this.elements.removeHeroBtn?.addEventListener('click', () => {
      this.pendingHeroDataUrl = '';
      if (this.elements.heroFileInput) this.elements.heroFileInput.value = '';
      this.updateHeroPreview('');
    });

    this.elements.brandingForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.brandingForm.querySelector('button[type="submit"]');
      const snapshot = this.dataManager.getSnapshot();
      const updates = {
        brandName: this.elements.brandNameInput?.value.trim() || snapshot.settings.brandName,
        defaultTheme: this.elements.defaultThemeSelect?.value === 'dark' ? 'dark' : 'light',
        heroEyebrow: this.elements.heroEyebrowInput?.value.trim() ?? '',
        heroHeadline: this.elements.heroHeadlineInput?.value.trim() ?? '',
        heroTagline: this.elements.heroTaglineInput?.value.trim() ?? '',
        heroPrimaryCta: this.elements.heroPrimaryCtaInput?.value.trim() ?? '',
        heroSecondaryCta: this.elements.heroSecondaryCtaInput?.value.trim() ?? '',
        footerNote: this.elements.footerNoteInput?.value.trim() ?? '',
        logoDataUrl: this.pendingLogoDataUrl !== null ? this.pendingLogoDataUrl : snapshot.settings.logoDataUrl,
        heroImage: this.pendingHeroDataUrl !== null ? this.pendingHeroDataUrl : snapshot.settings.heroImage,
      };

      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings(updates);
        this.pendingLogoDataUrl = null;
        this.pendingHeroDataUrl = null;
        this.setInlineStatus(this.elements.brandingStatus, 'Beranda & branding berhasil disimpan ke Firestore.');
        this.uiController.showToast('Pengaturan beranda & branding disimpan ke Firestore.');
      } catch (err) {
        this.setInlineStatus(this.elements.brandingStatus, err.message || 'Gagal menyimpan ke Firestore.', true);
        this.uiController.showToast(err.message || 'Gagal menyimpan ke Firestore.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // ---------- TAB 2: KATALOG ALAT ----------
    this.elements.catalogHeaderForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.catalogHeaderForm.querySelector('button[type="submit"]');
      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          catalogTitle: this.elements.catalogTitleInput?.value.trim() ?? '',
          catalogSubtitle: this.elements.catalogSubtitleInput?.value.trim() ?? '',
        });
        this.uiController.showToast('Teks judul katalog berhasil diperbarui di Firestore.');
      } catch (err) {
        this.uiController.showToast(err.message || 'Gagal memperbarui judul katalog.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.elements.productFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const base64 = await this.dataManager.readImageAsBase64(file, 960, 380000);
        this.pendingProductImage = base64;
        this.updateProductPreview(base64);
      } catch (err) {
        e.target.value = '';
        this.uiController.showToast(err.message || 'Gagal membaca foto produk.', 'error');
      }
    });

    this.elements.removeProductImgBtn?.addEventListener('click', () => {
      this.pendingProductImage = '';
      if (this.elements.productFileInput) this.elements.productFileInput.value = '';
      this.updateProductPreview('');
    });

    this.elements.productForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleProductFormSubmit();
    });

    this.elements.cancelEditBtn?.addEventListener('click', () => {
      this.resetProductForm();
    });

    this.elements.productsList?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-admin-product-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-admin-product-action');
      const productId = btn.getAttribute('data-product-id');
      if (!productId) return;

      if (action === 'edit') {
        this.populateProductFormForEdit(productId);
      } else if (action === 'ask-delete') {
        this.pendingDeleteId = productId;
        this.renderProductsList(this.dataManager.getSnapshot().products);
      } else if (action === 'cancel-delete') {
        this.pendingDeleteId = null;
        this.renderProductsList(this.dataManager.getSnapshot().products);
      } else if (action === 'confirm-delete') {
        try {
          btn.disabled = true;
          this.pendingDeleteId = null;
          await this.dataManager.deleteProduct(productId);
          if (this.elements.productIdInput?.value === productId) {
            this.resetProductForm();
          }
          this.uiController.showToast('Produk dihapus dari Firestore.');
        } catch (err) {
          this.uiController.showToast(err.message || 'Gagal menghapus produk.', 'error');
        }
      }
    });

    // ---------- TAB 3: SYARAT & KETENTUAN ----------
    this.elements.termsHeaderForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.termsHeaderForm.querySelector('button[type="submit"]');
      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          termsTitle: this.elements.termsTitleInput?.value.trim() ?? '',
          termsSubtitle: this.elements.termsSubtitleInput?.value.trim() ?? '',
        });
        this.uiController.showToast('Judul seksi syarat & ketentuan diperbarui.');
      } catch (err) {
        this.uiController.showToast(err.message || 'Gagal memperbarui judul ketentuan.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.elements.termForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleTermFormSubmit();
    });

    this.elements.cancelTermEditBtn?.addEventListener('click', () => {
      this.resetTermForm();
    });

    this.elements.termsList?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-admin-term-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-admin-term-action');
      const termId = btn.getAttribute('data-term-id');
      if (!termId) return;

      if (action === 'edit') {
        this.populateTermFormForEdit(termId);
      } else if (action === 'ask-delete') {
        this.pendingDeleteTermId = termId;
        this.renderTermsList(this.dataManager.getSnapshot().terms);
      } else if (action === 'cancel-delete') {
        this.pendingDeleteTermId = null;
        this.renderTermsList(this.dataManager.getSnapshot().terms);
      } else if (action === 'confirm-delete') {
        try {
          btn.disabled = true;
          this.pendingDeleteTermId = null;
          await this.dataManager.deleteTerm(termId);
          if (this.elements.termIdInput?.value === termId) {
            this.resetTermForm();
          }
          this.uiController.showToast('Poin syarat & ketentuan dihapus dari Firestore.');
        } catch (err) {
          this.uiController.showToast(err.message || 'Gagal menghapus poin ketentuan.', 'error');
        }
      }
    });

    // ---------- TAB 4: KONTAK, GOOGLE MAPS & MEDIA SOSIAL OPSIONAL ----------
    this.elements.autofillMapsBtn?.addEventListener('click', () => {
      const address = this.elements.addressInput?.value.trim() || '';
      if (!address) {
        this.uiController.showToast('Isi alamat garasi terlebih dahulu untuk membuat link Maps otomatis.', 'error');
        this.elements.addressInput?.focus();
        return;
      }
      if (this.elements.googleMapsUrlInput) {
        this.elements.googleMapsUrlInput.value = buildGoogleMapsSearchUrl(address);
      }
      if (this.elements.googleMapsLabelInput && !this.elements.googleMapsLabelInput.value.trim()) {
        this.elements.googleMapsLabelInput.value = 'Kunjungi Google Maps';
      }
      this.uiController.showToast('Tautan Google Maps dibuat otomatis dari alamat. Klik Simpan untuk menerapkan.');
    });

    this.elements.clearMapsBtn?.addEventListener('click', () => {
      if (this.elements.googleMapsUrlInput) this.elements.googleMapsUrlInput.value = '';
      this.uiController.showToast('Kolom Google Maps dikosongkan. Klik Simpan untuk menyembunyikan tombol.');
    });

    this.elements.contactForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.contactForm.querySelector('button[type="submit"]');
      const snapshot = this.dataManager.getSnapshot();
      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          contactTitle: this.elements.contactTitleInput?.value.trim() ?? '',
          contactSubtitle: this.elements.contactSubtitleInput?.value.trim() ?? '',
          contactAddress: this.elements.addressInput?.value.trim() ?? '',
          contactHours: this.elements.hoursInput?.value.trim() ?? '',
          adminWhatsApp: this.elements.waNumberInput?.value.trim() || snapshot.settings.adminWhatsApp,
          contactCtaLabel: this.elements.contactCtaInput?.value.trim() ?? '',
          socialLinks: {
            instagram: this.elements.socialInstagramInput?.value.trim() || '',
            tiktok: this.elements.socialTiktokInput?.value.trim() || '',
            facebook: this.elements.socialFacebookInput?.value.trim() || '',
            youtube: this.elements.socialYoutubeInput?.value.trim() || '',
            whatsapp: this.elements.socialWhatsappInput?.value.trim() || '',
          },
          extras: {
            googleMapsUrl: normalizeGoogleMapsUrl(this.elements.googleMapsUrlInput?.value),
            googleMapsLabel: this.elements.googleMapsLabelInput?.value.trim() ?? '',
          },
        });

        this.setInlineStatus(this.elements.contactStatus, 'Kontak, Google Maps & medsos berhasil disimpan ke Firestore.');
        this.uiController.showToast('Kontak, Google Maps & media sosial disimpan.');
      } catch (err) {
        this.setInlineStatus(
          this.elements.contactStatus,
          err.message || 'Gagal menyimpan kontak & Google Maps.',
          true
        );
        this.uiController.showToast(err.message || 'Gagal menyimpan kontak & Google Maps.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // ---------- TAB 4B: TENTANG KAMI, TESTIMONI & GALERI PENYEWA ----------
    this.elements.aboutForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.aboutForm.querySelector('button[type="submit"]');
      const rawHighlights = [0, 1, 2, 3].map((i) => ({
        value: this.elements.highlightValueInputs[i]?.value.trim() || '',
        label: this.elements.highlightLabelInputs[i]?.value.trim() || '',
      }));

      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          extras: {
            aboutTitle: this.elements.aboutTitleInput?.value.trim() ?? '',
            aboutSubtitle: this.elements.aboutSubtitleInput?.value.trim() ?? '',
            aboutDescription: this.elements.aboutDescriptionInput?.value.trim() ?? '',
            aboutHighlights: normalizeAboutHighlights(rawHighlights),
          },
        });
        this.setInlineStatus(this.elements.aboutStatus, 'Bagian Tentang Kami berhasil disimpan ke Firestore.');
        this.uiController.showToast('Bagian Tentang Kami diperbarui.');
      } catch (err) {
        this.setInlineStatus(this.elements.aboutStatus, err.message || 'Gagal menyimpan Tentang Kami.', true);
        this.uiController.showToast(err.message || 'Gagal menyimpan Tentang Kami.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.elements.clearAboutBtn?.addEventListener('click', async () => {
      if (this.elements.aboutTitleInput) this.elements.aboutTitleInput.value = '';
      if (this.elements.aboutSubtitleInput) this.elements.aboutSubtitleInput.value = '';
      if (this.elements.aboutDescriptionInput) this.elements.aboutDescriptionInput.value = '';
      for (let i = 0; i < 4; i += 1) {
        if (this.elements.highlightValueInputs[i]) this.elements.highlightValueInputs[i].value = '';
        if (this.elements.highlightLabelInputs[i]) this.elements.highlightLabelInputs[i].value = '';
      }

      try {
        this.elements.clearAboutBtn.disabled = true;
        await this.dataManager.updateSettings({
          extras: {
            aboutTitle: '',
            aboutSubtitle: '',
            aboutDescription: '',
            aboutHighlights: [],
          },
        });
        this.setInlineStatus(
          this.elements.aboutStatus,
          'Bagian Tentang Kami dikosongkan dan disembunyikan dari website.'
        );
        this.uiController.showToast('Bagian Tentang Kami disembunyikan.');
      } catch (err) {
        this.setInlineStatus(
          this.elements.aboutStatus,
          err.message || 'Gagal mengosongkan Tentang Kami.',
          true
        );
        this.uiController.showToast(err.message || 'Gagal mengosongkan Tentang Kami.', 'error');
      } finally {
        this.elements.clearAboutBtn.disabled = false;
      }
    });

    this.elements.testimonialsHeaderForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.testimonialsHeaderForm.querySelector('button[type="submit"]');
      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          extras: {
            testimonialsTitle: this.elements.testimonialsTitleInput?.value.trim() ?? '',
            testimonialsSubtitle: this.elements.testimonialsSubtitleInput?.value.trim() ?? '',
          },
        });
        this.uiController.showToast('Judul seksi testimoni diperbarui.');
      } catch (err) {
        this.uiController.showToast(err.message || 'Gagal menyimpan judul testimoni.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.elements.testimonialForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleTestimonialFormSubmit();
    });

    this.elements.cancelTestimonialEditBtn?.addEventListener('click', () => {
      this.resetTestimonialForm();
    });

    this.elements.testimonialsList?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-admin-testimonial-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-admin-testimonial-action');
      const testimonialId = btn.getAttribute('data-testimonial-id');
      if (!testimonialId) return;

      if (action === 'edit') {
        this.populateTestimonialFormForEdit(testimonialId);
      } else if (action === 'ask-delete') {
        this.pendingDeleteTestimonialId = testimonialId;
        this.renderTestimonialsList(this.dataManager.getSnapshot().testimonials || []);
      } else if (action === 'cancel-delete') {
        this.pendingDeleteTestimonialId = null;
        this.renderTestimonialsList(this.dataManager.getSnapshot().testimonials || []);
      } else if (action === 'confirm-delete') {
        try {
          btn.disabled = true;
          this.pendingDeleteTestimonialId = null;
          await this.dataManager.deleteTestimonial(testimonialId);
          if (this.elements.testimonialIdInput?.value === testimonialId) {
            this.resetTestimonialForm();
          }
          this.uiController.showToast('Testimoni dihapus dari Firestore.');
        } catch (err) {
          this.uiController.showToast(err.message || 'Gagal menghapus testimoni.', 'error');
        }
      }
    });

    this.elements.galleryHeaderForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.galleryHeaderForm.querySelector('button[type="submit"]');
      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({
          extras: {
            galleryTitle: this.elements.galleryTitleInput?.value.trim() ?? '',
            gallerySubtitle: this.elements.gallerySubtitleInput?.value.trim() ?? '',
          },
        });
        this.uiController.showToast('Judul seksi galeri diperbarui.');
      } catch (err) {
        this.uiController.showToast(err.message || 'Gagal menyimpan judul galeri.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    this.elements.galleryFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const base64 = await this.dataManager.readImageAsBase64(file, 960, 380000);
        this.pendingGalleryImage = base64;
        this.updateGalleryPreview(base64);
      } catch (err) {
        e.target.value = '';
        this.uiController.showToast(err.message || 'Gagal memproses foto galeri.', 'error');
      }
    });

    this.elements.removeGalleryImgBtn?.addEventListener('click', () => {
      this.pendingGalleryImage = '';
      if (this.elements.galleryFileInput) this.elements.galleryFileInput.value = '';
      this.updateGalleryPreview('');
    });

    this.elements.galleryForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleGalleryFormSubmit();
    });

    this.elements.cancelGalleryEditBtn?.addEventListener('click', () => {
      this.resetGalleryForm();
    });

    this.elements.galleryList?.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-admin-gallery-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-admin-gallery-action');
      const galleryId = btn.getAttribute('data-gallery-id');
      if (!galleryId) return;

      if (action === 'edit') {
        this.populateGalleryFormForEdit(galleryId);
      } else if (action === 'ask-delete') {
        this.pendingDeleteGalleryId = galleryId;
        this.renderGalleryList(this.dataManager.getSnapshot().gallery || []);
      } else if (action === 'cancel-delete') {
        this.pendingDeleteGalleryId = null;
        this.renderGalleryList(this.dataManager.getSnapshot().gallery || []);
      } else if (action === 'confirm-delete') {
        try {
          btn.disabled = true;
          this.pendingDeleteGalleryId = null;
          await this.dataManager.deleteGalleryItem(galleryId);
          if (this.elements.galleryIdInput?.value === galleryId) {
            this.resetGalleryForm();
          }
          this.uiController.showToast('Item galeri dihapus dari Firestore.');
        } catch (err) {
          this.uiController.showToast(err.message || 'Gagal menghapus item galeri.', 'error');
        }
      }
    });

    // ---------- TAB 5: KERANJANG SEWA & FORMULIR PEMESANAN ----------
    this.elements.addPickupMethodBtn?.addEventListener('click', () => {
      if (this.editingPickupMethods.length >= 10) {
        this.uiController.showToast('Maksimal 10 pilihan metode pengambilan.', 'error');
        return;
      }
      this.editingPickupMethods.push('');
      this.renderPickupMethodsEditor();
      const inputs = this.elements.pickupMethodsList?.querySelectorAll('input[data-pickup-method-index]');
      const lastInput = inputs?.[inputs.length - 1];
      lastInput?.focus();
    });

    this.elements.pickupMethodsList?.addEventListener('input', (e) => {
      const input = e.target.closest('input[data-pickup-method-index]');
      if (!input) return;
      const idx = Number(input.getAttribute('data-pickup-method-index'));
      if (Number.isInteger(idx) && idx >= 0 && idx < this.editingPickupMethods.length) {
        this.editingPickupMethods[idx] = input.value;
      }
    });

    this.elements.pickupMethodsList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-remove-pickup-method]');
      if (!btn) return;
      if (this.editingPickupMethods.length <= 1) {
        this.uiController.showToast('Minimal harus ada 1 pilihan metode pengambilan.', 'error');
        return;
      }
      const idx = Number(btn.getAttribute('data-remove-pickup-method'));
      if (Number.isInteger(idx) && idx >= 0 && idx < this.editingPickupMethods.length) {
        this.editingPickupMethods.splice(idx, 1);
        this.renderPickupMethodsEditor();
      }
    });

    this.elements.checkoutForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.checkoutForm.querySelector('button[type="submit"]');

      const rawMethods = this.editingPickupMethods.map((m) => String(m ?? '').trim()).filter(Boolean);
      if (rawMethods.length === 0) {
        this.uiController.showToast('Isi minimal 1 opsi metode pengambilan sebelum menyimpan.', 'error');
        const firstInput = this.elements.pickupMethodsList?.querySelector('input[data-pickup-method-index]');
        firstInput?.focus();
        return;
      }

      const uniqueMethods = normalizePickupMethods(rawMethods, rawMethods);
      const notesMode = this.elements.checkoutNotesMode?.value || 'hidden';
      const checkoutConfig = normalizeCheckoutConfig({
        modalTitle: this.elements.checkoutModalTitle?.value,
        modalSubtitle: this.elements.checkoutModalSubtitle?.value,
        formTitle: this.elements.checkoutFormTitle?.value,
        submitButtonLabel: this.elements.checkoutSubmitLabel?.value,
        maxRentalDays: this.elements.checkoutMaxDays?.value,
        pickupMethods: uniqueMethods,
        customerNameLabel: this.elements.checkoutNameLabel?.value,
        customerNamePlaceholder: this.elements.checkoutNamePlaceholder?.value,
        customerWaLabel: this.elements.checkoutWaLabel?.value,
        customerWaPlaceholder: this.elements.checkoutWaPlaceholder?.value,
        pickupDateLabel: this.elements.checkoutPickupDateLabel?.value,
        returnDateLabel: this.elements.checkoutReturnDateLabel?.value,
        pickupMethodLabel: this.elements.checkoutMethodLabel?.value,
        notesEnabled: notesMode !== 'hidden',
        notesRequired: notesMode === 'required',
        notesLabel: this.elements.checkoutNotesLabel?.value,
        notesPlaceholder: this.elements.checkoutNotesPlaceholder?.value,
        waMessageIntro: this.elements.checkoutWaIntro?.value,
        waMessageClosing: this.elements.checkoutWaClosing?.value,
      });

      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.updateSettings({ checkoutConfig });
        this.editingPickupMethods = [...checkoutConfig.pickupMethods];
        this.renderPickupMethodsEditor();
        this.setInlineStatus(
          this.elements.checkoutStatus,
          'Pengaturan keranjang & pemesanan berhasil disimpan ke Firestore.'
        );
        this.uiController.showToast('Pengaturan keranjang & pemesanan disimpan ke Firestore.');
      } catch (err) {
        this.setInlineStatus(
          this.elements.checkoutStatus,
          err.message || 'Gagal menyimpan pengaturan keranjang & pemesanan.',
          true
        );
        this.uiController.showToast(
          err.message || 'Gagal menyimpan pengaturan keranjang & pemesanan.',
          'error'
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // ---------- TAB 6: RESET & EXPORT JSON ----------
    this.elements.syncCloudBtn?.addEventListener('click', async () => {
      const btn = this.elements.syncCloudBtn;
      if (!btn) return;
      const originalText = btn.textContent;
      try {
        btn.disabled = true;
        btn.textContent = 'Menyinkronkan...';
        await this.dataManager.syncAllToCloud();
        this.setInlineStatus(this.elements.dataFeedback, 'Data berhasil disinkronkan ke Firebase Firestore.');
        this.uiController.showToast('Seluruh data berhasil disinkronkan ke Firestore.');
      } catch (err) {
        this.setInlineStatus(
          this.elements.dataFeedback,
          err?.message || 'Gagal menyinkronkan ke Firestore.',
          true
        );
        this.uiController.showToast(err?.message || 'Gagal menyinkronkan ke Firestore.', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = originalText;
      }
    });

    this.elements.exportJsonBtn?.addEventListener('click', () => {
      const jsonStr = this.dataManager.exportJsonString();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-katalog-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.setInlineStatus(this.elements.dataFeedback, 'File backup JSON berhasil diunduh.');
    });

    this.elements.importJsonInput?.addEventListener('change', (e) => {
      const inputEl = e.target;
      const file = inputEl.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          await this.dataManager.importFromJsonString(String(ev.target?.result || ''));
          this.populateAllForms(this.dataManager.getSnapshot());
          this.setInlineStatus(this.elements.dataFeedback, 'Data JSON berhasil dipulihkan ke Firestore.');
          this.uiController.showToast('Seluruh data berhasil dipulihkan ke Firestore.');
        } catch (err) {
          this.setInlineStatus(
            this.elements.dataFeedback,
            err.message || 'File JSON tidak valid atau gagal diimpor.',
            true
          );
          this.uiController.showToast(err.message || 'File JSON tidak valid atau gagal diimpor.', 'error');
        }
      };
      reader.onloadend = () => {
        inputEl.value = '';
      };
      reader.readAsText(file);
    });

    this.elements.resetTriggerBtn?.addEventListener('click', () => {
      this.elements.resetConfirmBar?.classList.remove('hidden');
      this.elements.resetConfirmBar?.classList.add('flex');
    });
    this.elements.resetCancelBtn?.addEventListener('click', () => {
      this.elements.resetConfirmBar?.classList.add('hidden');
      this.elements.resetConfirmBar?.classList.remove('flex');
    });
    this.elements.resetConfirmBtn?.addEventListener('click', async () => {
      try {
        if (this.elements.resetConfirmBtn) this.elements.resetConfirmBtn.disabled = true;
        await this.dataManager.resetToDefault();
        this.elements.resetConfirmBar?.classList.add('hidden');
        this.elements.resetConfirmBar?.classList.remove('flex');
        this.resetProductForm();
        this.resetTermForm();
        this.resetTestimonialForm();
        this.resetGalleryForm();
        this.populateAllForms(this.dataManager.getSnapshot());
        this.uiController.showToast('Seluruh pengaturan dan katalog di Firestore dikembalikan ke awal.');
      } catch (err) {
        this.uiController.showToast(err.message || 'Gagal mereset database Firestore.', 'error');
      } finally {
        if (this.elements.resetConfirmBtn) this.elements.resetConfirmBtn.disabled = false;
      }
    });

    this.elements.changePinForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = this.elements.changePinForm.querySelector('button[type="submit"]');
      const currentPin = this.elements.currentPinInput?.value || '';
      const newPin = this.elements.newPinInput?.value.trim() || '';
      const confirmPin = this.elements.confirmPinInput?.value.trim() || '';

      if (newPin.length < 4 || newPin.length > 64) {
        this.setInlineStatus(this.elements.pinStatus, 'Sandi/PIN baru minimal 4 karakter.', true);
        this.uiController.showToast('Sandi/PIN baru minimal 4 karakter.', 'error');
        return;
      }
      if (newPin !== confirmPin) {
        this.setInlineStatus(this.elements.pinStatus, 'Konfirmasi sandi baru tidak cocok.', true);
        this.uiController.showToast('Konfirmasi sandi baru tidak cocok.', 'error');
        return;
      }

      try {
        if (submitBtn) submitBtn.disabled = true;
        await this.dataManager.changeAdminPin(currentPin, newPin);
        this.elements.changePinForm.reset();
        this.setInlineStatus(this.elements.pinStatus, 'Sandi/PIN Admin berhasil diperbarui di Firestore.');
        this.uiController.showToast('Sandi/PIN Admin berhasil diperbarui.');
      } catch (err) {
        this.setInlineStatus(this.elements.pinStatus, err?.message || 'Gagal memperbarui sandi Admin.', true);
        this.uiController.showToast(err?.message || 'Gagal memperbarui sandi Admin.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  setInlineStatus(el, message, isError = false) {
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('text-red-700', isError);
    el.classList.toggle('dark:text-red-400', isError);
    el.classList.toggle('text-emerald-700', !isError);
    el.classList.toggle('dark:text-emerald-400', !isError);
  }

  openDashboard() {
    const snapshot = this.dataManager.getSnapshot();
    this.populateAllForms(snapshot);
    this.syncFromSnapshot(snapshot);
    this.switchTab(this.activeTab);
    this.elements.dashboardModal?.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  closeDashboard() {
    this.elements.dashboardModal?.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  switchTab(tabName) {
    this.activeTab = tabName;
    this.elements.tabButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-admin-tab') === tabName;
      btn.setAttribute('aria-selected', String(isMatch));
      btn.classList.toggle('border-emerald-900', isMatch);
      btn.classList.toggle('text-emerald-900', isMatch);
      btn.classList.toggle('dark:border-emerald-400', isMatch);
      btn.classList.toggle('dark:text-emerald-400', isMatch);
      btn.classList.toggle('border-transparent', !isMatch);
      btn.classList.toggle('text-slate-600', !isMatch);
      btn.classList.toggle('dark:text-zinc-400', !isMatch);
    });

    this.elements.panelBranding?.classList.toggle('hidden', tabName !== 'branding');
    this.elements.panelProducts?.classList.toggle('hidden', tabName !== 'products');
    this.elements.panelTerms?.classList.toggle('hidden', tabName !== 'terms');
    this.elements.panelContact?.classList.toggle('hidden', tabName !== 'contact');
    this.elements.panelCommunity?.classList.toggle('hidden', tabName !== 'community');
    this.elements.panelCheckout?.classList.toggle('hidden', tabName !== 'checkout');
    this.elements.panelData?.classList.toggle('hidden', tabName !== 'data');
  }

  populateAllForms(snapshot) {
    const { settings } = snapshot;
    this.pendingLogoDataUrl = null;
    this.pendingHeroDataUrl = null;
    this.setInlineStatus(this.elements.brandingStatus, '');
    this.setInlineStatus(this.elements.contactStatus, '');
    this.setInlineStatus(this.elements.aboutStatus, '');
    this.setInlineStatus(this.elements.checkoutStatus, '');
    this.setInlineStatus(this.elements.pinStatus, '');
    this.setInlineStatus(this.elements.dataFeedback, '');
    this.elements.resetConfirmBar?.classList.add('hidden');
    this.elements.resetConfirmBar?.classList.remove('flex');

    // Tab 1: Beranda & Branding
    if (this.elements.brandNameInput) this.elements.brandNameInput.value = settings.brandName;
    if (this.elements.heroEyebrowInput) this.elements.heroEyebrowInput.value = settings.heroEyebrow;
    if (this.elements.defaultThemeSelect) this.elements.defaultThemeSelect.value = settings.defaultTheme || 'light';
    if (this.elements.heroHeadlineInput) this.elements.heroHeadlineInput.value = settings.heroHeadline;
    if (this.elements.heroTaglineInput) this.elements.heroTaglineInput.value = settings.heroTagline;
    if (this.elements.heroPrimaryCtaInput) this.elements.heroPrimaryCtaInput.value = settings.heroPrimaryCta;
    if (this.elements.heroSecondaryCtaInput) this.elements.heroSecondaryCtaInput.value = settings.heroSecondaryCta;
    if (this.elements.footerNoteInput) this.elements.footerNoteInput.value = settings.footerNote;
    this.updateHeroPreview(settings.heroImage);
    this.updateLogoPreview(settings.logoDataUrl);

    // Tab 2: Katalog Header
    if (this.elements.catalogTitleInput) this.elements.catalogTitleInput.value = settings.catalogTitle;
    if (this.elements.catalogSubtitleInput) this.elements.catalogSubtitleInput.value = settings.catalogSubtitle;

    // Tab 3: Syarat & Ketentuan Header
    if (this.elements.termsTitleInput) this.elements.termsTitleInput.value = settings.termsTitle;
    if (this.elements.termsSubtitleInput) this.elements.termsSubtitleInput.value = settings.termsSubtitle;

    // Tab 4: Kontak, Google Maps & Medsos
    if (this.elements.contactTitleInput) this.elements.contactTitleInput.value = settings.contactTitle;
    if (this.elements.contactSubtitleInput) this.elements.contactSubtitleInput.value = settings.contactSubtitle;
    if (this.elements.addressInput) this.elements.addressInput.value = settings.contactAddress;
    if (this.elements.hoursInput) this.elements.hoursInput.value = settings.contactHours;
    if (this.elements.waNumberInput) this.elements.waNumberInput.value = settings.adminWhatsApp;
    if (this.elements.contactCtaInput) this.elements.contactCtaInput.value = settings.contactCtaLabel;

    const extras = normalizeExtras(settings.extras, DEFAULT_EXTRAS_CONFIG);
    if (this.elements.googleMapsUrlInput) this.elements.googleMapsUrlInput.value = extras.googleMapsUrl || '';
    if (this.elements.googleMapsLabelInput) this.elements.googleMapsLabelInput.value = extras.googleMapsLabel || '';

    // Tab 4B: Tentang Kami, Testimoni & Galeri
    if (this.elements.aboutTitleInput) this.elements.aboutTitleInput.value = extras.aboutTitle || '';
    if (this.elements.aboutSubtitleInput) this.elements.aboutSubtitleInput.value = extras.aboutSubtitle || '';
    if (this.elements.aboutDescriptionInput) this.elements.aboutDescriptionInput.value = extras.aboutDescription || '';
    const highlights = Array.isArray(extras.aboutHighlights) ? extras.aboutHighlights : [];
    for (let i = 0; i < 4; i += 1) {
      if (this.elements.highlightValueInputs[i]) {
        this.elements.highlightValueInputs[i].value = highlights[i]?.value || '';
      }
      if (this.elements.highlightLabelInputs[i]) {
        this.elements.highlightLabelInputs[i].value = highlights[i]?.label || '';
      }
    }
    if (this.elements.testimonialsTitleInput) this.elements.testimonialsTitleInput.value = extras.testimonialsTitle || '';
    if (this.elements.testimonialsSubtitleInput) this.elements.testimonialsSubtitleInput.value = extras.testimonialsSubtitle || '';
    if (this.elements.galleryTitleInput) this.elements.galleryTitleInput.value = extras.galleryTitle || '';
    if (this.elements.gallerySubtitleInput) this.elements.gallerySubtitleInput.value = extras.gallerySubtitle || '';

    const social = settings.socialLinks || {};
    if (this.elements.socialInstagramInput) this.elements.socialInstagramInput.value = social.instagram || '';
    if (this.elements.socialTiktokInput) this.elements.socialTiktokInput.value = social.tiktok || '';
    if (this.elements.socialFacebookInput) this.elements.socialFacebookInput.value = social.facebook || '';
    if (this.elements.socialYoutubeInput) this.elements.socialYoutubeInput.value = social.youtube || '';
    if (this.elements.socialWhatsappInput) this.elements.socialWhatsappInput.value = social.whatsapp || '';

    // Tab 5: Keranjang Sewa & Pemesanan
    const cfg = normalizeCheckoutConfig(settings.checkoutConfig, DEFAULT_CHECKOUT_CONFIG);
    if (this.elements.checkoutModalTitle) this.elements.checkoutModalTitle.value = cfg.modalTitle;
    if (this.elements.checkoutModalSubtitle) this.elements.checkoutModalSubtitle.value = cfg.modalSubtitle;
    if (this.elements.checkoutFormTitle) this.elements.checkoutFormTitle.value = cfg.formTitle;
    if (this.elements.checkoutSubmitLabel) this.elements.checkoutSubmitLabel.value = cfg.submitButtonLabel;
    if (this.elements.checkoutMaxDays) this.elements.checkoutMaxDays.value = String(cfg.maxRentalDays);
    if (this.elements.checkoutNameLabel) this.elements.checkoutNameLabel.value = cfg.customerNameLabel;
    if (this.elements.checkoutNamePlaceholder) this.elements.checkoutNamePlaceholder.value = cfg.customerNamePlaceholder;
    if (this.elements.checkoutWaLabel) this.elements.checkoutWaLabel.value = cfg.customerWaLabel;
    if (this.elements.checkoutWaPlaceholder) this.elements.checkoutWaPlaceholder.value = cfg.customerWaPlaceholder;
    if (this.elements.checkoutPickupDateLabel) this.elements.checkoutPickupDateLabel.value = cfg.pickupDateLabel;
    if (this.elements.checkoutReturnDateLabel) this.elements.checkoutReturnDateLabel.value = cfg.returnDateLabel;
    if (this.elements.checkoutMethodLabel) this.elements.checkoutMethodLabel.value = cfg.pickupMethodLabel;
    if (this.elements.checkoutNotesMode) {
      this.elements.checkoutNotesMode.value = !cfg.notesEnabled
        ? 'hidden'
        : cfg.notesRequired
          ? 'required'
          : 'optional';
    }
    if (this.elements.checkoutNotesLabel) this.elements.checkoutNotesLabel.value = cfg.notesLabel;
    if (this.elements.checkoutNotesPlaceholder) this.elements.checkoutNotesPlaceholder.value = cfg.notesPlaceholder;
    if (this.elements.checkoutWaIntro) this.elements.checkoutWaIntro.value = cfg.waMessageIntro;
    if (this.elements.checkoutWaClosing) this.elements.checkoutWaClosing.value = cfg.waMessageClosing;

    this.editingPickupMethods = [...cfg.pickupMethods];
    this.renderPickupMethodsEditor();
  }

  renderPickupMethodsEditor() {
    if (!this.elements.pickupMethodsList) return;
    this.elements.pickupMethodsList.innerHTML = this.editingPickupMethods
      .map((method, idx) => {
        const canRemove = this.editingPickupMethods.length > 1;
        return `
          <div class="flex items-center gap-2.5">
            <span class="w-6 shrink-0 text-center font-mono text-xs text-slate-400 dark:text-zinc-500">${idx + 1}.</span>
            <input
              type="text"
              data-pickup-method-index="${idx}"
              value="${escapeHtml(method)}"
              maxlength="100"
              required
              placeholder="Contoh: Ambil di Garasi Dexx Digital / Antar Stasiun"
              aria-label="Opsi metode pengambilan ${idx + 1}"
              class="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-zinc-900 focus:border-emerald-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <button
              type="button"
              data-remove-pickup-method="${idx}"
              aria-label="Hapus metode pengambilan ${idx + 1}"
              ${canRemove ? '' : 'disabled'}
              class="inline-flex h-10 shrink-0 items-center rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/60"
            >
              Hapus
            </button>
          </div>
        `;
      })
      .join('');
  }

  updateLogoPreview(dataUrl) {
    if (!this.elements.logoPreview || !this.elements.logoPlaceholder) return;
    if (dataUrl) {
      this.elements.logoPreview.onerror = () => {
        this.elements.logoPreview?.classList.add('hidden');
        this.elements.logoPlaceholder?.classList.remove('hidden');
      };
      this.elements.logoPreview.src = dataUrl;
      this.elements.logoPreview.classList.remove('hidden');
      this.elements.logoPlaceholder.classList.add('hidden');
    } else {
      this.elements.logoPreview.removeAttribute('src');
      this.elements.logoPreview.classList.add('hidden');
      this.elements.logoPlaceholder.classList.remove('hidden');
    }
  }

  updateHeroPreview(src) {
    if (!this.elements.heroPreview) return;
    if (src) {
      this.elements.heroPreview.onerror = () => {
        this.elements.heroPreview?.classList.add('hidden');
        this.elements.heroPlaceholder?.classList.remove('hidden');
      };
      this.elements.heroPreview.src = src;
      this.elements.heroPreview.classList.remove('hidden');
      this.elements.heroPlaceholder?.classList.add('hidden');
    } else {
      this.elements.heroPreview.removeAttribute('src');
      this.elements.heroPreview.classList.add('hidden');
      this.elements.heroPlaceholder?.classList.remove('hidden');
    }
  }

  updateProductPreview(src) {
    if (!this.elements.productPreview || !this.elements.productPreviewPlaceholder) return;
    if (src) {
      this.elements.productPreview.onerror = () => {
        this.elements.productPreview?.classList.add('hidden');
        this.elements.productPreviewPlaceholder?.classList.remove('hidden');
      };
      this.elements.productPreview.src = src;
      this.elements.productPreview.classList.remove('hidden');
      this.elements.productPreviewPlaceholder.classList.add('hidden');
      this.elements.removeProductImgBtn?.classList.remove('hidden');
    } else {
      this.elements.productPreview.removeAttribute('src');
      this.elements.productPreview.classList.add('hidden');
      this.elements.productPreviewPlaceholder.classList.remove('hidden');
      this.elements.removeProductImgBtn?.classList.add('hidden');
    }
  }

  updateGalleryPreview(src) {
    if (!this.elements.galleryPreview || !this.elements.galleryPreviewPlaceholder) return;
    if (src) {
      this.elements.galleryPreview.onerror = () => {
        this.elements.galleryPreview?.classList.add('hidden');
        this.elements.galleryPreviewPlaceholder?.classList.remove('hidden');
      };
      this.elements.galleryPreview.src = src;
      this.elements.galleryPreview.classList.remove('hidden');
      this.elements.galleryPreviewPlaceholder.classList.add('hidden');
    } else {
      this.elements.galleryPreview.removeAttribute('src');
      this.elements.galleryPreview.classList.add('hidden');
      this.elements.galleryPreviewPlaceholder.classList.remove('hidden');
    }
  }

  // ==================== PRODUK CRUD ====================

  async handleProductFormSubmit() {
    const submitBtn = this.elements.productForm?.querySelector('button[type="submit"]');
    const editingId = this.elements.productIdInput?.value || '';
    const name = this.elements.productNameInput?.value.trim() || '';
    const category = this.elements.productCategorySelect?.value || 'Matic Harian';
    const status = this.elements.productStatusSelect?.value || 'Tersedia';
    const pricePerDay = Number(this.elements.productPriceInput?.value || 0);

    if (name.length < 2) {
      this.showProductError('Nama unit wajib diisi minimal 2 karakter.');
      return;
    }
    if (!Number.isFinite(pricePerDay) || pricePerDay < 1000) {
      this.showProductError('Harga sewa per hari minimal Rp 1.000.');
      return;
    }

    this.elements.productError?.classList.add('hidden');

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (editingId) {
        const result = await this.dataManager.updateProduct(editingId, {
          name,
          category,
          status,
          pricePerDay,
          image: this.pendingProductImage,
        });
        if (result.ok) {
          this.resetProductForm();
          this.uiController.showToast('Perubahan produk disimpan ke Firestore.');
        } else {
          this.uiController.showToast('Gagal menyimpan perubahan produk.', 'error');
        }
      } else {
        const result = await this.dataManager.addProduct({
          name,
          category,
          status,
          pricePerDay,
          image: this.pendingProductImage,
        });
        if (result.ok) {
          this.resetProductForm();
          this.uiController.showToast('Produk baru ditambahkan ke Firestore.');
        } else {
          this.uiController.showToast('Gagal menyimpan produk baru ke Firestore.', 'error');
        }
      }
    } catch (err) {
      this.uiController.showToast(err.message || 'Gagal menyimpan produk ke Firestore.', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  showProductError(msg) {
    if (!this.elements.productError) return;
    this.elements.productError.textContent = msg;
    this.elements.productError.classList.remove('hidden');
  }

  populateProductFormForEdit(productId) {
    const product = this.dataManager.getSnapshot().products.find((p) => p.id === productId);
    if (!product) return;

    if (this.elements.productFormTitle) this.elements.productFormTitle.textContent = 'Edit Produk';
    this.elements.cancelEditBtn?.classList.remove('hidden');
    if (this.elements.productIdInput) this.elements.productIdInput.value = product.id;
    if (this.elements.productNameInput) this.elements.productNameInput.value = product.name;
    if (this.elements.productCategorySelect) this.elements.productCategorySelect.value = product.category;
    if (this.elements.productStatusSelect) this.elements.productStatusSelect.value = product.status;
    if (this.elements.productPriceInput) this.elements.productPriceInput.value = String(product.pricePerDay);

    if (this.elements.productFileInput) this.elements.productFileInput.value = '';
    this.pendingProductImage = product.image || '';
    this.updateProductPreview(this.pendingProductImage);
    this.elements.productNameInput?.focus();
  }

  resetProductForm() {
    if (this.elements.productFormTitle) this.elements.productFormTitle.textContent = 'Tambah Produk Baru';
    this.elements.cancelEditBtn?.classList.add('hidden');
    this.elements.productError?.classList.add('hidden');
    this.elements.productForm?.reset();
    if (this.elements.productIdInput) this.elements.productIdInput.value = '';
    this.pendingProductImage = '';
    this.updateProductPreview('');
  }

  renderProductsList(products) {
    if (this.elements.productCount) {
      this.elements.productCount.textContent = `${products.length} item`;
    }
    if (!this.elements.productsList) return;

    if (products.length === 0) {
      this.elements.productsList.innerHTML = `
        <li class="px-5 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
          Belum ada produk di katalog. Tambahkan produk baru melalui formulir di samping.
        </li>
      `;
      return;
    }

    this.elements.productsList.innerHTML = products
      .map((product) => {
        const isConfirmingDelete = this.pendingDeleteId === product.id;
        return `
          <li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-center gap-3.5">
              <div class="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800">
                ${
                  product.image
                    ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" referrerpolicy="no-referrer" onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden'); this.nextElementSibling.classList.add('flex');" class="h-full w-full object-cover" /><div class="hidden h-full w-full items-center justify-center text-[10px] text-slate-400 dark:text-zinc-500">Tanpa Foto</div>`
                    : `<div class="flex h-full w-full items-center justify-center text-[10px] text-slate-400 dark:text-zinc-500">Tanpa Foto</div>`
                }
              </div>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(product.name)}</p>
                <p class="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  <span>${escapeHtml(product.category)}</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span class="${product.status === 'Tersedia' ? 'text-emerald-800 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-zinc-500'}">
                    ${escapeHtml(product.status)}
                  </span>
                  <span aria-hidden="true"> &middot; </span>
                  <span class="font-mono text-zinc-800 dark:text-zinc-200 tabular-nums">${escapeHtml(formatRupiah(product.pricePerDay))}/hari</span>
                </p>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              ${
                isConfirmingDelete
                  ? `
                    <button
                      type="button"
                      data-admin-product-action="confirm-delete"
                      data-product-id="${escapeHtml(product.id)}"
                      class="inline-flex h-8 items-center rounded-md bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Hapus Permanen
                    </button>
                    <button
                      type="button"
                      data-admin-product-action="cancel-delete"
                      data-product-id="${escapeHtml(product.id)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Batal
                    </button>
                  `
                  : `
                    <button
                      type="button"
                      data-admin-product-action="edit"
                      data-product-id="${escapeHtml(product.id)}"
                      aria-label="Edit ${escapeHtml(product.name)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      data-admin-product-action="ask-delete"
                      data-product-id="${escapeHtml(product.id)}"
                      aria-label="Hapus ${escapeHtml(product.name)}"
                      class="inline-flex h-8 items-center rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/60"
                    >
                      Hapus
                    </button>
                  `
              }
            </div>
          </li>
        `;
      })
      .join('');
  }

  // ==================== SYARAT & KETENTUAN CRUD ====================

  async handleTermFormSubmit() {
    const submitBtn = this.elements.termForm?.querySelector('button[type="submit"]');
    const editingId = this.elements.termIdInput?.value || '';
    const title = this.elements.termTitleInput?.value.trim() || '';
    const description = this.elements.termDescInput?.value.trim() || '';

    if (title.length < 2 || description.length < 5) {
      if (this.elements.termError) {
        this.elements.termError.textContent = 'Judul dan penjelasan poin ketentuan wajib diisi.';
        this.elements.termError.classList.remove('hidden');
      }
      return;
    }

    this.elements.termError?.classList.add('hidden');

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (editingId) {
        await this.dataManager.updateTerm(editingId, { title, description });
        this.resetTermForm();
        this.uiController.showToast('Poin syarat & ketentuan diperbarui di Firestore.');
      } else {
        await this.dataManager.addTerm({ title, description });
        this.resetTermForm();
        this.uiController.showToast('Poin syarat & ketentuan ditambahkan ke Firestore.');
      }
    } catch (err) {
      this.uiController.showToast(err.message || 'Gagal menyimpan poin ketentuan.', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  populateTermFormForEdit(termId) {
    const term = this.dataManager.getSnapshot().terms.find((t) => t.id === termId);
    if (!term) return;

    if (this.elements.termFormTitle) this.elements.termFormTitle.textContent = 'Edit Poin Ketentuan';
    this.elements.cancelTermEditBtn?.classList.remove('hidden');
    if (this.elements.termIdInput) this.elements.termIdInput.value = term.id;
    if (this.elements.termTitleInput) this.elements.termTitleInput.value = term.title;
    if (this.elements.termDescInput) this.elements.termDescInput.value = term.description;
    this.elements.termTitleInput?.focus();
  }

  resetTermForm() {
    if (this.elements.termFormTitle) this.elements.termFormTitle.textContent = 'Tambah Poin Ketentuan';
    this.elements.cancelTermEditBtn?.classList.add('hidden');
    this.elements.termError?.classList.add('hidden');
    this.elements.termForm?.reset();
    if (this.elements.termIdInput) this.elements.termIdInput.value = '';
  }

  renderTermsList(terms) {
    if (this.elements.termCount) {
      this.elements.termCount.textContent = `${terms.length} poin`;
    }
    if (!this.elements.termsList) return;

    if (terms.length === 0) {
      this.elements.termsList.innerHTML = `
        <li class="px-5 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
          Belum ada poin syarat &amp; ketentuan.
        </li>
      `;
      return;
    }

    this.elements.termsList.innerHTML = terms
      .map((term) => {
        const isConfirming = this.pendingDeleteTermId === term.id;
        return `
          <li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(term.title)}</p>
              <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">${escapeHtml(term.description)}</p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              ${
                isConfirming
                  ? `
                    <button
                      type="button"
                      data-admin-term-action="confirm-delete"
                      data-term-id="${escapeHtml(term.id)}"
                      class="inline-flex h-8 items-center rounded-md bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      data-admin-term-action="cancel-delete"
                      data-term-id="${escapeHtml(term.id)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Batal
                    </button>
                  `
                  : `
                    <button
                      type="button"
                      data-admin-term-action="edit"
                      data-term-id="${escapeHtml(term.id)}"
                      aria-label="Edit ${escapeHtml(term.title)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      data-admin-term-action="ask-delete"
                      data-term-id="${escapeHtml(term.id)}"
                      aria-label="Hapus ${escapeHtml(term.title)}"
                      class="inline-flex h-8 items-center rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/60"
                    >
                      Hapus
                    </button>
                  `
              }
            </div>
          </li>
        `;
      })
      .join('');
  }

  // ==================== TESTIMONI CLIENT CRUD ====================

  async handleTestimonialFormSubmit() {
    const submitBtn = this.elements.testimonialForm?.querySelector('button[type="submit"]');
    const editingId = this.elements.testimonialIdInput?.value || '';
    const authorName = this.elements.testimonialAuthorInput?.value.trim() || '';
    const rentedUnit = this.elements.testimonialUnitInput?.value.trim() || '';
    const rating = Math.max(1, Math.min(5, Number(this.elements.testimonialRatingSelect?.value || 5)));
    const comment = this.elements.testimonialCommentInput?.value.trim() || '';

    if (authorName.length < 2 || comment.length < 3) {
      if (this.elements.testimonialError) {
        this.elements.testimonialError.textContent = 'Nama penyewa (min. 2 huruf) dan isi ulasan wajib diisi.';
        this.elements.testimonialError.classList.remove('hidden');
      }
      return;
    }

    this.elements.testimonialError?.classList.add('hidden');

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (editingId) {
        await this.dataManager.updateTestimonial(editingId, {
          authorName,
          rentedUnit,
          rating,
          comment,
        });
        this.resetTestimonialForm();
        this.uiController.showToast('Testimoni client diperbarui di Firestore.');
      } else {
        await this.dataManager.addTestimonial({
          authorName,
          rentedUnit,
          rating,
          comment,
        });
        this.resetTestimonialForm();
        this.uiController.showToast('Testimoni client ditambahkan ke Firestore.');
      }
    } catch (err) {
      this.uiController.showToast(err.message || 'Gagal menyimpan testimoni.', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  populateTestimonialFormForEdit(testimonialId) {
    const item = (this.dataManager.getSnapshot().testimonials || []).find((t) => t.id === testimonialId);
    if (!item) return;

    if (this.elements.testimonialFormTitle) {
      this.elements.testimonialFormTitle.textContent = 'Edit Ulasan Client';
    }
    this.elements.cancelTestimonialEditBtn?.classList.remove('hidden');
    if (this.elements.testimonialIdInput) this.elements.testimonialIdInput.value = item.id;
    if (this.elements.testimonialAuthorInput) this.elements.testimonialAuthorInput.value = item.authorName;
    if (this.elements.testimonialUnitInput) this.elements.testimonialUnitInput.value = item.rentedUnit || '';
    if (this.elements.testimonialRatingSelect) {
      this.elements.testimonialRatingSelect.value = String(item.rating || 5);
    }
    if (this.elements.testimonialCommentInput) this.elements.testimonialCommentInput.value = item.comment;
    this.elements.testimonialAuthorInput?.focus();
  }

  resetTestimonialForm() {
    if (this.elements.testimonialFormTitle) {
      this.elements.testimonialFormTitle.textContent = 'Tambah Ulasan Client';
    }
    this.elements.cancelTestimonialEditBtn?.classList.add('hidden');
    this.elements.testimonialError?.classList.add('hidden');
    this.elements.testimonialForm?.reset();
    if (this.elements.testimonialIdInput) this.elements.testimonialIdInput.value = '';
    if (this.elements.testimonialRatingSelect) this.elements.testimonialRatingSelect.value = '5';
  }

  renderTestimonialsList(testimonials) {
    const list = Array.isArray(testimonials) ? testimonials : [];
    if (this.elements.testimonialCount) {
      this.elements.testimonialCount.textContent = `${list.length} ulasan`;
    }
    if (!this.elements.testimonialsList) return;

    if (list.length === 0) {
      this.elements.testimonialsList.innerHTML = `
        <li class="px-5 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
          Belum ada testimoni. Seksi testimoni otomatis disembunyikan dari halaman utama.
        </li>
      `;
      return;
    }

    this.elements.testimonialsList.innerHTML = list
      .map((item) => {
        const isConfirming = this.pendingDeleteTestimonialId === item.id;
        return `
          <li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(item.authorName)}</p>
                <span class="font-mono text-xs font-medium text-amber-600 dark:text-amber-400">${escapeHtml(String(item.rating || 5))}/5</span>
                ${
                  item.rentedUnit
                    ? `<span class="text-xs text-emerald-800 dark:text-emerald-400">&middot; ${escapeHtml(item.rentedUnit)}</span>`
                    : ''
                }
              </div>
              <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">&ldquo;${escapeHtml(item.comment)}&rdquo;</p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              ${
                isConfirming
                  ? `
                    <button
                      type="button"
                      data-admin-testimonial-action="confirm-delete"
                      data-testimonial-id="${escapeHtml(item.id)}"
                      class="inline-flex h-8 items-center rounded-md bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      data-admin-testimonial-action="cancel-delete"
                      data-testimonial-id="${escapeHtml(item.id)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Batal
                    </button>
                  `
                  : `
                    <button
                      type="button"
                      data-admin-testimonial-action="edit"
                      data-testimonial-id="${escapeHtml(item.id)}"
                      aria-label="Edit testimoni ${escapeHtml(item.authorName)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      data-admin-testimonial-action="ask-delete"
                      data-testimonial-id="${escapeHtml(item.id)}"
                      aria-label="Hapus testimoni ${escapeHtml(item.authorName)}"
                      class="inline-flex h-8 items-center rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/60"
                    >
                      Hapus
                    </button>
                  `
              }
            </div>
          </li>
        `;
      })
      .join('');
  }

  // ==================== GALERI PENYEWA CRUD ====================

  async handleGalleryFormSubmit() {
    const submitBtn = this.elements.galleryForm?.querySelector('button[type="submit"]');
    const editingId = this.elements.galleryIdInput?.value || '';
    const clientName = this.elements.galleryClientInput?.value.trim() || '';
    const rentedUnit = this.elements.galleryUnitInput?.value.trim() || '';
    const caption = this.elements.galleryCaptionInput?.value.trim() || '';
    const image = this.pendingGalleryImage || '';

    if (!image && !clientName && !rentedUnit && !caption) {
      if (this.elements.galleryError) {
        this.elements.galleryError.textContent = 'Upload foto atau isi minimal salah satu keterangan galeri.';
        this.elements.galleryError.classList.remove('hidden');
      }
      return;
    }

    this.elements.galleryError?.classList.add('hidden');

    try {
      if (submitBtn) submitBtn.disabled = true;
      if (editingId) {
        await this.dataManager.updateGalleryItem(editingId, {
          image,
          clientName,
          rentedUnit,
          caption,
        });
        this.resetGalleryForm();
        this.uiController.showToast('Item galeri diperbarui di Firestore.');
      } else {
        await this.dataManager.addGalleryItem({
          image,
          clientName,
          rentedUnit,
          caption,
        });
        this.resetGalleryForm();
        this.uiController.showToast('Foto galeri penyewa ditambahkan ke Firestore.');
      }
    } catch (err) {
      this.uiController.showToast(err.message || 'Gagal menyimpan item galeri.', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  populateGalleryFormForEdit(galleryId) {
    const item = (this.dataManager.getSnapshot().gallery || []).find((g) => g.id === galleryId);
    if (!item) return;

    if (this.elements.galleryFormTitle) {
      this.elements.galleryFormTitle.textContent = 'Edit Item Galeri Penyewa';
    }
    this.elements.cancelGalleryEditBtn?.classList.remove('hidden');
    if (this.elements.galleryIdInput) this.elements.galleryIdInput.value = item.id;
    if (this.elements.galleryClientInput) this.elements.galleryClientInput.value = item.clientName || '';
    if (this.elements.galleryUnitInput) this.elements.galleryUnitInput.value = item.rentedUnit || '';
    if (this.elements.galleryCaptionInput) this.elements.galleryCaptionInput.value = item.caption || '';

    if (this.elements.galleryFileInput) this.elements.galleryFileInput.value = '';
    this.pendingGalleryImage = item.image || '';
    this.updateGalleryPreview(this.pendingGalleryImage);
    this.elements.galleryClientInput?.focus();
  }

  resetGalleryForm() {
    if (this.elements.galleryFormTitle) {
      this.elements.galleryFormTitle.textContent = 'Tambah Foto Galeri Penyewa';
    }
    this.elements.cancelGalleryEditBtn?.classList.add('hidden');
    this.elements.galleryError?.classList.add('hidden');
    this.elements.galleryForm?.reset();
    if (this.elements.galleryIdInput) this.elements.galleryIdInput.value = '';
    this.pendingGalleryImage = '';
    this.updateGalleryPreview('');
  }

  renderGalleryList(gallery) {
    const list = Array.isArray(gallery) ? gallery : [];
    if (this.elements.galleryCount) {
      this.elements.galleryCount.textContent = `${list.length} foto`;
    }
    if (!this.elements.galleryList) return;

    if (list.length === 0) {
      this.elements.galleryList.innerHTML = `
        <li class="px-5 py-10 text-center text-sm text-slate-500 dark:text-zinc-400">
          Belum ada foto di galeri penyewa. Seksi galeri otomatis disembunyikan dari halaman utama.
        </li>
      `;
      return;
    }

    this.elements.galleryList.innerHTML = list
      .map((item) => {
        const isConfirming = this.pendingDeleteGalleryId === item.id;
        return `
          <li class="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-center gap-3.5">
              <div class="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800">
                ${
                  item.image
                    ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.clientName || 'Galeri penyewa')}" referrerpolicy="no-referrer" onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden'); this.nextElementSibling.classList.add('flex');" class="h-full w-full object-cover" /><div class="hidden h-full w-full items-center justify-center text-[10px] text-slate-400 dark:text-zinc-500">Tanpa Foto</div>`
                    : `<div class="flex h-full w-full items-center justify-center text-[10px] text-slate-400 dark:text-zinc-500">Tanpa Foto</div>`
                }
              </div>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  ${escapeHtml(item.clientName || item.rentedUnit || 'Dokumentasi Penyewa')}
                </p>
                ${
                  item.rentedUnit && item.clientName
                    ? `<p class="mt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-400">${escapeHtml(item.rentedUnit)}</p>`
                    : ''
                }
                ${
                  item.caption
                    ? `<p class="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-zinc-400">${escapeHtml(item.caption)}</p>`
                    : ''
                }
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              ${
                isConfirming
                  ? `
                    <button
                      type="button"
                      data-admin-gallery-action="confirm-delete"
                      data-gallery-id="${escapeHtml(item.id)}"
                      class="inline-flex h-8 items-center rounded-md bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      data-admin-gallery-action="cancel-delete"
                      data-gallery-id="${escapeHtml(item.id)}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Batal
                    </button>
                  `
                  : `
                    <button
                      type="button"
                      data-admin-gallery-action="edit"
                      data-gallery-id="${escapeHtml(item.id)}"
                      aria-label="Edit galeri ${escapeHtml(item.clientName || 'item')}"
                      class="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      data-admin-gallery-action="ask-delete"
                      data-gallery-id="${escapeHtml(item.id)}"
                      aria-label="Hapus galeri ${escapeHtml(item.clientName || 'item')}"
                      class="inline-flex h-8 items-center rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/60"
                    >
                      Hapus
                    </button>
                  `
              }
            </div>
          </li>
        `;
      })
      .join('');
  }
}
