# NeoEvents Frontend

This is the React 18 + Vite 5 single-page application for the **NeoEvents** platform.

## Engineer Setup Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm`

### 1. Install Dependencies
Navigate to the `frontend/` directory and install packages:

```bash
cd frontend
npm install
```

### 2. Environment Variables
Ensure a `.env` file exists in the root of `frontend/`:

```env
VITE_API_URL=http://localhost:8000/api/
VITE_API_BASE_URL=http://localhost:8000/api/
```

### 3. Run the Development Server
Start the Vite development server (or run `./start_dev.sh`):

```bash
npm run dev
```

The application is served at `http://localhost:5173`.

---

## Directory Structure

```text
src/
├── api/
│   ├── axios.js           # Axios instance with Bearer token injection & 401 silent refresh interceptor
│   ├── index.js           # Re-exports default Axios instance
│   ├── auth.js            # Auth & role registration service calls
│   ├── event.js           # Organizer event CRUD & vendor invitation service calls
│   ├── ticket.js          # Ticket types, attendee registrations, check-in, and history calls
│   ├── vendor.js          # Vendor categories, portfolio gallery, assignments, and business profile calls
│   └── payment.js         # Paystack payment initialization and verification calls
├── context/
│   ├── AuthContext.jsx    # Global authentication state, login/logout, and role switching
│   └── ThemeContext.jsx   # Light/dark theme state management
├── hooks/
│   └── useAuth.js         # Convenience hook for AuthContext
├── components/
│   ├── Navbar.jsx         # Role-aware navigation bar with profile switcher
│   └── ProtectedRoute.jsx # Role-based route guard (OWNER, VENDOR, ATTENDEE, ADMIN)
├── pages/                 # Route views (Home, SignUp, Login, OwnerDashboard, OrganizerEventDetails,
│                          # VendorDashboard, EventConsole, MyTickets, NeoAdminDashboard, etc.)
└── utils/
    ├── dateUtils.js       # Date range formatting helpers
    └── eventAssetUpload.js# Presigned S3 / Cloudinary upload helper
```

## Available Scripts
- `npm run dev`: Starts the Vite dev server on `http://localhost:5173`.
- `npm run build`: Builds the production bundle into `dist/`.
- `npm run preview`: Locally previews the production build.
- `npm test`: Runs component unit tests via Vitest & React Testing Library.
