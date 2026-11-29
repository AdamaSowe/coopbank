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

## Project Structure

```text
coopbank/
├── backend/
│   ├── config/db.js          # MongoDB connection setup
│   ├── middleware/auth.js    # JWT verification & role authorization
│   ├── models/               # Mongoose schemas (User, Account, Transaction, Loan)
│   ├── routes/               # Express API routes (auth, accounts, transactions, loans)
│   ├── server.js             # Entry point & middleware configuration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/            # AuthPage, CustomerDashboard, StaffPortal
│   │   ├── services/api.js   # Axios instance with JWT interceptor
│   │   └── App.jsx           # Protected client-side routing
│   └── package.json
└── README.md
```

---

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user and generate a 10-digit account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return a JWT token |

### Accounts (`/api/accounts`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/accounts/me` | Customer (JWT) | Retrieve the logged-in user's account details |
| `GET` | `/api/accounts/:accountNumber` | Teller, Admin | Look up a customer account by account number |

### Transactions (`/api/transactions`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/transactions/deposit` | Teller, Admin | Process a counter cash deposit |
| `POST` | `/api/transactions/withdraw` | Teller, Admin | Process a counter cash withdrawal |
| `POST` | `/api/transactions/transfer` | Customer (JWT) | Transfer funds between two valid accounts |
| `GET` | `/api/transactions/history/:accountId` | Protected (JWT) | Fetch transaction ledger for an account |

### Microloans (`/api/loans`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/loans/request` | Customer (JWT) | Submit a new microloan application (min. GMD 100) |
| `GET` | `/api/loans/pending` | Teller, Admin | List all pending microloan applications |
| `PATCH` | `/api/loans/:id` | Teller, Admin | Approve or reject a loan and disburse funds |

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
npm install
npm run dev
```
Open the URL shown in your terminal (default: `http://localhost:5173`) in your browser.
