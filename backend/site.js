(() => {
  'use strict';
  const configuredApi = (window.BB_API_BASE || '').trim();
  const API = (configuredApi && !configuredApi.includes('YOUR-RENDER-SERVICE'))
    ? configuredApi.replace(/\/$/, '')
    : ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? '/api' : '');
  const money = n => `${Number(n).toLocaleString('en-US')} EGP`;
  // Static catalogue fallback keeps the menu and product photos visible on GitHub Pages
  // even before a separate Node.js backend has been deployed.
  const FALLBACK_PRODUCTS = [
    { id: 'burger-classic', name: 'Classic Burger', description: 'Juicy beef patty, fresh lettuce, tomato and our signature sauce.', price: 120, image: './images/f1.png', category: 'Burgers' },
    { id: 'burger-cheese', name: 'Cheese Burger', description: 'A juicy beef burger topped with melted cheese.', price: 145, image: './images/f2.png', category: 'Burgers' },
    { id: 'burger-double', name: 'Double Burger', description: 'Two beef patties with cheese and fresh vegetables.', price: 185, image: './images/f3.png', category: 'Burgers' },
    { id: 'pizza-classic', name: 'Classic Pizza', description: 'Freshly baked pizza with rich tomato sauce and cheese.', price: 160, image: './images/f4.png', category: 'Pizza' },
    { id: 'pasta-creamy', name: 'Creamy Pasta', description: 'Creamy pasta prepared with our special house sauce.', price: 135, image: './images/f5.png', category: 'Pasta' },
    { id: 'fries', name: 'Golden Fries', description: 'Crispy golden potato fries, perfect for sharing.', price: 55, image: './images/f6.png', category: 'Sides' },
    { id: 'chicken-burger', name: 'Chicken Burger', description: 'Crispy chicken, fresh lettuce and creamy sauce.', price: 130, image: './images/f7.png', category: 'Burgers' },
    { id: 'combo-meal', name: 'Burger Combo', description: 'A delicious burger served with fries and a drink.', price: 210, image: './images/f8.png', category: 'Meals' },
    { id: 'special-meal', name: 'Special Meal', description: 'Our chef’s special meal, made fresh to order.', price: 230, image: './images/f9.png', category: 'Meals' }
  ];
  const state = { products: FALLBACK_PRODUCTS, cart: loadCart(), user: null, authMode: 'login' };
  function loadCart() {
    try { return JSON.parse(localStorage.getItem('bb_cart') || '[]'); } catch { return []; }
  }
  function saveCart() { localStorage.setItem('bb_cart', JSON.stringify(state.cart)); updateCartCount(); }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = localStorage.getItem('bb_token');
    if (token) headers.Authorization = `Bearer ${token}`;
    if (!API) throw new Error('Backend is not configured yet. Set BB_API_BASE in backend/backend-config.js after deploying the backend.');
    const response = await fetch(API + path, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Request failed. Please try again.');
    return data;
  }
  function toast(message) {
    const old = document.querySelector('.bb-toast'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'bb-toast'; el.textContent = message;
    document.body.appendChild(el); setTimeout(() => el.remove(), 2800);
  }
  function updateCartCount() {
    const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('[data-bb-cart-count]').forEach(el => el.textContent = count);
  }
  function addToCart(id) {
    const product = state.products.find(p => p.id === id); if (!product) return;
    const found = state.cart.find(item => item.id === id);
    if (found) found.quantity += 1; else state.cart.push({ id, quantity: 1 });
    saveCart(); toast(`${product.name} added to your cart`);
  }
  function cartDetails() {
    return state.cart.map(item => {
      const product = state.products.find(p => p.id === item.id);
      return product ? { ...product, quantity: item.quantity, subtotal: product.price * item.quantity } : null;
    }).filter(Boolean);
  }
  function showModal(title, content) {
    let backdrop = document.querySelector('.bb-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div'); backdrop.className = 'bb-modal-backdrop';
      backdrop.innerHTML = '<div class="bb-modal" role="dialog" aria-modal="true"><button class="bb-close" aria-label="Close">&times;</button><div class="bb-modal-content"></div></div>';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.closest('.bb-close')) backdrop.classList.remove('open'); });
    }
    backdrop.querySelector('.bb-modal-content').innerHTML = `<h2>${escapeHtml(title)}</h2>${content}`;
    backdrop.classList.add('open');
    return backdrop;
  }
  function renderCart() {
    const items = cartDetails();
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const rows = items.length ? items.map(item => `
      <div class="bb-cart-row">
        <div><strong>${escapeHtml(item.name)}</strong><small>${money(item.price)} each</small></div>
        <div class="bb-qty">
          <button data-cart-action="minus" data-id="${item.id}" aria-label="Decrease">−</button>
          <span>${item.quantity}</span>
          <button data-cart-action="plus" data-id="${item.id}" aria-label="Increase">+</button>
          <button data-cart-action="remove" data-id="${item.id}" aria-label="Remove">×</button>
        </div>
      </div>`).join('') : '<div class="bb-empty">Your cart is empty. Add something delicious!</div>';
    const modal = showModal('Your Cart', `${rows}<div class="bb-total"><span>Total</span><span>${money(total)}</span></div>
      <button class="bb-small-btn" id="bb-checkout" style="width:100%" ${items.length ? '' : 'disabled'}>Continue to checkout</button>`);
    modal.querySelectorAll('[data-cart-action]').forEach(button => button.addEventListener('click', () => {
      const item = state.cart.find(x => x.id === button.dataset.id); if (!item) return;
      if (button.dataset.cartAction === 'plus') item.quantity++;
      if (button.dataset.cartAction === 'minus') item.quantity--;
      if (button.dataset.cartAction === 'remove' || item.quantity <= 0) state.cart = state.cart.filter(x => x.id !== item.id);
      saveCart(); renderCart();
    }));
    modal.querySelector('#bb-checkout')?.addEventListener('click', renderCheckout);
  }
  function renderCheckout() {
    if (!state.cart.length) return renderCart();
    const modal = showModal('Delivery Details', `<form class="bb-form" id="bb-checkout-form">
      <input name="name" placeholder="Your full name" required maxlength="80" value="${escapeHtml(state.user?.name || '')}">
      <input name="phone" placeholder="Phone number" required maxlength="30" type="tel">
      <textarea name="address" placeholder="Delivery address" required maxlength="300"></textarea>
      <button class="bb-small-btn" type="submit">Place order</button>
    </form><p class="bb-subtitle" style="margin:10px 0 0">Your order total: <strong>${money(cartDetails().reduce((s,i)=>s+i.subtotal,0))}</strong></p>`);
    modal.querySelector('#bb-checkout-form').addEventListener('submit', async e => {
      e.preventDefault(); const form = new FormData(e.currentTarget);
      const button = e.currentTarget.querySelector('button'); button.disabled = true; button.textContent = 'Sending...';
      try {
        const result = await api('/orders', { method: 'POST', body: JSON.stringify({
          customer: { name: form.get('name'), phone: form.get('phone'), address: form.get('address') },
          items: state.cart.map(({id, quantity}) => ({id, quantity}))
        }) });
        state.cart = []; saveCart(); modal.classList.remove('open');
        showModal('Order received!', `<div class="bb-notice">Thank you! Your order has been saved successfully.</div><p>Order number: <strong>${escapeHtml(result.order.id)}</strong></p><p>Total: <strong>${money(result.order.total)}</strong></p><button class="bb-small-btn" id="bb-done">Continue shopping</button>`)
          .querySelector('#bb-done').addEventListener('click', () => document.querySelector('.bb-modal-backdrop').classList.remove('open'));
      } catch (err) { toast(err.message); button.disabled = false; button.textContent = 'Place order'; }
    });
  }
  function renderAuth(mode = 'login') {
    state.authMode = mode;
    const register = mode === 'register';
    const modal = showModal(register ? 'Create Account' : 'Welcome Back', `<form class="bb-form" id="bb-auth-form">
      ${register ? '<input name="name" placeholder="Full name" required maxlength="80">' : ''}
      <input name="email" type="email" placeholder="Email address" required>
      <input name="password" type="password" placeholder="Password (at least 6 characters)" required minlength="6">
      <button class="bb-small-btn" type="submit">${register ? 'Create account' : 'Log in'}</button>
    </form><div class="bb-auth-switch">${register ? 'Already have an account?' : "Don't have an account?"} <button id="bb-auth-switch">${register ? 'Log in' : 'Register'}</button></div>`);
    modal.querySelector('#bb-auth-switch').addEventListener('click', () => renderAuth(register ? 'login' : 'register'));
    modal.querySelector('#bb-auth-form').addEventListener('submit', async e => {
      e.preventDefault(); const form = new FormData(e.currentTarget);
      const body = { email: form.get('email'), password: form.get('password') };
      if (register) body.name = form.get('name');
      const button = e.currentTarget.querySelector('button'); button.disabled = true;
      try {
        const result = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body: JSON.stringify(body) });
        localStorage.setItem('bb_token', result.token); state.user = result.user;
        modal.classList.remove('open'); toast(`Welcome${state.user.name ? ', ' + state.user.name : ''}!`);
      } catch (err) { toast(err.message); button.disabled = false; }
    });
  }
  function buildSections() {
    const menu = document.querySelector('.minu_page');
    menu.id = 'menu';
    menu.innerHTML = `<section class="bb-section"><h2>Our Menu</h2><p class="bb-subtitle">Fresh ingredients, delicious flavours and meals made just for you.</p><div class="bb-products" id="bb-products"><p>Loading menu...</p></div></section>`;
    const about = document.querySelector('.abuote_page'); about.id = 'about';
    about.innerHTML = `<section class="bb-section bb-about"><div><h2 style="text-align:left">We Are Bumble Burger</h2><p>We believe great food starts with fresh ingredients and a passion for flavour. From our kitchen to your table, every meal is prepared with care.</p><p>Choose your favourites from our menu and place your order online in just a few clicks.</p><button class="bb-small-btn" data-scroll-menu>Explore Menu</button></div><img src="./images/about-img.png" alt="About our restaurant"></section>`;
    const contact = document.querySelector('.contact_page'); contact.id = 'contact';
    contact.innerHTML = `<section class="bb-section bb-contact"><h2>Contact Us</h2><p class="bb-subtitle">Have a question or suggestion? Send us a message.</p><form class="bb-form" id="bb-contact-form"><input name="name" placeholder="Your name" required maxlength="80"><input name="email" type="email" placeholder="Your email" required><textarea name="message" placeholder="Your message" required maxlength="2000"></textarea><button class="bb-small-btn" type="submit">Send Message</button></form></section>`;
    const footer = document.querySelector('.footer'); footer.innerHTML = `<footer class="bb-footer"><h2>Bumble Burger</h2><p>Good food. Great mood.</p><p>© ${new Date().getFullYear()} Bumble Burger. All rights reserved.</p></footer>`;
    const links = [...document.querySelectorAll('header nav a')];
    const targets = ['#home', '#menu', '#about', '#contact'];
    document.querySelector('.home_page_contenr').id = 'home';
    links.forEach((link, i) => { link.href = targets[i] || '#home'; link.textContent = ['Home', 'Menu', 'About', 'Contact'][i] || link.textContent; });
    const cartIcon = document.querySelector('header .icons .material-symbols-outlined:nth-child(2)');
    if (cartIcon) { cartIcon.setAttribute('role','button'); cartIcon.setAttribute('aria-label','Open cart'); cartIcon.tabIndex = 0; cartIcon.innerHTML = `shopping_cart <span class="bb-header-cart-count" data-bb-cart-count>0</span>`; cartIcon.addEventListener('click', renderCart); cartIcon.addEventListener('keydown', e => { if(e.key==='Enter') renderCart(); }); }
    const userIcon = document.querySelector('header .icons .material-symbols-outlined:first-child');
    if (userIcon) { userIcon.setAttribute('role','button'); userIcon.setAttribute('aria-label','Account'); userIcon.tabIndex = 0; userIcon.addEventListener('click', () => renderAuth('login')); userIcon.addEventListener('keydown', e => { if(e.key==='Enter') renderAuth('login'); }); }
    const searchIcon = document.querySelector('header .icons .material-symbols-outlined:nth-child(3)');
    if (searchIcon) { searchIcon.setAttribute('role','button'); searchIcon.setAttribute('aria-label','Search menu'); searchIcon.tabIndex = 0; searchIcon.addEventListener('click', () => { document.querySelector('#bb-products')?.scrollIntoView({behavior:'smooth'}); const first = document.querySelector('#bb-products'); if(first) first.insertAdjacentHTML('beforebegin','<input id="bb-search" placeholder="Search menu..." style="display:block;width:100%;max-width:420px;margin:0 auto 20px;padding:12px;border:1px solid #ddd;border-radius:8px">'); const input=document.querySelector('#bb-search'); input?.focus(); input?.addEventListener('input',()=>renderProducts(input.value)); }); }
    document.querySelectorAll('.home_page .content_home .btn, header .btn_action .btn').forEach(btn => btn.addEventListener('click', () => document.querySelector('#menu').scrollIntoView({behavior:'smooth'})));
    document.querySelector('[data-scroll-menu]')?.addEventListener('click', () => document.querySelector('#menu').scrollIntoView({behavior:'smooth'}));
    document.querySelector('.bb-contact #bb-contact-form')?.addEventListener('submit', submitContact);
  }
  function renderProducts(filter = '') {
    const holder = document.querySelector('#bb-products'); if (!holder) return;
    const products = state.products.filter(p => `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(filter.toLowerCase()));
    holder.innerHTML = products.length ? products.map(p => `<article class="bb-product">
      <div class="bb-product-image"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='./images/f1.png';"></div>
      <div class="bb-product-info"><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description)}</p>
      <div class="bb-product-bottom"><span class="bb-price">${money(p.price)}</span><button class="bb-small-btn" data-add="${escapeHtml(p.id)}">Add to Cart</button></div></div></article>`).join('') : '<p class="bb-empty">No matching products found.</p>';
    holder.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.add)));
  }
  async function submitContact(e) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const button = e.currentTarget.querySelector('button'); button.disabled = true; button.textContent = 'Sending...';
    try {
      await api('/contact', { method: 'POST', body: JSON.stringify({ name: form.get('name'), email: form.get('email'), message: form.get('message') }) });
      e.currentTarget.reset(); toast('Your message has been sent. Thank you!');
    } catch (err) { toast(err.message); }
    finally { button.disabled = false; button.textContent = 'Send Message'; }
  }
  async function init() {
    buildSections();
    // Render local products immediately. If a backend is configured, refresh the catalogue from its API.
    renderProducts();
    if (API) {
      try {
        const result = await api('/menu');
        if (Array.isArray(result.products) && result.products.length) state.products = result.products;
        renderProducts(document.querySelector('#bb-search')?.value || '');
      } catch (err) {
        console.warn('Backend menu unavailable; showing the built-in menu instead.', err);
      }
    }
    updateCartCount();
    const token = localStorage.getItem('bb_token');
    if (token) { try { const result = await api('/auth/me'); state.user = result.user; } catch { localStorage.removeItem('bb_token'); } }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.bb-modal-backdrop')?.classList.remove('open'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
