/* ===================================================
   ngo-dashboard.js
   =================================================== */
requireAuth('NGO');
populateSidebarUser();

let nearbyFood    = [];
let myTasks       = [];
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
    }, () => {});
  }
});

async function loadDashboard() {
  try {
    const tasks = await apiFetch('/ngo/donations/my-tasks') || [];
    const pending   = tasks.filter(t => t.status === 'PENDING').length;
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;
    const foodKg    = tasks.filter(t => t.status === 'COMPLETED')
                           .reduce((a, t) => a + (t.listing?.quantity || 0), 0);

    setEl('stat-pending', pending);
    setEl('stat-completed', completed);
    setEl('stat-impact', foodKg.toFixed(1) + ' kg');

    // Quick tasks
    const qtEl = document.getElementById('quick-tasks');
    if (qtEl) {
      const activeTasks = tasks.filter(t => t.status !== 'COMPLETED').slice(0, 3);
      qtEl.innerHTML = activeTasks.length
        ? activeTasks.map(renderTaskMini).join('')
        : `<div class="empty-state"><div class="empty-icon">📋</div><p>No active tasks</p><button class="btn btn-primary btn-sm mt-md" onclick="showSection('browse', document.getElementById('nav-browse'))">Find Food Nearby</button></div>`;
    }
    setEl('tasks-count', tasks.filter(t => t.status !== 'COMPLETED').length);
  } catch {}
}

function renderTaskMini(t) {
  return `<div class="quick-listing-item">
    <span class="qli-icon">${foodEmoji(t.listing?.foodType)}</span>
    <div class="qli-info">
      <div class="qli-name">${t.listing?.foodType || 'Food'}</div>
      <div class="qli-meta">${t.listing?.restaurant?.organizationName || 'Restaurant'} · ${statusBadge(t.status)}</div>
    </div>
  </div>`;
}

/* ──────────────────────────────────────────────────
   Load Nearby Food
   ────────────────────────────────────────────────── */
async function loadNearbyFood() {
  if (userLat === null || userLon === null) {
    showToast('Please set your location first', 'info'); return;
  }
  const radius = parseFloat(document.getElementById('radius-input')?.value || '10');
  const grid = document.getElementById('browse-grid');
  const qEl  = document.getElementById('quick-available');
  if (grid) grid.innerHTML = `<div class="loading-state full-width"><div class="spinner spinner-lg"></div></div>`;

  try {
    const data = await apiFetch(`/ngo/food/available-nearby?latitude=${userLat}&longitude=${userLon}&radiusKm=${radius}`) || [];
    nearbyFood = data;
    setEl('available-count', data.length);
    setEl('stat-available', data.length);

    if (grid) {
      grid.innerHTML = data.length
        ? data.map(renderNearbyCard).join('')
        : `<div class="empty-state full-width"><div class="empty-icon">🗺️</div><p>No food available within ${radius} km right now</p><p style="font-size:0.82rem;color:var(--clr-text-dim);margin-top:8px;">Try increasing the radius</p></div>`;
    }
    if (qEl) {
      qEl.innerHTML = data.slice(0, 3).length
        ? data.slice(0, 3).map(renderQuickAvail).join('')
        : `<div class="empty-state"><div class="empty-icon">🍽️</div><p>No food nearby</p></div>`;
    }
  } catch (err) {
    if (grid) grid.innerHTML = `<div class="empty-state full-width"><p>Failed to load nearby food. Is the backend running?</p></div>`;
  }
}

function renderQuickAvail(f) {
  return `<div class="quick-listing-item">
    <span class="qli-icon">${foodEmoji(f.foodType)}</span>
    <div class="qli-info">
      <div class="qli-name">${f.foodType}</div>
      <div class="qli-meta">${f.quantity} ${f.quantityUnit} · ${f.restaurant?.organizationName || ''}</div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="openClaimModal(${f.id})">Claim</button>
  </div>`;
}

