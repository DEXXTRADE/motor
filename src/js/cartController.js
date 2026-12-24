/**
 * CartController
 * Mengelola Modal Keranjang Belanja, stepper kuantitas, perhitungan durasi hari sewa,
 * validasi formulir pemesan, dan pembuatan link WhatsApp `https://wa.me/...`.
 */

import {
  buildWhatsAppOrder,
  calculateCartTotals,
  calculateRentalDays,
  DEFAULT_CHECKOUT_CONFIG,
  escapeHtml,
  formatLocalDateInput,
  formatRupiah,
  normalizeCheckoutConfig,
  validateCheckoutForm,
} from './logic.js';
import { getCategoryFallbackAsset, resolveAssetUrl } from './assets.js';
import { t, translateDefaultText } from './i18n.js';

export class CartController {
  /**
   * @param {import('./dataManager.js').DataManager} dataManager
   * @param {import('./uiController.js').UIController} uiController
   */
  constructor(dataManager, uiController) {
    this.dataManager = dataManager;
    this.uiController = uiController;
    this.lastGeneratedMessage = '';
    this.lastCheckoutConfigKey = '';

    this.elements = {
      modal: document.getElementById('cart-modal'),
      modalTitle: document.getElementById('cart-modal-title'),
      modalSubtitle: document.getElementById('cart-modal-subtitle'),
      openBtn: document.getElementById('open-cart-btn'),
      closeBtn: document.getElementById('close-cart-btn'),
      browseBtn: document.getElementById('cart-browse-btn'),
      emptyView: document.getElementById('cart-empty-view'),
      contentView: document.getElementById('cart-content-view'),
      itemsList: document.getElementById('cart-items-list'),
      clearBtn: document.getElementById('clear-cart-btn'),
      rentalDaysInput: document.getElementById('rental-days-input'),
      dailySubtotal: document.getElementById('cart-daily-subtotal'),
      grandTotal: document.getElementById('cart-grand-total'),
      form: document.getElementById('checkout-form'),
      formTitle: document.getElementById('checkout-form-title'),
      labelCustomerName: document.getElementById('label-customer-name'),
      customerName: document.getElementById('customer-name'),
      labelCustomerWa: document.getElementById('label-customer-wa'),
      customerWa: document.getElementById('customer-wa'),
      labelPickupDate: document.getElementById('label-pickup-date'),
      pickupDate: document.getElementById('pickup-date'),
      labelReturnDate: document.getElementById('label-return-date'),
      returnDate: document.getElementById('return-date'),
      labelPickupMethod: document.getElementById('label-pickup-method'),
      pickupMethod: document.getElementById('pickup-method'),
      notesGroup: document.getElementById('checkout-notes-group'),
      labelNotes: document.getElementById('label-checkout-notes'),
      notesInput: document.getElementById('checkout-notes'),
      submitBtn: document.getElementById('submit-checkout-btn'),
      errorBox: document.getElementById('checkout-error-box'),
      successBox: document.getElementById('checkout-success-box'),
      previewText: document.getElementById('checkout-preview-text'),
      waDirectLink: document.getElementById('checkout-wa-direct-link'),
      copyOrderBtn: document.getElementById('copy-order-btn'),
    };

    this.initDefaultDates();
    this.bindEvents();
  }

  initDefaultDates() {
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const todayStr = formatLocalDateInput(today);
    const tomorrowStr = formatLocalDateInput(tomorrow);

    if (this.elements.pickupDate) {
      this.elements.pickupDate.min = todayStr;
      if (!this.elements.pickupDate.value) {
        this.elements.pickupDate.value = todayStr;
      }
    }
    if (this.elements.returnDate) {
      this.elements.returnDate.min = this.elements.pickupDate?.value || todayStr;
      if (!this.elements.returnDate.value) {
        this.elements.returnDate.value = tomorrowStr;
      }
    }
  }

  bindEvents() {
    this.elements.openBtn?.addEventListener('click', () => this.openModal());
    this.elements.closeBtn?.addEventListener('click', () => this.closeModal());
    this.elements.browseBtn?.addEventListener('click', () => {
      this.closeModal();
      document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
    });

    // Tutup modal saat klik backdrop atau Escape
    this.elements.modal?.addEventListener('click', (e) => {
      if (e.target === this.elements.modal) this.closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.elements.modal && !this.elements.modal.classList.contains('hidden')) {
        this.closeModal();
      }
    });

    // Stepper jumlah item & hapus item di dalam keranjang
    this.elements.itemsList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cart-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-cart-action');
      const productId = btn.getAttribute('data-product-id');
      if (!productId) return;

