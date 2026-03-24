const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Could not connect to database', err);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Initialize database schema
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating users table', err);
    } else {
      console.log('Users table initialized');
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS creators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      youtube_channel_id TEXT,
      x_username TEXT,
      tags TEXT,
      crawl_status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating creators table', err);
} else {
        console.log('Creators table initialized');
      }
    });

    db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        creator_id INTEGER,
        external_id TEXT UNIQUE,
        title TEXT,
        published_at DATETIME,
        view_count INTEGER,
        like_count INTEGER,
        url TEXT,
        is_viral BOOLEAN DEFAULT 0,
        viral_ratio FLOAT,
        FOREIGN KEY(creator_id) REFERENCES creators(id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS tweets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        creator_id INTEGER,
        external_id TEXT UNIQUE,
        text TEXT,
        published_at DATETIME,
        view_count INTEGER,
        like_count INTEGER,
        retweet_count INTEGER,
        url TEXT,
        is_viral BOOLEAN DEFAULT 0,
        viral_ratio FLOAT,
        FOREIGN KEY(creator_id) REFERENCES creators(id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS follower_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        creator_id INTEGER,
        platform TEXT,
        follower_count INTEGER,
        snapshot_date DATE DEFAULT (date('now')),
        FOREIGN KEY(creator_id) REFERENCES creators(id),
        UNIQUE(creator_id, platform, snapshot_date)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS fetch_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fetch_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        success_count INTEGER DEFAULT 0,
        fail_count INTEGER DEFAULT 0,
        error_messages TEXT
      )
    `);
  });

module.exports = db;
