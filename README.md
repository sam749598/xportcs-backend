# xportcs Backend — Setup Guide

Creative Solution export agency API · Express + Prisma + Neon PostgreSQL

---

## Quick Start

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
# Now open .env and fill in your values (see sections below)
```

### 3. Set up Neon PostgreSQL

1. Go to **https://neon.tech** → Sign up (free)
2. Create a new project → name it `xportcs`
3. In your project dashboard → **Connection details**
4. Copy **Connection string** (pooled) → paste as `DATABASE_URL` in `.env`
5. Copy **Connection string** (direct) → paste as `DIRECT_URL` in `.env`

Both strings look like:
```
postgresql://USER:PASSWORD@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```
The pooled one ends with `?pgbouncer=true&sslmode=require` — use that for `DATABASE_URL`.

### 4. Run Prisma migration
```bash
npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema to Neon (creates all tables)
```

### 5. Seed the database
```bash
# Set ADMIN_SEED_PASSWORD in .env first!
npm run db:seed
```
This creates:
- Admin account at `admin@xportcs.com`
- One sample blog post
- Default site settings

### 6. Start dev server
```bash
npm run dev
```
API will be running at **http://localhost:4000**

---

## Setting Up Email (Nodemailer)

### Option A — Gmail (easiest for development)
1. Go to your Google Account → Security → **App passwords**
2. Generate a password for "Mail"
3. In `.env`:
```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx   # the 16-char app password
OWNER_EMAIL=your-personal@email.com
```

### Option B — Resend (recommended for production)
1. Sign up at **https://resend.com** (free tier: 3000 emails/month)
2. Get your API key
3. In `.env`:
```
EMAIL_HOST=smtp.resend.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=resend
EMAIL_PASS=re_your_key_here
EMAIL_FROM="Creative Solution <noreply@xportcs.com>"
OWNER_EMAIL=your-personal@email.com
```

---

## Setting Up Cloudinary (image uploads)

1. Sign up at **https://cloudinary.com** (free tier: 25 GB)
2. Go to Dashboard → copy Cloud Name, API Key, API Secret
3. In `.env`:
```
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## API Reference

### Auth
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/login` | ❌ | Login → get JWT token |
| GET | `/api/auth/me` | ✅ | Get current admin info |

### Blog
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/blog` | ❌ | List published posts (paginated) |
| GET | `/api/blog/:slug` | ❌ | Single published post |
| GET | `/api/blog/admin/all` | ✅ | All posts (admin) |
| POST | `/api/blog` | ✅ | Create post |
| PATCH | `/api/blog/:id` | ✅ | Update post |
| DELETE | `/api/blog/:id` | ✅ | Delete post |

### Products
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/products` | ❌ | All active products |
| GET | `/api/products/:slug` | ❌ | Single product |
| GET | `/api/products/admin/all` | ✅ | All products (admin) |
| POST | `/api/products` | ✅ | Create product |
| PATCH | `/api/products/:id` | ✅ | Update product |
| DELETE | `/api/products/:id` | ✅ | Delete product |
| PATCH | `/api/products/reorder` | ✅ | Bulk reorder |

### Gallery
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/gallery` | ❌ | All active gallery items |
| GET | `/api/gallery/images` | ❌ | Images only |
| GET | `/api/gallery/videos` | ❌ | Videos only |
| GET | `/api/gallery/admin/all` | ✅ | All items (admin) |
| POST | `/api/gallery/upload` | ✅ | Upload image (multipart) |
| POST | `/api/gallery/video` | ✅ | Add YouTube URL |
| PATCH | `/api/gallery/:id` | ✅ | Update item |
| DELETE | `/api/gallery/:id` | ✅ | Delete item + Cloudinary |

### Contact
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/contact` | ❌ | Submit contact form → email |
| GET | `/api/contact` | ✅ | All messages (admin) |
| PATCH | `/api/contact/:id/read` | ✅ | Mark as read |
| DELETE | `/api/contact/:id` | ✅ | Delete message |

### RFQ / Inquiry
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/rfq` | ❌ | Submit quote request → email |
| GET | `/api/rfq` | ✅ | All inquiries (admin) |
| GET | `/api/rfq/:id` | ✅ | Single inquiry |
| PATCH | `/api/rfq/:id/status` | ✅ | Update status |
| DELETE | `/api/rfq/:id` | ✅ | Delete inquiry |

---

## Admin Login (Dashboard)

Send a POST request to `/api/auth/login`:
```json
{
  "email": "admin@xportcs.com",
  "password": "your_seed_password"
}
```
Returns a JWT token. Send it in every admin request as:
```
Authorization: Bearer <token>
```

---

## Deployment (Railway)

1. Push backend folder to GitHub
2. Go to **https://railway.app** → New Project → Deploy from GitHub
3. Select your repo → set root directory to `backend/`
4. Add all `.env` variables in Railway dashboard → Variables
5. Railway auto-detects Node.js and runs `npm start`
6. Set `NODE_ENV=production`

Your API URL will be something like:  
`https://xportcs-backend-production.up.railway.app`

Use this as `NEXT_PUBLIC_API_URL` in your frontend.

---

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma       ← All database models
│   └── seed.ts             ← Initial data seeder
├── src/
│   ├── app.ts              ← Express entry point
│   ├── lib/
│   │   ├── prisma.ts       ← DB client singleton
│   │   ├── email.ts        ← Nodemailer + templates
│   │   └── cloudinary.ts   ← Image upload helper
│   ├── middleware/
│   │   ├── auth.ts         ← JWT guard
│   │   └── errorHandler.ts ← Global error handler
│   ├── modules/
│   │   ├── auth/           ← Login, /me
│   │   ├── blog/           ← Blog CRUD
│   │   ├── product/        ← Product CRUD
│   │   ├── gallery/        ← Image upload + YouTube
│   │   ├── contact/        ← Contact form + email
│   │   └── rfq/            ← Quote request + email
│   └── types/
│       └── index.ts        ← Shared types + helpers
├── .env.example            ← Copy to .env
├── package.json
└── tsconfig.json
```

---

Built with ❤️ for Creative Solution · xportcs.com · Bangladesh
