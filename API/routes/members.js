/**
 * @apiDefine MemberNotFound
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
// GET /api/members
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/members List all members
 * @apiName GetMembers
 * @apiGroup Members
 * @apiVersion 1.0.0
 *
 * @apiQuery {String} [search]  Search by name or email.
 *
 * @apiSuccess {Object[]} members  Array of member objects.
 * @apiSuccess {Number}   members.id          Unique identifier.
 * @apiSuccess {String}   members.name        Full name.
 * @apiSuccess {String}   members.email       Email address.
 * @apiSuccess {String}   members.phone       Phone number.
 * @apiSuccess {String}   members.joined_at   ISO timestamp of membership.
 *
 * @apiSuccessExample {json} Success-Response:
 *   HTTP/1.1 200 OK
 *   [{ "id": 1, "name": "Alice Smith", "email": "alice@example.com", ... }]
 */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    let query = 'SELECT * FROM members WHERE 1=1';
    const params = [];
    if (req.query.search) {
      query += ' AND (LOWER(name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))';
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    query += ' ORDER BY name ASC';
    const members = db.prepare(query).all(...params);
    db.close();
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/members/:id
// ---------------------------------------------------------------------------
/**
 * @api {get} /api/members/:id Get a single member
 * @apiName GetMember
 * @apiGroup Members
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Member unique ID.
 *
 * @apiSuccess {Number} id        Unique identifier.
 * @apiSuccess {String} name      Full name.
 * @apiSuccess {String} email     Email address.
 * @apiSuccess {String} phone     Phone number.
 * @apiSuccess {String} joined_at ISO timestamp of membership.
 *
 * @apiUse MemberNotFound
 */
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    db.close();
    if (!member) return res.status(404).json({ error: 'Not Found', message: `Member with id ${req.params.id} not found` });
    res.json(member);
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /api/members
// ---------------------------------------------------------------------------
/**
 * @api {post} /api/members Add a new member
 * @apiName CreateMember
 * @apiGroup Members
 * @apiVersion 1.0.0
 *
 * @apiBody {String} name   Full name.
 * @apiBody {String} email  Email address (must be unique).
 * @apiBody {String} [phone] Phone number.
 *
 * @apiSuccess (201) {Object} member  The newly created member.
 *
 * @apiError (400) {String} error    "Validation Error"
 * @apiError (400) {String} message  Missing required fields.
 * @apiError (409) {String} error    "Conflict"
 * @apiError (409) {String} message  Email already registered.
 */
router.post('/', (req, res) => {
  const { name, email, phone = null } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Validation Error', message: 'name and email are required' });
  }
  try {
    const db = getDb();
    const result = db.prepare('INSERT INTO members (name, email, phone) VALUES (?, ?, ?)').run(name, email, phone);
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(result.lastInsertRowid);
    db.close();
    res.status(201).json(member);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Conflict', message: 'A member with that email already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/members/:id
// ---------------------------------------------------------------------------
/**
 * @api {put} /api/members/:id Update a member
 * @apiName UpdateMember
 * @apiGroup Members
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Member unique ID.
 *
 * @apiBody {String} [name]   Full name.
 * @apiBody {String} [email]  Email address.
 * @apiBody {String} [phone]  Phone number.
 *
 * @apiSuccess {Object} member  The updated member.
 *
 * @apiUse MemberNotFound
 */
router.put('/:id', (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!existing) {
      db.close();
      return res.status(404).json({ error: 'Not Found', message: `Member with id ${req.params.id} not found` });
    }
    const name  = req.body.name  !== undefined ? req.body.name  : existing.name;
    const email = req.body.email !== undefined ? req.body.email : existing.email;
    const phone = req.body.phone !== undefined ? req.body.phone : existing.phone;

    db.prepare('UPDATE members SET name=?, email=?, phone=?, updated_at=datetime(\'now\') WHERE id=?').run(name, email, phone, req.params.id);
    const updated = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    db.close();
    res.json(updated);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Conflict', message: 'A member with that email already exists' });
    }
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/members/:id
// ---------------------------------------------------------------------------
/**
 * @api {delete} /api/members/:id Delete a member
 * @apiName DeleteMember
 * @apiGroup Members
 * @apiVersion 1.0.0
 *
 * @apiParam {Number} id  Member unique ID.
 *
 * @apiSuccess {String} message  Confirmation message.
 *
 * @apiUse MemberNotFound
 */
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!existing) {
      db.close();
      return res.status(404).json({ error: 'Not Found', message: `Member with id ${req.params.id} not found` });
    }
    db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
    db.close();
    res.json({ message: 'Member deleted successfully', deleted: existing });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

module.exports = router;
