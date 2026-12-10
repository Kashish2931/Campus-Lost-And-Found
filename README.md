# 🔎 Campus Lost & Found — Full-Stack Web Platform

A full-stack Campus Lost & Found web platform engineered to make reporting, browsing, matching, and recovering lost and found items seamless across a college campus.

Built with a clean monorepo architecture organized into:
- [`CE1/`](./CE1/README.md) — Original Vanilla HTML5/CSS3/JavaScript client application
- [`CE2/`](./CE2/README.md) — Node.js/Express MVC REST API backed by MongoDB Atlas (deployed on Render)
- [`FE/`](./FE/README.md) — React + Vite + React Router DOM frontend application (deployed on Netlify and served by `CE2/` in production)

---

## 🌐 Live Deployments & Endpoints

| Component | Service | Public URL | Status |
|---|---|---|---|
| **Frontend Application** | Netlify | [https://campuslost-and-found.netlify.app/](https://campuslost-and-found.netlify.app/) | ✅ Live |
| **Backend REST API** | Render Web Service | [https://campus-lost-and-found-r1d3.onrender.com](https://campus-lost-and-found-r1d3.onrender.com) | ✅ Live |
| **API Health Check** | Render | [https://campus-lost-and-found-r1d3.onrender.com/api/health](https://campus-lost-and-found-r1d3.onrender.com/api/health) | ✅ Active (HTTP 200) |
| **Postman API Collection** | Local / Cloud | `CE2/postman/Campus-Lost-And-Found.postman_collection.json` | ✅ Automated Tests |

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Key Features](#-key-features)
- [Screenshots & Visual Tour](#-screenshots--visual-tour)
- [Subsystem Documentation](#-subsystem-documentation)
- [System Architecture (MVC)](#-system-architecture-mvc)
- [Full-Stack System Flowchart](#-full-stack-system-flowchart)
  - [Architecture & End-to-End Data Flow](#-architecture--end-to-end-data-flow)
  - [User Journey: Reporting and Recovering an Item](#-user-journey-reporting-and-recovering-an-item)
  - [CRUD API Request Lifecycles](#-crud-api-request-lifecycles)
- [REST API Specifications](#-rest-api-specifications)
- [Technology Stack](#-technology-stack)
- [Monorepo Project Structure](#-monorepo-project-structure)
- [Local Installation & Setup](#-local-installation--setup)
- [Deployment Guides](#-deployment-guides)
  - [Netlify Frontend Deployment](#1-netlify-frontend-deployment)
  - [Render Backend Deployment](#2-render-backend-deployment)
- [Postman API Testing](#-postman-api-testing)
- [Smart Matching Algorithm](#-smart-matching-algorithm)
- [Security & Environment Rules](#-security--environment-rules)

---

## 🚀 Project Overview

In busy college campuses, students frequently misplace valuable belongings — from laptops, chargers, and calculators to ID cards, notebooks, and water bottles. Traditional lost-and-found approaches (verbal inquiries, physical notice boards, or WhatsApp group spam) are fragmented and ineffective.

**Campus Lost & Found** solves this by providing:
1. **Centralized Digital Reporting:** Students report lost or found items with standardized fields (title, category, color, location, date, and descriptions).
2. **Persistent Cloud Database:** Reports are stored in MongoDB Atlas and accessible in real time via REST APIs.
3. **Smart Heuristic Matching:** Compares lost and found items across categories, campus zones, color, date proximity, and keyword overlap, assigning an objective match score (0–10).
4. **Claim & Verification Security:** Finders record private identifying details so claimants must prove ownership before an item is marked as resolved or returned.

---

## ✨ Key Features

- **Interactive User Dashboard:** Quick access to post lost/found items, view recent campus activity, and track personal reports in real time.
- **Dynamic Browse & Filter:** Search and filter reports by type (`lost` or `found`), campus zone (`Library`, `Academic Block`, `Canteen`, etc.), category, color, and date.
- **Real-Time Cloud Synchronization:** The frontend automatically synchronizes with the live Render backend, ensuring reports persist across sessions and devices.
- **Offline / Fallback Resilience:** Gracefully falls back to local storage cache if the cloud service is sleeping or network is unavailable.
- **Role-Based Admin Portal:** Campus administrators can manage user accounts, resolve claims, and audit platform activities.

---

## 📸 Screenshots & Visual Tour

### Login Page
Allows registered students and campus administrators to securely access the platform.
![Login Page](./FE/public/screenshots/login.png)

### Sign Up Page
Enables new campus users to create an account with campus email and name.
![Sign Up Page](./FE/public/screenshots/signup.png)

### Student Dashboard
Central hub showing quick reporting actions, recent campus activity, and personal report tracking.
![Dashboard](./FE/public/screenshots/dashboard.png)

### Recent Reports
Displays the latest lost and found items submitted across campus.
![Recent Reports](./FE/public/screenshots/recent-reports.png)

### Post Lost Item
Structured reporting form to describe lost items with campus zone dropdowns and date validation.
![Lost Items](./FE/public/screenshots/lost.png)

### Post Found Item
Allows finders to report found belongings and record an optional private verification detail for claimant validation.
![Found Items](./FE/public/screenshots/found.png)

### Smart Match Suggestions
Analyzes lost and found reports to surface potential matches with transparent score breakdowns.
![Smart Match Suggestions](./FE/public/screenshots/match.png)

---

## 📚 Subsystem Documentation

Detailed guides and implementation notes for each subsystem are maintained in their respective directories:

- 🧱 **CE1 (Original Vanilla JS Frontend):** [`CE1/README.md`](./CE1/README.md) — Original Vanilla HTML/CSS/JS frontend and API integration.
- ⚙️ **CE2 (Backend MVC API):** [`CE2/README.md`](./CE2/README.md) — Express MVC server, Mongoose data models, JWT authentication, test suite (`56` tests), and Render configuration.
- ⚛️ **FE (React Frontend):** [`FE/README.md`](./FE/README.md) — React + Vite + React Router application connected to the `CE2` backend.

---

## 🏛️ System Architecture (MVC)

The backend follows clean **Model-View-Controller (MVC)** principles, completely decoupling routing, business logic, data modeling, and error handling:

```text
HTTP Request (Browser / Postman / Netlify)
   │
   ▼
[app.js] ──────── CORS Policy & JSON Body Parsers
   │
   ├──▶ [/api/health] ──▶ healthController.js
   │                         └── Returns server health, timestamp, and uptime
   │
   └──▶ [/api/items]  ──▶ itemRoutes.js ──▶ itemController.js
                                                │
                                                ├── Validate ID & payload
                                                ├── Query MongoDB Atlas
                                                └── Item.js (Mongoose Model)
                                                        └── Schema validation
                                                        └── Timestamps & normalization
```

---

## 🔄 Full-Stack System Flowchart

The following interactive flowcharts illustrate the system architecture, student lifecycle, and REST API operations across the monorepo.

### 🌐 Architecture & End-to-End Data Flow

This flowchart illustrates the end-to-end request and response cycle between the student, the Netlify static frontend, the Render Express API, and MongoDB Atlas. The `/api/health` monitoring endpoint is shown as an independent branch.

```mermaid
flowchart TD
    subgraph Client["Client Tier (Netlify Deployed)"]
        User(["👤 Student / Campus User"])
        UI["🖥️ Frontend UI (React / Vite in FE/ or Vanilla JS in CE1/)"]
        ClientStorage["📦 API Services (FE/src/services/)"]
    end

    subgraph Backend["Backend API Tier (CE2 - Render Deployed)"]
        Server["🚀 Express Server (CE2/server.js & CE2/app.js)"]
        Router{"🔀 API Router (CE2/routes/index.js)"}
        HealthCtrl["💓 Health Controller (CE2/controllers/healthController.js)"]
        ItemCtrl["⚙️ Item Controller (CE2/controllers/itemController.js)"]
        ItemModel[("📄 Mongoose Model (CE2/models/Item.js)")]
    end

    subgraph Database["Database Tier (Cloud Managed)"]
        Mongo[("🍃 MongoDB Atlas Database")]
    end

    User -->|"Interacts with UI"| UI
    UI -->|"Calls API methods"| ClientStorage
    ClientStorage -->|"HTTPS REST Request"| Server
    Server -->|"Mounts /api"| Router

    Router -->|"GET /api/health"| HealthCtrl
    HealthCtrl -->|"200 OK JSON (Status & Uptime)"| Server

    Router -->|"POST, GET, PUT, DELETE /api/items"| ItemCtrl
    ItemCtrl -->|"Mongoose Validation & Queries"| ItemModel
    ItemModel -->|"Read / Write Operations"| Mongo
    Mongo -->|"Query Results / Documents"| ItemModel
    ItemModel -->|"Mongoose Documents / Virtuals"| ItemCtrl
    ItemCtrl -->|"Structured JSON Response"| Server

    Server -->|"HTTPS JSON Response"| ClientStorage
    ClientStorage -->|"Normalizes Data & Updates Cache"| UI
    UI -->|"Re-renders Views & Updates DOM"| User
```

### 👤 User Journey: Reporting and Recovering an Item

This diagram maps the complete student journey from authentication and report creation through heuristic matching and item recovery.

```mermaid
flowchart TD
    Start(["🚀 User Opens Application"]) --> AuthCheck{"Has Account?"}
    AuthCheck -->|"No"| SignUp["📝 Sign Up (frontend/signup.html)"]
    AuthCheck -->|"Yes"| Login["🔑 Login (frontend/index.html)"]
    SignUp --> Login
    Login --> Dashboard["📊 User Dashboard (frontend/dashboard.html)"]

    Dashboard --> ActionChoice{"Report Action"}
    ActionChoice -->|"Lost an item"| FormLost["📋 Fill Lost Report (frontend/post-item.html?type=lost)"]
    ActionChoice -->|"Found an item"| FormFound["📋 Fill Found Report (frontend/post-item.html?type=found)"]

    FormLost --> SubmitReport["📤 Submit Form"]
    FormFound --> SubmitReport

    SubmitReport --> FEValidate{"Frontend Validation"}
    FEValidate -->|"Invalid"| ShowFEAlert["⚠️ Show Validation Error in UI"]
    ShowFEAlert --> SubmitReport

    FEValidate -->|"Valid"| AsyncAPI["🌐 Async POST /api/items (Render API)"]
    AsyncAPI --> BEValidate{"Backend & Schema Validation"}
    BEValidate -->|"Error 400"| ShowBEAlert["⚠️ Return Validation Error"]
    ShowBEAlert --> SubmitReport

    BEValidate -->|"Valid"| SaveDB[("💾 Save to MongoDB Atlas (201 Created)")]
    SaveDB --> SyncUI["🔄 Redirect & Refresh Reports (frontend/browse.html)"]

    SyncUI --> RunMatcher["🧠 Run Smart Match Engine (frontend/js/matches.js)"]
    RunMatcher --> ScoreCheck{"Potential Match Found? (Score > 0)"}

    ScoreCheck -->|"No Match Yet"| WaitState["⏳ Report Stored as Open: Wait for New Reports"]
    WaitState --> BrowseCatalog["🔍 Check Catalog Later (frontend/browse.html)"]
    BrowseCatalog --> RunMatcher

    ScoreCheck -->|"Match Found: Score 1-10"| ViewMatches["🎯 View Match Suggestions (frontend/matches.html)"]
    ViewMatches --> SubmitClaim["📝 Submit Ownership Claim Modal (Claim Notes / Proof)"]
    SubmitClaim --> ManualVerify["🤝 Manual Campus Contact & Finder Verification"]
    ManualVerify --> RecoverItem(["✅ Item Recovered & Status Updated to Returned"])
```

> [!NOTE]
> **Claim & Ownership Verification:** In accordance with the current platform implementation, claim submissions record the claimant's explanation notes for finder and administrator review. Notifications and direct item handover are coordinated directly between campus users.

### ⚡ CRUD API Request Lifecycles

This diagram illustrates the lifecycle of each REST endpoint, from initial client call and controller validation through MongoDB Atlas database operations and standardized JSON responses.

```mermaid
flowchart LR
    subgraph Endpoints["REST API Endpoints"]
        E1["POST /api/items"]
        E2["GET /api/items"]
        E3["GET /api/items/:id"]
        E4["PUT /api/items/:id"]
        E5["DELETE /api/items/:id"]
        E6["GET /api/health"]
    end

    subgraph Processing["Controller & Database Processing"]
        P1["Validate Payload & Schema ➔ Save Document"]
        P2["Parse ?type Filter ➔ Query Items"]
        P3["Validate 24-char ObjectId ➔ Find Document"]
        P4["Validate ID & Updates ➔ FindByIdAndUpdate"]
        P5["Validate ID ➔ FindByIdAndDelete"]
        P6["Inspect Server Uptime & Environment"]
    end

    subgraph Responses["Standardized JSON Responses"]
        R1["201 Created (New Item Object)"]
        R2["200 OK (count, items array)"]
        R3["200 OK (Single Item Document)"]
        R4["200 OK (Updated Document)"]
        R5["200 OK (Deletion Success Message)"]
        R6["200 OK (healthy, timestamp, uptime)"]
    end

    E1 --> P1 --> R1
    E2 --> P2 --> R2
    E3 --> P3 --> R3
    E4 --> P4 --> R4
    E5 --> P5 --> R5
    E6 --> P6 --> R6
```

---

## 📡 REST API Specifications

The backend exposes standardized JSON REST endpoints mounted under `/api`:

| Method | Endpoint | Description | Request Body | Success Response |
|---|---|---|---|---|
| `GET` | `/` | API Root Welcome | None | `200 OK` (Service metadata) |
| `GET` | `/api/health` | Health Check & Uptime | None | `200 OK` (`status: "healthy"`) |
| `POST` | `/api/items` | Create Lost/Found Report | `title`, `type`, `category`, `description`, `location`, `date`, `color` | `201 Created` (`data: Item`) |
| `GET` | `/api/items` | List All Reports | None | `200 OK` (`count`, `data: Item[]`) |
| `GET` | `/api/items?type=lost` | Filter Lost Reports | None | `200 OK` (Only lost items) |
| `GET` | `/api/items?type=found`| Filter Found Reports | None | `200 OK` (Only found items) |
| `GET` | `/api/items/:id` | Get Report by ID | None | `200 OK` (`data: Item`) |
| `PUT` | `/api/items/:id` | Update Report by ID | Partial or full item fields | `200 OK` (`data: updatedItem`) |
| `DELETE` | `/api/items/:id` | Delete Report by ID | None | `200 OK` (`message: "Item deleted"`) |

---

## 🛠️ Technology Stack

- **Frontend (`FE/`):** React 18, Vite, React Router DOM, CSS, Fetch API
- **Original Vanilla Frontend (`CE1/`):** HTML5, CSS3, Vanilla JavaScript (ES6+, Fetch API, LocalStorage Cache)
- **Backend (`CE2/`):** Node.js, Express.js (MVC Architecture, JWT + bcryptjs auth, CORS, Router Middleware)
- **Database:** MongoDB Atlas (Cloud Managed NoSQL) via Mongoose ODM
- **Automated Testing:** Node.js Built-in Test Runner (`node:test`, `node:assert`)
- **API Tooling:** Postman Collection v2.1.0 with dynamic ID chaining and automated tests
- **Cloud Deployment:** Netlify (Frontend CDN), Render (Backend Web Service container)

---

## 📁 Monorepo Project Structure

```text
Campus-Lost-And-Found/
├── CE1/                          # Original Vanilla HTML/CSS/JS Frontend (recovered from Git)
│   ├── css/style.css
│   ├── js/                       # Vanilla JS modules & API integration
│   ├── screenshots/
│   ├── *.html                    # Original static pages
│   └── README.md
├── CE2/                          # Node.js/Express MVC REST API
│   ├── config/                   # db.js, jwt.js
│   ├── controllers/              # authController.js, healthController.js, itemController.js
│   ├── middleware/               # authMiddleware.js, errorHandler.js, notFoundHandler.js
│   ├── models/                   # Item.js, User.js
│   ├── postman/                  # Campus-Lost-And-Found.postman_collection.json
│   ├── routes/                   # authRoutes.js, healthRoutes.js, itemRoutes.js, index.js
│   ├── tests/                    # auth.test.js, health.test.js, item.test.js, items.test.js, user.test.js
│   ├── .env.example
│   ├── .gitignore
│   ├── app.js                    # Serves /api and FE/dist SPA fallback
│   ├── package.json
│   ├── README.md
│   └── server.js
├── FE/                           # React + Vite Frontend Application
│   ├── public/                   # screenshots/ and assets/
│   ├── src/
│   │   ├── components/           # Navbar, Footer, ProtectedRoute, ItemCard, SearchBar, ItemForm, Loading, Icons
│   │   ├── context/              # AuthContext.jsx
│   │   ├── pages/                # Login, Signup, Dashboard, BrowseItems, PostItem, MatchSuggestions, MyReports, Admin
│   │   ├── services/             # api.js, authService.js, itemService.js
│   │   ├── styles/               # style.css
│   │   ├── utils/                # constants.js, matching.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── README.md
├── docs/
│   └── BACKEND_MASTER_PLAN.md
├── issues/
├── netlify.toml                  # Netlify configuration (base = "FE", publish = "dist")
├── .gitignore
└── README.md
```

---

## 💻 Local Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/SAKSHAMKHATRI/Campus-Lost-And-Found.git
cd Campus-Lost-And-Found
```

### 2. CE2 Backend Setup
```bash
cd CE2
npm install
cp .env.example .env
```
Open `CE2/.env` and insert your MongoDB Atlas URI and JWT configuration:
```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=https://campuslost-and-found.netlify.app
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/campus-lost-found?retryWrites=true&w=majority
```

Run backend locally:
```bash
# Development mode with nodemon auto-reload:
npm run dev

# Or standard production mode (also serves FE/dist):
npm start
```
Run automated test suite (56 tests):
```bash
npm test
```

### 3. FE React Frontend Setup
```bash
cd FE
npm install
npm run dev
```
Open `http://localhost:5173`. To build for production (`FE/dist/`):
```bash
npm run build
```

### 4. CE1 Vanilla JS Frontend (Reference / Evaluation)
```bash
npx serve CE1
```
Or open [`CE1/index.html`](./CE1/index.html) using VS Code **Live Server**.

---

## ☁️ Deployment Guides

### 1. Netlify Frontend Deployment (`FE/`)

The React frontend in `FE/` is deployed to Netlify:

#### Monorepo Build Configuration
The repository includes [`netlify.toml`](./netlify.toml) in the root:
```toml
[build]
  base = "FE"
  command = "npm install && npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

#### Netlify Dashboard Settings:
- **Site Name:** `campuslost-and-found`
- **Base directory:** `FE`
- **Build command:** `npm install && npm run build`
- **Publish directory:** `dist`

---

### 2. Render Backend + SPA Deployment (`CE2/` + `FE/`)

The backend is configured for deployment as a **Render Web Service** connected to the GitHub repository:

#### Render Monorepo Settings
- **Repository:** `SAKSHAMKHATRI/Campus-Lost-And-Found`
- **Branch:** `main` (or `feature/user-auth`)
- **Runtime:** `Node`
- **Root Directory:** *(leave blank)*
- **Build Command:** `cd FE && npm install && npm run build && cd ../CE2 && npm install`
- **Start Command:** `cd CE2 && npm start`
- **Health Check Path:** `/api/health`

#### Render Environment Variables
- `NODE_ENV` = `production`
- `CLIENT_ORIGIN` = `https://campuslost-and-found.netlify.app`
- `MONGODB_URI` = *(Entered securely into the Render Dashboard)*
*(Note: Do not set `PORT` manually; Render provides it dynamically)*

---

## 📮 Postman API Testing

An importable Postman collection containing pre-configured requests with automated test assertion scripts is included at:
`CE2/postman/Campus-Lost-And-Found.postman_collection.json`

### Key Features of the Postman Collection:
1. **Dynamic ID Chaining:** Creating an item in `02 - Create Item` automatically parses `data._id` and saves it into the collection variable `{{itemId}}`. Subsequent requests (`GET`, `PUT`, `DELETE`, and `404 verification`) reuse this variable dynamically.
2. **Environment Portability:** Uses a collection variable `{{baseUrl}}`. Switch between:
   - Local: `http://localhost:5000`
   - Render: `https://campus-lost-and-found-r1d3.onrender.com`
3. **Automated Assertion Suite:** Validates HTTP status codes (200, 201, 400, 404), response formats, error messages, and schema compliance.

---

## 🧠 Smart Matching Algorithm

The matching engine in [`FE/src/utils/matching.js`](./FE/src/utils/matching.js) (and [`CE1/js/items.js`](./CE1/js/items.js)) scores potential relationships between lost and found items on a scale of **0 to 10**:

1. **Category Match (+3 points):** Lost and found reports share the exact same category.
2. **Campus Location (+2 points):** Both reports occurred in the same campus zone (e.g. Library).
3. **Color Agreement (+2 points):** Items have matching primary colors.
4. **Date Proximity (+2 points):** Report dates are within 3 calendar days of each other.
5. **Keyword Overlap (+1 point):** Shared descriptive keywords across descriptions.

- **8–10 Points:** Strong Match
- **5–7 Points:** Possible Match
- **1–4 Points:** Weak Match

---

## 🔒 Security & Environment Rules

1. **No Credentials in Source Control:** `.env` is ignored by `.gitignore`. Only `.env.example` with blank placeholders is committed.
2. **CORS Whitelisting:** The backend restricts cross-origin browser requests to the deployed Netlify frontend (`https://campuslost-and-found.netlify.app`) and local development origins.
3. **Input Sanitization & Validation:** Mongoose schemas reject invalid types, missing required attributes, and invalid MongoDB ObjectIds.
4. **Log Masking:** Database connection error loggers automatically mask credentials (`***:***`) to prevent accidental credential leakage in logs.
