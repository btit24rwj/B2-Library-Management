/**
 * @apiDefine BookNotFound
 * @apiError (404) {String} error  "Not Found"
 * @apiError (404) {String} message  Human-readable description.
 */

/**
 * @apiDefine ValidationError
 * @apiError (400) {String} error  "Validation Error"
 * @apiError (400) {String} message  Human-readable description.
 */

const express = require('express');
const router = express.Router();
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../db/library.db');
const getDb = () => new Database(DB_PATH);

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
function validate(body) {
  const required = ['title', 'author', 'isbn', 'genre', 'published_year', 'publisher', 'pages'];
  const missing = required.filter(f => body[f] === undefined || body[f] === '');
  return missing;
}

// ---------------------------------------------------------------------------
// GET /api/books
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/books List all books
 * @apiName GetBooks
 * @apiGroup Books
 * @apiVersion 1.0.0
 *
 * @apiQuery {String} [genre]   Filter by genre (case-insensitive).
 * @apiQuery {String} [search]  Search title or author (case-insensitive).
 * @apiQuery {String} [available] Set to "true" to return only books with copies available.
 *
 * @apiSuccess {Object[]} books  Array of book objects.
 * @apiSuccess {Number}   books.id               Unique identifier.
 * @apiSuccess {String}   books.title            Book title.
 * @apiSuccess {String}   books.author           Author name.
 * @apiSuccess {String}   books.isbn             ISBN-13.
 * @apiSuccess {String}   books.genre            Genre.
 * @apiSuccess {Number}   books.published_year   Year of publication.
 * @apiSuccess {String}   books.publisher        Publisher name.
 * @apiSuccess {Number}   books.pages            Number of pages.
 * @apiSuccess {String}   books.language         Language.
 * @apiSuccess {Number}   books.available_copies Copies currently available.
 * @apiSuccess {Number}   books.total_copies     Total copies held.
 * @apiSuccess {String}   books.description      Short description.
 * @apiSuccess {String}   books.cover_image      URL to cover image.
 * @apiSuccess {String}   books.created_at       ISO timestamp of creation.
 * @apiSuccess {String}   books.updated_at       ISO timestamp of last update.
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   [{ "id": 1, "title": "1984", "author": "George Orwell", ... }]
 */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    let query = 'SELECT * FROM books WHERE 1=1';
    const params = [];

    if (req.query.genre) {
      query += ' AND LOWER(genre) = LOWER(?)';
      params.push(req.query.genre);
    }
    if (req.query.search) {
      query += ' AND (LOWER(title) LIKE LOWER(?) OR LOWER(author) LIKE LOWER(?))';
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.available === 'true') {
      query += ' AND available_copies > 0';
    }

    query += ' ORDER BY title ASC';
    const books = db.prepare(query).all(...params);
    db.close();
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/books/:id
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/books/:id Get a single book
 * @apiName GetBook
 * @apiGroup Books
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Book unique ID.
 *
 * @apiSuccess {Number} id               Unique identifier.
 * @apiSuccess {String} title            Book title.
 * @apiSuccess {String} author           Author name.
 * @apiSuccess {String} isbn             ISBN-13.
 * @apiSuccess {String} genre            Genre.
 * @apiSuccess {Number} published_year   Year of publication.
 * @apiSuccess {String} publisher        Publisher name.
 * @apiSuccess {Number} pages            Number of pages.
 * @apiSuccess {String} language         Language.
 * @apiSuccess {Number} available_copies Copies currently available.
 * @apiSuccess {Number} total_copies     Total copies held.
 * @apiSuccess {String} description      Short description.
 * @apiSuccess {String} cover_image      URL to cover image.
 *
 * @apiUse BookNotFound
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   { "id": 1, "title": "1984", "author": "George Orwell", ... }
 */
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    db.close();
    if (!book) return res.status(404).json({ error: 'Not Found', message: `Book with id ${req.params.id} not found` });
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/books
// ---------------------------------------------------------------------------
/**
 * @api {post} /api/books Add a new book
 * @apiName CreateBook
 * @apiGroup Books
 * @apiVersion 1.0.0
 *
 * @apiBody {String} title            Book title.
 * @apiBody {String} author           Author name.
 * @apiBody {String} isbn             ISBN-13 (must be unique).
 * @apiBody {String} genre            Genre.
 * @apiBody {Number} published_year   Year of publication.
 * @apiBody {String} publisher        Publisher name.
 * @apiBody {Number} pages            Number of pages.
 * @apiBody {String} [language="English"]  Language.
 * @apiBody {Number} [available_copies=1]  Copies available.
 * @apiBody {Number} [total_copies=1]      Total copies.
 * @apiBody {String} [description]    Short description.
 * @apiBody {String} [cover_image]    URL to cover image.
 *
 * @apiSuccess (201) {Object} book  The newly created book.
 *
 * @apiUse ValidationError
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 201 Created
 *   { "id": 26, "title": "New Book", ... }
 */
