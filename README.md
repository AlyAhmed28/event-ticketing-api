# 🎟️ Event Ticketing API

A production-ready backend API for an event ticketing platform, built with Node.js, Express, and MongoDB. Organizers can create and manage events with image banners; users can browse, search, and book tickets — with a booking system engineered to be safe under concurrent load.

> **Live API:** https://event-ticketing-api.onrender.com
> **API Docs (Swagger):** https://event-ticketing-api.onrender.com/api/docs
>
> _Note: hosted on a free tier — the first request after inactivity may take ~30–50s to wake up._

---

## ✨ Features

- **JWT Authentication & Authorization** — secure registration/login with bcrypt-hashed passwords and role-based access control (user vs. organizer).
- **Event Management (CRUD)** — organizers create, update, and delete their own events, with ownership enforcement.
- **Cloudinary Image Uploads** — banner images uploaded via `multer`, stored on Cloudinary with automatic optimization; old images are cleaned up on update/delete.
- **Advanced Querying** — pagination, multi-field filtering, sorting, keyword search, and field selection on the events endpoint.
- **Race-Condition-Safe Bookings** — ticket booking uses MongoDB atomic operations and transactions to prevent overselling under concurrent requests.
- **Security Hardening** — input validation (Joi), security headers (Helmet), rate limiting, NoSQL-injection defense, and request size limits.
- **API Documentation** — interactive Swagger/OpenAPI documentation.

---

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express |
| Database | MongoDB (Mongoose ODM) |
| Auth | JSON Web Tokens, bcryptjs |
| File Storage | Cloudinary + Multer |
| Validation | Joi |
| Security | Helmet, express-rate-limit |
| Docs | Swagger (swagger-ui-express, swagger-jsdoc) |
| Hosting | Render + MongoDB Atlas |

---

## 🏗️ Architecture

The project follows a layered structure that separates concerns:

```
src/
├── config/         # DB connection, Cloudinary, Swagger setup
├── models/         # Mongoose schemas (User, Event, Booking)
├── controllers/    # Request handlers / business logic
├── routes/         # Express routers
├── middlewares/    # Auth, validation, error handling, uploads
├── validators/     # Joi schemas
├── utils/          # Reusable helpers (AppError, asyncHandler, APIFeatures)
└── server.js       # App entry point
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- A MongoDB Atlas account (or local MongoDB)
- A Cloudinary account (free tier)

### Installation

```bash
# Clone the repository
git clone https://github.com/AlyAhmed28/event-ticketing-api.git
cd event-ticketing-api

# Install dependencies
npm install

# Create a .env file (see below)
# Then start the dev server
npm run dev
```

### Environment Variables

Create a `.env` file in the root with the following:

```
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=
```

---

## 📚 API Endpoints

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Log in, returns JWT |
| GET | `/api/auth/me` | Private | Get current user |

### Events
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/events` | Public | List events (filter/sort/search/paginate) |
| GET | `/api/events/:id` | Public | Get a single event |
| POST | `/api/events` | Organizer | Create an event (with banner) |
| PATCH | `/api/events/:id` | Organizer (owner) | Update an event |
| DELETE | `/api/events/:id` | Organizer (owner) | Delete an event |
| GET | `/api/events/:id/attendees` | Organizer (owner) | List event attendees |

### Bookings
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/bookings` | Private | Book tickets for an event |
| GET | `/api/bookings/my` | Private | Get current user's bookings |
| PATCH | `/api/bookings/:id/cancel` | Private (owner) | Cancel a booking |

### Example Query

```
GET /api/events?category=music&minPrice=100&maxPrice=500&sort=-date&page=1&limit=10
```

---

## 🔒 Notable Engineering Details

### Race-Condition-Safe Booking

A naive booking flow (read tickets → check → decrement → save) is vulnerable to a race condition: two concurrent requests can both pass the availability check and oversell the last ticket. This API instead uses a single **atomic** operation:

```js
Event.findOneAndUpdate(
  { _id: eventId, availableTickets: { $gte: quantity } },
  { $inc: { availableTickets: -quantity } },
  { new: true, session }
);
```

The check and decrement happen atomically at the database level. The booking creation and ticket decrement are wrapped in a **MongoDB transaction**, so they either both succeed or both roll back.

### Security Notes

- Passwords are hashed with bcrypt (cost factor 12) and never returned in responses (`select: false`).
- Input is validated with Joi before reaching controllers; unknown fields are stripped.
- NoSQL operator injection is defended at multiple layers (Joi type checks + Mongoose schema casting).
- Login endpoint has a stricter rate limit to mitigate brute-force attacks.
- In production, organizer-role assignment should be admin-controlled; the public register endpoint accepts a role for demo/testing purposes.

---

## 🧪 Testing

All endpoints were manually tested with Postman, including negative paths (validation failures, unauthorized access, ownership violations) and a concurrency test that fires two simultaneous booking requests at the last available ticket to verify only one succeeds.

---

## 👤 Author

**Aly Ahmed**
- GitHub: [@AlyAhmed28](https://github.com/AlyAhmed28)
- Email: alyahmed8014@gmail.com
