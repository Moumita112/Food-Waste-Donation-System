/* ===================================================
   ngo-dashboard.js
   =================================================== */
requireAuth('NGO');
populateSidebarUser();

let nearbyFood        = [];
let myTasks           = [];
let currentTaskFilter = 'ALL';
let claimingFoodId    = null;
let confirmingTaskId  = null;
let userLat = null, userLon = null;

/* ──────────────────────────────────────────────────
   Init
   ────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
  loadMyTasks();
  loadNotifications();
  // Try auto-location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      userLat = pos.coords.latitude;
      userLon = pos.coords.longitude;
      updateLocationBar();
      loadNearbyFood();
    }, () => { /* geolocation denied — user can set manually */ });
  }
});

/* ──────────────────────────────────────────────────
   Dashboard Overview
   ────────────────────────────────────────────────── */
async function loadDashboard() {
  try {
    const tasks = await apiFetch('/ngo/donations/my-tasks') || [];
    const pending   = tasks.filter(t => t.status === 'PENDING').length;
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;
    const foodKg    = tasks.filter(t => t.status === 'COMPLETED')
                          .reduce((a, t) => a + (t.listing?.quantity || 0), 0);

    setEl('stat-pending',   pending);
    setEl('stat-completed', completed);
    setEl('stat-impact',    foodKg.toFixed(1) + ' kg');

    // Quick tasks widget
    const qtEl = document.getElementById('quick-tasks');
    if (qtEl) {
      const activeTasks = tasks.filter(t => t.status !== 'COMPLETED').slice(0, 3);
      qtEl.innerHTML = activeTasks.length
        ? activeTasks.map(renderTaskMini).join('')
        : `<div class="empty-state"><div class="empty-icon">📋</div><p>No active tasks</p>
            <button class="btn btn-primary btn-sm mt-md" onclick="showSection('browse', document.getElementById('nav-browse'))">Find Food Nearby</button></div>`;
    }
    setEl('tasks-count', tasks.filter(t => t.status !== 'COMPLETED').length);
  } catch (err) {
    console.error('NGO dashboard load error:', err);
  }
}

function renderTaskMini(t) {
  return `<div class="quick-listing-item">
    <span class="qli-icon">${foodEmoji(t.listing?.foodType)}</span>
    <div class="qli-info">
      <div class="qli-name">${escapeHtml(t.listing?.foodType || 'Food')}</div>
      <div class="qli-meta">${escapeHtml(t.listing?.restaurant?.organizationName || 'Restaurant')} · ${statusBadge(t.status)}</div>
    </div>
  </div>`;
}

/* ──────────────────────────────────────────────────
   Browse Nearby Food
   ────────────────────────────────────────────────── */
async function loadNearbyFood() {
  if (userLat === null || userLon === null) {
    showToast('Please set your location first', 'info');
    return;
  }
  const radius = parseFloat(document.getElementById('radius-input')?.value || '10');
  if (isNaN(radius) || radius <= 0) {
    showToast('Please enter a valid radius', 'error');
    return;
  }

  const grid = document.getElementById('browse-grid');
  const qEl  = document.getElementById('quick-available');
  if (grid) grid.innerHTML = `<div class="loading-state full-width"><div class="spinner spinner-lg"></div></div>`;

  try {
    const data = await apiFetch(
      `/ngo/food/available-nearby?latitude=${userLat}&longitude=${userLon}&radiusKm=${radius}`
    ) || [];
    nearbyFood = data;
    setEl('available-count', data.length);
    setEl('stat-available',  data.length);

    if (grid) {
      grid.innerHTML = data.length
        ? data.map(renderNearbyCard).join('')
        : `<div class="empty-state full-width">
            <div class="empty-icon">🗺️</div>
            <p>No food available within ${radius} km right now</p>
            <p style="font-size:0.82rem;color:var(--clr-text-dim);margin-top:8px;">Try increasing the search radius</p>
           </div>`;
    }
    if (qEl) {
      qEl.innerHTML = data.slice(0, 3).length
        ? data.slice(0, 3).map(renderQuickAvail).join('')
        : `<div class="empty-state"><div class="empty-icon">🍽️</div><p>No food nearby</p></div>`;
    }
  } catch (err) {
    if (grid) grid.innerHTML = `<div class="empty-state full-width">
      <div class="empty-icon">⚠️</div>
      <p>Failed to load nearby food.</p>
      <p style="font-size:0.82rem;color:var(--clr-text-dim);">Is the backend running at localhost:18080?</p>
    </div>`;
  }
}

