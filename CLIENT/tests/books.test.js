/**
 * TestCafe functional tests for the Library Management System client.
 * Requires:
 *   - API running on http://localhost:8000
 *   - Client running on http://localhost:3000
 */

import { Selector, ClientFunction } from 'testcafe';

const BASE_URL = 'http://localhost:3000';

// ── Selectors ──────────────────────────────────────────────────────────────
const navBooks   = Selector('.nav-btn[data-view="books"]');
const navMembers = Selector('.nav-btn[data-view="members"]');
const navLoans   = Selector('.nav-btn[data-view="loans"]');

const booksGrid    = Selector('#books-grid');
const bookCard     = Selector('.book-card');
const addBookBtn   = Selector('#btn-add-book');
const bookSearch   = Selector('#book-search');
const genreFilter  = Selector('#book-genre-filter');
const availFilter  = Selector('#book-available-filter');

const modal        = Selector('#modal-overlay');
const modalTitle   = Selector('#modal-title');
const modalSubmit  = Selector('#modal-submit');
const modalCancel  = Selector('#modal-cancel');
const modalError   = Selector('#modal-error');
const toast        = Selector('#toast');

const membersTable = Selector('#members-table tbody');
const addMemberBtn = Selector('#btn-add-member');
const memberSearch = Selector('#member-search');

const loansTable   = Selector('#loans-table tbody');
const issueLoanBtn = Selector('#btn-issue-loan');
const loanFilter   = Selector('#loan-status-filter');

// ── Helpers ────────────────────────────────────────────────────────────────
async function fillInput(t, selector, value) {
  await t.selectText(selector).pressKey('delete').typeText(selector, value);
}

// ── BOOKS TESTS ────────────────────────────────────────────────────────────
fixture('Books – Catalogue')
  .page(BASE_URL)
  .beforeEach(async t => {
    await t.click(navBooks);
    await t.expect(booksGrid.exists).ok('Books grid should exist');
  });

test('Books view loads and displays book cards', async t => {
  await t
    .expect(bookCard.count).gt(0, 'Should display at least one book card')
    .expect(Selector('.book-card-title').exists).ok('Book cards should have titles');
});

test('Search filters books by title', async t => {
  await fillInput(t, bookSearch, '1984');
  await t
    .expect(bookCard.count).gte(1, 'Should find at least one result for "1984"')
    .expect(Selector('.book-card-title').withText('1984').exists).ok();
});

test('Search with no results shows empty state', async t => {
  await fillInput(t, bookSearch, 'xyznonexistentbookxyz');
  await t.expect(Selector('.empty-state').exists).ok('Should show empty state for no results');
});

test('Genre filter narrows results', async t => {
  await t.click(genreFilter).click(genreFilter.find('option').withText('Fantasy'));
  const count = await bookCard.count;
  await t.expect(count).gt(0, 'Fantasy books should exist');
  // All visible cards should be Fantasy
  for (let i = 0; i < count; i++) {
    await t.expect(bookCard.nth(i).find('.book-card-genre').innerText).eql('Fantasy');
  }
});

test('Available only filter shows only books with copies', async t => {
  await t.click(availFilter);
  const count = await bookCard.count;
  for (let i = 0; i < count; i++) {
    await t.expect(bookCard.nth(i).find('.copies-available').exists).ok('All shown books should be available');
  }
});

test('Add book modal opens and closes', async t => {
  await t
    .click(addBookBtn)
    .expect(modal.hasClass('hidden')).notOk('Modal should be visible')
    .expect(modalTitle.innerText).eql('Add New Book')
    .click(modalCancel)
    .expect(modal.hasClass('hidden')).ok('Modal should close on cancel');
});

test('Add book shows validation error for empty form', async t => {
  await t
    .click(addBookBtn)
    .click(modalSubmit)
    .expect(modalError.hasClass('hidden')).notOk('Error message should appear');
});

