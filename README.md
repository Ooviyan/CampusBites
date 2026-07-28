<div align="center">

<img src="client/public/logo.png" alt="CampusBites" width="88" />

# CampusBites

**The queue-free canteen.** Order from your phone, watch it cook in real time, pick it up when it's ready.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-real--time-black?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

</div>

---

## Why CampusBites

Campus canteens run on paper tokens and guesswork — students queue blind, kitchens get slammed in bursts, and admins have no visibility into what's selling. CampusBites replaces all three with one live system: students order and track from their phone, the kitchen sees tickets appear the instant they're placed, and admins control the entire menu and canteen status from a dashboard — no page refresh, anywhere, ever.

## Features

| | |
|---|---|
| 🎓 **Student Portal** | Browse a live, filterable menu (veg/non-veg, search, category), build a cart, checkout, and track your order token through `Pending → Cooking → Ready` in real time. |
| 🍳 **Kitchen Display System** | A three-lane live board (New → In Progress → Ready) fed entirely by WebSocket events — no polling, no refresh button. Orders can be filtered per station. |
| 🔀 **Multi-Counter Routing** | A single checkout with items from different stations (e.g. Breakfast + Fresh Juice) automatically splits into separate tickets, each routed to the right counter. |
| 🚦 **Capacity Queueing** | Once 30 orders are active at once, new orders queue automatically and get pulled in the moment a slot frees up — the kitchen never gets overwhelmed. |
| ⚙️ **Admin Dashboard** | Add, edit, hide, or delete dishes; assign kitchen counters; toggle the canteen open/closed for the whole campus in one click. |
| 💳 **Integrated Payments** | Razorpay checkout when API keys are configured, with a UPI QR / GPay / PhonePe / Paytm deep-link fallback plus cash and card options for local dev — no gateway required to demo the full order flow. |
| 🐳 **Docker Ready** | `docker-compose up` boots MongoDB, the API, and the frontend together — zero local setup required. |

## Architecture

```mermaid
graph TD
    Student([🎓 Student]) -->|Places order| Client[Next.js Frontend]
    Kitchen([🍳 Kitchen Staff]) -->|Updates ticket status| Client
    Admin([⚙️ Admin]) -->|Manages menu & canteen| Client
    Client -->|REST| API[Express API]
    Client <-->|WebSocket| Socket[Socket.IO]
    API -->|Reads/Writes| DB[(MongoDB)]
    API -->|Payment intent| Razorpay[Razorpay Gateway]
    Socket -->|newOrder / orderStatusUpdated| Kitchen
    Socket -->|orderStatusUpdated| Student
    Socket -->|canteenStatusUpdate| Student
```

Every order write goes through the REST API and gets persisted first; Socket.IO is purely a broadcast layer on top, so the system degrades gracefully — a client that misses a socket event still sees the correct state on its next fetch.

## Tech Stack

**Frontend** — Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Socket.IO Client
**Backend** — Node.js · Express 5 · MongoDB + Mongoose · Socket.IO · Razorpay SDK
**Infra** — Docker Compose (Mongo + API + web in one command) · GitHub Actions CI

## Quick Start

### Option 1 — Docker (recommended)

```sh
git clone https://github.com/Pxrvn07/CampusBites.git
cd CampusBites
cp .env.example .env        # fill in Razorpay keys if you have them — optional for local testing
docker-compose up -d --build
```

Frontend → `http://localhost:3000` · Backend API → `http://localhost:5000`

### Option 2 — Local (without Docker)

```sh
# Terminal 1 — backend
git clone https://github.com/Pxrvn07/CampusBites.git
cd CampusBites/server
npm install
# set PORT, MONGODB_URI, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET in a .env file, or rely on the defaults
npm start

# Terminal 2 — frontend
cd ../client
npm install
npm run dev
```

> **macOS users:** port `5000` is claimed by the AirPlay Receiver (Control Center) on most Macs, so the backend will fail to bind with `EADDRINUSE`. Either disable AirPlay Receiver in *System Settings → General → AirDrop & Handoff*, or run the backend on another port (`PORT=5001 npm start`) and point the frontend at it via `NEXT_PUBLIC_API_URL=http://localhost:5001`.

Requires MongoDB running locally (`mongodb://127.0.0.1:27017`) if you're not using Docker. Seed sample menu data with `node server/seed.js` (or `node server/reseed.js` to wipe and reload it).

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/signup` · `/api/auth/login` | Roll-number + password auth |
| `GET` `POST` `PUT` `DELETE` | `/api/menu` · `/api/menu/:id` | Menu CRUD |
| `POST` | `/api/orders` | Place an order (auto-split by counter) |
| `GET` | `/api/orders/active` | Live queue for the KDS |
| `PUT` | `/api/orders/:id/status` | Advance a ticket's status |
| `GET` | `/api/orders/:userId` | A student's order history |
| `POST` | `/api/payment/create-order` · `/api/payment/verify` | Razorpay checkout + signature verification |
| `GET` `PUT` | `/api/settings` | Read/toggle canteen open status |

## Project Structure

```
CampusBites/
├── client/                # Next.js app
│   └── app/
│       ├── page.tsx       # Student ordering UI
│       ├── admin/         # Menu & canteen management
│       ├── kitchen/       # Kitchen Display System
│       ├── login/ signup/ # Auth
│       └── landing/       # Marketing page
├── server/                # Express API
│   ├── models/            # User, MenuItem, Order, Settings
│   ├── routes/            # auth, menu, orders, payment, settings
│   └── server.js          # Express + Socket.IO entrypoint
└── docker-compose.yml
```

## Known Limitations

This is a demo-grade auth/payment implementation, not a production-hardened one:

- Passwords are stored and compared in **plain text** — swap in `bcrypt` before this touches real users.
- Backend routes have **no auth middleware** — any client that knows a `userId` can call the orders API for it, and `/admin` isn't gated at all.
- Payments run in **mock mode** unless real Razorpay keys are supplied; no money moves in local/dev use.

Contributions closing any of these are very welcome — see below.

## Contributing

Check out the [Contribution Guidelines](CONTRIBUTING.md) to get started. Found a bug or have an idea? [Open an issue](https://github.com/Pxrvn07/CampusBites/issues) — or better yet, fork it and send a PR.

## License

[MIT](LICENSE)

---

<div align="center">
<sub>If CampusBites saved you a queue, consider giving it a ⭐</sub>
</div>
