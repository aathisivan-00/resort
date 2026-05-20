const fs = require('fs');
const path = require('path');
const db = require('./database');

// Convert ESM data.js to CommonJS dynamically so Node can read it
const dataPath = path.resolve(__dirname, 'data.js');
const cjsPath = path.resolve(__dirname, 'data_cjs.js');

try {
    const dataContent = fs.readFileSync(dataPath, 'utf8');
    const commonJSContent = dataContent
        .replace(/export const/g, 'const')
        + '\nmodule.exports = { RESTAURANTS, PROMO_CODES };';
    fs.writeFileSync(cjsPath, commonJSContent);
    console.log('Successfully generated CommonJS data wrapper.');
} catch (err) {
    console.error('Failed to convert data.js to CommonJS wrapper:', err.message);
    process.exit(1);
}

const { RESTAURANTS } = require('./data_cjs');

const seedDatabase = () => {
    console.log('Clearing old data and preparing SQLite tables...');

    db.serialize(() => {
        // Clear all tables and sequences to reset auto-increment IDs
        db.run('DELETE FROM salary_records');
        db.run('DELETE FROM food_items');
        db.run('DELETE FROM users');
        db.run("DELETE FROM sqlite_sequence WHERE name='users'");
        db.run("DELETE FROM sqlite_sequence WHERE name='food_items'");
        db.run("DELETE FROM sqlite_sequence WHERE name='salary_records'");

        console.log('Inserting core system users...');
        
        // 1. Insert Core Users: Admin, Staff, Customer
        const coreUsers = [
            ['admin_user', 'admin123', 'admin'],
            ['staff_user1', 'staff123', 'staff'],
            ['customer_user1', 'cust123', 'customer']
        ];

        let staffUserId = null;

        const userStmt = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)');
        
        // Insert admin_user (ID 1)
        userStmt.run('admin_user', 'admin123', 'admin');
        
        // Insert staff_user1 (ID 2)
        userStmt.run('staff_user1', 'staff123', 'staff', function(err) {
            if (!err) staffUserId = this.lastID;
        });

        // Insert customer_user1 (ID 3)
        userStmt.run('customer_user1', 'cust123', 'customer');
        userStmt.finalize();

        // 2. Insert Hotel Manager users for each restaurant & their dishes
        console.log('Inserting restaurants and their gourmet menus...');
        
        const foodStmt = db.prepare(`
            INSERT INTO food_items 
            (name, price, original_price, image_url, description, category, is_veg, is_bestseller, hotel_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        let restaurantCount = 0;
        let foodCount = 0;

        // Loop through all restaurants and insert a manager for each
        RESTAURANTS.forEach((r, idx) => {
            const managerUsername = `manager_${r.id}`; // e.g. manager_r1
            const managerPassword = 'hotel123';

            db.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', 
                [managerUsername, managerPassword, 'hotel_manager'], 
                function(err) {
                    if (err) {
                        console.error(`Error inserting manager for ${r.name}:`, err.message);
                        return;
                    }

                    const hotelManagerId = this.lastID;
                    restaurantCount++;

                    // Seed all menu items for this restaurant
                    r.menu.forEach(item => {
                        const originalPrice = item.originalPrice || Math.round(item.price * 1.25);
                        const isVeg = item.isVeg ? 1 : 0;
                        const isBestseller = item.isBestseller ? 1 : 0;

                        foodStmt.run([
                            item.name,
                            item.price,
                            originalPrice,
                            item.image,
                            item.description || 'Delectable gourmet dish crafted by our culinary experts.',
                            item.category || 'Main Course',
                            isVeg,
                            isBestseller,
                            hotelManagerId
                        ], (err) => {
                            if (err) {
                                console.error(`Error seeding dish ${item.name}:`, err.message);
                            } else {
                                foodCount++;
                            }
                        });
                    });

                    if (idx === RESTAURANTS.length - 1) {
                        setTimeout(() => {
                            foodStmt.finalize();
                            
                            // 3. Insert Salary Records for staff_user1
                            console.log('Inserting salary payment records for staff...');
                            const salaryStmt = db.prepare('INSERT INTO salary_records (staff_id, amount, payment_date) VALUES (?, ?, ?)');
                            const salaries = [
                                [2, 15000, '2026-03-31'],
                                [2, 18000, '2026-04-30']
                            ];
                            for (const s of salaries) {
                                salaryStmt.run(s);
                            }
                            salaryStmt.finalize();

                            console.log(`Database seeded successfully!`);
                            console.log(`- Created Core Users: admin_user, staff_user1, customer_user1`);
                            console.log(`- Seeded ${restaurantCount} Restaurant Managers`);
                            console.log(`- Populated ${foodCount} Food Items`);
                            console.log(`- Seeded initial salary logs.`);

                            // Clean up dynamic CommonJS wrapper
                            try {
                                fs.unlinkSync(cjsPath);
                                console.log('Cleaned up CommonJS wrapper file.');
                            } catch (e) {
                                // ignore
                            }
                        }, 500);
                    }
                }
            );
        });
    });
};

// Start seeding with a brief delay to allow database connection to stabilize
setTimeout(seedDatabase, 1000);
