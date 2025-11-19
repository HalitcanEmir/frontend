// script.js — simple UI enhancements: search filter and product modal

document.addEventListener('DOMContentLoaded', function () {
  // --- Search filter (only acts when there are product cards) ---
  const searchForm = document.querySelector('.search-bar');
  const productsSection = document.querySelector('.products');

  if (searchForm && productsSection) {
    const input = searchForm.querySelector('input[type="search"]');
    const cards = Array.from(productsSection.querySelectorAll('.product-card'));
    // create search results container
    let resultsEl = document.querySelector('.search-results');
    if (!resultsEl) {
      resultsEl = document.createElement('div');
      resultsEl.className = 'search-results';
      searchForm.parentNode.insertBefore(resultsEl, searchForm.nextSibling);
    }

    function extractPriceFromCard(card) {
      const desc = card.querySelector('p')?.innerText || '';
      const match = desc.match(/(\d+[\.,]?\d*)\s*₺/);
      return match ? Number(match[1].replace(',', '.')) : 0;
    }

    function buildIndex() {
      return cards.map(card => ({
        title: card.querySelector('h3')?.innerText || '',
        desc: card.querySelector('p')?.innerText || '',
        img: card.querySelector('img')?.src || '',
        price: extractPriceFromCard(card),
        card
      }));
    }

    const index = buildIndex();

    function renderSearchResults(q) {
      resultsEl.innerHTML = '';
      const term = q.trim().toLowerCase();
      if (!term) return;
      const matches = index.filter(item => item.title.toLowerCase().includes(term) || item.desc.toLowerCase().includes(term));
      matches.slice(0, 8).forEach(item => {
        const row = document.createElement('div');
        row.className = 'search-result';
        row.innerHTML = `
          <div class="sr-left"><img src="${item.img}" alt="${item.title}"></div>
          <div class="sr-body"><strong class="sr-title">${item.title}</strong><div class="sr-price">${item.price}₺</div></div>
          <div class="sr-action"><button class="sr-add">Sepete ekle</button></div>
        `;
        // clicking title focuses the product card and open modal
        row.querySelector('.sr-title').addEventListener('click', () => {
          item.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          openModal(item.card);
        });
        // add to cart from results
        row.querySelector('.sr-add').addEventListener('click', (e) => {
          e.stopPropagation();
          addItemToCart(item.title, item.price, item.img);
          // show temporary go-to-cart link near search
          let goto = resultsEl.querySelector('.go-to-cart-global');
          if (!goto) {
            goto = document.createElement('a');
            goto.className = 'go-to-cart-global';
            goto.href = 'sepet.html';
            goto.innerText = 'Sepete git';
            resultsEl.insertBefore(goto, resultsEl.firstChild);
          }
          goto.style.display = '';
          clearTimeout(goto._timeout);
          goto._timeout = setTimeout(() => { goto.style.display = 'none'; }, 6000);
        });
        resultsEl.appendChild(row);
      });
    }

    input.addEventListener('input', function () {
      const q = input.value;
      // filter product cards as before
      cards.forEach(card => {
        const text = (card.innerText || '').toLowerCase();
        card.style.display = text.includes(q.trim().toLowerCase()) ? '' : 'none';
      });
      renderSearchResults(q);
    });

    // hide results when clicking outside
    document.addEventListener('click', (e) => {
      if (!searchForm.contains(e.target) && !resultsEl.contains(e.target)) {
        resultsEl.innerHTML = '';
      }
    });

    // --- Product add/create helpers (persist custom products) ---
    function createProductCard(data) {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <div class="product-image"><img src="${data.img || 'https://via.placeholder.com/400x300?text='+encodeURIComponent(data.title)}" alt="${data.title}"></div>
        <h3>${data.title}</h3>
        <p>${data.desc || ''} ${data.price ? 'Fiyat: '+data.price+'₺' : ''}</p>
      `;
      productsSection.appendChild(card);
      // ensure add-to-cart button is attached
      attachAddToCartButtons();
      return card;
    }

    // load saved custom products
    const savedCustom = JSON.parse(localStorage.getItem('customProducts') || '[]');
    if (Array.isArray(savedCustom) && savedCustom.length) {
      savedCustom.forEach(p => {
        const card = createProductCard(p);
        // update internal lists
        cards.push(card);
        index.push({ title: p.title || '', desc: p.desc || '', img: p.img || '', price: Number(p.price||0), card });
      });
    }

    // wire add product form
    const addForm = document.getElementById('add-product-form');
    if (addForm) {
      addForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        const f = ev.target;
        const title = f.title.value.trim() || 'Yeni Ürün';
        const price = Number(f.price.value) || 0;
        const img = f.img.value.trim();
        const desc = f.desc.value.trim();
        const item = { title, price, img, desc };
        // persist
        const cur = JSON.parse(localStorage.getItem('customProducts') || '[]');
        cur.push(item);
        localStorage.setItem('customProducts', JSON.stringify(cur));
        // create card and update indexes
        const card = createProductCard(item);
        cards.push(card);
        index.push({ title: item.title, desc: item.desc, img: item.img, price: item.price, card });
        // reset form
        addForm.reset();
        // focus and feedback
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }

  // --- Product modal ---
  const modal = document.getElementById('product-modal');
  const modalImage = modal && modal.querySelector('.modal-image img');
  const modalTitle = modal && modal.querySelector('.modal-title');
  const modalDesc = modal && modal.querySelector('.modal-desc');
  const modalClose = modal && modal.querySelector('.modal-close');

  function openModal(card) {
    if (!modal) return;
    const img = card.querySelector('img');
    const title = card.querySelector('h3')?.innerText || '';
    const desc = card.querySelector('p')?.innerText || '';
    if (modalImage && img) modalImage.src = img.src;
    if (modalTitle) modalTitle.innerText = title;
    if (modalDesc) modalDesc.innerText = desc;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  // Attach click handlers to cards
  if (productsSection) {
    productsSection.addEventListener('click', function (e) {
      const card = e.target.closest('.product-card');
      if (card) openModal(card);
    });
  }

  // Modal event listeners
  if (modal) {
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });
  }

  // --- Simple shopping cart ---
  const navbar = document.querySelector('.navbar');
  let cart = JSON.parse(localStorage.getItem('cart') || '[]');

  // helper to add item to cart programmatically (used by search results and buttons)
  function addItemToCart(title, price, img) {
    const existing = cart.find(it => it.title === title && it.price == price);
    if (existing) { existing.qty = (existing.qty || 1) + 1; }
    else cart.push({ title, price: price || 0, qty: 1, img });
    saveCart();
    updateCartBadge();
    renderCartPanel();
  }

  function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
  }

  function getTotalCount() {
    return cart.reduce((s, it) => s + (it.qty || 1), 0);
  }

  function updateCartBadge() {
    const badge = document.querySelector('.cart-count');
    if (badge) badge.innerText = getTotalCount();
  }

  function renderCartPanel() {
    const panel = document.getElementById('cart-panel');
    if (!panel) return;
    const list = panel.querySelector('.cart-items');
    const totalEl = panel.querySelector('.cart-total');
    list.innerHTML = '';
    let total = 0;
    cart.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      const price = Number(item.price || 0);
      total += price * (item.qty || 1);
      row.innerHTML = `
        <div class="cart-item-left">
          <img src="${item.img || ''}" alt="${item.title || ''}">
        </div>
        <div class="cart-item-body">
          <strong>${item.title}</strong>
          <div>${item.qty || 1} x ${item.price}₺</div>
        </div>
        <div class="cart-item-actions">
          <button class="remove-item" data-idx="${idx}">Kaldır</button>
        </div>
      `;
      list.appendChild(row);
    });
    totalEl.innerText = total.toFixed(2) + '₺';
  }

  function ensureCartUI() {
    if (!navbar) return;
    if (!document.getElementById('cart-button')) {
      const btn = document.createElement('button');
      btn.id = 'cart-button';
      btn.className = 'cart-button';
      btn.innerHTML = `Sepet (<span class="cart-count">${getTotalCount()}</span>)`;
      navbar.appendChild(btn);
      btn.addEventListener('click', function () {
        const panel = document.getElementById('cart-panel');
        if (panel) panel.classList.toggle('open');
      });
    }

    if (!document.getElementById('cart-panel')) {
      const panel = document.createElement('div');
      panel.id = 'cart-panel';
      panel.className = 'cart-panel';
      panel.innerHTML = `
        <div class="cart-panel-content">
          <button class="cart-panel-close" aria-label="Kapat">✕</button>
          <h3>Sepetiniz</h3>
          <div class="cart-items"></div>
          <div class="cart-footer">Toplam: <span class="cart-total">0₺</span></div>
          <div class="cart-actions"><button class="clear-cart">Sepeti Boşalt</button></div>
        </div>
      `;
      document.body.appendChild(panel);
      panel.querySelector('.cart-panel-close').addEventListener('click', () => panel.classList.remove('open'));
      panel.addEventListener('click', (e) => { if (e.target === panel) panel.classList.remove('open'); });

      panel.addEventListener('click', (e) => {
        if (e.target.matches('.remove-item')) {
          const idx = Number(e.target.dataset.idx);
          cart.splice(idx, 1);
          saveCart();
          renderCartPanel();
          updateCartBadge();
        }
        if (e.target.matches('.clear-cart')) {
          cart = [];
          saveCart();
          renderCartPanel();
          updateCartBadge();
        }
      });
    }
  }

  // Add ``Sepete ekle`` buttons dynamically and wire them
  function attachAddToCartButtons() {
    const products = document.querySelectorAll('.product-card');
    products.forEach(card => {
      if (card.querySelector('.add-to-cart')) return; // already added
        // create a button instead of immediate link
        const btn = document.createElement('button');
        btn.className = 'add-to-cart';
        btn.type = 'button';
        btn.innerText = 'Sepete ekle';
        card.appendChild(btn);
        btn.addEventListener('click', function (e) {
          e.stopPropagation(); // prevent opening product modal
          const title = card.querySelector('h3')?.innerText || 'Ürün';
          const desc = card.querySelector('p')?.innerText || '';
          const img = card.querySelector('img')?.src || '';
          // try to extract price like "Fiyat: 199₺"
          let price = 0;
          const match = desc.match(/(\d+[\.,]?\d*)\s*₺/);
          if (match) price = Number(match[1].replace(',', '.'));
          // use helper
          addItemToCart(title, price, img);
          // feedback on button
          btn.innerText = 'Eklendi ✓';
          setTimeout(() => btn.innerText = 'Sepete ekle', 900);

          // show temporary "Sepete git" link next to button
          let goto = card.querySelector('.go-to-cart');
          if (!goto) {
            goto = document.createElement('a');
            goto.className = 'go-to-cart';
            goto.href = 'sepet.html';
            goto.innerText = 'Sepete git';
            goto.style.marginLeft = '8px';
            card.appendChild(goto);
          }
          // make it visible (in case it was hidden)
          goto.style.display = '';
          // remove after 6 seconds
          clearTimeout(goto._timeout);
          goto._timeout = setTimeout(() => { goto.style.display = 'none'; }, 6000);
        });
    });
  }

  // Initialize cart UI and buttons
  ensureCartUI();
  attachAddToCartButtons();
  updateCartBadge();
  renderCartPanel();

  // Also handle clicks inside cart-panel (remove/clear handled above) and keyboard
  document.addEventListener('keydown', (e) => {
    if (e.key === 'c' && (e.ctrlKey || e.metaKey)) {
      // ctrl/cmd + c opens cart for convenience
      const panel = document.getElementById('cart-panel');
      if (panel) panel.classList.toggle('open');
    }
  });
});
