# CableConnect – Smart Digital Cable TV Management Platform

CableConnect is a full-stack SaaS platform built with **React, Vite, Tailwind CSS, Framer Motion, Recharts, Node.js, Express, and MySQL** to digitize local Cable TV operations across customers, cable operators (LCOs), and platform administrators.

---

## Key Capabilities

- **3 Role-Based Portals**: Customer, Cable Operator, and Super Admin with strict JWT + RBAC enforcement.
- **Operator-Scoped Channel Selection**: Customers only browse active channels and value packages supported by their assigned cable operator, with automatic duplicate-channel prevention, NCF + 18% GST calculation, and server-side verification.
- **Razorpay Online Payment & Cryptographic Verification**: Supports Razorpay test mode keys (`rzp_test_...`) and an out-of-the-box signed Sandbox Simulator; never trusts frontend payment success booleans—verifies `HMAC-SHA256` signatures on the backend inside MySQL transactions.
- **Set-Top Box (STB) Activation Workflow (`casService.js`)**: Verified online payments queue a Set-Top Box activation ticket (`pending_operator_confirmation`) so local operators confirm and push entitlements to physical STBs, designed with a pluggable CAS/SMS adapter layer.
- **Instant PDF Receipts (`pdfService.js`)**: Itemized downloadable PDF receipts with customer, connection, transaction, channel, NCF, and GST details.
- **Complaint Management & Field Dispatch**: Multi-image uploads via Multer, automatic `TKT-...` tracking IDs, live progress tracking, technician assignment, and In-App/Email/SMS notifications.
- **Operator & Super Admin Analytics**: Recharts visualizations, CSV financial exports, operator approval workflows, granular operator permissions, and global platform settings.

---

## Folder Structure

```text
cable/
├── API_DOCS.md
├── README.md
├── database/
│   ├── schema.sql                  # Normalized MySQL schema (17 tables, FKs, indexes)
│   └── seed.sql                    # Realistic demo data across all roles & 9 categories
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── tests/
│   │   └── core.test.js            # Unit & Express route tests
│   └── src/
│       ├── app.js
│       ├── config/                 # env.js, db.js (pool + transaction helper)
│       ├── middleware/             # auth.js, role.js, rateLimit.js, upload.js, validate.js, errorHandler.js
│       ├── services/               # pricingService.js, paymentService.js, pdfService.js, casService.js, notificationService.js
│       ├── controllers/            # auth, customer, operator, admin, channel, subscription, payment, complaint, notification
│       ├── routes/                 # Modular REST API routers
│       └── utils/                  # initDb.js, helpers.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── utils/                  # format.js, motion.js
        ├── components/             # common/, landing/, customer/
        └── pages/                  # LandingPage, Auth, customer/, operator/, admin/
```

---

## Setup & Execution Instructions

### 1. Configure Backend Environment
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` and set your MySQL credentials (`DB_USER`, `DB_PASSWORD`) and a strong `JWT_SECRET`.
- *(Optional)* Add real Razorpay Test Mode keys (`RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET=...`). If left blank, CableConnect runs a signed Sandbox Test Checkout so you can test the full payment + receipt workflow immediately.

### 2. Initialize MySQL Database & Seed Demo Data
Make sure MySQL Server is running, then run:
```bash
cd backend
npm install
npm run db:init
```
*(Alternatively, import `database/schema.sql` followed by `database/seed.sql` using MySQL Workbench or `mysql` CLI.)*

### 3. Run Backend Server & Tests
```bash
cd backend
npm test          # Runs unit & API integration tests
npm run dev       # Starts API on http://localhost:5000
```

### 4. Run Frontend App
```bash
cd frontend
cp .env.example .env
npm install
npm run dev       # Starts Vite React app on http://localhost:5173
```

---

## Demo Accounts (Password for all: `Demo@123`)

| Role | Email | Mobile | Notes |
|---|---|---|---|
| **Customer** | `customer@cableconnect.in` | `9840556677` | Arjun Kumar (`CONN-26A1B2`, linked to Kaveri Digital) |
| **Customer (Pending STB)** | `priya@cableconnect.in` | `9840667788` | Priya Sundaram (`CONN-26C3D4`, paid & awaiting STB activation) |
| **Cable Operator** | `operator@cableconnect.in` | `9840112233` | Kaveri Digital Cable Network (Approved) |
| **Cable Operator 2** | `madurai.cable@cableconnect.in` | `9842233445` | Pandian Fiber & Cable (Approved) |
| **Pending Operator** | `coimbatore.net@cableconnect.in` | `9843344556` | Kovai Vision Digital (Pending Super Admin approval) |
| **Super Admin** | `admin@cableconnect.in` | `9800000001` | Platform Administrator |
