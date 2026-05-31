/* ===================================================
   restaurant-dashboard.js
   =================================================== */
requireAuth('RESTAURANT');
populateSidebarUser();

let allListings     = [];
let currentFilter   = 'ALL';
let pendingDeleteId = null;
let pendingEditId   = null;

/* ──────────────────────────────────────────────────
   Init
   ────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  updateGreeting();
  loadDashboard();
  loadListings();
  loadNotifications();
  setDefaultDateTime();
});

function updateGreeting() {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const el = document.getElementById('greeting-text');
  if (el) el.textContent = greet + '! 👨‍🍳';
}

/* ──────────────────────────────────────────────────
   Dashboard Overview
   ────────────────────────────────────────────────── */
async function loadDashboard() {
  try {
    const history = await apiFetch('/restaurant/food/my-history') || [];
    const available  = history.filter(l => l.status === 'AVAILABLE').length;
    const delivered  = history.filter(l => l.status === 'DELIVERED').length;
    const totalFood  = history.reduce((a, l) => a + (l.quantity || 0), 0);
    const co2        = (totalFood * 2.5).toFixed(1);

    setEl('stat-active',   available);
    setEl('stat-total',    delivered);
    setEl('stat-foodSaved', totalFood.toFixed(1) + ' kg');
    setEl('stat-co2',      co2 + ' kg');

    // Environmental impact bars (relative to milestones)
    setBar('pb-food',      Math.min((totalFood / 500) * 100, 100));
    setBar('pb-co2',       Math.min(((totalFood * 2.5) / 1000) * 100, 100));
    setBar('pb-donations', Math.min((delivered / 50) * 100, 100));
    setEl('im-food',      totalFood.toFixed(1) + ' kg');
    setEl('im-co2',       (totalFood * 2.5).toFixed(1) + ' kg');
    setEl('im-donations', delivered);
    setEl('tree-text',    `Your donations are equivalent to planting <strong>${Math.floor(totalFood / 5)} trees</strong>`);

    // Recent listings (up to 4)
    const listEl = document.getElementById('recent-listings-list');
    if (listEl) {
      const recent = history.slice(0, 4);
      listEl.innerHTML = recent.length
        ? recent.map(renderQuickListing).join('')
        : `<div class="empty-state"><div class="empty-icon">🍽️</div><p>No listings yet</p>
            <button class="btn btn-primary btn-sm mt-md" onclick="showSection('new-listing', document.getElementById('nav-new'))">Post First Listing</button></div>`;
    }

    // Sidebar badge count
    setEl('listings-count', available);
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

function renderQuickListing(l) {
  return `<div class="quick-listing-item">
    <span class="qli-icon">${foodEmoji(l.foodType)}</span>
    <div class="qli-info">
      <div class="qli-name">${l.foodType}</div>
      <div class="qli-meta">${l.quantity} ${l.quantityUnit} · Expires ${timeUntil(l.expiryTime)}</div>
    </div>
    ${statusBadge(l.status)}
  </div>`;
}

/* ──────────────────────────────────────────────────
   Listings
   ────────────────────────────────────────────────── */
async function loadListings() {
  try {
    const data = await apiFetch('/restaurant/food/my-history') || [];
    allListings = data;
    renderListings(data);
    const cnt = document.getElementById('listings-count');
    if (cnt) cnt.textContent = data.filter(l => l.status === 'AVAILABLE').length;
  } catch (err) {
    console.error('Load listings error:', err);
  }
}

function renderListings(listings) {
  const grid = document.getElementById('listings-grid');
  if (!grid) return;
  const filtered = currentFilter === 'ALL'
    ? listings
    : listings.filter(l => l.status === currentFilter);
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state full-width">
      <div class="empty-icon">🍽️</div><p>No listings found</p>
      <button class="btn btn-primary btn-sm mt-md" onclick="showSection('new-listing', document.getElementById('nav-new'))">Post New Listing</button>
    </div>`;
    return;
  }
  grid.innerHTML = filtered.map(renderFoodCard).join('');
}

function renderFoodCard(l) {
  const canEdit = l.status === 'AVAILABLE';
  // Safely encode listing JSON for onclick attribute
  const encoded = encodeURIComponent(JSON.stringify(l));
  return `<div class="food-card" id="card-${l.id}">
    <div class="food-card-header">
      <div style="display:flex;align-items:center;gap:var(--spacing-md);flex:1;min-width:0;">
        <div class="food-card-emoji">${foodEmoji(l.foodType)}</div>
        <div style="min-width:0;">
          <div class="food-card-title">${escapeHtml(l.foodType)}</div>
          <div class="food-card-org">${l.quantity} ${l.quantityUnit}</div>
        </div>
      </div>
      ${statusBadge(l.status)}
    </div>
    <div class="food-card-body">
      <div class="food-card-meta">
        <div class="food-card-meta-item"><span class="icon">⏰</span>Expires: ${timeUntil(l.expiryTime)}</div>
        <div class="food-card-meta-item"><span class="icon">🕐</span>Deadline: ${formatDate(l.pickupDeadline)}</div>
        ${l.storageRequirements ? `<div class="food-card-meta-item"><span class="icon">❄️</span>${escapeHtml(l.storageRequirements)}</div>` : ''}
        ${l.description ? `<div class="food-card-meta-item"><span class="icon">📝</span>${escapeHtml(l.description)}</div>` : ''}
      </div>
    </div>
    <div class="food-card-footer">
      <span style="font-size:0.76rem;color:var(--clr-text-dim);">${formatDateShort(l.createdAt)}</span>
      <div class="flex gap-sm">
        ${canEdit ? `<button class="btn btn-outline btn-sm" onclick="openEditModalById(${l.id})">✏️ Edit</button>` : ''}
        ${canEdit ? `<button class="btn btn-sm" style="background:rgba(239,68,68,0.1);color:#f87171;border:1px solid rgba(239,68,68,0.2);" onclick="openDeleteModal(${l.id})">🗑️</button>` : ''}
      </div>
    </div>
  </div>`;
}

function filterListings(status, btn) {
  currentFilter = status;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderListings(allListings);
}

function searchListings() {
  const q = document.getElementById('search-listings')?.value.toLowerCase() || '';
  const filtered = allListings.filter(l =>
    (!q || l.foodType.toLowerCase().includes(q)) &&
    (currentFilter === 'ALL' || l.status === currentFilter)
  );
  const grid = document.getElementById('listings-grid');
  if (grid) grid.innerHTML = filtered.length
    ? filtered.map(renderFoodCard).join('')
    : `<div class="empty-state full-width"><div class="empty-icon">🔍</div><p>No results for "${q}"</p></div>`;
}

/* ──────────────────────────────────────────────────
   New Listing Form
   ────────────────────────────────────────────────── */
function setDefaultDateTime() {
  const now     = new Date();
  const expiry  = new Date(now.getTime() + 4 * 3_600_000);
  const deadline = new Date(now.getTime() + 3 * 3_600_000);
  const fmt = d => d.toISOString().slice(0, 16);
  const expiryEl   = document.getElementById('expiry-time');
  const deadlineEl = document.getElementById('pickup-deadline');
  if (expiryEl)   expiryEl.value   = fmt(expiry);
  if (deadlineEl) deadlineEl.value = fmt(deadline);
}

function setFoodType(type, chipBtn) {
  const el = document.getElementById('food-type');
  if (el) { el.value = type; el.focus(); }
  // Highlight selected chip
  document.querySelectorAll('#category-chips .chip').forEach(c => c.classList.remove('active'));
  if (chipBtn) chipBtn.classList.add('active');
}

function useLocationProfile() {
  if (!navigator.geolocation) { showToast('Geolocation not supported', 'error'); return; }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const latEl = document.getElementById('p-lat');
      const lonEl = document.getElementById('p-lon');
      if (latEl) latEl.value = pos.coords.latitude.toFixed(6);
      if (lonEl) lonEl.value = pos.coords.longitude.toFixed(6);
      showToast('Location updated 📍');
    },
    () => showToast('Could not get location', 'error')
  );
}

async function submitListing(e) {
  e.preventDefault();
  clearAlert('listing-alert');

  const foodType   = document.getElementById('food-type').value.trim();
  const quantity   = parseFloat(document.getElementById('food-qty').value);
  const unit       = document.getElementById('food-unit').value;
  const expiryTime = document.getElementById('expiry-time').value;
  const deadline   = document.getElementById('pickup-deadline').value;
  const pickupTime = document.getElementById('pick-time').value;
  const storage    = document.getElementById('storage-req').value.trim();
  const desc       = document.getElementById('description').value.trim();

  if (!foodType) { showAlert('listing-alert', 'Please enter a food type.'); return; }
  if (isNaN(quantity) || quantity <= 0) { showAlert('listing-alert', 'Please enter a valid quantity greater than 0.'); return; }
  if (!expiryTime) { showAlert('listing-alert', 'Please set an expiry date and time.'); return; }
  if (!deadline) { showAlert('listing-alert', 'Please set a pickup deadline.'); return; }

  const expiryDate  = new Date(expiryTime);
  const deadlineDate = new Date(deadline);
  if (expiryDate <= new Date()) { showAlert('listing-alert', 'Expiry time must be in the future.'); return; }
  if (deadlineDate >= expiryDate) { showAlert('listing-alert', 'Pickup deadline should be before expiry time.'); return; }

  const btn  = document.getElementById('submit-listing-btn');
  const text = document.getElementById('submit-listing-text');
  const spin = document.getElementById('submit-listing-spinner');
  if (btn) btn.disabled = true;
  if (text) text.style.display = 'none';
  if (spin) spin.style.display = '';

  try {
    await apiFetch('/restaurant/food/list', {
      method: 'POST',
      body: JSON.stringify({
        foodType,
        quantity,
        quantityUnit: unit,
        expiryTime:     expiryDate.toISOString(),
        pickupDeadline: deadlineDate.toISOString(),
        pickupTime:     pickupTime ? new Date(pickupTime).toISOString() : undefined,
        storageRequirements: storage || undefined,
        description:    desc || undefined
      })
    });
    showToast('Food listing posted successfully! 🎉');
    document.getElementById('listing-form').reset();
    setDefaultDateTime();
    await loadListings();
    await loadDashboard();
    showSection('listings', document.getElementById('nav-listings'));
  } catch (err) {
    showAlert('listing-alert', err.message || 'Failed to post listing. Is the backend running?');
  } finally {
    if (btn) btn.disabled = false;
    if (text) text.style.display = '';
    if (spin) spin.style.display = 'none';
  }
}

/* ──────────────────────────────────────────────────
   History Table
   ────────────────────────────────────────────────── */
async function loadHistory() {
  const tbody = document.getElementById('history-tbody');
  if (!tbody) return;
  try {
    const data = await apiFetch('/restaurant/food/my-history') || [];
    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📋</div><p>No donation history yet</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.map((l, i) => `
      <tr>
        <td class="td-main">${i + 1}</td>
        <td class="td-main">${foodEmoji(l.foodType)} ${escapeHtml(l.foodType)}</td>
        <td>${l.quantity} ${l.quantityUnit}</td>
        <td>${statusBadge(l.status)}</td>
        <td>${formatDateShort(l.createdAt)}</td>
        <td>${formatDate(l.pickupDeadline)}</td>
        <td>
          ${l.status === 'AVAILABLE'
            ? `<button class="btn btn-sm btn-outline" onclick="openEditModalById(${l.id})">✏️ Edit</button>`
            : '—'}
        </td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load history. Is the backend running?</div></td></tr>`;
  }
}

// Load history when section becomes active
document.getElementById('nav-history')?.addEventListener('click', () => setTimeout(loadHistory, 50));

/* ──────────────────────────────────────────────────
   Delete Modal
   ────────────────────────────────────────────────── */
function openDeleteModal(id) {
  pendingDeleteId = id;
  openModal('delete-modal');
}

async function confirmDelete() {
  if (!pendingDeleteId) return;
  const btn = document.getElementById('confirm-delete-btn');
  if (btn) btn.disabled = true;
  try {
    await apiFetch(`/restaurant/food/${pendingDeleteId}`, { method: 'DELETE' });
    closeModal('delete-modal');
    showToast('Listing deleted successfully');
    await loadListings();
    await loadDashboard();
  } catch (err) {
    showToast(err.message || 'Failed to delete listing', 'error');
  } finally {
    if (btn) btn.disabled = false;
    pendingDeleteId = null;
  }
}

/* ──────────────────────────────────────────────────
   Edit Modal
   ────────────────────────────────────────────────── */
function openEditModalById(id) {
  const listing = allListings.find(l => l.id === id);
  if (!listing) { showToast('Listing not found', 'error'); return; }
  openEditModal(listing);
}

function openEditModal(listing) {
  pendingEditId = listing.id;
  document.getElementById('edit-food-type').value = listing.foodType || '';
  document.getElementById('edit-qty').value        = listing.quantity || '';
  document.getElementById('edit-unit').value       = listing.quantityUnit || 'kg';
  document.getElementById('edit-desc').value       = listing.description || '';
  openModal('edit-modal');
}

async function submitEdit(e) {
  e.preventDefault();
  if (!pendingEditId) return;
  const foodType   = document.getElementById('edit-food-type').value.trim();
  const quantity   = parseFloat(document.getElementById('edit-qty').value);
  const unit       = document.getElementById('edit-unit').value;
  const desc       = document.getElementById('edit-desc').value.trim();

  if (!foodType || isNaN(quantity) || quantity <= 0) {
    showToast('Please fill in all required fields', 'error');
    return;
  }

  try {
    await apiFetch(`/restaurant/food/${pendingEditId}`, {
      method: 'PUT',
      body: JSON.stringify({
        foodType,
        quantity,
        quantityUnit: unit,
        description:  desc || undefined
      })
    });
    closeModal('edit-modal');
    showToast('Listing updated ✅');
    await loadListings();
    await loadDashboard();
  } catch (err) {
    showToast(err.message || 'Failed to update listing', 'error');
  } finally {
    pendingEditId = null;
  }
}

/* ──────────────────────────────────────────────────
   Notifications
   ────────────────────────────────────────────────── */
async function loadNotifications() {
  try {
    const data = await apiFetch('/notifications') || [];
    const container = document.getElementById('notifications-list');
    if (container) renderNotifications(container, data);
    const unread = data.filter(n => !n.isRead).length;
    const dot = document.getElementById('notif-dot');
    const cnt = document.getElementById('notif-count');
    if (unread > 0) {
      if (dot) dot.style.display = '';
      if (cnt) { cnt.textContent = unread; cnt.style.display = ''; }
    } else {
      if (dot) dot.style.display = 'none';
      if (cnt) cnt.style.display = 'none';
    }
  } catch { /* silent on error */ }
}

/* ──────────────────────────────────────────────────
   Profile
   ────────────────────────────────────────────────── */
function setupProfile() {
  const user = getUser();
  if (!user) return;
  setEl('profile-name-display', user.organizationName || user.email);
  setEl('profile-email-display', user.email);
  const av = document.getElementById('profile-avatar-large');
  if (av) av.textContent = (user.organizationName || user.email)?.[0]?.toUpperCase() || 'R';
  const pOrg   = document.getElementById('p-org');
  const pPhone = document.getElementById('p-phone');
  if (pOrg)   pOrg.value   = user.organizationName || '';
  if (pPhone) pPhone.value = user.phoneNumber || '';
}

async function saveProfile() {
  const org   = document.getElementById('p-org')?.value.trim();
  const phone = document.getElementById('p-phone')?.value.trim();
  // Update localStorage optimistically
  const user = getUser();
  if (user) {
    if (org)   user.organizationName = org;
    if (phone) user.phoneNumber = phone;
    localStorage.setItem('fw_user', JSON.stringify(user));
    populateSidebarUser();
  }
  showToast('Profile saved locally. Connect backend /api/user/profile to persist.', 'info');
}

document.getElementById('nav-profile')?.addEventListener('click', () => setTimeout(setupProfile, 50));

/* ──────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────── */
function setEl(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof val === 'string' && val.includes('<')) el.innerHTML = val;
  else el.textContent = val;
}

function setBar(id, pct) {
  const el = document.getElementById(id);
  if (el) el.style.width = Math.min(Math.max(pct, 0), 100) + '%';
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
