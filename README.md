# MongoDbProject

Full-stack MongoDB mini-project with a dark-tech MUI frontend and an Express/Mongoose backend.

## Structure
- `backend/` Express API + MongoDB
- `frontend/` Next.js + MUI client

## Backend
1. Copy `.env.example` to `.env` and adjust values.
2. Install dependencies and seed:
   - `npm install`
   - `npm run seed`
3. Start server:
   - `npm run dev`

## Frontend
1. Copy `.env.local.example` to `.env.local` and adjust values if needed.
2. Install dependencies:
   - `npm install`
3. Start Next.js:
   - `npm run dev`

## Optional: Cloudinary Uploads
To enable image uploads from the Admin dashboard, set:
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`

## Admin seed credentials
- `admin@demo.com` / `admin123`

## User seed credentials
- `user@demo.com` / `user123`
