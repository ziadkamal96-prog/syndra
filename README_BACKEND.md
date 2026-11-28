# Bumble Burger — Connected Website

This package keeps the original `index.html`, `style.css`, `main.js`, and image assets unchanged. The Node.js server adds the backend and loads the integration scripts into the page when it is served.

## Requirements
- Node.js 18 or newer
- No npm packages are required (the backend uses Node.js built-in modules).

## Run on Windows
1. Extract the ZIP file.
2. Open the `bumbble_burger` folder.
3. Double-click `start.bat`, or open a terminal in this folder and run:
   ```bash
   node server.js
   ```
4. Open **http://localhost:3000** in your browser.

Keep the terminal window open while using the website.

## Features connected
- Menu loaded from `GET /api/menu`.
- Add to cart, quantity controls, and cart saved in browser local storage.
- Checkout sends an order to `POST /api/orders`; prices and totals are recalculated by the server.
- Registration and login through `POST /api/auth/register` and `POST /api/auth/login`.
- Contact form saved through `POST /api/contact`.
- API health check at `GET /api/health`.

## Local data
The server automatically creates `data/database.json` and stores registered accounts (passwords are salted and hashed), orders, and contact messages there. Keep this file private and back it up if you need to preserve orders. Login sessions are held in memory and are cleared when the server restarts.

## Important
- This is a local/demo backend, not yet a production deployment. Before publishing publicly, add HTTPS, persistent session storage, rate limiting, CSRF protections where applicable, stronger operational logging, and a secure admin dashboard.
- Product names, descriptions, and sample EGP prices are defined in `server.js`; edit the `MENU` array there when you want to change the catalogue.
- The original page files are preserved; the added scripts and styles are in `backend/` and are injected by `server.js` at response time.
