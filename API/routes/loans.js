/**
 * @apiDefine LoanNotFound
 * @apiError (404) {String} error    "Not Found"
 * @apiError (404) {String} message  Human-readable description.
 */

const express = require('express');
const router = express.Router();
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../db/library.db');
const getDb = () => new Database(DB_PATH);

// ---------------------------------------------------------------------------
// GET /api/loans
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/loans List all loans
 * @apiName GetLoans
 * @apiGroup Loans
 * @apiVersion 1.0.0
 *
 * @apiQuery {String} [status]  Filter by status: "active" or "returned".
 * @apiQuery {Number} [member_id]  Filter by member ID.
 *
 * @apiSuccess {Object[]} loans  Array of loan objects with book and member details.
 * @apiSuccess {Number}   loans.id           Loan unique ID.
 * @apiSuccess {Number}   loans.book_id      Book ID.
 * @apiSuccess {String}   loans.book_title   Book title.
 * @apiSuccess {Number}   loans.member_id    Member ID.
 * @apiSuccess {String}   loans.member_name  Member name.
 * @apiSuccess {String}   loans.loaned_at    ISO timestamp of loan.
 * @apiSuccess {String}   loans.due_date     ISO due date.
 * @apiSuccess {String}   loans.returned_at  ISO timestamp of return (null if active).
 * @apiSuccess {String}   loans.status       "active" or "returned".
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   [{ "id": 1, "book_title": "1984", "member_name": "Alice Smith", "status": "active", ... }]
 */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    let query = `
      SELECT l.*, b.title AS book_title, m.name AS member_name
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
      WHERE 1=1
    `;
    const params = [];
    if (req.query.status) {
      query += ' AND l.status = ?';
      params.push(req.query.status);
    }
    if (req.query.member_id) {
      query += ' AND l.member_id = ?';
      params.push(req.query.member_id);
    }
    query += ' ORDER BY l.loaned_at DESC';
    const loans = db.prepare(query).all(...params);
    db.close();
    res.json(loans);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/loans/:id
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/loans/:id Get a single loan
 * @apiName GetLoan
 * @apiGroup Loans
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Loan unique ID.
 *
 * @apiSuccess {Number} id           Loan unique ID.
 * @apiSuccess {Number} book_id      Book ID.
 * @apiSuccess {String} book_title   Book title.
 * @apiSuccess {Number} member_id    Member ID.
 * @apiSuccess {String} member_name  Member name.
 * @apiSuccess {String} loaned_at    ISO timestamp of loan.
 * @apiSuccess {String} due_date     ISO due date.
 * @apiSuccess {String} returned_at  ISO timestamp of return.
 * @apiSuccess {String} status       "active" or "returned".
 *
 * @apiUse LoanNotFound
 */
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const loan = db.prepare(`
      SELECT l.*, b.title AS book_title, m.name AS member_name
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
      WHERE l.id = ?
    `).get(req.params.id);
    db.close();
    if (!loan) return res.status(404).json({ error: 'Not Found', message: `Loan with id ${req.params.id} not found` });
    res.json(loan);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/loans  – issue a book
// ---------------------------------------------------------------------------
/**
 * @api {post} /api/loans Issue a book loan
 * @apiName CreateLoan
 * @apiGroup Loans
 * @apiVersion 1.0.0
 *
 * @apiBody {Number} book_id    ID of the book to loan.
 * @apiBody {Number} member_id  ID of the member borrowing the book.
 * @apiBody {String} [due_date] ISO due date (defaults to 14 days from now).
 *
 * @apiSuccess (201) {Object} loan  The newly created loan.
 *
 * @apiError (400) {String} error    "Validation Error"
 * @apiError (400) {String} message  Missing required fields or no copies available.
 */
router.post('/', (req, res) => {
  const { book_id, member_id, due_date } = req.body;
  if (!book_id || !member_id) {
    return res.status(400).json({ error: 'Validation Error', message: 'book_id and member_id are required' });
  }
  try {
    const db = getDb();

    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(book_id);
    if (!book) { db.close(); return res.status(404).json({ error: 'Not Found', message: 'Book not found' }); }
    if (book.available_copies < 1) { db.close(); return res.status(400).json({ error: 'Unavailable', message: 'No copies of this book are currently available' }); }

    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(member_id);
    if (!member) { db.close(); return res.status(404).json({ error: 'Not Found', message: 'Member not found' }); }

    const dueDate = due_date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const result = db.prepare(
      'INSERT INTO loans (book_id, member_id, due_date) VALUES (?, ?, ?)'
    ).run(book_id, member_id, dueDate);

    db.prepare('UPDATE books SET available_copies = available_copies - 1, updated_at = datetime(\'now\') WHERE id = ?').run(book_id);

    const loan = db.prepare(`
      SELECT l.*, b.title AS book_title, m.name AS member_name
      FROM loans l JOIN books b ON l.book_id = b.id JOIN members m ON l.member_id = m.id
      WHERE l.id = ?
    `).get(result.lastInsertRowid);
    db.close();
    res.status(201).json(loan);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/loans/:id/return  – return a book
// ---------------------------------------------------------------------------
/**
 * @api {put} /api/loans/:id/return Return a loaned book
 * @apiName ReturnLoan
 * @apiGroup Loans
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Loan unique ID.
 *
 * @apiSuccess {Object} loan  The updated loan with status "returned".
 *
 * @apiError (400) {String} error    "Bad Request"
 * @apiError (400) {String} message  Loan already returned.
 *
 * @apiUse LoanNotFound
 */
router.put('/:id/return', (req, res) => {
  try {
    const db = getDb();
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id);
    if (!loan) { db.close(); return res.status(404).json({ error: 'Not Found', message: `Loan with id ${req.params.id} not found` }); }
    if (loan.status === 'returned') { db.close(); return res.status(400).json({ error: 'Bad Request', message: 'This loan has already been returned' }); }

    db.prepare('UPDATE loans SET status = \'returned\', returned_at = datetime(\'now\') WHERE id = ?').run(req.params.id);
    db.prepare('UPDATE books SET available_copies = available_copies + 1, updated_at = datetime(\'now\') WHERE id = ?').run(loan.book_id);

    const updated = db.prepare(`
      SELECT l.*, b.title AS book_title, m.name AS member_name
      FROM loans l JOIN books b ON l.book_id = b.id JOIN members m ON l.member_id = m.id
      WHERE l.id = ?
    `).get(req.params.id);
    db.close();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/loans/:id
// ---------------------------------------------------------------------------
/**
 * @api {delete} /api/loans/:id Delete a loan record
 * @apiName DeleteLoan
 * @apiGroup Loans
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Loan unique ID.
 *
 * @apiSuccess {String} message  Confirmation message.
 *
 * @apiUse LoanNotFound
 */
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id);
    if (!loan) { db.close(); return res.status(404).json({ error: 'Not Found', message: `Loan with id ${req.params.id} not found` }); }

    // If still active, restore available copy
    if (loan.status === 'active') {
      db.prepare('UPDATE books SET available_copies = available_copies + 1, updated_at = datetime(\'now\') WHERE id = ?').run(loan.book_id);
    }
    db.prepare('DELETE FROM loans WHERE id = ?').run(req.params.id);
    db.close();
    res.json({ message: 'Loan record deleted successfully', deleted: loan });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

module.exports = router;