function renderQuickAvail(f) {
  return `<div class="quick-listing-item">
    <span class="qli-icon">${foodEmoji(f.foodType)}</span>
    <div class="qli-info">
      <div class="qli-name">${escapeHtml(f.foodType)}</div>
      <div class="qli-meta">${f.quantity} ${f.quantityUnit} · ${escapeHtml(f.restaurant?.organizationName || '')}</div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="openClaimModal(${f.id})">Claim</button>
  </div>`;
}

function renderNearbyCard(f) {
  const dist = (f.distance != null)
    ? `<div class="food-card-distance">📍 ${f.distance.toFixed(1)} km away</div>`
    : '';
  return `<div class="food-card">
    <div class="food-card-header">
      <div style="display:flex;align-items:center;gap:var(--spacing-md);flex:1;min-width:0;">
        <div class="food-card-emoji">${foodEmoji(f.foodType)}</div>
        <div style="min-width:0;">
          <div class="food-card-title">${escapeHtml(f.foodType)}</div>
          <div class="food-card-org">${escapeHtml(f.restaurant?.organizationName || 'Restaurant')}</div>
          ${dist}
        </div>
      </div>
      ${statusBadge(f.status)}
    </div>
    <div class="food-card-body">
      <div class="food-card-meta">
        <div class="food-card-meta-item"><span class="icon">⚖️</span>${f.quantity} ${f.quantityUnit}</div>
        <div class="food-card-meta-item"><span class="icon">⏰</span>Expires ${timeUntil(f.expiryTime)}</div>
        <div class="food-card-meta-item"><span class="icon">🕐</span>Pickup by ${formatDate(f.pickupDeadline)}</div>
        ${f.storageRequirements ? `<div class="food-card-meta-item"><span class="icon">❄️</span>${escapeHtml(f.storageRequirements)}</div>` : ''}
        ${f.description ? `<div class="food-card-meta-item"><span class="icon">📝</span>${escapeHtml(f.description)}</div>` : ''}
        ${f.restaurant?.address ? `<div class="food-card-meta-item"><span class="icon">📍</span>${escapeHtml(f.restaurant.address)}</div>` : ''}
      </div>
    </div>
    <div class="food-card-footer">
      <span style="font-size:0.76rem;color:var(--clr-text-dim);">Listed ${formatDateShort(f.createdAt)}</span>
      <button class="btn btn-primary btn-sm" onclick="openClaimModal(${f.id})">✅ Claim</button>
    </div>
  </div>`;
}

function filterBrowse() {
  const q = (document.getElementById('search-browse')?.value || '').toLowerCase();
  const grid = document.getElementById('browse-grid');
  if (!grid) return;
  const filtered = nearbyFood.filter(f => !q || f.foodType.toLowerCase().includes(q));
  grid.innerHTML = filtered.length
    ? filtered.map(renderNearbyCard).join('')
    : `<div class="empty-state full-width"><div class="empty-icon">🔍</div><p>No results for "${q}"</p></div>`;
}

/* ──────────────────────────────────────────────────
   Location
   ────────────────────────────────────────────────── */
