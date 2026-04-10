# Library Management System – Client

A vanilla HTML/CSS/JavaScript single-page application that consumes the Library Management REST API.

## Prerequisites

- Node.js 20.10.0 LTS or later
- The API server must be running on `http://localhost:8000`

## Starting the API first

```bash
cd ../API
npm install
npm start
```

## Installing client dependencies

```bash
cd CLIENT
npm install
```

## Running the client

```bash
npm start
```

Then open your browser at **http://localhost:3000**

## Features

| Section | Operations |
|---------|-----------|
| Books   | Browse catalogue, search, filter by genre/availability, add, edit, delete |
| Members | List, search, add, edit, delete members |
| Loans   | View all loans, filter by status, issue new loan, return a book, delete record |

## Running the tests

Make sure both the API and client are running, then:

```bash
npm test
```

Tests use **TestCafe** and run against the live application in Chrome.  
To run in headless mode:

```bash
npx testcafe chrome:headless tests/books.test.js --reporter spec
```