router.post('/', (req, res) => {
  const missing = validate(req.body);
  if (missing.length) {
    return res.status(400).json({ error: 'Validation Error', message: `Missing required fields: ${missing.join(', ')}` });
  }
  try {
    const db = getDb();
    const { title, author, isbn, genre, published_year, publisher, pages,
            language = 'English', available_copies = 1, total_copies = 1,
            description = null, cover_image = null } = req.body;

    const stmt = db.prepare(`
      INSERT INTO books (title, author, isbn, genre, published_year, publisher, pages, language, available_copies, total_copies, description, cover_image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(title, author, isbn, genre, published_year, publisher, pages, language, available_copies, total_copies, description, cover_image);
    const newBook = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
    db.close();
    res.status(201).json(newBook);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Conflict', message: 'A book with that ISBN already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/books/:id
// ---------------------------------------------------------------------------
/**
 * @api {put} /api/books/:id Update a book
 * @apiName UpdateBook
 * @apiGroup Books
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Book unique ID.
 *
 * @apiBody {String} [title]            Book title.
 * @apiBody {String} [author]           Author name.
 * @apiBody {String} [isbn]             ISBN-13.
 * @apiBody {String} [genre]            Genre.
 * @apiBody {Number} [published_year]   Year of publication.
 * @apiBody {String} [publisher]        Publisher name.
 * @apiBody {Number} [pages]            Number of pages.
 * @apiBody {String} [language]         Language.
 * @apiBody {Number} [available_copies] Copies available.
 * @apiBody {Number} [total_copies]     Total copies.
 * @apiBody {String} [description]      Short description.
 * @apiBody {String} [cover_image]      URL to cover image.
 *
 * @apiSuccess {Object} book  The updated book.
 *
 * @apiUse BookNotFound
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   { "id": 1, "title": "Updated Title", ... }
 */
router.put('/:id', (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    if (!existing) {
      db.close();
      return res.status(404).json({ error: 'Not Found', message: `Book with id ${req.params.id} not found` });
    }

    const fields = ['title', 'author', 'isbn', 'genre', 'published_year', 'publisher',
                    'pages', 'language', 'available_copies', 'total_copies', 'description', 'cover_image'];
    const updates = {};
    fields.forEach(f => { updates[f] = req.body[f] !== undefined ? req.body[f] : existing[f]; });

    db.prepare(`
      UPDATE books SET
        title=?, author=?, isbn=?, genre=?, published_year=?, publisher=?,
        pages=?, language=?, available_copies=?, total_copies=?, description=?, cover_image=?,
        updated_at=datetime('now')
      WHERE id=?
    `).run(updates.title, updates.author, updates.isbn, updates.genre, updates.published_year,
           updates.publisher, updates.pages, updates.language, updates.available_copies,
           updates.total_copies, updates.description, updates.cover_image, req.params.id);

    const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    db.close();
    res.json(updated);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Conflict', message: 'A book with that ISBN already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/books/:id
// ---------------------------------------------------------------------------
/**
 * @api {delete} /api/books/:id Delete a book
 * @apiName DeleteBook
 * @apiGroup Books
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Book unique ID.
 *
 * @apiSuccess {String} message  Confirmation message.
 *
 * @apiUse BookNotFound
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   { "message": "Book deleted successfully" }
 */
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    if (!existing) {
      db.close();
      return res.status(404).json({ error: 'Not Found', message: `Book with id ${req.params.id} not found` });
    }
    db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
    db.close();
    res.json({ message: 'Book deleted successfully', deleted: existing });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

module.exports = router;
