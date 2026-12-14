/**
 * ON_GOD'S JERSEY CENTRE - Interactions
 * - Mobile nav
 * - Catalog filtering
 * - Quick view modal
 * - Order form -> WhatsApp / Email
 * - Back to top + footer year
 */
(function () {
  'use strict';

  // -------------------------
  // Config (demo contact info)
  // -------------------------
  var WHATSAPP_NUMBER = '233240000000'; // international format, no +
  var WHATSAPP_NUMBER_DISPLAY = '+233 24 000 0000';
  var ORDER_EMAIL = 'orders@ongodsjerseycentre.demo';
  var STORE_NAME = "On_God's Jersey Centre";

  // -------------------------
  // Helpers
  // -------------------------
  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function safeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  function buildMailtoUrl(subject, body) {
    return 'mailto:' + ORDER_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function setOrderPrefill(jersey, size) {
    var jerseySelect = qs('#order-jersey');
    var sizeSelect = qs('#order-size');
    if (jerseySelect && jersey) {
      // Try to match an existing option; if not present, add a temporary one.
      var match = qsa('option', jerseySelect).find(function (opt) { return opt.value === jersey; });
      if (!match) {
        var opt = document.createElement('option');
        opt.value = jersey;
        opt.textContent = jersey;
        opt.dataset.temp = 'true';
        jerseySelect.appendChild(opt);
      }
      jerseySelect.value = jersey;
    }
    if (sizeSelect && size) {
      var sizeMatch = qsa('option', sizeSelect).find(function (opt) { return opt.value === size; });
      if (sizeMatch) sizeSelect.value = size;
    }
  }

  function scrollToOrder(prefill) {
    var orderSection = qs('#order');
    if (prefill && prefill.jersey) setOrderPrefill(prefill.jersey, prefill.size);
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // Focus the name field a moment later (without causing a jump on browsers that ignore smooth scroll focus)
      window.setTimeout(function () {
        var name = qs('#order-name');
        if (name) {
          try { name.focus({ preventScroll: true }); } catch (e) { /* noop */ }
        }
      }, 350);
    }
  }

  // -------------------------
  // Mobile nav
  // -------------------------
  var navToggle = qs('#nav-toggle');
  var navMenu = qs('#nav-menu');

  function closeMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.classList.remove('active');
    navMenu.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  function openMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.classList.add('active');
    navMenu.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var isOpen = navMenu.classList.contains('open');
      if (isOpen) closeMenu(); else openMenu();
    });

    // Close when clicking a nav link
    qsa('.nav-link', navMenu).forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu();
      });
    });

    // Close when clicking outside
    document.addEventListener('click', function (e) {
      if (!navMenu.classList.contains('open')) return;
      var withinHeader = e.target.closest('.site-header');
      if (!withinHeader) closeMenu();
    });

    // Reset on resize to desktop
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (window.innerWidth > 820) {
          closeMenu();
        }
      }, 100);
    });
  }

  // -------------------------
  // Header shadow on scroll (subtle)
  // -------------------------
  var header = qs('#site-header');
  function handleHeaderScroll() {
    if (!header) return;
    if (window.scrollY > 10) {
      header.style.boxShadow = '0 6px 24px rgba(0,0,0,0.25)';
    } else {
      header.style.boxShadow = 'none';
    }
  }
  window.addEventListener('scroll', handleHeaderScroll, { passive: true });
  handleHeaderScroll();
  // -------------------------
  // Catalog filtering
  // -------------------------
  var filterButtons = qsa('.filter-btn[data-filter]');
  var productCards = qsa('.product-card[data-category]');
  var countryBlocks = qsa('.country-block[data-country-section]');
  var categoryBlocks = qsa('.catalog-category[data-category-section]');
  var catalogCount = qs('#catalog-count-num');

  var activeCategory = 'all';
  var activeCountry = 'all';

  function updateCatalogVisibility() {
    var visibleCount = 0;

    productCards.forEach(function (card) {
      var category = (card.getAttribute('data-category') || '').toLowerCase();
      var country = (card.getAttribute('data-country') || '').toLowerCase();
      var matchCategory = activeCategory === 'all' || category === activeCategory;
      var matchCountry = activeCountry === 'all' || country === activeCountry;
      var match = matchCategory && matchCountry;
      card.classList.toggle('is-hidden', !match);
      if (match) visibleCount += 1;
    });

    // Hide country blocks that have no visible products
    countryBlocks.forEach(function (block) {
      var visibleInBlock = qsa('.product-card:not(.is-hidden)', block).length;
      block.classList.toggle('is-hidden', visibleInBlock === 0);
    });

    // Hide category blocks that have no visible country blocks
    categoryBlocks.forEach(function (block) {
      var visibleCountries = qsa('.country-block:not(.is-hidden)', block).length;
      block.classList.toggle('is-hidden', visibleCountries === 0);
    });

    filterButtons.forEach(function (btn) {
      var group = btn.getAttribute('data-filter-group') || 'category';
      var value = (btn.getAttribute('data-filter') || 'all').toLowerCase();
      var isActive = (group === 'country') ? value === activeCountry : value === activeCategory;
      btn.classList.toggle('active', isActive);
    });

    if (catalogCount) catalogCount.textContent = String(visibleCount);
  }

  function setFilter(group, value) {
    var normalized = (value || 'all').toLowerCase();
    if (group === 'country') {
      activeCountry = normalized;
    } else {
      activeCategory = normalized;
    }
    updateCatalogVisibility();
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var group = btn.getAttribute('data-filter-group') || 'category';
      var value = btn.getAttribute('data-filter') || 'all';
      setFilter(group, value);
    });
  });

  // Footer links that filter the catalog
  qsa('[data-footer-filter-category], [data-footer-filter-country], [data-footer-filter]').forEach(function (link) {
    link.addEventListener('click', function () {
      var cat = link.getAttribute('data-footer-filter-category');
      var country = link.getAttribute('data-footer-filter-country');
      var legacy = link.getAttribute('data-footer-filter');

      if (cat) activeCategory = cat.toLowerCase();
      if (country) activeCountry = country.toLowerCase();

      // Backward compat: old data-footer-filter maps to category or country names
      if (legacy && !cat && !country) {
        var v = legacy.toLowerCase();
        if (v === 'club' || v === 'national' || v === 'all') {
          activeCategory = v;
          if (v === 'all') activeCountry = 'all';
        } else {
          // treat as country or team name; best effort map
          if (v === 'barcelona' || v === 'madrid' || v === 'spain') {
            activeCategory = 'club';
            activeCountry = 'spain';
          } else {
            activeCategory = 'all';
            activeCountry = v;
          }
        }
      }

      updateCatalogVisibility();
    });
  });

  // Initial count sync (in case markup count changes)
  updateCatalogVisibility();

  // -------------------------
  // Quick View Modal
  // -------------------------
  var modal = qs('#product-modal');
  var modalBackdrop = qs('#modal-backdrop');
  var modalClose = qs('#modal-close');
  var modalMedia = qs('#modal-media');
  var modalKicker = qs('#modal-kicker');
  var modalTitle = qs('#modal-title');
  var modalPrice = qs('#modal-price');
  var modalDesc = qs('#modal-desc');
  var modalOrderBtn = qs('#modal-order-btn');
  var modalSizePicker = qs('#modal-size-picker');

  var currentModalProduct = null;
  var currentModalSize = 'L';
  var lastFocusedBeforeModal = null;

  function getProductCardById(productId) {
    var btn = qs('.quick-view-btn[data-product-id="' + CSS.escape(productId) + '"]');
    if (btn) return btn.closest('.product-card');
    return null;
  }

  function getProductData(productId) {
    var card = getProductCardById(productId);
    if (!card) return null;

    var name = card.getAttribute('data-name') || safeText(qs('.product-name', card) && qs('.product-name', card).textContent);
    var price = card.getAttribute('data-price') || safeText(qs('.price', card) && qs('.price', card).textContent);
    var team = safeText(qs('.product-team', card) && qs('.product-team', card).textContent);
    var type = card.getAttribute('data-type') || safeText(qs('.product-type', card) && qs('.product-type', card).textContent);
    var note = safeText(qs('.product-note', card) && qs('.product-note', card).textContent);
    var defaultSize = card.getAttribute('data-default-size') || 'L';
    var media = qs('.jersey-svg-product', card) || qs('.jersey-photo', card);
    var isPhoto = media ? media.classList.contains('jersey-photo') : false;

    return {
      id: productId,
      name: name,
      price: price,
      team: team,
      type: type,
      note: note,
      defaultSize: defaultSize,
      mediaHtml: media ? media.outerHTML : '',
      isPhoto: isPhoto
    };
  }

  function setModalSize(size) {
    currentModalSize = size;
    if (!modalSizePicker) return;
    qsa('.size-option', modalSizePicker).forEach(function (btn) {
      var isMatch = btn.getAttribute('data-size') === size;
      btn.classList.toggle('selected', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  function openModal(productId) {
    var data = getProductData(productId);
    if (!data || !modal) return;

    currentModalProduct = data;
    lastFocusedBeforeModal = document.activeElement;

    if (modalKicker) modalKicker.textContent = (data.team || 'JERSEY').toUpperCase();
    if (modalTitle) modalTitle.textContent = data.name;
    if (modalPrice) modalPrice.textContent = data.price;
    if (modalDesc) {
      var desc = data.note || 'Premium fan jersey with a bold matchday look.';
      // Add a little extra detail
      modalDesc.textContent = desc + ' Available in sizes S to XXL. Message us to confirm availability and delivery.';
    }
    if (modalMedia) {
      modalMedia.innerHTML = '<div class="modal-media-inner">' + data.mediaHtml + '</div>';
      var clonedMedia = qs('svg, img', modalMedia);
      if (clonedMedia) {
        clonedMedia.classList.add(data.isPhoto ? 'jersey-photo-modal' : 'jersey-svg-modal');
      }
    }

    setModalSize(data.defaultSize || 'L');

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    // Focus close button for accessibility
    window.setTimeout(function () {
      if (modalClose) modalClose.focus({ preventScroll: true });
    }, 50);
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    currentModalProduct = null;

    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      try { lastFocusedBeforeModal.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
  }

  // Wire quick view buttons
  qsa('.quick-view-btn[data-product-id]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-product-id');
      if (id) openModal(id);
    });
  });

  // Modal close handlers
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);

  // Size picker
  if (modalSizePicker) {
    qsa('.size-option', modalSizePicker).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var size = btn.getAttribute('data-size');
        if (size) setModalSize(size);
      });
    });
  }

  // Modal order button
  if (modalOrderBtn) {
    modalOrderBtn.addEventListener('click', function () {
      if (!currentModalProduct) return;
      var jersey = currentModalProduct.name;
      var size = currentModalSize || currentModalProduct.defaultSize || 'L';
      closeModal();
      scrollToOrder({ jersey: jersey, size: size });
    });
  }

  // Escape key closes modal/menu
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modal && modal.classList.contains('open')) {
        closeModal();
        return;
      }
      if (navMenu && navMenu.classList.contains('open')) {
        closeMenu();
        if (navToggle) navToggle.focus();
      }
    }
  });
  // -------------------------
  // Product "Order" buttons (cards + featured)
  // -------------------------
  function handleOrderButtonClick(btn) {
    var jersey = btn.getAttribute('data-order') || '';
    var card = btn.closest('.product-card');
    var size = (card && card.getAttribute('data-default-size')) || 'L';
    if (jersey) {
      scrollToOrder({ jersey: jersey, size: size });
    } else {
      scrollToOrder();
    }
  }

  qsa('.order-btn[data-order], .featured-card .btn[data-order]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      handleOrderButtonClick(btn);
    });
  });

  // -------------------------
  // Order form
  // -------------------------
  var orderForm = qs('#order-form');
  var emailOrderBtn = qs('#email-order-btn');
  var formError = qs('#form-error');

  function getFormData() {
    return {
      name: safeText(qs('#order-name') && qs('#order-name').value),
      phone: safeText(qs('#order-phone') && qs('#order-phone').value),
      jersey: safeText(qs('#order-jersey') && qs('#order-jersey').value),
      size: safeText(qs('#order-size') && qs('#order-size').value),
      qty: safeText(qs('#order-qty') && qs('#order-qty').value) || '1',
      location: safeText(qs('#order-location') && qs('#order-location').value),
      notes: safeText(qs('#order-notes') && qs('#order-notes').value)
    };
  }

  function clearFieldErrors() {
    qsa('.field-input', orderForm).forEach(function (el) { el.classList.remove('has-error'); });
    if (formError) formError.textContent = '';
  }

  function showFormError(message, fieldId) {
    if (formError) formError.textContent = message;
    if (fieldId) {
      var field = qs('#' + fieldId);
      if (field) {
        field.classList.add('has-error');
        try { field.focus({ preventScroll: true }); } catch (e) { field.focus(); }
      }
    }
  }

  function validateForm(data) {
    if (!data.name) return { ok: false, message: 'Please enter your name.', field: 'order-name' };
    if (!data.phone) return { ok: false, message: 'Please enter your phone number.', field: 'order-phone' };
    if (!data.jersey) return { ok: false, message: 'Please select a jersey.', field: 'order-jersey' };
    if (!data.size) return { ok: false, message: 'Please select a size.', field: 'order-size' };
    if (!data.location) return { ok: false, message: 'Please enter your delivery location.', field: 'order-location' };
    return { ok: true };
  }

  function buildOrderMessage(data) {
    var lines = [];
    lines.push("Hi " + STORE_NAME + ", I'd like to place an order.");
    lines.push('');
    lines.push('Name: ' + data.name);
    lines.push('Phone: ' + data.phone);
    lines.push('Jersey: ' + data.jersey);
    lines.push('Size: ' + data.size);
    lines.push('Quantity: ' + data.qty);
    lines.push('Delivery location: ' + data.location);
    if (data.notes) {
      lines.push('Notes: ' + data.notes);
    }
    lines.push('');
    lines.push('Please confirm availability and total price. Thank you.');
    return lines.join('\n');
  }

  function buildEmailSubject(data) {
    return 'Jersey Order - ' + data.jersey + ' (' + data.size + ')';
  }

  if (orderForm) {
    orderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldErrors();
      var data = getFormData();
      var validation = validateForm(data);
      if (!validation.ok) {
        showFormError(validation.message, validation.field);
        return;
      }
      var message = buildOrderMessage(data);
      var url = buildWhatsAppUrl(message);
      window.open(url, '_blank', 'noopener');
    });

    // Clear error on input
    qsa('input, select, textarea', orderForm).forEach(function (el) {
      el.addEventListener('input', function () {
        el.classList.remove('has-error');
        if (formError) formError.textContent = '';
      });
      el.addEventListener('change', function () {
        el.classList.remove('has-error');
        if (formError) formError.textContent = '';
      });
    });
  }

  if (emailOrderBtn) {
    emailOrderBtn.addEventListener('click', function () {
      clearFieldErrors();
      var data = getFormData();
      var validation = validateForm(data);
      if (!validation.ok) {
        showFormError(validation.message, validation.field);
        return;
      }
      var subject = buildEmailSubject(data);
      var body = buildOrderMessage(data);
      window.location.href = buildMailtoUrl(subject, body);
    });
  }

  // -------------------------
  // Direct "Order This" buttons on featured cards (also set jersey)
  // -------------------------
  // (Handled above by generic handler; this ensures featured buttons prefill size L)
  qsa('.featured-card .btn[data-order]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var jersey = btn.getAttribute('data-order');
      if (jersey) setOrderPrefill(jersey, 'L');
    });
  });

  // Also handle the hero/catalog buttons that just link to #order (no prefill) - nothing needed.

  // -------------------------
  // Back to top
  // -------------------------
  var backToTop = qs('#back-to-top');
  function handleBackToTop() {
    if (!backToTop) return;
    if (window.scrollY > 700) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }
  }
  window.addEventListener('scroll', handleBackToTop, { passive: true });
  handleBackToTop();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // -------------------------
  // Footer year
  // -------------------------
  var yearEl = qs('#footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // -------------------------
  // Smooth-scroll offset fix for sticky header (native CSS scroll-margin could also work)
  // -------------------------
  // Add scroll-margin-top to anchor targets to account for sticky header
  function applyScrollMargins() {
    var headerH = header ? header.offsetHeight : 80;
    var offset = headerH + 20;
    qsa('section[id], [id="order"], [id="catalog"], [id="featured"], [id="size-guide"], [id="about"], [id="faq"]').forEach(function (el) {
      el.style.scrollMarginTop = offset + 'px';
    });
  }
  applyScrollMargins();
  window.addEventListener('resize', function () {
    // Debounce lightly
    window.clearTimeout(applyScrollMargins._t);
    applyScrollMargins._t = window.setTimeout(applyScrollMargins, 100);
  });

  // -------------------------
  // Accessibility: trap focus inside modal when open
  // -------------------------
  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('open')) return;
    if (e.key !== 'Tab') return;

    var focusable = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
      .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (focusable.length === 0) return;

    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // -------------------------
  // Prefill from "Order This" buttons that carry data-order (featured cards)
  // -------------------------
  // Already handled in the generic click handler; this makes sure the jersey value is set
  // even when the button is inside a featured card without .order-btn class.
  qsa('[data-order]').forEach(function (el) {
    if (el.classList.contains('order-btn')) return; // handled
    if (el.closest('.featured-card')) {
      // handled above
      return;
    }
  });

})();



