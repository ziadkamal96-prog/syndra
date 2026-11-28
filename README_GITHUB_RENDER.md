# Bumble Burger — GitHub Pages + Render Deployment

This repository is prepared as a split deployment:

- **GitHub Pages** hosts the static frontend (HTML, CSS, browser JavaScript, and images).
- **Render** runs the Node.js backend and API.

The original restaurant images and page design assets are included. A few asset/API paths were made relative/configurable because GitHub Pages project sites run under `/REPOSITORY-NAME/`, not the domain root.

## 1) Upload the project to GitHub

1. Create a GitHub repository.
2. Upload the contents of this folder to the repository root (so `index.html` is at the root, not inside another nested folder).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site.

## 2) Deploy the backend to Render

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the same GitHub repository.
3. Render detects `render.yaml`; create the `bumble-burger-api` service.
4. Wait until the service is Live.
5. Test `https://YOUR-RENDER-SERVICE.onrender.com/api/health` — it should return a JSON success response.

## 3) Connect GitHub Pages to Render (required)

1. Open `backend/backend-config.js` in GitHub.
2. Replace `https://YOUR-RENDER-SERVICE.onrender.com/api` with your real Render URL, keeping `/api` at the end.
   Example: `https://bumble-burger-api.onrender.com/api`
3. Commit the change. GitHub Pages will rebuild automatically.
4. Refresh the website. The menu will already be visible using its built-in static catalogue; after this setting, account, order, and contact features can call the Render API.

If the Render URL is not configured yet, the menu and local product images still appear. Checkout, registration, login, and contact submission require the backend to be deployed and connected.

## 4) Local development

Install Node.js 18 or newer, then run from this folder:

```bash
npm start
```

Open `http://localhost:3000`. On localhost the frontend automatically uses `/api`.

## Features

- Dynamic menu loaded from `GET /api/menu`.
- Search and cart with browser `localStorage`.
- Checkout via `POST /api/orders`; prices are recalculated by the server.
- Registration and login via `/api/auth/register` and `/api/auth/login`.
- Contact messages via `POST /api/contact`.
- Health endpoint: `GET /api/health`.

## Important deployment notes

- GitHub Pages cannot run Node.js. The backend must be deployed separately on Render (or another Node.js host).
- The included Render free service uses local JSON-file storage. Free hosting filesystems may be ephemeral, and in-memory login sessions reset when the service restarts. This is suitable for a student/demo project, not reliable production storage. Use a managed database and persistent session storage for a real restaurant.
- The API is configured for a public demo (`Access-Control-Allow-Origin: *`). For production, restrict CORS to your exact GitHub Pages origin and add rate limiting, persistent sessions, monitoring, and stronger security controls.
- Product catalogue names, descriptions, and sample EGP prices are in `server.js` in the `MENU` array.
