# Quick Start Guide

Get the anime recommendation website running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Python 3.8+ installed
- Terminal/Command Prompt

## Installation & Setup

### 1. Install All Dependencies

Run this single command from the root directory:

```bash
npm install && cd database && npm install && cd ../backend && npm install && cd ../frontend && npm install && cd ../recommender && pip install -r requirements.txt && cd ..
```

### 2. Initialize Database

```bash
cd database && npm run init && cd ..
```

You should see:
```
✓ Database schema created successfully
✓ Inserted 10 anime entries
✓ Inserted 3 sample users
✓ Inserted 12 sample ratings
✓ Database initialization completed successfully!
```

### 3. Start All Services

From the root directory:

```bash
npm run dev
```

This starts:
- ✅ Backend API on http://localhost:5000
- ✅ Frontend on http://localhost:3000
- ✅ Recommendation Engine on http://localhost:5001

## Access the Application

1. Open your browser to **http://localhost:3000**

2. Try the demo account:
   - Username: `demo_user`
   - Password: `password123`

3. Browse anime, rate them, and get personalized recommendations!

## What to Try

1. **Browse Anime**: View the homepage with top-rated anime
2. **Login**: Use demo credentials to sign in
3. **Rate Anime**: Click on any anime and rate it (1-10 stars)
4. **Get Recommendations**: Visit your profile to see personalized recommendations
5. **View Profile**: See all your ratings and statistics

## Test the Recommendation System

1. Login as `demo_user`
2. Go to Profile → Recommendations tab
3. You'll see anime recommended based on similar users' preferences
4. Rate more anime to improve recommendations!

## Stopping the Application

Press `Ctrl + C` in the terminal where you ran `npm run dev`

## Troubleshooting

**Port already in use?**
- Kill the process using that port or change ports in configuration files

**Database errors?**
- Delete `database/anime.db` and run `npm run init` again

**Python errors?**
- Make sure you installed Python dependencies: `cd recommender && pip install -r requirements.txt`

**Can't login?**
- Use exact credentials: `demo_user` / `password123` (case-sensitive)

## Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Explore the API endpoints
- Add your own anime data
- Customize the frontend design

Enjoy your anime recommendation website! 🎉