function useMyLocation() {
  if (!navigator.geolocation) {
    showToast('Geolocation not supported by your browser', 'error');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      userLat = pos.coords.latitude;
      userLon = pos.coords.longitude;
      updateLocationBar();
      loadNearbyFood();
      showToast('Location updated! Searching nearby...', 'success');
    },
    () => showToast('Unable to get location. Please allow location access.', 'error')
  );
}

function updateLocationBar() {
  const bar  = document.getElementById('location-bar');
  const text = document.getElementById('location-text');
  if (!bar || !text) return;
  if (userLat !== null && userLon !== null) {
    text.textContent = `${userLat.toFixed(4)}°, ${userLon.toFixed(4)}°`;
    bar.style.borderColor = 'rgba(34,197,94,0.4)';
    bar.style.background  = 'rgba(34,197,94,0.05)';
  }
}

/* ──────────────────────────────────────────────────
   Claim Modal
   ────────────────────────────────────────────────── */
function openClaimModal(foodId) {
  claimingFoodId = foodId;
  const food = nearbyFood.find(f => f.id === foodId);
  const infoEl = document.getElementById('claim-food-info');
  if (infoEl && food) {
    infoEl.innerHTML = `
      <div style="background:var(--clr-bg2);border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:var(--spacing-md) var(--spacing-lg);display:flex;align-items:center;gap:var(--spacing-md);">
        <span style="font-size:2rem;">${foodEmoji(food.foodType)}</span>
        <div>
          <div style="font-weight:700;">${escapeHtml(food.foodType)}</div>
          <div style="font-size:0.85rem;color:var(--clr-text-muted);">${food.quantity} ${food.quantityUnit} · ${escapeHtml(food.restaurant?.organizationName || '')}</div>
        </div>
      </div>
    `;
  }
  // Pre-fill pickup time to +1 hour
  const el = document.getElementById('claim-pickup-time');
  if (el) {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    el.value = d.toISOString().slice(0, 16);
  }
  openModal('claim-modal');
}

async function submitClaim(e) {
  e.preventDefault();
  if (!claimingFoodId) return;
  const pickupTime = document.getElementById('claim-pickup-time').value;
  const notes      = document.getElementById('claim-notes').value.trim();

  try {
    await apiFetch(`/ngo/food/claim/${claimingFoodId}`, {
      method: 'POST',
      body: JSON.stringify({
        pickupTime: pickupTime ? new Date(pickupTime).toISOString() : undefined,
        pickupNotes: notes || undefined
      })
    });
    closeModal('claim-modal');
    showToast('Food claimed successfully! 🎉');
    // Reset form
    document.getElementById('claim-form').reset();
    await loadMyTasks();
    await loadDashboard();
    await loadNearbyFood();
  } catch (err) {
    showToast(err.message || 'Failed to claim food. It may already be claimed.', 'error');
  } finally {
    claimingFoodId = null;
  }
}

/* ──────────────────────────────────────────────────
   My Tasks
   ────────────────────────────────────────────────── */
async function loadMyTasks() {
  try {
    const data = await apiFetch('/ngo/donations/my-tasks') || [];
    myTasks = data;
    renderTasks(data);
    setEl('tasks-count', data.filter(t => t.status !== 'COMPLETED').length);
  } catch { /* silent */ }
}

