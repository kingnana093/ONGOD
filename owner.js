/**
 * OWNER DASHBOARD - On_God's Jersey Centre
 * Manages a local inventory list using localStorage.
 */
(function () {
  'use strict';

  if (window.OwnerAuth && !window.OwnerAuth.isAuthenticated()) return;

  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  var STORAGE_KEY = 'ongods_owner_inventory_v1';
  var SETTINGS_KEY = 'ongods_owner_settings_v1';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function safeInt(n, fallback) {
    var v = parseInt(n, 10);
    return isFinite(v) ? v : (fallback || 0);
  }

  function defaultInventory() {
    return [
      { id: 'p1', category: 'club', country: 'spain', team: 'FC Barcelona', name: 'FC Barcelona 2024/25 Home Jersey', type: 'Home', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available', images: ['assets/jerseys/barca-cutout.png'] },
      { id: 'p2', category: 'club', country: 'spain', team: 'FC Barcelona', name: 'FC Barcelona 2024/25 Away Jersey', type: 'Away', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p3', category: 'club', country: 'spain', team: 'FC Barcelona', name: 'FC Barcelona 2024/25 Third Jersey', type: 'Third', price: 320, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p4', category: 'club', country: 'spain', team: 'Real Madrid', name: 'Real Madrid 2024/25 Home Jersey', type: 'Home', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p5', category: 'club', country: 'spain', team: 'Real Madrid', name: 'Real Madrid 2024/25 Away Jersey', type: 'Away', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p6', category: 'club', country: 'spain', team: 'Real Madrid', name: 'Real Madrid 2024/25 Third Jersey', type: 'Third', price: 320, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p7', category: 'national', country: 'ghana', team: 'Ghana', name: 'Ghana Black Stars Home Jersey', type: 'Home', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p8', category: 'national', country: 'ghana', team: 'Ghana', name: 'Ghana Black Stars Away Jersey', type: 'Away', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p9', category: 'national', country: 'nigeria', team: 'Nigeria', name: 'Nigeria Super Eagles Home Jersey', type: 'Home', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' },
      { id: 'p10', category: 'national', country: 'england', team: 'England', name: 'England Home Jersey', type: 'Home', price: 350, sizes: 'S, M, L, XL, XXL', status: 'available' }
    ];
  }

  function defaultSettings() {
    return {
      storeName: "On_God's Jersey Centre",
      whatsapp: '233240000000',
      phoneDisplay: '+233 24 000 0000',
      email: 'orders@ongodsjerseycentre.demo'
    };
  }

  function loadInventory() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (Array.isArray(data)) return data;
    } catch (e) {}
    var seeded = defaultInventory();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded)); } catch (e) {}
    return seeded;
  }

  function saveInventory(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSettings() {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === 'object') return data;
    } catch (e) {}
    return defaultSettings();
  }

  function saveSettings(settings) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  function countryLabel(key) {
    var labels = {
      spain: 'Spain', ghana: 'Ghana', nigeria: 'Nigeria', england: 'England', other: 'Other'
    };
    if (!key) return '—';
    return labels[key] || (key.charAt(0).toUpperCase() + key.slice(1));
  }

  function categoryLabel(key) {
    return key === 'club' ? 'Club' : (key === 'national' ? 'National' : '—');
  }

  function statusBadge(status) {
    var isAvailable = status !== 'out';
    return '<span class="status-badge ' + (isAvailable ? 'status-available' : 'status-out') + '">' +
      (isAvailable ? 'Available' : 'Out of stock') + '</span>';
  }

  // -------------------------
  // Jersey images
  // -------------------------
  var MAX_IMAGES = 3;
  var MAX_FILE_SIZE = 5 * 1024 * 1024;
  var MAX_DIMENSION = 1200;
  var pendingImages = [];

  function getImages(item) {
    if (!item) return [];
    if (Array.isArray(item.images)) return item.images.filter(Boolean);
    if (item.image) return [item.image];
    return [];
  }

  function imageCell(item) {
    var images = getImages(item);
    if (images.length === 0) {
      return '<span class="owner-no-image">No image</span>';
    }
    var src = escapeHtml(images[0]);
    var count = images.length > 1
      ? '<span class="owner-thumb-count">+' + (images.length - 1) + '</span>'
      : '';
    return '<span class="owner-thumb-wrap">' +
      '<img class="owner-thumb" src="' + src + '" alt="' + escapeHtml(item.name || 'Jersey') + '">' +
      count +
      '</span>';
  }

  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('Please choose an image file.'));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        reject(new Error('That image is larger than 5MB. Please choose a smaller file.'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read that image.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Could not load that image.')); };
        img.onload = function () {
          var width = img.width;
          var height = img.height;
          var scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
          var w = Math.max(1, Math.round(width * scale));
          var h = Math.max(1, Math.round(height * scale));

          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          var output = canvas.toDataURL('image/jpeg', 0.82);
          resolve(output);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function setImageError(message) {
    if (addError) addError.textContent = message;
  }

  function clearImageError() {
    if (addError && pendingImages.length === 0) addError.textContent = '';
  }

  function renderImagePreviews() {
    var grid = qs('#new-image-previews');
    var hidden = qs('#new-image-data');
    if (!grid || !hidden) return;

    grid.innerHTML = pendingImages.map(function (src, index) {
      return '<div class="image-preview">' +
        '<img src="' + escapeHtml(src) + '" alt="Jersey image ' + (index + 1) + ' preview">' +
        '<button type="button" class="image-preview-remove" data-image-index="' + index + '" aria-label="Remove image ' + (index + 1) + '">&times;</button>' +
        '<span class="image-preview-label">Image ' + (index + 1) + '</span>' +
        '</div>';
    }).join('');

    hidden.value = JSON.stringify(pendingImages);
  }

  function resetPendingImages() {
    pendingImages = [];
    var input = qs('#new-images');
    if (input) input.value = '';
    renderImagePreviews();
  }

  async function handleSelectedImages(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (files.length === 0) return;

    var remaining = MAX_IMAGES - pendingImages.length;
    if (remaining <= 0) {
      setImageError('You can upload a maximum of 3 jersey images.');
      return;
    }
    if (files.length > remaining) {
      setImageError('Only ' + remaining + ' more image' + (remaining === 1 ? '' : 's') + ' can be added.');
      files = files.slice(0, remaining);
    }

    for (var i = 0; i < files.length; i += 1) {
      try {
        var compressed = await compressImageFile(files[i]);
        pendingImages.push(compressed);
      } catch (err) {
        setImageError(err.message || 'Could not add that image.');
      }
    }
    clearImageError();
    renderImagePreviews();
  }

  function renderStats(items) {
    var total = items.length;
    var available = items.filter(function (i) { return i.status !== 'out'; }).length;
    var club = items.filter(function (i) { return i.category === 'club'; }).length;
    var national = items.filter(function (i) { return i.category === 'national'; }).length;

    var totalEl = qs('#stat-total');
    var availableEl = qs('#stat-available');
    var clubEl = qs('#stat-club');
    var nationalEl = qs('#stat-national');
    if (totalEl) totalEl.textContent = String(total);
    if (availableEl) availableEl.textContent = String(available);
    if (clubEl) clubEl.textContent = String(club);
    if (nationalEl) nationalEl.textContent = String(national);
  }

  function getFilteredItems(items) {
    var catFilter = qs('#owner-filter-category') ? qs('#owner-filter-category').value : 'all';
    var countryFilter = qs('#owner-filter-country') ? qs('#owner-filter-country').value : 'all';
    var search = qs('#owner-search') ? qs('#owner-search').value.toLowerCase().trim() : '';

    return items.filter(function (item) {
      var catMatch = catFilter === 'all' || item.category === catFilter;
      var countryMatch = countryFilter === 'all' || item.country === countryFilter;
      var haystack = ((item.name || '') + ' ' + (item.team || '') + ' ' + (item.type || '')).toLowerCase();
      var searchMatch = !search || haystack.indexOf(search) !== -1;
      return catMatch && countryMatch && searchMatch;
    });
  }

  function renderTable(items) {
    var body = qs('#inventory-body');
    var empty = qs('#inventory-empty');
    var count = qs('#owner-inventory-count');
    if (!body) return;

    var filtered = getFilteredItems(items);
    if (count) count.textContent = String(filtered.length);
    if (empty) empty.hidden = filtered.length !== 0;

    if (filtered.length === 0) {
      body.innerHTML = '';
      return;
    }

    body.innerHTML = filtered.map(function (item) {
      var id = escapeHtml(item.id);
      var name = escapeHtml(item.name);
      var team = escapeHtml(item.team || '—');
      var type = escapeHtml(item.type || '—');
      var price = escapeHtml(item.price);
      var category = escapeHtml(categoryLabel(item.category));
      var country = escapeHtml(countryLabel(item.country));
      var status = item.status === 'out' ? 'out' : 'available';
      var toggleLabel = status === 'available' ? 'Mark Out' : 'Mark Available';
      var toggleClass = status === 'available' ? 'owner-btn-soft' : 'owner-btn-primary';

      return '<tr>' +
        '<td>' + imageCell(item) + '</td>' +
        '<td><strong>' + name + '</strong><br><span class="owner-cell-muted">' + team + '</span></td>' +
        '<td><span class="owner-tag owner-tag-' + (item.category === 'club' ? 'club' : 'national') + '">' + category + '</span></td>' +
        '<td>' + country + '</td>' +
        '<td>' + type + '</td>' +
        '<td>GH₵' + price + '</td>' +
        '<td>' + statusBadge(status) + '</td>' +
        '<td>' +
          '<div class="owner-row-actions">' +
            '<button type="button" class="btn btn-small ' + toggleClass + '" data-action="toggle" data-id="' + id + '">' + toggleLabel + '</button>' +
            '<button type="button" class="btn btn-small btn-danger" data-action="delete" data-id="' + id + '">Delete</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function renderAll() {
    var items = loadInventory();
    renderStats(items);
    renderTable(items);
  }

  function createId() {
    return 'j-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // -------------------------
  // Table actions (toggle/delete)
  // -------------------------
  var inventoryBody = qs('#inventory-body');
  if (inventoryBody) {
    inventoryBody.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-action]');
      if (!btn) return;

      var id = btn.getAttribute('data-id');
      var action = btn.getAttribute('data-action');
      var items = loadInventory();
      var index = items.findIndex(function (item) { return item.id === id; });
      if (index === -1) return;

      if (action === 'toggle') {
        items[index].status = items[index].status === 'out' ? 'available' : 'out';
      } else if (action === 'delete') {
        var name = items[index].name || 'this jersey';
        if (!window.confirm('Delete "' + name + '" from your inventory?')) return;
        items.splice(index, 1);
      }

      saveInventory(items);
      renderAll();
    });
  }

  // Filters
  ['#owner-filter-category', '#owner-filter-country', '#owner-search'].forEach(function (sel) {
    var el = qs(sel);
    if (el) {
      el.addEventListener('change', function () { renderTable(loadInventory()); });
      if (sel === '#owner-search') el.addEventListener('input', function () { renderTable(loadInventory()); });
    }
  });

  // Reset demo data
  var resetBtn = qs('#reset-inventory-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (!window.confirm('Reset the inventory to the demo jerseys? Your local changes will be removed.')) return;
      var seeded = defaultInventory();
      saveInventory(seeded);
      renderAll();
    });
  }
  // -------------------------
  // Add jersey form
  // -------------------------
  var addForm = qs('#add-jersey-form');
  var addError = qs('#add-form-error');

  function showAddError(message, fieldId) {
    if (addError) addError.textContent = message;
    if (fieldId) {
      var el = qs('#' + fieldId);
      if (el) {
        el.classList.add('has-error');
        try { el.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      }
    }
  }

  var imageInput = qs('#new-images');
  if (imageInput) {
    imageInput.addEventListener('change', function () {
      handleSelectedImages(imageInput.files);
    });
  }

  var previewGrid = qs('#new-image-previews');
  if (previewGrid) {
    previewGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-image-index]');
      if (!btn) return;
      var index = parseInt(btn.getAttribute('data-image-index'), 10);
      if (isFinite(index)) {
        pendingImages.splice(index, 1);
        renderImagePreviews();
        clearImageError();
      }
    });
  }

  renderImagePreviews();

  if (addForm) {
    addForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (addError) addError.textContent = '';
      qsa('.field-input', addForm).forEach(function (el) { el.classList.remove('has-error'); });

      var category = qs('#new-category') ? qs('#new-category').value : 'club';
      var countryKey = qs('#new-country') ? qs('#new-country').value : 'spain';
      var countryCustom = qs('#new-country-custom') ? qs('#new-country-custom').value.trim() : '';
      var team = qs('#new-team') ? qs('#new-team').value.trim() : '';
      var name = qs('#new-name') ? qs('#new-name').value.trim() : '';
      var type = qs('#new-type') ? qs('#new-type').value : 'Home';
      var price = qs('#new-price') ? parseInt(qs('#new-price').value, 10) : NaN;
      var sizes = qs('#new-sizes') ? qs('#new-sizes').value.trim() : 'S, M, L, XL, XXL';
      var status = qs('#new-status') ? qs('#new-status').value : 'available';
      var imagesRaw = qs('#new-image-data') ? qs('#new-image-data').value : '';
      var images = [];
      try { images = imagesRaw ? JSON.parse(imagesRaw) : []; } catch (e) { images = []; }
      if (!Array.isArray(images)) images = [];
      images = images.slice(0, MAX_IMAGES);

      if (countryKey === 'other' && !countryCustom) {
        showAddError('Please type the country name.', 'new-country-custom');
        return;
      }
      if (!team) {
        showAddError('Please enter the team name.', 'new-team');
        return;
      }
      if (!name) {
        showAddError('Please enter the jersey name.', 'new-name');
        return;
      }
      if (!isFinite(price) || price < 0) {
        showAddError('Please enter a valid price in Ghana cedis.', 'new-price');
        return;
      }

      var items = loadInventory();
      items.push({
        id: createId(),
        category: category,
        country: countryKey === 'other' ? countryCustom.toLowerCase().replace(/\s+/g, '-') : countryKey,
        team: team,
        name: name,
        type: type,
        price: price,
        sizes: sizes || 'S, M, L, XL, XXL',
        status: status,
        images: images
      });
      if (!saveInventory(items)) {
        showAddError('Could not save this jersey. Your browser storage may be full — try smaller images or fewer pictures.');
        return;
      }
      renderAll();

      addForm.reset();
      // reset defaults
      var cat = qs('#new-category'); if (cat) cat.value = 'club';
      var country = qs('#new-country'); if (country) country.value = 'spain';
      var st = qs('#new-status'); if (st) st.value = 'available';
      var sz = qs('#new-sizes'); if (sz) sz.value = 'S, M, L, XL, XXL';
      resetPendingImages();

      var inventorySection = qs('#inventory');
      if (inventorySection) inventorySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    qsa('input, select', addForm).forEach(function (el) {
      el.addEventListener('input', function () {
        el.classList.remove('has-error');
        if (addError) addError.textContent = '';
      });
      el.addEventListener('change', function () {
        el.classList.remove('has-error');
        if (addError) addError.textContent = '';
      });
    });
  }

  // -------------------------
  // Settings form
  // -------------------------
  var settingsForm = qs('#settings-form');
  var settingsError = qs('#settings-error');
  var settingsSuccess = qs('#settings-success');

  function updateSettingsPreview(settings) {
    var waLink = qs('#preview-whatsapp');
    var emailLink = qs('#preview-email');

    if (waLink) {
      var num = String(settings.whatsapp || '').replace(/[^0-9]/g, '');
      waLink.href = 'https://wa.me/' + (num || '233240000000');
      waLink.textContent = settings.phoneDisplay || ('+' + num);
    }
    if (emailLink) {
      emailLink.href = 'mailto:' + (settings.email || 'orders@ongodsjerseycentre.demo');
      emailLink.textContent = settings.email || 'orders@ongodsjerseycentre.demo';
    }
  }

  function fillSettingsForm(settings) {
    var store = qs('#set-store-name');
    var wa = qs('#set-whatsapp');
    var phone = qs('#set-phone-display');
    var email = qs('#set-email');
    if (store) store.value = settings.storeName || '';
    if (wa) wa.value = settings.whatsapp || '';
    if (phone) phone.value = settings.phoneDisplay || '';
    if (email) email.value = settings.email || '';
    updateSettingsPreview(settings);
  }

  fillSettingsForm(loadSettings());

  if (settingsForm) {
    settingsForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (settingsError) settingsError.textContent = '';
      if (settingsSuccess) settingsSuccess.textContent = '';
      qsa('.field-input', settingsForm).forEach(function (el) { el.classList.remove('has-error'); });

      var storeName = qs('#set-store-name') ? qs('#set-store-name').value.trim() : '';
      var wa = qs('#set-whatsapp') ? qs('#set-whatsapp').value.trim() : '';
      var phoneDisplay = qs('#set-phone-display') ? qs('#set-phone-display').value.trim() : '';
      var email = qs('#set-email') ? qs('#set-email').value.trim() : '';
      var digitsOnly = wa.replace(/[^0-9]/g, '');

      if (!storeName) {
        if (settingsError) settingsError.textContent = 'Please enter a store name.';
        qs('#set-store-name').classList.add('has-error');
        return;
      }
      if (digitsOnly.length < 9) {
        if (settingsError) settingsError.textContent = 'Please enter a valid WhatsApp number in international format (e.g. 233241234567).';
        qs('#set-whatsapp').classList.add('has-error');
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        if (settingsError) settingsError.textContent = 'Please enter a valid email address.';
        qs('#set-email').classList.add('has-error');
        return;
      }

      var settings = {
        storeName: storeName,
        whatsapp: digitsOnly,
        phoneDisplay: phoneDisplay || ('+' + digitsOnly),
        email: email
      };
      saveSettings(settings);
      updateSettingsPreview(settings);
      if (settingsSuccess) settingsSuccess.textContent = 'Settings saved in this browser.';
    });
  }

  // Footer year
  var yearEl = qs('#footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Initial render
  renderAll();
})();

