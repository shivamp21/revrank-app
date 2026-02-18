# RevRank

**Rev your engines and rank your spots!**

RevRank is a social car-spotting mobile app where users can photograph cars, get AI-powered analysis with stats, build their personal garage, and compete on global leaderboards. Built with React, TypeScript, Supabase, and Google's Gemini AI.

## Features

- **AI Car Recognition** - Take or upload photos and get instant car identification with specs
- **RevRank Scoring** - Each car gets a rarity score (0-100) based on coolness and desirability  
- **Personal Garage** - Track all the cars you've spotted
- **Social Feed** - See what other enthusiasts are spotting
- **Likes & Comments** - Engage with the community
- **Leaderboards** - Compete globally with other car spotters
- **Achievements** - Unlock badges as you progress
- **Authentication** - Secure signup/login with email or Google OAuth
- **Cloud Storage** - All your data synced across devices

## Getting Started

### Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works great)
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/revrank.git
cd revrank
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the database to initialize (~2 minutes)
4. Open the SQL Editor from the dashboard
5. Copy the contents of `supabase-schema-safe.sql` and run it
6. Go to **Storage** -> Create a new bucket called `car-images` and make it **public**
7. Go to **Authentication** -> Settings -> Enable **Email** provider
8. (Optional) Enable **Google** OAuth provider for social login

### 4. Configure Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in your Supabase credentials (found in Project Settings -> API):
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

3. Add your Gemini API key (get from [AI Studio](https://aistudio.google.com/app/apikey)):
   ```
   VITE_GEMINI_API_KEY=your-gemini-api-key-here
   ```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser!

## Project Structure

```
revrank/
├── components/          # Reusable UI components
│   ├── AdBanner.tsx
│   ├── EmptyState.tsx
│   ├── ErrorState.tsx
│   └── LoadingSpinner.tsx
├── services/            # Backend service layer
│   ├── authService.ts       # Authentication
│   ├── geminiService.ts     # AI car identification
│   ├── leaderboardService.ts
│   ├── profileService.ts
│   ├── socialService.ts     # Likes, comments, follows
│   ├── spotService.ts       # Car spots CRUD
│   ├── storageService.ts    # Image uploads
│   └── supabase.ts          # Supabase client
├── views/               # Main app screens
│   ├── CameraView.tsx
│   ├── FeedView.tsx
│   ├── GarageView.tsx
│   ├── LeaderboardView.tsx
│   └── LoginView.tsx
├── App.tsx              # Main app component
├── types.ts             # TypeScript definitions
├── supabase-schema-safe.sql  # Database schema
└── vite.config.ts       # Build configuration
```

## Database Schema

The app uses PostgreSQL via Supabase with the following tables:

- **profiles** - User profiles with stats
- **car_spots** - All car spotting records
- **likes** - Like relationships
- **comments** - User comments
- **follows** - User follow relationships
- **achievements** - Achievement definitions
- **user_achievements** - Unlocked achievements

See `supabase-schema-safe.sql` for full schema with RLS policies and triggers.

## Security

- **Row Level Security (RLS)** enabled on all tables
- Users can only modify their own data
- Public read access for social features
- Authenticated uploads to secure storage buckets

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **AI**: Google Gemini 2.0 Flash
- **Styling**: TailwindCSS
- **Icons**: Lucide React
- **Notifications**: React Toastify

## Deployment

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

### Deploy to Netlify

1. Build the project: `npm run build`
2. Upload the `dist` folder to Netlify
3. Configure environment variables in Netlify

See `DEPLOYMENT.md` for detailed deployment instructions.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Acknowledgments

- Google Gemini AI for car recognition
- Supabase for backend infrastructure
- The car enthusiast community

---

**Happy spotting!**