function renderTasks(tasks) {
  const container = document.getElementById('tasks-container');
  if (!container) return;
  const filtered = currentTaskFilter === 'ALL'
    ? tasks
    : tasks.filter(t => t.status === currentTaskFilter);
  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state" style="padding:3rem;">
      <div class="empty-icon">📋</div>
      <p>No ${currentTaskFilter !== 'ALL' ? currentTaskFilter.toLowerCase() + ' ' : ''}tasks yet</p>
    </div>`;
    return;
  }
  container.innerHTML = filtered.map(renderTaskCard).join('');
}

function renderTaskCard(t) {
  const food = t.listing || {};
  const isDone = t.status === 'COMPLETED';
  return `<div class="task-card">
    <div class="task-header">
      <div>
        <div class="task-food-name">${foodEmoji(food.foodType)} ${escapeHtml(food.foodType || 'Food')}</div>
        <div class="task-restaurant">🏪 ${escapeHtml(food.restaurant?.organizationName || 'Restaurant')} · ${escapeHtml(food.restaurant?.address || '')}</div>
      </div>
      ${statusBadge(t.status)}
    </div>
    <div class="task-meta">
      <div class="task-meta-item">
        <div class="label">Quantity</div>
        <div class="value">${food.quantity || '—'} ${food.quantityUnit || ''}</div>
      </div>
      <div class="task-meta-item">
        <div class="label">Pickup ETA</div>
        <div class="value">${t.pickupEta ? formatDate(t.pickupEta) : '—'}</div>
      </div>
      <div class="task-meta-item">
        <div class="label">Food Expiry</div>
        <div class="value">${timeUntil(food.expiryTime)}</div>
      </div>
    </div>
    ${t.pickupNotes ? `<div style="font-size:0.82rem;color:var(--clr-text-muted);margin-bottom:var(--spacing-md);">📝 ${escapeHtml(t.pickupNotes)}</div>` : ''}
    <div class="task-actions">
      ${!isDone
        ? `<button class="btn btn-primary btn-sm" onclick="openConfirmModal(${t.id})">✅ Confirm Pickup</button>`
        : '<span class="badge badge-green">✅ Completed</span>'}
    </div>
  </div>`;
}

function filterTasks(status, btn) {
  currentTaskFilter = status;
  document.querySelectorAll('#tasks-tabs .tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderTasks(myTasks);
}

/* ──────────────────────────────────────────────────
   Confirm Pickup Modal
   ────────────────────────────────────────────────── */
function openConfirmModal(taskId) {
  confirmingTaskId = taskId;
  const task = myTasks.find(t => t.id === taskId);
  const infoEl = document.getElementById('confirm-task-info');
  if (infoEl && task) {
    infoEl.innerHTML = `
      <div style="background:var(--clr-bg2);border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:var(--spacing-md) var(--spacing-lg);">
        <strong>${escapeHtml(task.listing?.foodType || 'Food')}</strong> · ${task.listing?.quantity} ${task.listing?.quantityUnit}<br/>
        <span style="font-size:0.82rem;color:var(--clr-text-muted);">${escapeHtml(task.listing?.restaurant?.organizationName || '')}</span>
      </div>
    `;
  }
  openModal('confirm-modal');
}

async function finishPickup() {
  if (!confirmingTaskId) return;
  const btn = document.getElementById('confirm-pickup-btn');
  if (btn) btn.disabled = true;
  try {
    await apiFetch(`/ngo/donations/${confirmingTaskId}/confirm`, { method: 'POST' });
    closeModal('confirm-modal');
    showToast('Pickup confirmed! Great work 🌱', 'success');
    await loadMyTasks();
    await loadDashboard();
  } catch (err) {
    showToast(err.message || 'Failed to confirm pickup', 'error');
  } finally {
    if (btn) btn.disabled = false;
    confirmingTaskId = null;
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
  } catch { /* silent */ }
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
  if (av) av.textContent = (user.organizationName || user.email)?.[0]?.toUpperCase() || 'N';
  const pOrg   = document.getElementById('p-org');
  const pPhone = document.getElementById('p-phone');
  if (pOrg)   pOrg.value   = user.organizationName || '';
  if (pPhone) pPhone.value = user.phoneNumber || '';
}

function saveProfile() {
  const org   = document.getElementById('p-org')?.value.trim();
  const phone = document.getElementById('p-phone')?.value.trim();
  const user = getUser();
  if (user) {
    if (org)   user.organizationName = org;
    if (phone) user.phoneNumber = phone;
    localStorage.setItem('fw_user', JSON.stringify(user));
    populateSidebarUser();
  }
  showToast('Profile saved locally', 'info');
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

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
