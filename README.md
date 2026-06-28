# Kaam Wala — Backend API

Node.js + Express + MongoDB backend powering the two apps:
- **Kaam Wala** (customer) — order household services
- **Kaam Wala Partner** (worker) — accept and complete jobs

## Features
- 📱 **Firebase phone auth** — apps sign in with mobile OTP, backend verifies the Firebase ID token and issues its own JWT session.
- 🔐 **Encrypted PII** — worker Aadhaar numbers are stored AES‑256‑GCM encrypted at rest; uniqueness is enforced via an HMAC fingerprint so the plaintext is never compared.
- ☁️ **Cloudinary** — profile and Aadhaar photos are streamed to Cloudinary.
- 🧭 **Geo-aware orders** — addresses & worker locations use GeoJSON points (2dsphere indexes) for routing on Google Maps.
- ✅ **OTP-gated completion** — a 4-digit OTP is issued to the customer on accept; the worker submits it to complete the job and release payment.

## Setup
```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
# generate an encryption key:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm run seed              # load starter services
npm run dev               # start on http://localhost:5000
```

You need: a MongoDB instance (local or Atlas), a Firebase project with Phone auth enabled (+ a service-account key), and a Cloudinary account.

## API overview
Base URL: `http://localhost:5000/api`

### Auth
| Method | Path | Who | Body |
|---|---|---|---|
| POST | `/auth/customer/register` | customer | `firebaseToken, name, address?` |
| POST | `/auth/customer/login` | customer | `firebaseToken` |
| POST | `/auth/worker/register` | worker | multipart: `firebaseToken, name, aadhaarNumber, categories[], profilePhoto, aadhaarPhoto` |
| POST | `/auth/worker/login` | worker | `firebaseToken` |
| GET | `/auth/me` | both | — (Bearer JWT) |

### Services
- `GET /services/categories` — list categories
- `GET /services?category=&search=` — list/search services
- `GET /services/:id`

### Orders
**Customer:** `POST /orders`, `GET /orders/my`, `GET /orders/:id`, `GET /orders/:id/otp`, `PATCH /orders/:id/cancel`
**Worker:** `GET /orders/available`, `GET /orders/worker/my`, `PATCH /orders/:id/accept`, `PATCH /orders/:id/status`, `PATCH /orders/:id/complete`

### Worker profile
- `GET /workers/me`, `PATCH /workers/location`, `PATCH /workers/availability`, `PATCH /workers/categories`

### Customer profile
- `GET /users/me`, `PATCH /users/me`, `POST /users/addresses`, `DELETE /users/addresses/:addressId`

All protected routes expect `Authorization: Bearer <JWT>`.

## Order lifecycle
`pending` → (worker accepts → OTP issued) `accepted` → `on_the_way` → `arrived` → (customer OTP verified) `completed`. Or `cancelled`.