test('Add a new book successfully', async t => {
  const uniqueIsbn = `978-TEST-${Date.now()}`;
  await t.click(addBookBtn);
  await t
    .typeText(Selector('[name=title]'), 'Test Book Title')
    .typeText(Selector('[name=author]'), 'Test Author')
    .typeText(Selector('[name=isbn]'), uniqueIsbn)
    .typeText(Selector('[name=genre]'), 'Test Genre')
    .typeText(Selector('[name=published_year]'), '2024')
    .typeText(Selector('[name=publisher]'), 'Test Publisher')
    .typeText(Selector('[name=pages]'), '200')
    .click(modalSubmit);

  await t
    .expect(modal.hasClass('hidden')).ok('Modal should close after save')
    .expect(toast.hasClass('hidden')).notOk('Toast should appear')
    .expect(toast.innerText).contains('added');
});

test('Edit book modal pre-fills existing data', async t => {
  await t.click(bookCard.nth(0).find('.btn-secondary'));
  await t
    .expect(modal.hasClass('hidden')).notOk('Edit modal should open')
    .expect(modalTitle.innerText).eql('Edit Book')
    .expect(Selector('[name=title]').value).notEql('', 'Title should be pre-filled');
  await t.click(modalCancel);
});

// ── MEMBERS TESTS ──────────────────────────────────────────────────────────
fixture('Members')
  .page(BASE_URL)
  .beforeEach(async t => {
    await t.click(navMembers);
    await t.expect(membersTable.exists).ok();
  });

test('Members view loads and shows table rows', async t => {
  await t.expect(membersTable.find('tr').count).gt(0, 'Should have at least one member row');
});

test('Member search filters results', async t => {
  await fillInput(t, memberSearch, 'Alice');
  await t.expect(membersTable.find('tr').count).gte(1);
  await t.expect(membersTable.find('tr').nth(0).innerText).contains('Alice');
});

test('Add member modal opens', async t => {
  await t
    .click(addMemberBtn)
    .expect(modal.hasClass('hidden')).notOk()
    .expect(modalTitle.innerText).eql('Add New Member');
  await t.click(modalCancel);
});

test('Add member validation error on empty submit', async t => {
  await t
    .click(addMemberBtn)
    .click(modalSubmit)
    .expect(modalError.hasClass('hidden')).notOk();
});

test('Add a new member successfully', async t => {
  const uniqueEmail = `test${Date.now()}@example.com`;
  await t.click(addMemberBtn);
  await t
    .typeText(Selector('[name=name]'), 'Test Member')
    .typeText(Selector('[name=email]'), uniqueEmail)
    .typeText(Selector('[name=phone]'), '07700 999999')
    .click(modalSubmit);
  await t
    .expect(modal.hasClass('hidden')).ok()
    .expect(toast.innerText).contains('added');
});

// ── LOANS TESTS ────────────────────────────────────────────────────────────
fixture('Loans')
  .page(BASE_URL)
  .beforeEach(async t => {
    await t.click(navLoans);
    await t.expect(loansTable.exists).ok();
  });

test('Loans view loads', async t => {
  await t.expect(loansTable.find('tr').count).gte(0);
});

test('Filter loans by active status', async t => {
  await t.click(loanFilter).click(loanFilter.find('option[value="active"]'));
  const rows = loansTable.find('tr');
  const count = await rows.count;
  if (count > 0) {
    for (let i = 0; i < count; i++) {
      const badge = rows.nth(i).find('.badge');
      const text = await badge.innerText;
      await t.expect(['Active', 'Overdue'].some(s => text.includes(s))).ok('Should only show active/overdue loans');
    }
  }
});

test('Filter loans by returned status', async t => {
  await t.click(loanFilter).click(loanFilter.find('option[value="returned"]'));
  const rows = loansTable.find('tr');
  const count = await rows.count;
  if (count > 0) {
    await t.expect(rows.nth(0).find('.badge-returned').exists).ok('Should show returned badge');
  }
});

test('Issue loan modal opens with book and member dropdowns', async t => {
  await t.click(issueLoanBtn);
  await t
    .expect(modal.hasClass('hidden')).notOk()
    .expect(modalTitle.innerText).eql('Issue Loan')
    .expect(Selector('[name=book_id]').exists).ok('Book dropdown should exist')
    .expect(Selector('[name=member_id]').exists).ok('Member dropdown should exist');
  await t.click(modalCancel);
});
