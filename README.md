# ViewDex

A media tracking web application for tracking your anime, manga, manhwa, and donghua progress. Never lose track of where you left off.

## Features

- **Track Progress** - Keep track of episodes and chapters with a simple +1 button
- **Watch & Read** - Support for anime, donghua, manga, manhwa, and more
- **Rate & Review** - Rate your favorites (1-10) and add personal notes
- **Mobile Ready** - PWA support, installable on your phone
- **Dark/Light Mode** - Theme toggle with system preference support
- **User Authentication** - Email/password and Google OAuth
- **Admin Dashboard** - View all users and stats (admin only)

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **Authentication**: Supabase Auth
- **State Management**: TanStack Query
- **PWA**: web app manifest + a minimal service worker (`public/sw.js`, offline page only)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/viewdex.git
   cd viewdex
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in your Supabase credentials.

4. Apply the database migrations (they also enable `pg_trgm` and lock down
   the Supabase Data API):
   ```bash
   npx prisma migrate deploy
   ```

5. To change the schema, edit `prisma/schema.prisma` and create a migration
   against a local or development database, then commit it:
   ```bash
   npx prisma migrate dev --name describe_the_change
   ```
   Production gets it with `npx prisma migrate deploy`.

   > ⚠️ Never run `prisma db push` against production. It skips migrations
   > and drops anything that is not in `prisma/schema.prisma`.
   >
   > `DIRECT_URL` must be reachable for Prisma CLI commands. Supabase's
   > direct host (`db.<ref>.supabase.co`) is IPv6-only; on IPv4 networks use
   > the **session pooler** URL (port 5432) instead.

6. Run the development server:
   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
```

### AI commands eval

AI commands (Premium) call the Claude API. Before changing the prompt, tools
or model in `src/lib/ai/command.ts`, run the eval against a **local** database
(it reseeds its own test user and makes billed API requests):

```bash
DATABASE_URL=postgresql://postgres:test@127.0.0.1:6543/viewdex ANTHROPIC_API_KEY=... npx tsx scripts/eval-ai-commands.ts
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables
4. Deploy

### Supabase Setup

1. Create a new Supabase project
2. Go to Authentication → Providers → Email to configure email settings
3. Copy connection strings and API keys to environment variables
4. Add your production URL to Authentication → URL Configuration

## License

MIT
