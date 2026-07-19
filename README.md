# CampusBites – Smart Canteen System

CampusBites is a web-only smart canteen system for campus students, admins, and kitchen staff.
This monorepo currently contains:

- `client/` – Next.js (App Router) + Tailwind CSS frontend
- `server/` – Node.js + Express + MongoDB (Mongoose) + Socket.io backend

Backend runs on **http://localhost:5001**, frontend on **http://localhost:3000**.

---

## Getting Started

### Prerequisites

- Node.js 18+ (or later)
- npm
- MongoDB Community Server (running locally on `mongodb://127.0.0.1:27017`)

### Install dependencies

From the project root:

```bash
cd server
npm install

cd ../client
npm install
```

### Environment

Create `server/.env` (optional — sensible defaults are used if omitted):

```bash
MONGO_URI=mongodb://127.0.0.1:27017/campusbites
CLIENT_ORIGIN=http://localhost:3000
PORT=5001
```

### Running the app (dev)

In **one terminal** (backend):

```bash
cd server
PORT=5001 node server.js
```

In **another terminal** (frontend):

```bash
cd client
npm run dev
```

Now open:

- Student portal: `http://localhost:3000/`
- Admin dashboard: `http://localhost:3000/admin`
- Kitchen dashboard: `http://localhost:3000/kitchen`

> **Note:** the frontend's API/socket URLs are hardcoded to `http://localhost:5001`, and the
> backend's CORS/socket origin defaults to `http://localhost:3000`. If port 3000 is already in
> use and Next.js falls back to another port, either free up 3000 first or set
> `CLIENT_ORIGIN` to match the port the frontend actually starts on.

---

## Current Features

### Phase 1 – Project Setup & Database

- Next.js frontend (`client/`) using the App Router.
- Express backend (`server/`) with:
  - CORS configured for `http://localhost:3000`.
  - MongoDB connection via Mongoose.
  - Socket.io server for real-time order updates.
- Mongoose models:
  - `User` – name, roll_no, role, wallet_balance.
  - `MenuItem` – name, category, price, isAvailable, imageUrl, veg_or_nonveg.
  - `Order` – userId, items (menuItem + quantity), totalAmount, status, paymentMethod.

### Phase 2 – Admin API & Menu Management

- `server/routes/menuRoutes.js`:
  - `GET /api/menu` – list all menu items.
  - `POST /api/menu` – create a new menu item.
  - `PUT /api/menu/:id` – toggle `isAvailable` for a menu item.
  - `DELETE /api/menu/:id` – delete a menu item.
- Admin UI (`client/app/admin/page.tsx`):
  - Dashboard for adding new menu items, viewing all items in a table, toggling
    availability, and deleting items.

### Phase 3 – Student Frontend & Cart

- Student mobile-first UI (`client/app/page.tsx`):
  - Fetches menu from `/api/menu` and displays only items where `isAvailable === true`.
  - Tap-to-add cards with Veg/Non-Veg pill and price.
  - Floating cart bar (“X items | ₹Y – Checkout”).
  - Checkout modal to adjust quantities and confirm the order (dummy student account,
    payment method `wallet`).
  - Listens for `orderStatusUpdated` over Socket.io to show live status on the
    student's latest order.

### Phase 4 – Orders API & Real-Time Kitchen Dashboard

- `server/routes/orderRoutes.js`:
  - `POST /api/orders` – create an order for a student. Accepts `userId`, `items`
    (menuItem IDs + quantity), and `paymentMethod`; calculates `totalAmount` from
    current menu prices and sets initial `status` to `Pending`. Emits a `newOrder`
    socket event.
  - `GET /api/orders/active` – fetch all orders that are not `Completed`.
  - `PUT /api/orders/:id/status` – update an order's status (`Pending` → `Cooking` →
    `Ready` → `Completed`). Emits an `orderStatusUpdated` socket event.
  - `GET /api/orders/:userId` – fetch order history for a specific student.
- Kitchen dashboard (`client/app/kitchen/page.tsx`):
  - Real-time (Socket.io) three-lane board — New Orders, Preparing, Ready for
    Pickup — driven by `newOrder` and `orderStatusUpdated` events.
  - Kitchen staff can move an order forward with one click per lane.

---

## Next Phases (Planned)

These are not implemented yet, but are logical next steps:

- Authentication and role-based access (student/admin/kitchen).
- Wallet management and payment flow.
- Notifications for students when orders move to `Ready` or `Completed`.
