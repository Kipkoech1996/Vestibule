/* ── app.js — Visitor Registration Frontend ── */

document.getElementById('year').textContent = new Date().getFullYear();

// ── Tab Navigation ──
const navLinks = document.querySelectorAll('.nav-link');
const panels = document.querySelectorAll('.panel');

navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const tab = link.dataset.tab;

    navLinks.forEach(l => l.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));

    link.classList.add('active');
    document.getElementById(tab).classList.add('active');

    if (tab === 'visitors') loadVisitors();
  });
});

// ── Form Validation ──
function validateField(input) {
  const group = input.closest('.field-group');
  const errorEl = group?.querySelector('.field-error');
  let msg = '';

  if (input.hasAttribute('required') && !input.value.trim()) {
    msg = 'This field is required.';
  } else if (input.type === 'email' && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
    msg = 'Please enter a valid email.';
  } else if (input.type === 'tel' && input.value && !/^[\d\s\+\-\(\)]{7,}$/.test(input.value)) {
    msg = 'Please enter a valid phone number.';
  }

  if (errorEl) errorEl.textContent = msg;
  input.classList.toggle('error', !!msg);
  return !msg;
}

// ── Registration Form ──
const form = document.getElementById('registrationForm');
const submitBtn = document.getElementById('submitBtn');
const successMsg = document.getElementById('successMessage');
const visitIdEl = document.getElementById('visitId');
const resetBtn = document.getElementById('resetBtn');

// Live validation
form.querySelectorAll('input, select, textarea').forEach(el => {
  el.addEventListener('blur', () => validateField(el));
});

form.addEventListener('submit', async e => {
  e.preventDefault();

  // Validate all required fields
  let valid = true;
  form.querySelectorAll('input[required], select[required]').forEach(el => {
    if (!validateField(el)) valid = false;
  });
  if (!valid) return;

  const data = {
    firstName: form.firstName.value.trim(),
    lastName:  form.lastName.value.trim(),
    email:     form.email.value.trim(),
    phone:     form.phone.value.trim(),
    company:   form.company.value.trim(),
    purpose:   form.purpose.value,
    host:      form.host.value.trim(),
    notes:     form.notes.value.trim(),
  };

  setSubmitLoading(true);

  try {
    const res = await fetch('/api/visitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) throw new Error(json.error || 'Registration failed');

    form.style.display = 'none';
    successMsg.hidden = false;
    visitIdEl.textContent = `Visit ID: ${json.id}`;

  } catch (err) {
    showToast(err.message || 'Something went wrong. Please try again.', 'error');
  } finally {
    setSubmitLoading(false);
  }
});

resetBtn.addEventListener('click', () => {
  form.reset();
  form.style.display = 'flex';
  successMsg.hidden = true;
  form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
});

function setSubmitLoading(loading) {
  const text = submitBtn.querySelector('.btn-text');
  const icon = submitBtn.querySelector('.btn-icon');
  const spinner = submitBtn.querySelector('.btn-spinner');
  submitBtn.disabled = loading;
  text.textContent = loading ? 'Registering…' : 'Register Arrival';
  icon.hidden = loading;
  spinner.hidden = !loading;
}

// ── Visitors Log ──
let allVisitors = [];

async function loadVisitors() {
  const loadingState = document.getElementById('loadingState');
  const emptyState   = document.getElementById('emptyState');
  const table        = document.getElementById('visitorTable');

  loadingState.style.display = 'flex';
  emptyState.hidden = true;
  table.hidden = true;

  try {
    const res = await fetch('/api/visitors');
    const json = await res.json();

    if (!res.ok) throw new Error(json.error || 'Failed to load visitors');

    allVisitors = json.visitors || [];
    renderTable(allVisitors);
    updateStats(allVisitors);

  } catch (err) {
    showToast(err.message, 'error');
    loadingState.style.display = 'none';
  }
}

function renderTable(visitors) {
  const loadingState = document.getElementById('loadingState');
  const emptyState   = document.getElementById('emptyState');
  const table        = document.getElementById('visitorTable');
  const tbody        = document.getElementById('visitorTableBody');

  loadingState.style.display = 'none';

  if (!visitors.length) {
    emptyState.hidden = false;
    table.hidden = true;
    return;
  }

  emptyState.hidden = true;
  table.hidden = false;

  tbody.innerHTML = visitors.map(v => {
    const name = `${v.first_name} ${v.last_name}`;
    const time = new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date(v.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });

    return `
      <tr>
        <td>
          <div class="visitor-name">${escHtml(name)}</div>
          <div class="visitor-company">${escHtml(v.email)}</div>
        </td>
        <td>${escHtml(v.company || '—')}</td>
        <td><span class="purpose-badge ${v.purpose}">${escHtml(v.purpose)}</span></td>
        <td>${escHtml(v.host || '—')}</td>
        <td class="visitor-time">${time}<br>${date}</td>
        <td><span class="status-dot">Checked in</span></td>
      </tr>`;
  }).join('');
}

function updateStats(visitors) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const oneHourAgo = new Date(now - 3600000);

  const today = visitors.filter(v => new Date(v.created_at) >= todayStart);
  const meetings = today.filter(v => v.purpose === 'meeting');
  const lastHour = today.filter(v => new Date(v.created_at) >= oneHourAgo);

  document.getElementById('totalCount').textContent = today.length;
  document.getElementById('purposeCount').textContent = meetings.length;
  document.getElementById('lastHour').textContent = lastHour.length;
}

// ── Search ──
document.getElementById('searchInput').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  if (!q) { renderTable(allVisitors); return; }

  const filtered = allVisitors.filter(v => {
    const full = `${v.first_name} ${v.last_name} ${v.email} ${v.company} ${v.purpose} ${v.host}`.toLowerCase();
    return full.includes(q);
  });
  renderTable(filtered);
});

// ── Refresh ──
document.getElementById('refreshBtn').addEventListener('click', () => {
  loadVisitors();
});

// ── Toast ──
let toastTimeout;
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 4000);
}

// ── Helpers ──
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
