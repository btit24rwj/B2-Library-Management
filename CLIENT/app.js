/**
 * Library Management System – Client Application
 * Communicates with the REST API at http://localhost:8000
 */

const API = 'http://localhost:8000/api';

// ── State ──────────────────────────────────────────────────────────────────
let allBooks   = [];
let allMembers = [];
let allLoans   = [];

// ── Utility ────────────────────────────────────────────────────────────────
function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), duration);
}

function showError(msg) {
  const el = document.getElementById('modal-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function clearError() {
  const el = document.getElementById('modal-error');
  el.textContent = '';
  el.classList.add('hidden');
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isOverdue(dueDate, status) {
  if (status !== 'active') return false;
  return new Date(dueDate) < new Date();
}

// ── API helpers ────────────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ── Navigation ─────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`view-${btn.dataset.view}`).classList.add('active');
    if (btn.dataset.view === 'books')   loadBooks();
    if (btn.dataset.view === 'members') loadMembers();
    if (btn.dataset.view === 'loans')   loadLoans();
  });
});

// ── Modal ──────────────────────────────────────────────────────────────────
function openModal(title, formHtml, onSubmit) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-form').innerHTML = formHtml;
  clearError();
  document.getElementById('modal-overlay').classList.remove('hidden');

  document.getElementById('modal-submit').onclick = async () => {
    clearError();
    try { await onSubmit(); }
    catch (e) { showError(e.message); }
  };
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-cancel').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

