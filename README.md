# StockIt

StockIt is a full-stack inventory and asset management system for offices, schools, and organizations. It demonstrates enterprise-style CRUD, JWT authentication, role-based access control, MySQL database design, QR-based asset tracking, borrow/return workflows, reports, dashboard analytics, and audit logs.

## Features

- JWT authentication with bcrypt password hashing
- Public staff registration and secure login
- Role-based access for Admin, Inventory Manager, and Staff
- Asset catalog with category, location, quantity, status, condition, and QR code fields
- Asset add, edit, delete, details, search, and filtering
- Borrow request workflow with approval, rejection, return, and overdue detection
- Category and location management
- User management for admins
- Audit logs for authentication, CRUD, approvals, and returns
- Dashboard cards and charts for total assets, availability, overdue returns, category mix, condition mix, and monthly borrow activity
- Admin reports with print and CSV export
- Responsive red-and-white admin dashboard UI with loading, empty, success, error, status badge, and delete-confirmation states

## Tech Stack

Frontend:
- React.js with Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

Backend:
- Node.js
- Express.js
- MySQL with `mysql2`
- JWT with `jsonwebtoken`
- Password hashing with `bcryptjs`
- QR code generation with `qrcode`
- Express Validator

## Project Structure

```text
StockIt/
  client/                 React + Vite frontend
  server/                 Express API
    database/
      schema.sql          MySQL tables
      seed.sql            Sample users, assets, requests, and logs
    src/
      config/
      middleware/
      routes/
      utils/
```

## Screenshots

Add screenshots here after running the app:

- Login page
- Dashboard analytics
- Asset catalog
- Asset details with QR code
- Borrow requests
- Reports

## User Roles

Admin can:
- Manage users
- View all inventory records
- View audit logs
- Generate reports
- Manage inventory setup data

Inventory Manager can:
- Add, edit, and delete assets
- Approve or reject borrow requests
- Mark assets as returned
- Manage categories and locations

Staff can:
- View available assets
- Request to borrow assets
- Return borrowed assets
- View own borrow history

## API Overview

Base URL: `http://localhost:5000/api`

Core endpoints:

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `GET /users`
- `POST /users`
- `PUT /users/:id`
- `DELETE /users/:id`
- `GET /assets`
- `GET /assets/:id`
- `POST /assets`
- `PUT /assets/:id`
- `DELETE /assets/:id`
- `GET /categories`
- `POST /categories`
- `PUT /categories/:id`
- `DELETE /categories/:id`
- `GET /locations`
- `POST /locations`
- `PUT /locations/:id`
- `DELETE /locations/:id`
- `GET /borrow-requests`
- `GET /borrow-requests/mine`
- `POST /borrow-requests`
- `PATCH /borrow-requests/:id/approve`
- `PATCH /borrow-requests/:id/reject`
- `PATCH /borrow-requests/:id/return`
- `GET /audit-logs`
- `GET /dashboard/summary`
- `GET /reports`

## Environment Variables

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=stockit
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## MySQL Setup

1. Create and seed the database:

```bash
mysql -u root -p < server/database/schema.sql
mysql -u root -p < server/database/seed.sql
```

2. Seeded demo accounts:

```text
Admin: admin@stockit.local
Inventory Manager: manager@stockit.local
Staff: staff@stockit.local
Password for all seeded users: Password123!
```

## Installation

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies:

```bash
cd client
npm install
```

## Run Locally

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend:

```bash
cd client
npm run dev
```

Open:

```text
http://localhost:5173
```

## Validation Commands

Frontend lint:

```bash
cd client
npm run lint
```

Frontend production build:

```bash
cd client
npm run build
```

Backend import check:

```bash
cd server
node -e "import('./src/app.js').then(() => console.log('server imports ok'))"
```

## Deployment Guide

### Frontend on Vercel

1. Push the repository to GitHub.
2. Create a Vercel project and set the root directory to `client`.
3. Set build command: `npm run build`.
4. Set output directory: `dist`.
5. Add environment variable:

```env
VITE_API_URL=https://your-backend-domain.com/api
```

### Backend on Render

1. Create a new Web Service from the GitHub repository.
2. Set the root directory to `server`.
3. Set build command: `npm install`.
4. Set start command: `npm start`.
5. Add the environment variables from `server/.env.example`.
6. Use a managed MySQL provider, then run `schema.sql` and `seed.sql`.
7. Set `CLIENT_URL` to the Vercel frontend URL.

### Backend on Railway

1. Create a Railway project.
2. Add a MySQL database plugin.
3. Deploy the `server` folder as the backend service.
4. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` from Railway MySQL credentials.
5. Set `JWT_SECRET` and `CLIENT_URL`.
6. Run the schema and seed SQL through Railway's database console or a local MySQL client.

## Future Improvements

- Add barcode scanner camera support on mobile
- Add asset images and document attachments
- Add email notifications for approvals and overdue returns
- Add exportable PDF reports
- Add per-item stock deductions for multi-quantity assets
- Add soft deletes and archive views
- Add test coverage with Vitest, React Testing Library, and Supertest
