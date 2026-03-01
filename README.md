# Vinyl & CD Tracker

A modern web application to track vinyl records and CDs from Discogs and Rakuten, with automated price monitoring and comprehensive collection management.

## Features

- Track vinyl and CD items from Discogs and Rakuten
- **Live marketplace prices** with shipping costs directly in the app
- Automated daily price monitoring and history tracking
- Price history visualization with charts
- Advanced search and filtering with country/currency/condition
- Status tracking (wishlist, watching, purchased)
- Edit items with automatic URL transformation
- Image gallery for each item
- Responsive design with TailwindCSS

## Tech Stack

- **Runtime**: Bun (via mise)
- **Backend**: Hono + TypeScript + SQLite (bun:sqlite)
- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS
- **State Management**: TanStack Query (React Query)
- **Charts**: Recharts

## Prerequisites

- [mise](https://mise.jdx.dev/)
- API credentials from Discogs and Rakuten (see setup instructions below)

## API Setup Instructions

### Discogs API Setup

1. Create a Discogs account at https://www.discogs.com/users/create
2. Go to Settings → Developers: https://www.discogs.com/settings/developers
3. Click "Generate new token" under "Personal Access Tokens"
4. Copy the generated token
5. Add it to your `.env` file as `DISCOGS_TOKEN`

**Note**: Personal access tokens are sufficient for read-only operations (searching releases, viewing marketplace listings). OAuth is only needed if you want to modify user collections or wantlists.

### Rakuten API Setup

1. Register for a Rakuten developer account:
   - Go to https://webservice.rakuten.co.jp/
   - Click "新規アプリ登録" (Register New App)
   - Fill in the application details
   - Accept the terms of service

2. Create a new application:
   - Application Name: "Vinyl CD Tracker" (or your preferred name)
   - Application URL: http://localhost:3000 (for development)

3. After registration, you'll receive:
   - **Application ID** (アプリID/applicationId)
   - Optionally, an **Affiliate ID** if you're enrolled in their affiliate program

4. Add these to your `.env` file:
   - `RAKUTEN_APP_ID` - Your Application ID
   - `RAKUTEN_AFFILIATE_ID` - Your Affiliate ID (optional)

**Note**: Rakuten's Ichiba Item Search API is used for searching products. Rate limits apply based on your plan (typically 100 requests/minute for free tier).

## Installation

1. Clone the repository and navigate to the project directory:

```bash
cd tracker
```

2. Install Bun via mise (if not already done):

```bash
mise install
```

3. Copy the environment example file and configure it:

```bash
cp .env.example .env
cp .env backend/.env
```

4. Edit `.env` (and `backend/.env`) and add your API credentials:

```env
PORT=3000
DATABASE_PATH=./tracker.db

DISCOGS_TOKEN=your_discogs_personal_access_token
DISCOGS_USER_AGENT=VinylCDTracker/1.0

RAKUTEN_APP_ID=your_rakuten_application_id
RAKUTEN_AFFILIATE_ID=your_rakuten_affiliate_id

PRICE_CHECK_INTERVAL=86400000
PRICE_CHECK_ENABLED=true

TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

5. Install all dependencies:

```bash
bun run setup
```

6. Run database migrations:

```bash
bun run migrate
```

## Development

Start both backend and frontend development servers:

```bash
bun run dev
```

This will start:
- Backend API server on http://localhost:3000
- Frontend dev server on http://localhost:5173

The frontend dev server proxies API requests to the backend automatically.

### Individual Services

Start only the backend:

```bash
bun run dev:backend
```

Start only the frontend:

```bash
bun run dev:frontend
```

## Production Build

Build both frontend and backend:

```bash
bun run build
```

Start the production server:

```bash
bun run start
```

The backend will serve the built frontend as static files.

## Project Structure

```
tracker/
├── backend/
│   ├── src/
│   │   ├── db/              # Database layer
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Business logic
│   │   ├── types/           # TypeScript types
│   │   └── utils/           # Utilities
│   └── migrations/          # SQL migrations
├── frontend/
│   └── src/
│       ├── api/             # API client
│       ├── components/      # React components
│       ├── hooks/           # Custom hooks
│       └── types/           # TypeScript types
└── .mise.toml               # Bun version config
```

## API Endpoints

### Items
- `GET /api/items` - List all items with filters
- `GET /api/items/:id` - Get single item
- `POST /api/items` - Create new item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Price History
- `GET /api/price-history/:itemId` - Get price history for an item

### Search
- `GET /api/search/discogs?q=<query>` - Search Discogs releases
- `GET /api/search/rakuten?q=<query>` - Search Rakuten products

### Monitoring
- `POST /api/monitor/run` - Manually trigger price check
- `GET /api/monitor/status` - Get monitoring status

## Features Overview

### Item Management
- Add items manually or via Discogs/Rakuten search
- Edit item details
- Delete items
- Status tracking: wishlist → watching → purchased

### Price Monitoring
- Automated daily price checks
- Price history tracking
- Visual price charts
- Min/max/average price calculations

### Search & Filter
- Real-time text search (title, artist)
- Filter by format (vinyl/CD)
- Filter by status
- Filter by source
- Price range filtering
- Multiple sorting options

### Future Enhancements

Telegram notifications are prepared but not yet implemented. To enable them:

1. Create a Telegram bot via [@BotFather](https://t.me/botfather)
2. Get your chat ID
3. Add credentials to `.env`:
   ```env
   TELEGRAM_BOT_TOKEN=your_bot_token
   TELEGRAM_CHAT_ID=your_chat_id
   ```
4. Implement notification logic in `backend/src/services/price-monitor.ts`

## Database

The application uses SQLite for data storage. The database file is created at the path specified in `DATABASE_PATH` (default: `./tracker.db`).

### Schema

**items**: Stores vinyl/CD information
**price_history**: Tracks price changes over time
**migrations**: Migration tracking

### Backup

To backup your database:

```bash
cp tracker.db tracker.db.backup
```

## Troubleshooting

### API Rate Limits

Both Discogs and Rakuten have rate limits:
- **Discogs**: 60 requests/minute (authenticated)
- **Rakuten**: Varies by plan (typically 100 requests/minute)

The application includes built-in rate limiting to prevent hitting these limits.

### Database Issues

If you encounter database errors, try:

```bash
rm tracker.db
bun run migrate
```

### Port Conflicts

If port 3000 or 5173 is already in use, change them in:
- Backend: `.env` → `PORT=<new_port>`
- Frontend: `frontend/vite.config.ts` → `server.port`

## License

MIT

## Contributing

This is a personal project. Feel free to fork and customize for your own use.