// ── BOOKS ──────────────────────────────────────────────────────────────────
async function loadBooks() {
  const grid = document.getElementById('books-grid');
  grid.innerHTML = '<div class="loading">Loading books…</div>';
  try {
    const params = new URLSearchParams();
    const search = document.getElementById('book-search').value.trim();
    const genre  = document.getElementById('book-genre-filter').value;
    const avail  = document.getElementById('book-available-filter').checked;
    if (search) params.set('search', search);
    if (genre)  params.set('genre', genre);
    if (avail)  params.set('available', 'true');

    allBooks = await apiFetch(`/books?${params}`);
    renderBooks(allBooks);
    populateGenreFilter(allBooks);
  } catch (e) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><p>${e.message}</p></div>`;
  }
}

function populateGenreFilter(books) {
  const sel = document.getElementById('book-genre-filter');
  const current = sel.value;
  const genres = [...new Set(books.map(b => b.genre))].sort();
  sel.innerHTML = '<option value="">All Genres</option>' +
    genres.map(g => `<option value="${g}" ${g === current ? 'selected' : ''}>${g}</option>`).join('');
}

function renderBooks(books) {
  const grid = document.getElementById('books-grid');
  if (!books.length) {
    grid.innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>No books found.</p></div>';
    return;
  }
  grid.innerHTML = books.map(b => `
    <div class="book-card" data-id="${b.id}">
      <img src="${b.cover_image || ''}" alt="${b.title}" onerror="this.src='https://via.placeholder.com/220x200?text=No+Cover'" loading="lazy" />
      <div class="book-card-body">
        <div class="book-card-title">${b.title}</div>
        <div class="book-card-author">${b.author}</div>
        <div class="book-card-genre">${b.genre}</div>
        <div class="book-card-copies">
          ${b.available_copies > 0
            ? `<span class="copies-available">✓ ${b.available_copies} / ${b.total_copies} available</span>`
            : `<span class="copies-none">✗ No copies available</span>`}
        </div>
      </div>
      <div class="book-card-actions">
        <button class="btn btn-sm btn-secondary" onclick="editBook(${b.id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteBook(${b.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

// Search / filter listeners
document.getElementById('book-search').addEventListener('input', loadBooks);
document.getElementById('book-genre-filter').addEventListener('change', loadBooks);
document.getElementById('book-available-filter').addEventListener('change', loadBooks);

// Add book
document.getElementById('btn-add-book').addEventListener('click', () => {
  openModal('Add New Book', bookForm(), async () => {
    const body = collectBookForm();
    await apiFetch('/books', { method: 'POST', body: JSON.stringify(body) });
    closeModal();
    showToast('Book added successfully');
    loadBooks();
  });
});

function bookForm(b = {}) {
  return `
    <div class="form-group"><label>Title *</label><input name="title" value="${b.title || ''}" required /></div>
    <div class="form-group"><label>Author *</label><input name="author" value="${b.author || ''}" required /></div>
    <div class="form-group"><label>ISBN *</label><input name="isbn" value="${b.isbn || ''}" required /></div>
    <div class="form-group"><label>Genre *</label><input name="genre" value="${b.genre || ''}" required /></div>
    <div class="form-group"><label>Published Year *</label><input name="published_year" type="number" value="${b.published_year || ''}" required /></div>
    <div class="form-group"><label>Publisher *</label><input name="publisher" value="${b.publisher || ''}" required /></div>
    <div class="form-group"><label>Pages *</label><input name="pages" type="number" value="${b.pages || ''}" required /></div>
    <div class="form-group"><label>Language</label><input name="language" value="${b.language || 'English'}" /></div>
    <div class="form-group"><label>Available Copies</label><input name="available_copies" type="number" value="${b.available_copies ?? 1}" /></div>
    <div class="form-group"><label>Total Copies</label><input name="total_copies" type="number" value="${b.total_copies ?? 1}" /></div>
    <div class="form-group"><label>Cover Image URL</label><input name="cover_image" value="${b.cover_image || ''}" /></div>
    <div class="form-group"><label>Description</label><textarea name="description">${b.description || ''}</textarea></div>
  `;
}

function collectBookForm() {
  const f = document.getElementById('modal-form');
  return {
    title:            f.querySelector('[name=title]').value.trim(),
    author:           f.querySelector('[name=author]').value.trim(),
    isbn:             f.querySelector('[name=isbn]').value.trim(),
    genre:            f.querySelector('[name=genre]').value.trim(),
    published_year:   parseInt(f.querySelector('[name=published_year]').value),
    publisher:        f.querySelector('[name=publisher]').value.trim(),
    pages:            parseInt(f.querySelector('[name=pages]').value),
    language:         f.querySelector('[name=language]').value.trim() || 'English',
    available_copies: parseInt(f.querySelector('[name=available_copies]').value) || 1,
    total_copies:     parseInt(f.querySelector('[name=total_copies]').value) || 1,
    cover_image:      f.querySelector('[name=cover_image]').value.trim() || null,
    description:      f.querySelector('[name=description]').value.trim() || null,
  };
}

async function editBook(id) {
  const book = await apiFetch(`/books/${id}`);
  openModal('Edit Book', bookForm(book), async () => {
    const body = collectBookForm();
    await apiFetch(`/books/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    closeModal();
    showToast('Book updated');
    loadBooks();
  });
}

async function deleteBook(id) {
  const book = allBooks.find(b => b.id === id);
  if (!confirm(`Delete "${book?.title}"? This cannot be undone.`)) return;
  try {
    await apiFetch(`/books/${id}`, { method: 'DELETE' });
    showToast('Book deleted');
    loadBooks();
  } catch (e) { showToast(`Error: ${e.message}`); }
}

// ── MEMBERS ────────────────────────────────────────────────────────────────
async function loadMembers() {
  const tbody = document.querySelector('#members-table tbody');
  tbody.innerHTML = '<tr><td colspan="6" class="loading">Loading members…</td></tr>';
  try {
    const search = document.getElementById('member-search').value.trim();
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    allMembers = await apiFetch(`/members${params}`);
    renderMembers(allMembers);
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6">${e.message}</td></tr>`;
  }
}

function renderMembers(members) {
  const tbody = document.querySelector('#members-table tbody');
  if (!members.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No members found.</td></tr>';
    return;
  }
  tbody.innerHTML = members.map(m => `
    <tr>
      <td>${m.id}</td>
      <td>${m.name}</td>
      <td>${m.email}</td>
      <td>${m.phone || '—'}</td>
      <td>${formatDate(m.joined_at)}</td>
      <td class="td-actions">
        <button class="btn btn-sm btn-secondary" onclick="editMember(${m.id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteMember(${m.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('member-search').addEventListener('input', loadMembers);

document.getElementById('btn-add-member').addEventListener('click', () => {
  openModal('Add New Member', memberForm(), async () => {
    const body = collectMemberForm();
    await apiFetch('/members', { method: 'POST', body: JSON.stringify(body) });
    closeModal();
    showToast('Member added');
    loadMembers();
  });
});

function memberForm(m = {}) {
  return `
    <div class="form-group"><label>Full Name *</label><input name="name" value="${m.name || ''}" required /></div>
    <div class="form-group"><label>Email *</label><input name="email" type="email" value="${m.email || ''}" required /></div>
    <div class="form-group"><label>Phone</label><input name="phone" value="${m.phone || ''}" /></div>
  `;
}

function collectMemberForm() {
  const f = document.getElementById('modal-form');
  return {
    name:  f.querySelector('[name=name]').value.trim(),
    email: f.querySelector('[name=email]').value.trim(),
    phone: f.querySelector('[name=phone]').value.trim() || null,
  };
}

async function editMember(id) {
  const member = await apiFetch(`/members/${id}`);
  openModal('Edit Member', memberForm(member), async () => {
    const body = collectMemberForm();
    await apiFetch(`/members/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    closeModal();
    showToast('Member updated');
    loadMembers();
  });
}

async function deleteMember(id) {
  const m = allMembers.find(x => x.id === id);
  if (!confirm(`Delete member "${m?.name}"?`)) return;
  try {
    await apiFetch(`/members/${id}`, { method: 'DELETE' });
    showToast('Member deleted');
    loadMembers();
  } catch (e) { showToast(`Error: ${e.message}`); }
}

// ── LOANS ──────────────────────────────────────────────────────────────────
async function loadLoans() {
  const tbody = document.querySelector('#loans-table tbody');
  tbody.innerHTML = '<tr><td colspan="7" class="loading">Loading loans…</td></tr>';
  try {
    const status = document.getElementById('loan-status-filter').value;
    const params = status ? `?status=${status}` : '';
    allLoans = await apiFetch(`/loans${params}`);
    renderLoans(allLoans);
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7">${e.message}</td></tr>`;
  }
}

function renderLoans(loans) {
  const tbody = document.querySelector('#loans-table tbody');
  if (!loans.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No loans found.</td></tr>';
    return;
  }
  tbody.innerHTML = loans.map(l => {
    const overdue = isOverdue(l.due_date, l.status);
    const badge = l.status === 'returned'
      ? '<span class="badge badge-returned">Returned</span>'
      : overdue
        ? '<span class="badge badge-overdue">Overdue</span>'
        : '<span class="badge badge-active">Active</span>';
    return `
      <tr>
        <td>${l.id}</td>
        <td>${l.book_title}</td>
        <td>${l.member_name}</td>
        <td>${formatDate(l.loaned_at)}</td>
        <td>${formatDate(l.due_date)}</td>
        <td>${badge}</td>
        <td class="td-actions">
          ${l.status === 'active' ? `<button class="btn btn-sm btn-warning" onclick="returnLoan(${l.id})">Return</button>` : ''}
          <button class="btn btn-sm btn-danger" onclick="deleteLoan(${l.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

document.getElementById('loan-status-filter').addEventListener('change', loadLoans);

document.getElementById('btn-issue-loan').addEventListener('click', async () => {
  // Pre-fetch books and members for the dropdowns
  const [books, members] = await Promise.all([
    apiFetch('/books?available=true'),
    apiFetch('/members')
  ]);
  const bookOptions  = books.map(b => `<option value="${b.id}">${b.title} (${b.available_copies} avail.)</option>`).join('');
  const memberOptions = members.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
  const defaultDue = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  openModal('Issue Loan', `
    <div class="form-group"><label>Book *</label><select name="book_id">${bookOptions}</select></div>
    <div class="form-group"><label>Member *</label><select name="member_id">${memberOptions}</select></div>
    <div class="form-group"><label>Due Date</label><input name="due_date" type="date" value="${defaultDue}" /></div>
  `, async () => {
    const f = document.getElementById('modal-form');
    const body = {
      book_id:   parseInt(f.querySelector('[name=book_id]').value),
      member_id: parseInt(f.querySelector('[name=member_id]').value),
      due_date:  f.querySelector('[name=due_date]').value,
    };
    await apiFetch('/loans', { method: 'POST', body: JSON.stringify(body) });
    closeModal();
    showToast('Loan issued');
    loadLoans();
  });
});

async function returnLoan(id) {
  if (!confirm('Mark this loan as returned?')) return;
  try {
    await apiFetch(`/loans/${id}/return`, { method: 'PUT' });
    showToast('Book returned');
    loadLoans();
  } catch (e) { showToast(`Error: ${e.message}`); }
}

async function deleteLoan(id) {
  if (!confirm('Delete this loan record?')) return;
  try {
    await apiFetch(`/loans/${id}`, { method: 'DELETE' });
    showToast('Loan deleted');
    loadLoans();
  } catch (e) { showToast(`Error: ${e.message}`); }
}

// ── Init ───────────────────────────────────────────────────────────────────
loadBooks();
