/**
 * Database initialisation script
 * ──────────────────────────────
 * Creates the `books` table (if it does not already exist) and seeds it with
 * 25 realistic library records.  Run directly with `node db/init.js` or
 * automatically via the `prestart` npm script.
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'library.db');

function initialise() {
  const db = new Database(DB_PATH);

  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL');

  // Create books table
  db.exec(`
    CREATE TABLE IF NOT EXISTS books (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT    NOT NULL,
      author        TEXT    NOT NULL,
      isbn          TEXT    UNIQUE NOT NULL,
      genre         TEXT    NOT NULL,
      published_year INTEGER NOT NULL,
      publisher     TEXT    NOT NULL,
      pages         INTEGER NOT NULL,
      language      TEXT    NOT NULL DEFAULT 'English',
      available_copies INTEGER NOT NULL DEFAULT 1,
      total_copies  INTEGER NOT NULL DEFAULT 1,
      description   TEXT,
      cover_image   TEXT,
      created_at    TEXT    DEFAULT (datetime('now')),
      updated_at    TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      email      TEXT    UNIQUE NOT NULL,
      phone      TEXT,
      joined_at  TEXT    DEFAULT (datetime('now')),
      updated_at TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS loans (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id     INTEGER NOT NULL REFERENCES books(id),
      member_id   INTEGER NOT NULL REFERENCES members(id),
      loaned_at   TEXT    DEFAULT (datetime('now')),
      due_date    TEXT    NOT NULL,
      returned_at TEXT,
      status      TEXT    NOT NULL DEFAULT 'active'
    );
  `);

  // Check if data already exists
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM books').get();
  if (count.cnt > 0) {
    console.log(`Database already seeded with ${count.cnt} records – skipping.`);
    db.close();
    return;
  }

  // Seed data – 25 books with realistic information
  const seedBooks = [
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '978-0-06-112008-4',
      genre: 'Fiction',
      published_year: 1960,
      publisher: 'J. B. Lippincott & Co.',
      pages: 281,
      language: 'English',
      available_copies: 3,
      total_copies: 5,
      description: 'A novel about racial injustice in the Deep South, seen through the eyes of young Scout Finch as her father, lawyer Atticus Finch, defends a black man accused of a crime.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg'
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0-45-152493-5',
      genre: 'Dystopian Fiction',
      published_year: 1949,
      publisher: 'Secker & Warburg',
      pages: 328,
      language: 'English',
      available_copies: 2,
      total_copies: 4,
      description: 'A dystopian novel set in a totalitarian society under the omnipresent surveillance of Big Brother. Winston Smith struggles with oppression in Oceania.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg'
    },
    {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      isbn: '978-0-14-143951-8',
      genre: 'Romance',
      published_year: 1813,
      publisher: 'T. Egerton',
      pages: 432,
      language: 'English',
      available_copies: 4,
      total_copies: 4,
      description: 'The story follows Elizabeth Bennet as she navigates issues of manners, morality, and marriage in early 19th-century England.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg'
    },
    {
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      isbn: '978-0-74-327356-5',
      genre: 'Fiction',
      published_year: 1925,
      publisher: "Charles Scribner's Sons",
      pages: 180,
      language: 'English',
      available_copies: 1,
      total_copies: 3,
      description: 'A portrait of the Jazz Age in all of its decadence and excess, Gatsby captured the spirit of the author\'s generation.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg'
    },
    {
      title: 'The Catcher in the Rye',
      author: 'J. D. Salinger',
      isbn: '978-0-31-676948-0',
      genre: 'Fiction',
      published_year: 1951,
      publisher: 'Little, Brown and Company',
      pages: 234,
      language: 'English',
      available_copies: 2,
      total_copies: 2,
      description: 'The story of Holden Caulfield, a teenage boy dealing with the challenges of growing up in 1950s New York City.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780316769488-L.jpg'
    },
    {
      title: 'One Hundred Years of Solitude',
      author: 'Gabriel García Márquez',
      isbn: '978-0-06-088328-7',
      genre: 'Magical Realism',
      published_year: 1967,
      publisher: 'Harper & Row',
      pages: 417,
      language: 'English',
      available_copies: 1,
      total_copies: 2,
      description: 'The multi-generational story of the Buendía family in the fictional town of Macondo, blending magical realism with everyday life.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780060883287-L.jpg'
    },
    {
      title: 'Brave New World',
      author: 'Aldous Huxley',
      isbn: '978-0-06-085052-4',
      genre: 'Dystopian Fiction',
      published_year: 1932,
      publisher: 'Chatto & Windus',
      pages: 288,
      language: 'English',
      available_copies: 3,
      total_copies: 3,
      description: 'A dystopian novel set in a futuristic World State of genetically modified citizens and an intelligence-based social hierarchy.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780060850524-L.jpg'
    },
    {
      title: 'The Hobbit',
      author: 'J. R. R. Tolkien',
      isbn: '978-0-54-792822-7',
      genre: 'Fantasy',
      published_year: 1937,
      publisher: 'George Allen & Unwin',
      pages: 310,
      language: 'English',
      available_copies: 5,
      total_copies: 6,
      description: 'Bilbo Baggins, a comfortable hobbit, is swept into an epic quest to reclaim the lost dwarf kingdom of Erebor from the fearsome dragon Smaug.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg'
    },
    {
      title: 'Harry Potter and the Philosopher\'s Stone',
      author: 'J. K. Rowling',
      isbn: '978-0-74-753274-1',
      genre: 'Fantasy',
      published_year: 1997,
      publisher: 'Bloomsbury',
      pages: 332,
      language: 'English',
      available_copies: 4,
      total_copies: 7,
      description: 'Harry Potter discovers he is a wizard on his eleventh birthday and begins his magical education at Hogwarts School of Witchcraft and Wizardry.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780747532743-L.jpg'
    },
    {
      title: 'The Lord of the Rings',
      author: 'J. R. R. Tolkien',
      isbn: '978-0-54-495128-4',
      genre: 'Fantasy',
      published_year: 1954,
      publisher: 'George Allen & Unwin',
      pages: 1216,
      language: 'English',
      available_copies: 2,
      total_copies: 3,
      description: 'An epic high-fantasy novel following hobbit Frodo Baggins on his quest to destroy the One Ring and defeat the Dark Lord Sauron.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780544951284-L.jpg'
    },
    {
      title: 'Crime and Punishment',
      author: 'Fyodor Dostoevsky',
      isbn: '978-0-14-044913-6',
      genre: 'Psychological Fiction',
      published_year: 1866,
      publisher: 'The Russian Messenger',
      pages: 671,
      language: 'English',
      available_copies: 1,
      total_copies: 2,
      description: 'The mental anguish and moral dilemmas of Rodion Raskolnikov, an impoverished student who plans and commits the murder of a pawnbroker.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780140449136-L.jpg'
    },
    {
      title: 'The Alchemist',
      author: 'Paulo Coelho',
      isbn: '978-0-06-112241-5',
      genre: 'Adventure Fiction',
      published_year: 1988,
      publisher: 'HarperOne',
      pages: 197,
      language: 'English',
      available_copies: 3,
      total_copies: 4,
      description: 'An Andalusian shepherd boy named Santiago travels from his homeland in Spain to the Egyptian desert in search of treasure buried near the Pyramids.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780061122415-L.jpg'
    },
    {
      title: 'Fahrenheit 451',
      author: 'Ray Bradbury',
      isbn: '978-1-45-167331-8',
      genre: 'Dystopian Fiction',
      published_year: 1953,
      publisher: 'Ballantine Books',
      pages: 249,
      language: 'English',
      available_copies: 2,
      total_copies: 3,
      description: 'In a future American society where books are outlawed, fireman Guy Montag begins to question the destruction of knowledge and his own ignorance.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9781451673319-L.jpg'
    },
    {
      title: 'Jane Eyre',
      author: 'Charlotte Brontë',
      isbn: '978-0-14-144114-6',
      genre: 'Gothic Romance',
      published_year: 1847,
      publisher: 'Smith, Elder & Co.',
      pages: 532,
      language: 'English',
      available_copies: 2,
      total_copies: 2,
      description: 'An orphaned young woman becomes governess at Thornfield Hall, where she falls in love with the brooding Mr Rochester.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780141441146-L.jpg'
    },
    {
      title: 'Wuthering Heights',
      author: 'Emily Brontë',
      isbn: '978-0-14-143955-6',
      genre: 'Gothic Fiction',
      published_year: 1847,
      publisher: 'Thomas Cautley Newby',
      pages: 416,
      language: 'English',
      available_copies: 1,
      total_copies: 2,
      description: 'A tale of destructive passion between Heathcliff and Catherine Earnshaw, set on the wild Yorkshire moors.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780141439556-L.jpg'
    },
    {
      title: 'Moby-Dick',
      author: 'Herman Melville',
      isbn: '978-0-14-243724-7',
      genre: 'Adventure Fiction',
      published_year: 1851,
      publisher: 'Harper & Brothers',
      pages: 720,
      language: 'English',
      available_copies: 1,
      total_copies: 1,
      description: 'Captain Ahab\'s obsessive quest to hunt the great white whale Moby Dick across the world\'s oceans.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780142437247-L.jpg'
    },
    {
      title: 'Don Quixote',
      author: 'Miguel de Cervantes',
      isbn: '978-0-06-093434-7',
      genre: 'Satire',
      published_year: 1605,
      publisher: 'Francisco de Robles',
      pages: 1072,
      language: 'English',
      available_copies: 1,
      total_copies: 1,
      description: 'A retired country gentleman in his fifties loses his mind from reading too many chivalric romances and sets out as a knight-errant.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780060934347-L.jpg'
    },
    {
      title: 'Sapiens: A Brief History of Humankind',
      author: 'Yuval Noah Harari',
      isbn: '978-0-06-231609-7',
      genre: 'Non-Fiction',
      published_year: 2011,
      publisher: 'Harper',
      pages: 464,
      language: 'English',
      available_copies: 4,
      total_copies: 5,
      description: 'An exploration of the history of humankind from the Stone Age to the twenty-first century, examining how biology and history have defined us.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg'
    },
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0-44-117271-9',
      genre: 'Science Fiction',
      published_year: 1965,
      publisher: 'Chilton Books',
      pages: 688,
      language: 'English',
      available_copies: 3,
      total_copies: 4,
      description: 'Set on the desert planet Arrakis, Dune is the story of Paul Atreides, who would become the mysterious man known as Muad\'Dib.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg'
    },
    {
      title: 'The Handmaid\'s Tale',
      author: 'Margaret Atwood',
      isbn: '978-0-38-549081-8',
      genre: 'Dystopian Fiction',
      published_year: 1985,
      publisher: 'McClelland and Stewart',
      pages: 311,
      language: 'English',
      available_copies: 2,
      total_copies: 3,
      description: 'In the totalitarian Republic of Gilead, a handmaid named Offred is forced into reproductive servitude as one of the few remaining fertile women.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780385490818-L.jpg'
    },
    {
      title: 'The Picture of Dorian Gray',
      author: 'Oscar Wilde',
      isbn: '978-0-14-143957-0',
      genre: 'Gothic Fiction',
      published_year: 1890,
      publisher: 'Ward, Lock and Company',
      pages: 254,
      language: 'English',
      available_copies: 2,
      total_copies: 2,
      description: 'A young man sells his soul for eternal youth and beauty, while a portrait of him ages and records every sin.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780141439570-L.jpg'
    },
    {
      title: 'Educated',
      author: 'Tara Westover',
      isbn: '978-0-39-959050-4',
      genre: 'Memoir',
      published_year: 2018,
      publisher: 'Random House',
      pages: 352,
      language: 'English',
      available_copies: 3,
      total_copies: 3,
      description: 'A memoir about a young woman who grows up in a survivalist family in Idaho and goes on to earn a PhD from Cambridge University.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780399590504-L.jpg'
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0-73-521129-2',
      genre: 'Self-Help',
      published_year: 2018,
      publisher: 'Avery',
      pages: 320,
      language: 'English',
      available_copies: 5,
      total_copies: 6,
      description: 'A practical guide to building good habits, breaking bad ones, and mastering the tiny behaviours that lead to remarkable results.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg'
    },
    {
      title: 'The Road',
      author: 'Cormac McCarthy',
      isbn: '978-0-30-738789-9',
      genre: 'Post-Apocalyptic Fiction',
      published_year: 2006,
      publisher: 'Alfred A. Knopf',
      pages: 287,
      language: 'English',
      available_copies: 1,
      total_copies: 2,
      description: 'A father and his young son walk through a burned and destroyed America, pushing a shopping cart of scavenged food, trying to survive.',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780307387899-L.jpg'
    },
    {
      title: 'Thinking, Fast and Slow',
      author: 'Daniel Kahneman',
      isbn: '978-0-37-453355-7',
      genre: 'Non-Fiction',
      published_year: 2011,
      publisher: 'Farrar, Straus and Giroux',
      pages: 499,
      language: 'English',
      available_copies: 2,
      total_copies: 3,
      description: 'An exploration of the two systems that drive the way we think – System 1 (fast, intuitive) and System 2 (slow, deliberate).',
      cover_image: 'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg'
    }
  ];

  const insert = db.prepare(`
    INSERT INTO books (title, author, isbn, genre, published_year, publisher, pages, language, available_copies, total_copies, description, cover_image)
    VALUES (@title, @author, @isbn, @genre, @published_year, @publisher, @pages, @language, @available_copies, @total_copies, @description, @cover_image)
  `);

  const insertMany = db.transaction((books) => {
    for (const book of books) {
      insert.run(book);
    }
  });

  insertMany(seedBooks);
  console.log(`✅  Database seeded with ${seedBooks.length} books.`);

  // Seed members
  const memberCount = db.prepare('SELECT COUNT(*) AS cnt FROM members').get();
  if (memberCount.cnt === 0) {
    const seedMembers = [
      { name: 'Alice Johnson',   email: 'alice.johnson@email.com',   phone: '07700 900001' },
      { name: 'Bob Williams',    email: 'bob.williams@email.com',    phone: '07700 900002' },
      { name: 'Carol Davis',     email: 'carol.davis@email.com',     phone: '07700 900003' },
      { name: 'David Martinez',  email: 'david.martinez@email.com',  phone: '07700 900004' },
      { name: 'Emma Thompson',   email: 'emma.thompson@email.com',   phone: '07700 900005' },
      { name: 'Frank Wilson',    email: 'frank.wilson@email.com',    phone: '07700 900006' },
      { name: 'Grace Lee',       email: 'grace.lee@email.com',       phone: '07700 900007' },
      { name: 'Henry Brown',     email: 'henry.brown@email.com',     phone: '07700 900008' },
    ];
    const insertMember = db.prepare('INSERT INTO members (name, email, phone) VALUES (?, ?, ?)');
    const insertMembers = db.transaction(ms => ms.forEach(m => insertMember.run(m.name, m.email, m.phone)));
    insertMembers(seedMembers);
    console.log(`✅  Database seeded with ${seedMembers.length} members.`);

    // Seed a few loans
    const seedLoans = [
      { book_id: 1, member_id: 1, due_date: '2026-04-24', status: 'active' },
      { book_id: 3, member_id: 2, due_date: '2026-04-20', status: 'active' },
      { book_id: 5, member_id: 3, due_date: '2026-03-30', status: 'returned' },
      { book_id: 8, member_id: 4, due_date: '2026-04-28', status: 'active' },
    ];
    const insertLoan = db.prepare('INSERT INTO loans (book_id, member_id, due_date, status) VALUES (?, ?, ?, ?)');
    const insertLoans = db.transaction(ls => ls.forEach(l => insertLoan.run(l.book_id, l.member_id, l.due_date, l.status)));
    insertLoans(seedLoans);
    // Adjust available copies for active loans
    db.prepare('UPDATE books SET available_copies = available_copies - 1 WHERE id IN (1, 3, 8)').run();
    console.log(`✅  Database seeded with ${seedLoans.length} loans.`);
  }

  db.close();
}

initialise();

module.exports = { DB_PATH };
