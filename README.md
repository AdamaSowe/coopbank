# CoopBank — Cooperative Microfinance & Banking System

**Submitted by:** Adama Sowe  
**Matriculation Number:** 22416003  
**Institution:** University of The Gambia (UTG) — BSc. Computer Science (Year 4, Semester 1)  
**Course:** Advance Application Development  
**Date:** November 2026  

---

## Project Overview

CoopBank is a full-stack cooperative banking and microfinance web application built with the MERN stack (**MongoDB, Express.js, React.js, Node.js**). It supports role-based access control for **Customers**, **Tellers**, and **Administrators**, featuring automated savings account creation, real-time fund transfers, counter cash operations, microloan workflows, and an immutable transaction ledger.

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC):**
  - JWT-based authentication with `bcryptjs` password hashing.
  - Automatic 10-digit savings account generation (`20xxxxxxxx`) upon customer registration.
  - Role-specific routing (`customer` -> `/dashboard`, `teller` / `admin` -> `/staff`).
- **Customer Portal (`/dashboard`):**
  - View real-time account number and balance (in GMD).
  - Execute peer-to-peer account transfers with overdraft protection.
  - Submit microloan applications specifying amount, purpose, and repayment duration.
  - Inspect full transaction history with reference IDs and running balances.
- **Teller & Admin Portal (`/staff`):**
  - Look up customer accounts by 10-digit account number.
  - Process counter cash deposits and withdrawals.
  - Review pending microloan requests and approve or reject applications (auto-disbursing approved loans into customer accounts).

---

## Tech Stack

- **Frontend:** React (Vite), React Router DOM, Axios
- **Backend:** Node.js, Express.js, JSON Web Tokens (JWT), Bcrypt.js
- **Database:** MongoDB & Mongoose ODM

---

## 📁 Project Structure

```text
coopbank/
├── backend/                        # Node.js + Express + MongoDB API (Port 5000)
│   ├── config/
│   │   └── db.js                   # MongoDB connection setup (Mongoose)
│   ├── controllers/                # Business logic & database operations
│   │   ├── authController.js       # Register, login, JWT token generation
│   │   ├── accountController.js    # Balance checks, account creation
│   │   ├── transactionController.js# Deposits, withdrawals, fund transfers
│   │   └── loanController.js       # Loan applications, Teller/Admin approvals
│   ├── middleware/
│   │   └── authMiddleware.js       # JWT verification & role checks (Admin/Teller/Customer)
│   ├── models/                     # Mongoose schemas
│   │   ├── User.js                 # User profile, hashed password, role
│   │   ├── Account.js              # Account number, balance, status, owner ref
│   │   ├── Transaction.js          # Transfer/deposit records & audit trail
│   │   └── Loan.js                 # Loan amount, interest, status, approval metadata
│   ├── routes/                     # Express API endpoints
│   │   ├── authRoutes.js           # /api/auth/*
│   │   ├── accountRoutes.js        # /api/accounts/*
│   │   ├── transactionRoutes.js    # /api/transactions/*
│   │   └── loanRoutes.js           # /api/loans/*
│   ├── .env                        # PORT, MONGO_URI, JWT_SECRET (never commit)
│   ├── package.json                # Express, Mongoose, bcryptjs, jsonwebtoken, cors
│   └── server.js                   # Express app entry point & route mounting
├── frontend/                       # React (Vite) Client App (Port 5173)
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js            # Axios instance attaching JWT Authorization header
│   │   ├── components/             # Reusable UI widgets
│   │   │   ├── Navbar.jsx          # Navigation bar with role-based links & logout
│   │   │   ├── ProtectedRoute.jsx  # Blocks unauthorized access to dashboards
│   │   │   ├── TransferForm.jsx    # Account-to-account transfer UI
│   │   │   └── LoanApprovalTable.jsx # Table for Tellers/Admins to approve/reject loans
│   │   ├── context/
│   │   │   └── AuthContext.jsx     # Global user login state & role storage
│   │   ├── pages/                  # Full screen views
│   │   │   ├── Login.jsx           # User login screen
│   │   │   ├── Register.jsx        # New customer registration screen
│   │   │   ├── CustomerDashboard.jsx # Customer balance, transfer & loan request view
│   │   │   ├── TellerDashboard.jsx # Teller cash operations & loan review view
│   │   │   └── AdminDashboard.jsx  # Admin user management & system oversight
│   │   ├── App.jsx                 # React Router routes mapping URLs to pages
│   │   └── main.jsx                # React DOM entry point
│   ├── index.html
│   ├── package.json                # React, react-router-dom, axios
│   └── vite.config.js              # Vite config (runs on port 5173)
├── .gitignore                      # Ignores .env and node_modules/
└── README.md


## API Endpoints
## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (auto-generates a 10-digit Savings account starting with `20` for Customers only) |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and return a JWT token |

### Accounts (`/api/accounts`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/accounts/me` | Customer (JWT) | Retrieve the logged-in customer's account details and balance |
| `GET` | `/api/accounts` | Teller, Admin | List all customer bank accounts across the system |
| `GET` | `/api/accounts/:accountNumber` | Teller, Admin | Look up a specific customer account by its 10-digit account number |
| `PATCH` | `/api/accounts/:accountNumber/status` | Admin (JWT) | Freeze (`Frozen`) or activate (`Active`) a customer account |

### Transactions (`/api/transactions`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/transactions/deposit` | Teller, Admin | Process a counter cash deposit into an active account |
| `POST` | `/api/transactions/withdraw` | Teller, Admin | Process a counter cash withdrawal from an active account |
| `POST` | `/api/transactions/transfer` | Customer (JWT) | Transfer funds from the logged-in customer's active account to another active account |
| `GET` | `/api/transactions/history/:accountId` | Protected (JWT) | Fetch the chronological transaction ledger for a specific account |

### Microloans (`/api/loans`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/loans/request` | Customer (JWT) | Submit a new microloan application (minimum GMD 100) |
| `GET` | `/api/loans/my-loans` | Customer (JWT) | View all microloan applications submitted by the logged-in customer |
| `POST` | `/api/loans/:id/repay` | Customer (JWT) | Make a partial or full repayment toward an `Approved` microloan from account balance |
| `GET` | `/api/loans/pending` | Admin (JWT) | View all `Pending` microloan applications awaiting Admin review |
| `PATCH` | `/api/loans/:id` | Admin (JWT) | Approve (and disburse funds) or reject a `Pending` microloan application |

---

## Local Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org) (v18+ recommended)
- [MongoDB](https://mongodb.com) (Local instance or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` with the following variables:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

Start the backend server:
```bash
npm run dev
# or: node server.js
```
The API will run at `http://localhost:5000`.

### 2. Frontend Setup
Open a second terminal window:
```bash
cd frontend
npm run dev
```
Open the URL shown in your terminal (default: `http://localhost:5173`) in your browser.
