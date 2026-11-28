/**
 * Bumble Burger backend - built with Node.js core modules only.
 * Original HTML/CSS/JS files are served without being modified.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MENU = [
  { id: 'burger-classic', name: 'Classic Burger', description: 'Juicy beef patty, fresh lettuce, tomato and our signature sauce.', price: 120, image: './images/f1.png', category: 'Burgers' },
  { id: 'burger-cheese', name: 'Cheese Burger', description: 'A juicy beef burger topped with melted cheese.', price: 145, image: './images/f2.png', category: 'Burgers' },
  { id: 'burger-double', name: 'Double Burger', description: 'Two beef patties with cheese and fresh vegetables.', price: 185, image: './images/f3.png', category: 'Burgers' },
  { id: 'pizza-classic', name: 'Classic Pizza', description: 'Freshly baked pizza with rich tomato sauce and cheese.', price: 160, image: './images/f4.png', category: 'Pizza' },
  { id: 'pasta-creamy', name: 'Creamy Pasta', description: 'Creamy pasta prepared with our special house sauce.', price: 135, image: './images/f5.png', category: 'Pasta' },
  { id: 'fries', name: 'Golden Fries', description: 'Crispy golden potato fries, perfect for sharing.', price: 55, image: './images/f6.png', category: 'Sides' },
  { id: 'chicken-burger', name: 'Chicken Burger', description: 'Crispy chicken, fresh lettuce and creamy sauce.', price: 130, image: './images/f7.png', category: 'Burgers' },
  { id: 'combo-meal', name: 'Burger Combo', description: 'A delicious burger served with fries and a drink.', price: 210, image: './images/f8.png', category: 'Meals' },
  { id: 'special-meal', name: 'Special Meal', description: 'Our chef’s special meal, made fresh to order.', price: 230, image: './images/f9.png', category: 'Meals' }
];

function ensureDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], orders: [], messages: [] }, null, 2));
  }
}
function readDb() {
  ensureDb();
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { users: [], orders: [], messages: [] }; }
}
function writeDb(db) {
  ensureDb();
  const temp = DB_FILE + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(db, null, 2));
  fs.renameSync(temp, DB_FILE);
}
function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('Request body is too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}
function clean(value, max = 500) {
  return String(value || '').trim().slice(0, max);
}
function passwordHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}
function passwordMatches(password, user) {
  const candidate = crypto.scryptSync(password, user.salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(user.passwordHash, 'hex'));
}
const sessions = new Map();
function getUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return sessions.get(token) || null;
}
function serveFile(req, res, pathname) {
  let requested = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  const fullPath = path.resolve(ROOT, '.' + requested);
  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(fullPath, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(fullPath).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8', '.png': 'image/png',
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon'
    };
    let output = data;
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(output);
  });
}

const server = http.createServer(async (req, res) => {
  // Public demo API: allow browser requests from the separately hosted GitHub Pages frontend.
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return json(res, 200, { success: true, message: 'Bumble Burger API is running' });
    }
    if (req.method === 'GET' && pathname === '/api/menu') {
      return json(res, 200, { success: true, products: MENU });
    }
    if (req.method === 'POST' && pathname === '/api/auth/register') {
      const body = await readBody(req);
      const name = clean(body.name, 80);
      const email = clean(body.email, 160).toLowerCase();
      const password = String(body.password || '');
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
        return json(res, 400, { success: false, message: 'Enter a valid name, email and password (at least 6 characters).' });
      }
      const db = readDb();
      if (db.users.some(u => u.email === email)) return json(res, 409, { success: false, message: 'This email is already registered.' });
      const credentials = passwordHash(password);
      const user = { id: crypto.randomUUID(), name, email, salt: credentials.salt, passwordHash: credentials.hash, createdAt: new Date().toISOString() };
      db.users.push(user); writeDb(db);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, { id: user.id, name, email });
      return json(res, 201, { success: true, token, user: { id: user.id, name, email } });
    }
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const email = clean(body.email, 160).toLowerCase();
      const db = readDb();
      const user = db.users.find(u => u.email === email);
      if (!user || !passwordMatches(String(body.password || ''), user)) {
        return json(res, 401, { success: false, message: 'Email or password is incorrect.' });
      }
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, { id: user.id, name: user.name, email: user.email });
      return json(res, 200, { success: true, token, user: { id: user.id, name: user.name, email: user.email } });
    }
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const user = getUser(req);
      return json(res, user ? 200 : 401, user ? { success: true, user } : { success: false, message: 'Please log in.' });
    }
    if (req.method === 'POST' && pathname === '/api/orders') {
      const body = await readBody(req);
      const customer = {
        name: clean(body.customer && body.customer.name, 80),
        phone: clean(body.customer && body.customer.phone, 30),
        address: clean(body.customer && body.customer.address, 300)
      };
      if (!customer.name || !customer.phone || !customer.address) {
        return json(res, 400, { success: false, message: 'Name, phone and delivery address are required.' });
      }
      if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50) {
        return json(res, 400, { success: false, message: 'Your cart is empty or invalid.' });
      }
      let items = [];
      for (const item of body.items) {
        const product = MENU.find(p => p.id === item.id);
        const quantity = Math.floor(Number(item.quantity));
        if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
          return json(res, 400, { success: false, message: 'One or more cart items are invalid.' });
        }
        items.push({ id: product.id, name: product.name, price: product.price, quantity, subtotal: product.price * quantity });
      }
      const total = items.reduce((sum, item) => sum + item.subtotal, 0);
      const order = {
        id: 'BB-' + Date.now().toString(36).toUpperCase(),
        customer, items, total,
        userId: (getUser(req) || {}).id || null,
        status: 'Received',
        createdAt: new Date().toISOString()
      };
      const db = readDb(); db.orders.push(order); writeDb(db);
      return json(res, 201, { success: true, message: 'Your order has been received.', order });
    }
    if (req.method === 'POST' && pathname === '/api/contact') {
      const body = await readBody(req);
      const name = clean(body.name, 80), email = clean(body.email, 160).toLowerCase();
      const message = clean(body.message, 2000);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 3) {
        return json(res, 400, { success: false, message: 'Please enter your name, a valid email and a message.' });
      }
      const db = readDb();
      const saved = { id: crypto.randomUUID(), name, email, message, createdAt: new Date().toISOString() };
      db.messages.push(saved); writeDb(db);
      return json(res, 201, { success: true, message: 'Your message has been sent.' });
    }
    if (pathname.startsWith('/api/')) return json(res, 404, { success: false, message: 'API endpoint not found.' });
    return serveFile(req, res, pathname);
  } catch (error) {
    console.error(error);
    return json(res, 400, { success: false, message: error.message || 'Something went wrong.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Bumble Burger is running at http://localhost:${PORT}`);
  console.log('Data is stored locally in data/database.json');
});
