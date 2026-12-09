const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const crypto = require('crypto');
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve your website files from the main root folder
const path = require('path');
app.use(express.static(path.join(__dirname, '..')));

// Connect to MySQL
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '92020067707',
  database: 'fattys_db',
  waitForConnections: true,
  connectionLimit: 10
});

function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return plainPassword === storedHash;
  const [salt, key] = storedHash.split(':');
  const derivedKey = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return key === derivedKey;
}

// 1. PORTAL LOGIN (Checks USER_ACCOUNT in MySQL)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [users] = await db.query('SELECT * FROM USER_ACCOUNT WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'This email is not registered in MySQL.' });
    }
    const user = users[0];
    const savedPass = user.password_hash || user.password;
    if (!verifyPassword(password, savedPass)) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    res.json({
      message: 'Login successful',
      user: {
        user_id: user.user_id,
        email: user.email,
        role: user.role.toLowerCase(),
        branch_id: user.branch_id
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET MENU ITEMS
app.get('/api/menu', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM MENU_ITEM WHERE is_available = TRUE');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CUSTOMER PICKUP ORDER (Saves to CUSTOMER_ORDER + CUSTOMER_ORDER_ITEM)
app.post('/api/orders', async (req, res) => {
  const { customer_name, customer_phone, customer_email, branch_name, pickup_time, payment_method, payment_reference, items } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Find matching branch_id (defaults to 1 if not matched)
    const [branches] = await conn.query('SELECT branch_id FROM BRANCH WHERE branch_name LIKE ? LIMIT 1', [`%${branch_name.split(',')[0]}%`]);
    const branchId = branches.length > 0 ? branches[0].branch_id : 1;

    const [orderRes] = await conn.query(
      `INSERT INTO CUSTOMER_ORDER (branch_id, customer_name, customer_phone, customer_email, pickup_time, payment_method, payment_reference, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [branchId, customer_name, customer_phone, customer_email, pickup_time, payment_method, payment_reference || null]
    );
    const orderId = orderRes.insertId;

    for (const item of items) {
      const [menuRows] = await conn.query('SELECT menu_item_id FROM MENU_ITEM WHERE item_name LIKE ? LIMIT 1', [`%${item.title}%`]);
      const menuItemId = menuRows.length > 0 ? menuRows[0].menu_item_id : 1;
      await conn.query(
        `INSERT INTO CUSTOMER_ORDER_ITEM (customer_order_id, menu_item_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, menuItemId, item.qty || 1, item.unit_price || 200]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Order saved to MySQL!', order_id: orderId });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 4. FRANCHISEE SUPPLY ORDER (Saves to SUPPLY_ORDER + SUPPLY_ORDER_ITEM)
app.post('/api/franchisee/orders', async (req, res) => {
  const { branch_name, delivery_date, notes, items } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [branches] = await conn.query('SELECT branch_id FROM BRANCH WHERE branch_name LIKE ? LIMIT 1', [`%${branch_name}%`]);
    const branchId = branches.length > 0 ? branches[0].branch_id : 1;

    const [orderRes] = await conn.query(
      `INSERT INTO SUPPLY_ORDER (branch_id, delivery_date, notes, status) VALUES (?, ?, ?, 'Pending')`,
      [branchId, delivery_date === 'TBD' ? new Date().toISOString().slice(0, 10) : delivery_date, notes || null]
    );
    const supplyOrderId = orderRes.insertId;

    for (const item of items) {
      const [supRows] = await conn.query('SELECT supply_item_id FROM SUPPLY_ITEM WHERE item_name LIKE ? LIMIT 1', [`%${item.name}%`]);
      const supplyItemId = supRows.length > 0 ? supRows[0].supply_item_id : 1;
      const unitPrice = item.lineTotal / (item.qty || 1);
      await conn.query(
        `INSERT INTO SUPPLY_ORDER_ITEM (supply_order_id, supply_item_id, quantity, unit_price, is_packed)
         VALUES (?, ?, ?, ?, FALSE)`,
        [supplyOrderId, supplyItemId, item.qty, unitPrice]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Supply order saved to MySQL!', supply_order_id: supplyOrderId });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 5. ADMIN: GET & UPDATE SUPPLY ORDERS
app.get('/api/admin/supply-orders', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT so.*, b.branch_name FROM SUPPLY_ORDER so
       JOIN BRANCH b ON so.branch_id = b.branch_id ORDER BY so.supply_order_id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/supply-orders/:id', async (req, res) => {
  const numericId = String(req.params.id).replace(/\D/g, '') || req.params.id;
  const formattedStatus = req.body.status.charAt(0).toUpperCase() + req.body.status.slice(1);
  try {
    await db.query('UPDATE SUPPLY_ORDER SET status = ? WHERE supply_order_id = ?', [formattedStatus, numericId]);
    res.json({ message: `Supply order #${numericId} updated to ${formattedStatus}` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. SUBMIT INQUIRY
app.post('/api/inquiries', async (req, res) => {
  const { applicant_name, email, phone, preferred_location, preferred_setup, message } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO FRANCHISE_INQUIRY (applicant_name, email, phone, preferred_location, preferred_setup, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [applicant_name, email, phone || '09170000000', preferred_location || 'General Trias', preferred_setup || 'Food Truck', message || null]
    );
    res.status(201).json({ message: 'Inquiry saved!', inquiry_id: result.insertId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});