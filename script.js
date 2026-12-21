'use strict';
// WhatsApp number in international format, without + or spaces.
const WHATSAPP = '923709626044';
const COUNTER_BASE = 'https://abacus.jasoncameron.dev';
const COUNTER_NAMESPACE = 'lishuscoffee.tech';
const ASSET_VERSION = '16499cf';
const menu = [
  { id: 1, category: 'Cold Coffee', name: 'Spanish Latte', price: 300, image: 'product-images/spanish latte.jpeg' },
  { id: 2, category: 'Cold Coffee', name: 'Chocolate Spanish Latte', price: 350, image: 'product-images/chocolate-spanish-latte.jpg' },
  { id: 3, category: 'Cold Coffee', name: 'Latte', price: 280, image: 'product-images/hot latte.jpeg' },
  { id: 4, category: 'Cold Coffee', name: 'Nutella Cold Brew', price: 350, image: 'product-images/iced gold brew.jpeg' },
  { id: 5, category: 'Cold Coffee', name: 'Signature', price: 400, image: 'product-images/signature-cold-brew.jpg' },
  { id: 6, category: 'Hot Coffee', name: 'Classic Cappuccino', sizes: { Small: 200, Large: 250 }, image: 'product-images/classic capuccino.jpeg' },
  { id: 7, category: 'Hot Coffee', name: 'Americano', sizes: { Small: 100, Large: 150 }, image: 'product-images/americano.jpg' },
  { id: 8, category: 'Hot Coffee', name: 'Chocolate Latte', sizes: { Small: 250, Large: 300 }, image: 'product-images/chocolate latte.jpeg' },
  { id: 9, category: 'Hot Coffee', name: 'Signature Latte', sizes: { Small: 350, Large: 400 }, image: 'product-images/signature-latte.jpg' },
  { id: 10, category: 'Hot Coffee', name: 'Hot Chocolate', sizes: { Small: 250, Large: 300 }, image: 'product-images/hot chochoate.jpeg' },
  { id: 11, category: 'Tea', name: 'Velvety Chai', price: 120, image: 'product-images/velvety-chai.jpg' },
  { id: 12, category: 'Tea', name: 'Simple Chai', price: 100, image: 'product-images/simple-chai.jpg' },
  { id: 13, category: 'Tea', name: 'Green Tea', price: 80, image: 'product-images/green-tea.jpg' },
  { id: 14, category: 'Shakes', name: 'Chocolate Shake', price: 250, image: 'product-images/chocolate shake.jpeg' },
  { id: 15, category: 'Shakes', name: 'Strawberry Shake', price: 250, image: 'product-images/strawberry-shake.jpg' }
];
// OWNER SETTINGS: Set both opening and closing to 'HH:MM' (24-hour local time),
// e.g. '09:00'. Leave null until actual business hours are confirmed.
// Hours crossing midnight are supported. Unconfigured hours show "Taking pre-orders".
const BUSINESS_HOURS = { opening: null, closing: null };
const $ = selector => document.querySelector(selector);
const grid = $('#product-grid');
const selectedSizes = new Map();
const cart = new Map();
let activeCategory = 'All';
let toastTimer;
let previousFocus = null;
const money = amount => `Rs. ${amount}`;
const itemPrice = (item, size = 'Small') => item.sizes ? item.sizes[size] : item.price;
const itemLabel = (item, size) => `${item.name}${item.sizes ? ` (${size})` : ''}`;
const cartKey = (id, size) => `${id}:${size || 'standard'}`;
const orderUrl = message => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2800); }
function launchOrder(message) { const link = document.createElement('a'); link.href = orderUrl(message); link.target = '_blank'; link.rel = 'noopener noreferrer'; document.body.append(link); link.click(); link.remove(); toast('Opening WhatsApp with your order…'); }
function renderMenu() {
  const term = $('#menu-search').value.trim().toLocaleLowerCase();
  const sort = $('#sort-menu').value;
  const matches = menu.filter(item => (activeCategory === 'All' || item.category === activeCategory) && `${item.name} ${item.category}`.toLocaleLowerCase().includes(term));
  if (sort !== 'default') matches.sort((a, b) => sort === 'asc' ? itemPrice(a, selectedSizes.get(a.id)) - itemPrice(b, selectedSizes.get(b.id)) : itemPrice(b, selectedSizes.get(b.id)) - itemPrice(a, selectedSizes.get(a.id)));
  grid.replaceChildren();
  for (const item of matches) {
    const size = item.sizes ? (selectedSizes.get(item.id) || 'Small') : null;
    const card = document.createElement('article'); card.className = 'product-card'; card.dataset.id = String(item.id);
    const media = document.createElement('div'); media.className = 'product-media';
    const image = document.createElement('img'); image.src = `${item.image}?v=${ASSET_VERSION}`; image.alt = `${item.name}, ${item.category.toLocaleLowerCase()} drink`; image.loading = 'lazy';
    const fallback = document.createElement('span'); fallback.className = 'media-fallback'; fallback.textContent = 'Image unavailable'; fallback.setAttribute('aria-hidden', 'true');
    image.addEventListener('error', () => { media.classList.add('image-fallback'); image.hidden = true; });
    media.append(image, fallback);
    const category = document.createElement('span'); category.className = 'category'; category.textContent = item.category;
    const heading = document.createElement('h3'); heading.textContent = item.name;
    const price = document.createElement('div'); price.className = 'price'; price.textContent = money(itemPrice(item, size));
    card.append(media, category, heading, price);
    if (item.sizes) {
      const wrap = document.createElement('div'); wrap.className = 'size-control';
      const label = document.createElement('label'); label.htmlFor = `size-${item.id}`; label.textContent = 'Size';
      const select = document.createElement('select'); select.id = `size-${item.id}`; select.setAttribute('aria-label', `Choose size for ${item.name}`);
      for (const [name, cost] of Object.entries(item.sizes)) { const option = document.createElement('option'); option.value = name; option.textContent = `${name} · ${money(cost)}`; option.selected = name === size; select.append(option); }
      select.addEventListener('change', () => { selectedSizes.set(item.id, select.value); price.textContent = money(itemPrice(item, select.value)); if ($('#sort-menu').value !== 'default') renderMenu(); });
      wrap.append(label, select); card.append(wrap);
    }
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const order = document.createElement('button'); order.type = 'button'; order.className = 'btn primary'; order.textContent = 'Order on WhatsApp';
    order.setAttribute('aria-label', `Order ${item.name} on WhatsApp`);
    order.addEventListener('click', () => { const s = item.sizes ? (selectedSizes.get(item.id) || 'Small') : null; launchOrder(`Assalam-o-Alaikum Lishus Brew! I would like to order: 1x ${itemLabel(item, s)} (${money(itemPrice(item, s))}).`); });
    const add = document.createElement('button'); add.type = 'button'; add.className = 'add-btn'; add.textContent = '+ Add'; add.setAttribute('aria-label', `Add ${item.name} to cart`);
    add.addEventListener('click', () => addToCart(item, item.sizes ? (selectedSizes.get(item.id) || 'Small') : null));
    actions.append(order, add); card.append(actions); grid.append(card);
  }
  $('#menu-count').textContent = `${matches.length} ${matches.length === 1 ? 'drink' : 'drinks'}`;
  $('#no-results').hidden = matches.length !== 0;
}
function addToCart(item, size) { const key = cartKey(item.id, size); const existing = cart.get(key); if (existing) existing.quantity++; else cart.set(key, { id: item.id, size, quantity: 1 }); renderCart(); toast(`${itemLabel(item, size)} added to cart`); }
function renderCart() {
  const container = $('#cart-items'); container.replaceChildren(); let total = 0, count = 0;
  for (const [key, entry] of cart) {
    const item = menu.find(product => product.id === entry.id); if (!item) continue;
    const subtotal = itemPrice(item, entry.size) * entry.quantity; total += subtotal; count += entry.quantity;
    const row = document.createElement('div'); row.className = 'cart-row';
    const title = document.createElement('strong'); title.textContent = itemLabel(item, entry.size);
    const detail = document.createElement('small'); detail.textContent = `${money(itemPrice(item, entry.size))} each · ${money(subtotal)}`;
    const controls = document.createElement('div'); controls.className = 'cart-controls';
    const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', `Decrease ${itemLabel(item, entry.size)} quantity`);
    const qty = document.createElement('span'); qty.textContent = entry.quantity;
    const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', `Increase ${itemLabel(item, entry.size)} quantity`);
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', `Remove ${itemLabel(item, entry.size)}`);
    minus.addEventListener('click', () => { entry.quantity--; if (entry.quantity <= 0) cart.delete(key); renderCart(); });
    plus.addEventListener('click', () => { entry.quantity++; renderCart(); });
    remove.addEventListener('click', () => { cart.delete(key); renderCart(); toast('Item removed'); });
    controls.append(minus, qty, plus, remove); row.append(title, detail, controls); container.append(row);
  }
  if (!cart.size) { const empty = document.createElement('p'); empty.textContent = 'Your cart is empty. Add something delicious from the menu!'; container.append(empty); }
  $('#cart-count').textContent = count; $('#cart-total').textContent = money(total); $('#checkout').disabled = !cart.size;
}
function setDrawer(open) { const drawer = $('#cart-drawer'); const backdrop = $('#drawer-backdrop'); if (open) previousFocus = document.activeElement; drawer.classList.toggle('open', open); drawer.setAttribute('aria-hidden', String(!open)); drawer.inert = !open; backdrop.hidden = !open; $('#cart-toggle').setAttribute('aria-expanded', String(open)); document.body.style.overflow = open ? 'hidden' : ''; if (open) $('#cart-close').focus(); else if (previousFocus instanceof HTMLElement) previousFocus.focus(); }
$('#cart-toggle').addEventListener('click', () => setDrawer(true)); $('#cart-close').addEventListener('click', () => setDrawer(false)); $('#drawer-backdrop').addEventListener('click', () => setDrawer(false));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && $('#cart-drawer').classList.contains('open')) setDrawer(false); if (event.key === 'Tab' && $('#cart-drawer').classList.contains('open')) { const nodes = [...$('#cart-drawer').querySelectorAll('button:not(:disabled),a[href],input,select')]; const first = nodes[0], last = nodes[nodes.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } } });
$('#checkout').addEventListener('click', () => { if (!cart.size) { toast('Your cart is empty'); return; } let total = 0; const lines = []; for (const entry of cart.values()) { const item = menu.find(product => product.id === entry.id); const subtotal = itemPrice(item, entry.size) * entry.quantity; total += subtotal; lines.push(`${entry.quantity}x ${itemLabel(item, entry.size)} (${money(itemPrice(item, entry.size))} each) = ${money(subtotal)}`); } launchOrder(`Assalam-o-Alaikum Lishus Brew! I would like to order:\n${lines.join('\n')}\nTotal: ${money(total)}.`); });
$('#menu-search').addEventListener('input', renderMenu); $('#sort-menu').addEventListener('change', renderMenu);
$('#filters').addEventListener('click', event => { const button = event.target.closest('button[data-category]'); if (!button) return; activeCategory = button.dataset.category; for (const chip of $('#filters').querySelectorAll('button')) { const active = chip === button; chip.classList.toggle('active', active); chip.setAttribute('aria-pressed', String(active)); } renderMenu(); });
function parseHour(value) { if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null; const [h, m] = value.split(':').map(Number); return h * 60 + m; }
function updateStatus() { const open = parseHour(BUSINESS_HOURS.opening), close = parseHour(BUSINESS_HOURS.closing); const badge = $('#business-status'); if (open === null || close === null || open === close) { badge.textContent = '● Taking pre-orders'; return; } const now = new Date(); const current = now.getHours() * 60 + now.getMinutes(); const isOpen = open < close ? (current >= open && current < close) : (current >= open || current < close); badge.textContent = isOpen ? '● Open now' : '● Currently closed · Pre-orders welcome'; }
const counterUrl = (action, name) => `${COUNTER_BASE}/${action}/${COUNTER_NAMESPACE}/${name}`;
function setupLikeCounter(buttonSelector, countSelector, name, storageKey) {
  const button = $(buttonSelector), label = $(countSelector);
  let count = null, pending = false, clicked = false;
  try {
    clicked = localStorage.getItem(storageKey) === '1';
    button.disabled = clicked;
  } catch (storageError) { console.error(storageError); }
  const showCount = value => { count = value; label.textContent = new Intl.NumberFormat().format(value); };
  fetch(counterUrl('get', name)).then(async response => {
    if (response.status === 404) { if (!pending) showCount(0); return; }
    if (!response.ok) throw new Error(`${name} count request failed (${response.status}).`);
    const result = await response.json(), value = Number(result.value);
    if (!Number.isFinite(value)) throw new Error(`${name} counter returned an invalid count.`);
    if (!pending) showCount(value);
  }).catch(error => { if (!pending) label.textContent = '—'; console.error(error); });
  button.addEventListener('click', async () => {
    if (clicked || pending) return;
    pending = true;
    button.disabled = true;
    const previous = count;
    if (previous !== null) showCount(previous + 1);
    button.classList.add('bump');
    try {
      const response = await fetch(counterUrl('hit', name));
      if (!response.ok) throw new Error(`${name} increment failed (${response.status}).`);
      const result = await response.json(), value = Number(result.value);
      if (!Number.isFinite(value)) throw new Error(`${name} counter returned an invalid count.`);
      showCount(value);
      clicked = true;
      try { localStorage.setItem(storageKey, '1'); }
      catch (error) { console.error(error); toast('Count saved, but this browser could not save your vote.'); }
    } catch (error) {
      if (previous !== null) showCount(previous);
      console.error(error);
      toast('Could not save your vote. Please try again.');
    } finally {
      pending = false;
      button.disabled = clicked;
      setTimeout(() => button.classList.remove('bump'), 350);
    }
  });
}
setupLikeCounter('#star-button', '#star-count', 'stars', 'lishus-brew-starred');
setupLikeCounter('#video-like-button', '#video-like-count', 'video-likes', 'lishus-brew-video-liked');
const heroVideo = $('#hero-video'), muteButton = $('#video-mute');
heroVideo.addEventListener('canplay', () => { muteButton.disabled = false; }, { once: true });
function playHeroVideo() {
  heroVideo.play().catch(error => { if (error.name !== 'AbortError') console.error('Video playback failed.', error); });
}
muteButton.addEventListener('click', () => {
  heroVideo.muted = !heroVideo.muted;
  muteButton.textContent = heroVideo.muted ? '🔇 Unmute' : '🔊 Mute';
  muteButton.setAttribute('aria-label', heroVideo.muted ? 'Unmute video' : 'Mute video');
  if (heroVideo.paused) playHeroVideo();
});
setTimeout(() => {
  heroVideo.src = 'video (hero-section).mp4';
  heroVideo.load();
  playHeroVideo();
}, 5000);
async function updateVisitCount() {
  const label = $('#visit-count'), badge = $('#visit-counter');
  try {
    const response = await fetch(counterUrl('hit', 'visits'));
    if (!response.ok) throw new Error(`Visit counter request failed (${response.status}).`);
    const result = await response.json();
    const count = Number(result.value);
    if (!Number.isFinite(count)) throw new Error('Visit counter returned an invalid count.');
    label.textContent = `${new Intl.NumberFormat().format(count)} ${count === 1 ? 'Visit' : 'Visits'}`;
    badge.classList.add('ready');
  } catch (counterError) {
    label.textContent = 'Visits unavailable';
    badge.classList.add('ready');
    console.error(counterError);
  }
}
$('#year').textContent = new Date().getFullYear(); renderMenu(); renderCart(); updateStatus(); updateVisitCount(); setInterval(updateStatus, 60000);
