const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const db = require('./database');

// Initialize Razorpay
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_mockKeyId12345';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || 'mockKeySecret';

let razorpay;
try {
    razorpay = new Razorpay({
        key_id: razorpayKeyId,
        key_secret: razorpayKeySecret
    });
    console.log("Razorpay SDK initialized successfully.");
} catch (error) {
    console.error("Error initializing Razorpay SDK:", error.message);
}

const app = express();
const port = 3001; // Using 3001 so it doesn't conflict with frontend on 3000

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// --- Users API ---
// Register a new user
app.post('/api/users', (req, res) => {
    const { username, password, role } = req.body;
    db.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, role], function(err) {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, message: 'User created successfully' });
    });
});

// Get all users
app.get('/api/users', (req, res) => {
    db.all('SELECT id, username, role FROM users', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get('SELECT id, username, role FROM users WHERE username = ? AND password = ?', [username, password], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (row) {
            res.json({ message: 'Login successful', user: row });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    });
});

// --- Food Items API ---
// Get all food items
app.get('/api/food', (req, res) => {
    db.all('SELECT * FROM food_items', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Add a food item
app.post('/api/food', (req, res) => {
    const { name, price, original_price, image_url, description, category, is_veg, is_bestseller, hotel_id } = req.body;
    db.run(`INSERT INTO food_items 
        (name, price, original_price, image_url, description, category, is_veg, is_bestseller, hotel_id) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
        [
            name, 
            price, 
            original_price || Math.round(price * 1.25), 
            image_url, 
            description || 'Delectable gourmet dish.', 
            category || 'Main Course', 
            is_veg ? 1 : 0, 
            is_bestseller ? 1 : 0, 
            hotel_id
        ], function(err) {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, message: 'Food item added' });
    });
});

// --- Salary Records API ---
// Get all salary records
app.get('/api/salary', (req, res) => {
    db.all(`SELECT salary_records.*, users.username as staff_name 
            FROM salary_records 
            JOIN users ON salary_records.staff_id = users.id`, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Add a salary record
app.post('/api/salary', (req, res) => {
    const { staff_id, amount, payment_date } = req.body;
    db.run('INSERT INTO salary_records (staff_id, amount, payment_date) VALUES (?, ?, ?)', 
        [staff_id, amount, payment_date], function(err) {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, message: 'Salary record added' });
    });
});

// --- Razorpay API ---
// Create a new Razorpay order
app.post('/api/razorpay/order', async (req, res) => {
    const { amount } = req.body;
    if (!amount || isNaN(amount)) {
        return res.status(400).json({ error: 'Valid amount is required' });
    }

    const amountInPaise = Math.round(amount * 100);

    // If using mock credentials, return a mock success response so client knows to show simulated checkout
    if (razorpayKeyId === 'rzp_test_mockKeyId12345') {
        return res.json({
            isMock: true,
            key: razorpayKeyId,
            amount: amountInPaise,
            currency: 'INR',
            order_id: `order_mock_${Math.floor(100000 + Math.random() * 900000)}`
        });
    }

    try {
        const options = {
            amount: amountInPaise,
            currency: 'INR',
            receipt: `receipt_order_${Date.now()}`
        };
        const order = await razorpay.orders.create(options);
        res.json({
            isMock: false,
            key: razorpayKeyId,
            amount: order.amount,
            currency: order.currency,
            order_id: order.id
        });
    } catch (err) {
        console.error('Razorpay Order Creation Error:', err);
        // Fallback to mock response in case of configuration issues
        res.json({
            isMock: true,
            key: razorpayKeyId,
            amount: amountInPaise,
            currency: 'INR',
            order_id: `order_mock_fallback_${Math.floor(100000 + Math.random() * 900000)}`,
            warning: err.message
        });
    }
});

app.listen(port, () => {
    console.log(`Backend server running on http://localhost:${port}`);
});
