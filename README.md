# Stockora

### Smart Business Operations Platform

Stockora is a modern, offline-capable business management platform designed to simplify everyday operations for hardware businesses. It brings inventory, sales, purchases, customer accounts, supplier records, and financial tracking together in one place.

Built with a focus on usability, reliability, and efficient business workflows.

---

## Overview

Managing a hardware business involves handling different products, product specifications, stock levels, purchases, sales, and customer transactions.

Stockora aims to make these operations easier through a centralized digital platform with an organized interface and offline data support.

## Key Features

- **Inventory Management** – Manage products, stock levels, categories, and product specifications.
- **Dynamic Product Selection** – Select product variants through category-based attributes and specifications.
- **Sales & Billing** – Create sales, manage quantities, calculate totals, and generate bills.
- **Purchase Management** – Record purchases and manage incoming stock.
- **Customer Management** – Maintain customer information and transaction history.
- **Supplier Management** – Organize supplier records and purchase-related information.
- **Khata Management** – Track customer credit, outstanding balances, and payments.
- **Business Reports** – Access useful information about business transactions and operations.
- **Offline Support** – Store operational data locally using IndexedDB for offline workflows.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework |
| React | User interface |
| TypeScript | Type safety |
| Zustand | State management |
| Prisma ORM | Database access |
| SQLite | Database |
| IndexedDB / Dexie | Local data storage |
| Jest | Unit testing |
| Playwright | End-to-end testing |

## Architecture

Stockora uses a modular application structure to separate the user interface, business logic, local storage, and server-side operations.

- `src/app/` – Application pages and API routes
- `src/components/` – Reusable UI components and screens
- `src/lib/` – Business logic, types, utilities, and state management
- `src/lib/local/` – Local database and offline storage
- `src/server/` – Server-side logic and database operations
- `prisma/` – Database schema
- `tests/` – Automated tests

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR-USERNAME/stockora.git
   ```

2. Navigate to the project directory:

   ```bash
   cd stockora
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Configure your environment variables in `.env` according to the project's configuration.

5. Initialize the database:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open:

   ```text
   http://localhost:3000
   ```

*Note: Database setup commands may vary depending on the existing project configuration.*

## Project Goals

- Simplify daily hardware business operations.
- Improve inventory and transaction tracking.
- Reduce manual record keeping.
- Support efficient sales and purchasing workflows.
- Provide reliable local data access when offline.

## Project Status

**Under Development**

Stockora is actively being developed, with improvements and additional features planned.

## Author

**Muhammad Ubaid ul Rehman**

BS Software Engineering Student  
COMSATS University Islamabad

---

*Stockora — Manage smarter. Operate better.*
