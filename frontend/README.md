# Campus Lost & Found — React Frontend Application

Modern, responsive client-side web application for the **Campus Lost & Found** system. Built with React, Vite, React Router DOM, and CSS, integrated with the Express/MongoDB REST API on Render and deployed on Netlify.

- **Live Frontend Application:** [https://campuslost-and-found.netlify.app/](https://campuslost-and-found.netlify.app/)
- **Live Backend REST API:** [https://campus-lost-and-found-r1d3.onrender.com/api](https://campus-lost-and-found-r1d3.onrender.com/api)

---

## Screenshots

| Screen | Preview |
| :--- | :--- |
| **Login Page** | ![Login Page](./public/screenshots/login.png) |
| **Sign Up Page** | ![Sign Up Page](./public/screenshots/signup.png) |
| **User Dashboard** | ![Dashboard](./public/screenshots/dashboard.png) |
| **Recent Reports** | ![Recent Reports](./public/screenshots/recent-reports.png) |
| **Lost Items Catalog** | ![Lost Items](./public/screenshots/lost.png) |
| **Found Items Catalog** | ![Found Items](./public/screenshots/found.png) |
| **Smart Match Suggestions** | ![Smart Match Suggestions](./public/screenshots/match.png) |

---

## Frontend Directory Structure

```text
frontend/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── screenshots/
│   └── assets/
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── components/
    │   ├── Footer.jsx
    │   ├── Icons.jsx
    │   ├── ItemCard.jsx
    │   ├── ItemForm.jsx
    │   ├── Loading.jsx
    │   ├── Navbar.jsx
    │   ├── ProtectedRoute.jsx
    │   └── SearchBar.jsx
    ├── context/
    │   └── AuthContext.jsx
    ├── pages/
    │   ├── Admin.jsx
    │   ├── BrowseItems.jsx
    │   ├── Dashboard.jsx
    │   ├── Login.jsx
    │   ├── MatchSuggestions.jsx
    │   ├── MyReports.jsx
    │   ├── PostItem.jsx
    │   └── Signup.jsx
    ├── services/
    │   ├── api.js
    │   ├── authService.js
    │   └── itemService.js
    ├── styles/
    │   └── style.css
    └── utils/
        ├── constants.js
        └── matching.js
```

---

## Local Development

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.
3. Create a production build:
   ```bash
   npm run build
   ```
   Outputs bundled static assets to `frontend/dist/`.

---

## API Configuration

By default (`src/services/api.js`):
- On `localhost` / `127.0.0.1`: uses `http://localhost:5000/api`
- In production: uses `https://campus-lost-and-found-r1d3.onrender.com/api`
- Can be overridden at build time with `VITE_API_BASE_URL`.