      if (action === 'inc') {
        this.dataManager.updateCartItemQty(productId, 1);
      } else if (action === 'dec') {
        this.dataManager.updateCartItemQty(productId, -1);
      } else if (action === 'remove') {
        this.dataManager.removeCartItem(productId);
      }
    });

    this.elements.clearBtn?.addEventListener('click', () => {
      this.dataManager.clearCart();
      this.hideFeedback();
    });

    // Perubahan manual jumlah hari sewa
    this.elements.rentalDaysInput?.addEventListener('input', (e) => {
      const maxDays =
        this.dataManager.getSnapshot().settings?.checkoutConfig?.maxRentalDays ||
        DEFAULT_CHECKOUT_CONFIG.maxRentalDays;
      const val = Math.max(1, Math.min(maxDays, Number(e.target.value) || 1));
      this.dataManager.setRentalDays(val);
    });

    // Otomatis hitung durasi hari sewa saat Tanggal Ambil & Kembali berubah
    const syncDaysFromDates = (changedEl) => {
      const start = this.elements.pickupDate?.value;
      let end = this.elements.returnDate?.value;
      if (start && this.elements.returnDate) {
        this.elements.returnDate.min = start;
        if (changedEl === this.elements.pickupDate && (!end || end < start)) {
          const baseDate = new Date(`${start}T00:00:00`);
          if (!Number.isNaN(baseDate.getTime())) {
            const nextDay = new Date(baseDate.getTime() + 24 * 60 * 60 * 1000);
            end = formatLocalDateInput(nextDay);
            this.elements.returnDate.value = end;
          }
        }
      }
      if (start && end && end >= start) {
        const computed = calculateRentalDays(start, end);
        this.dataManager.setRentalDays(computed);
      }
    };
    this.elements.pickupDate?.addEventListener('change', () => syncDaysFromDates(this.elements.pickupDate));
    this.elements.returnDate?.addEventListener('change', () => syncDaysFromDates(this.elements.returnDate));

    // Submit Checkout WhatsApp
    this.elements.form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCheckoutSubmit();
    });

    // Salin teks ringkasan pesanan ke clipboard
    this.elements.copyOrderBtn?.addEventListener('click', async () => {
      if (!this.lastGeneratedMessage) return;
      const lang = this.uiController.getLanguage();
      try {
        await navigator.clipboard.writeText(this.lastGeneratedMessage);
        this.uiController.showToast(t(lang, 'cart.copySuccess'));
      } catch {
        this.uiController.showToast(t(lang, 'cart.copyError'), 'error');
      }
    });
  }

  refreshLanguage() {
    this.lastCheckoutConfigKey = '';
    this.render(this.dataManager.getSnapshot());
  }

  openModal() {
    this.hideFeedback();
    this.render(this.dataManager.getSnapshot());
    this.elements.modal?.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  closeModal() {
    this.elements.modal?.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  hideFeedback() {
    this.elements.errorBox?.classList.add('hidden');
    if (this.elements.errorBox) this.elements.errorBox.textContent = '';
    this.elements.successBox?.classList.add('hidden');
  }

  renderCheckoutConfig(rawConfig) {
    const lang = this.uiController.getLanguage();
    const cfg = normalizeCheckoutConfig(rawConfig, DEFAULT_CHECKOUT_CONFIG);
    const key = `${lang}:${JSON.stringify(cfg)}`;
    if (key === this.lastCheckoutConfigKey) return cfg;
    this.lastCheckoutConfigKey = key;

    if (this.elements.modalTitle) {
      this.elements.modalTitle.textContent = translateDefaultText(lang, cfg.modalTitle);
    }
    if (this.elements.modalSubtitle) {
      this.elements.modalSubtitle.textContent = translateDefaultText(lang, cfg.modalSubtitle);
      this.elements.modalSubtitle.classList.toggle('hidden', !cfg.modalSubtitle);
    }
    if (this.elements.formTitle) {
      this.elements.formTitle.textContent = translateDefaultText(lang, cfg.formTitle);
    }
    if (this.elements.labelCustomerName) {
      this.elements.labelCustomerName.textContent = translateDefaultText(lang, cfg.customerNameLabel);
    }
    if (this.elements.customerName) {
      this.elements.customerName.placeholder = translateDefaultText(lang, cfg.customerNamePlaceholder);
    }
    if (this.elements.labelCustomerWa) {
      this.elements.labelCustomerWa.textContent = translateDefaultText(lang, cfg.customerWaLabel);
    }
    if (this.elements.customerWa) {
      this.elements.customerWa.placeholder = translateDefaultText(lang, cfg.customerWaPlaceholder);
    }
    if (this.elements.labelPickupDate) {
      this.elements.labelPickupDate.textContent = translateDefaultText(lang, cfg.pickupDateLabel);
    }
    if (this.elements.labelReturnDate) {
      this.elements.labelReturnDate.textContent = translateDefaultText(lang, cfg.returnDateLabel);
    }
    if (this.elements.labelPickupMethod) {
      this.elements.labelPickupMethod.textContent = translateDefaultText(lang, cfg.pickupMethodLabel);
    }
    if (this.elements.rentalDaysInput) {
      this.elements.rentalDaysInput.max = String(cfg.maxRentalDays);
    }
    if (this.elements.submitBtn) {
      this.elements.submitBtn.textContent = translateDefaultText(lang, cfg.submitButtonLabel);
    }

    if (this.elements.pickupMethod) {
      const prevValue = this.elements.pickupMethod.value;
      this.elements.pickupMethod.innerHTML = cfg.pickupMethods
        .map(
          (method) =>
            `<option value="${escapeHtml(method)}">${escapeHtml(translateDefaultText(lang, method))}</option>`
        )
        .join('');
      if (prevValue && cfg.pickupMethods.includes(prevValue)) {
        this.elements.pickupMethod.value = prevValue;
      } else if (cfg.pickupMethods.length > 0) {
        this.elements.pickupMethod.value = cfg.pickupMethods[0];
      }
    }

    if (this.elements.notesGroup) {
      this.elements.notesGroup.classList.toggle('hidden', !cfg.notesEnabled);
    }
    if (this.elements.labelNotes) {
      const notesLabelText = translateDefaultText(lang, cfg.notesLabel);
      this.elements.labelNotes.textContent = cfg.notesRequired
        ? `${notesLabelText} *`
        : `${notesLabelText} ${t(lang, 'cart.notesOptionalSuffix')}`;
    }
    if (this.elements.notesInput) {
      this.elements.notesInput.placeholder = translateDefaultText(lang, cfg.notesPlaceholder);
      this.elements.notesInput.required = Boolean(cfg.notesEnabled && cfg.notesRequired);
    }

    return cfg;
  }

  render(snapshot) {
    const { cart, settings } = snapshot;
    const checkoutConfig = this.renderCheckoutConfig(settings?.checkoutConfig);
    const isEmpty = cart.items.length === 0;

    if (this.elements.emptyView && this.elements.contentView) {
      this.elements.emptyView.classList.toggle('hidden', !isEmpty);
      this.elements.contentView.classList.toggle('hidden', isEmpty);
    }

    if (isEmpty) return;

    const totals = calculateCartTotals(cart.items, cart.rentalDays, checkoutConfig.maxRentalDays);

    if (this.elements.rentalDaysInput && document.activeElement !== this.elements.rentalDaysInput) {
      this.elements.rentalDaysInput.value = String(totals.rentalDays);
    }
    if (this.elements.dailySubtotal) {
      this.elements.dailySubtotal.textContent = formatRupiah(totals.dailySubtotal);
    }
    if (this.elements.grandTotal) {
      this.elements.grandTotal.textContent = formatRupiah(totals.grandTotal);
    }

    if (this.elements.itemsList) {
      const lang = this.uiController.getLanguage();
      this.elements.itemsList.innerHTML = cart.items
        .map((item) => {
          const itemDaily = item.pricePerDay * item.qty;
          const fallbackImg = getCategoryFallbackAsset(item.category);
          const thumbSrc = resolveAssetUrl(item.image, fallbackImg);
          const priceLine = t(lang, 'cart.unitPerDay', {
            price: formatRupiah(item.pricePerDay),
            qty: item.qty,
            subtotal: formatRupiah(itemDaily),
          });
          return `
            <li class="flex items-center justify-between gap-3 py-3.5">
              <div class="flex min-w-0 flex-1 items-center gap-3">
                <div class="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800">
                  <img
                    src="${escapeHtml(thumbSrc)}"
                    data-fallback="${escapeHtml(fallbackImg)}"
                    alt="${escapeHtml(item.name)}"
                    referrerpolicy="no-referrer"
                    onerror="if (!this.dataset.retriedFallback && this.dataset.fallback && this.src !== this.dataset.fallback) { this.dataset.retriedFallback = '1'; this.src = this.dataset.fallback; } else { this.classList.add('hidden'); }"
                    class="h-full w-full object-cover"
                  />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeHtml(item.name)}</p>
                  <p class="mt-0.5 font-mono text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    ${escapeHtml(priceLine)}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <div class="inline-flex items-center rounded-lg border border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-950">
                  <button
                    type="button"
                    data-cart-action="dec"
                    data-product-id="${escapeHtml(item.productId)}"
                    aria-label="${escapeHtml(t(lang, 'cart.decAria', { name: item.name }))}"
                    class="flex h-8 w-8 items-center justify-center text-sm font-semibold text-zinc-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    -
                  </button>
                  <span class="w-8 text-center font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    ${item.qty}
                  </span>
                  <button
                    type="button"
                    data-cart-action="inc"
                    data-product-id="${escapeHtml(item.productId)}"
                    aria-label="${escapeHtml(t(lang, 'cart.incAria', { name: item.name }))}"
                    class="flex h-8 w-8 items-center justify-center text-sm font-semibold text-zinc-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  data-cart-action="remove"
                  data-product-id="${escapeHtml(item.productId)}"
                  aria-label="${escapeHtml(t(lang, 'cart.removeAria', { name: item.name }))}"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 dark:text-zinc-500 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                >
                  <svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </li>
          `;
        })
        .join('');
    }
  }

  handleCheckoutSubmit() {
    const snapshot = this.dataManager.getSnapshot();
    const checkoutConfig = normalizeCheckoutConfig(
      snapshot.settings?.checkoutConfig,
      DEFAULT_CHECKOUT_CONFIG
    );
    const formValues = {
      customerName: this.elements.customerName?.value || '',
      customerWa: this.elements.customerWa?.value || '',
      pickupDate: this.elements.pickupDate?.value || '',
      returnDate: this.elements.returnDate?.value || '',
      pickupMethod: this.elements.pickupMethod?.value || '',
      notes: checkoutConfig.notesEnabled ? this.elements.notesInput?.value || '' : '',
      rentalDays: Number(this.elements.rentalDaysInput?.value || snapshot.cart.rentalDays),
    };

    const lang = this.uiController.getLanguage();
    const localizedNotesLabel = translateDefaultText(lang, checkoutConfig.notesLabel);
    const localizedConfigForValidation = {
      ...checkoutConfig,
      notesLabel: localizedNotesLabel,
    };

    const validation = validateCheckoutForm(formValues, snapshot.cart.items, localizedConfigForValidation, {
      emptyCart: t(lang, 'val.emptyCart'),
      nameShort: t(lang, 'val.nameShort'),
      waInvalid: t(lang, 'val.waInvalid'),
      pickupDateRequired: t(lang, 'val.pickupDateRequired'),
      returnDateRequired: t(lang, 'val.returnDateRequired'),
      dateOrder: t(lang, 'val.dateOrder'),
      pickupMethodRequired: t(lang, 'val.pickupMethodRequired'),
      notesRequired: t(lang, 'val.notesRequired'),
      minDays: t(lang, 'val.minDays'),
    });

    if (!validation.valid) {
      if (this.elements.errorBox) {
        this.elements.errorBox.textContent = validation.errors.join(' ');
        this.elements.errorBox.classList.remove('hidden');
      }
      this.elements.successBox?.classList.add('hidden');
      return;
    }

    this.elements.errorBox?.classList.add('hidden');

    const { message, url } = buildWhatsAppOrder({
      brandName: snapshot.settings.brandName,
      adminPhone: snapshot.settings.adminWhatsApp,
      cartItems: snapshot.cart.items,
      rentalDays: formValues.rentalDays,
      maxRentalDays: checkoutConfig.maxRentalDays,
      customerName: formValues.customerName,
      customerWa: formValues.customerWa,
      pickupDate: formValues.pickupDate,
      returnDate: formValues.returnDate,
      pickupMethod: translateDefaultText(lang, formValues.pickupMethod),
      notes: formValues.notes,
      notesLabel: localizedNotesLabel,
      waMessageIntro: translateDefaultText(lang, checkoutConfig.waMessageIntro),
      waMessageClosing: translateDefaultText(lang, checkoutConfig.waMessageClosing),
      labels: {
        greetingHeader: t(lang, 'wa.greetingHeader'),
        sectionCustomer: t(lang, 'wa.sectionCustomer'),
        fieldName: t(lang, 'wa.fieldName'),
        fieldWa: t(lang, 'wa.fieldWa'),
        fieldPickupDate: t(lang, 'wa.fieldPickupDate'),
        fieldReturnDate: t(lang, 'wa.fieldReturnDate'),
        fieldDuration: t(lang, 'wa.fieldDuration'),
        fieldMethod: t(lang, 'wa.fieldMethod'),
        defaultNotesLabel: t(lang, 'wa.defaultNotesLabel'),
        sectionItems: t(lang, 'wa.sectionItems'),
        itemLine: t(lang, 'wa.itemLine'),
        sectionSummary: t(lang, 'wa.sectionSummary'),
        fieldDailyRate: t(lang, 'wa.fieldDailyRate'),
        fieldTotal: t(lang, 'wa.fieldTotal'),
        daysWord: t(lang, 'wa.daysWord'),
        perDayUnit: t(lang, 'wa.perDayUnit'),
      },
    });

    this.lastGeneratedMessage = message;

    if (this.elements.previewText) {
      this.elements.previewText.textContent = message;
    }
    if (this.elements.waDirectLink) {
      this.elements.waDirectLink.href = url;
    }
    this.elements.successBox?.classList.remove('hidden');

    // Membuka tautan wa.me via elemen anchor baru (aman dari pemblokiran window.open)
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
