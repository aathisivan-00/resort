const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        
        // Enable foreign keys
        db.run('PRAGMA foreign_keys = ON');

        // Create Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT CHECK(role IN ('customer', 'hotel_manager', 'admin', 'staff'))
        )`);

        // Create Food Items table
        db.run(`CREATE TABLE IF NOT EXISTS food_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            price REAL,
            original_price REAL,
            image_url TEXT,
            description TEXT,
            category TEXT,
            is_veg INTEGER,
            is_bestseller INTEGER,
            hotel_id INTEGER,
            FOREIGN KEY (hotel_id) REFERENCES users (id)
        )`);

        // Create Salary Records table
        db.run(`CREATE TABLE IF NOT EXISTS salary_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            staff_id INTEGER,
            amount REAL,
            payment_date TEXT,
            FOREIGN KEY (staff_id) REFERENCES users (id)
        )`);
        
        console.log('Tables created or already exist.');
    }
});

module.exports = db;