function renderNearbyCard(f) {
  const dist = f.distance ? `<div class="food-card-distance">📍 ${f.distance.toFixed(1)} km away</div>` : '';
  return `<div class="food-card">
    <div class="food-card-header">
      <div style="display:flex;align-items:center;gap:var(--spacing-md);flex:1;min-width:0;">
        <div class="food-card-emoji">${foodEmoji(f.foodType)}</div>
        <div style="min-width:0;">
          <div class="food-card-title">${f.foodType}</div>
          <div class="food-card-org">${f.restaurant?.organizationName || 'Restaurant'}</div>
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
        ${f.storageRequirements ? `<div class="food-card-meta-item"><span class="icon">❄️</span>${f.storageRequirements}</div>` : ''}
        ${f.description ? `<div class="food-card-meta-item"><span class="icon">📝</span>${f.description}</div>` : ''}
        ${f.restaurant?.address ? `<div class="food-card-meta-item"><span class="icon">📍</span>${f.restaurant.address}</div>` : ''}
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
  grid.innerHTML = filtered.length ? filtered.map(renderNearbyCard).join('') :
    `<div class="empty-state full-width"><div class="empty-icon">🔍</div><p>No results for "${q}"</p></div>`;
}

/* ──────────────────────────────────────────────────
   Location
   ────────────────────────────────────────────────── */
function useMyLocation() {
  if (!navigator.geolocation) { showToast('Geolocation not supported', 'error'); return; }
  navigator.geolocation.getCurrentPosition(
    pos => {
      userLat = pos.coords.latitude;
      userLon = pos.coords.longitude;
      updateLocationBar();
      loadNearbyFood();
      showToast('Location updated! Searching nearby...', 'success');
    },
    () => showToast('Unable to get location', 'error')
  );
}

function updateLocationBar() {
  const bar  = document.getElementById('location-bar');
  const text = document.getElementById('location-text');
  if (!bar || !text) return;
  if (userLat !== null) {
    text.textContent = `${userLat.toFixed(4)}, ${userLon.toFixed(4)}`;
    bar.style.borderColor = 'rgba(34,197,94,0.3)';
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
          <div style="font-weight:700;">${food.foodType}</div>
          <div style="font-size:0.85rem;color:var(--clr-text-muted);">${food.quantity} ${food.quantityUnit} · ${food.restaurant?.organizationName || ''}</div>
        </div>
      </div>
    `;
  }
  // Pre-fill pickup time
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
  const notes      = document.getElementById('claim-notes').value;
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
    await loadMyTasks();
    await loadDashboard();
    await loadNearbyFood();
  } catch (err) {
    showToast(err.message || 'Failed to claim food', 'error');
  }
  claimingFoodId = null;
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
  } catch {}
}

function renderTasks(tasks) {
  const container = document.getElementById('tasks-container');
  if (!container) return;
  const filtered = currentTaskFilter === 'ALL' ? tasks : tasks.filter(t => t.status === currentTaskFilter);
  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state" style="padding:3rem;"><div class="empty-icon">📋</div><p>No ${currentTaskFilter !== 'ALL' ? currentTaskFilter.toLowerCase() + ' ' : ''}tasks</p></div>`;
    return;
  }
  container.innerHTML = filtered.map(renderTaskCard).join('');
}

function renderTaskCard(t) {
  const food = t.listing || {};
  const canConfirm = t.status !== 'COMPLETED';
  return `<div class="task-card">
    <div class="task-header">
      <div>
        <div class="task-food-name">${foodEmoji(food.foodType)} ${food.foodType || 'Food'}</div>
        <div class="task-restaurant">🏪 ${food.restaurant?.organizationName || 'Restaurant'} · ${food.restaurant?.address || ''}</div>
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
        <div class="label">Expires</div>
        <div class="value">${timeUntil(food.expiryTime)}</div>
      </div>
    </div>
    ${t.pickupNotes ? `<div style="font-size:0.82rem;color:var(--clr-text-muted);margin-bottom:var(--spacing-md);">📝 ${t.pickupNotes}</div>` : ''}
    <div class="task-actions">
      ${canConfirm ? `<button class="btn btn-primary btn-sm" onclick="openConfirmModal(${t.id})">✅ Confirm Pickup</button>` : '<span class="badge badge-green">✅ Completed</span>'}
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
   Confirm Pickup
   ────────────────────────────────────────────────── */
function openConfirmModal(taskId) {
  confirmingTaskId = taskId;
  const task = myTasks.find(t => t.id === taskId);
  const infoEl = document.getElementById('confirm-task-info');
  if (infoEl && task) {
    infoEl.innerHTML = `
      <div style="background:var(--clr-bg2);border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:var(--spacing-md) var(--spacing-lg);">
        <strong>${task.listing?.foodType || 'Food'}</strong> · ${task.listing?.quantity} ${task.listing?.quantityUnit}<br/>
        <span style="font-size:0.82rem;color:var(--clr-text-muted);">${task.listing?.restaurant?.organizationName || ''}</span>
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
    showToast(err.message || 'Failed to confirm', 'error');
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
    if (unread > 0) {
      const dot = document.getElementById('notif-dot');
      const cnt = document.getElementById('notif-count');
      if (dot) dot.style.display = '';
      if (cnt) { cnt.textContent = unread; cnt.style.display = ''; }
    }
  } catch {}
}

/* ──────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────── */
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) { if (typeof val === 'string' && val.includes('<')) el.innerHTML = val; else el.textContent = val; }
}
function saveProfile() { showToast('Profile saved (connect to backend to persist)', 'info'); }
