# Anime Recommendation Website

A full-stack web application featuring a **user-based collaborative filtering recommendation system** for anime. Built with Next.js, Express.js, Python, and SQLite.

## Features

- **Dynamic Anime Pages**: Single template that dynamically renders content based on anime slug
- **User Authentication**: Secure login/register system with JWT tokens
- **Rating System**: Users can rate anime on a scale of 1-10
- **Collaborative Filtering**: Personalized recommendations based on user similarity
- **Responsive Design**: Mobile-friendly UI built with Tailwind CSS
- **Real-time Recommendations**: Updates dynamically as users rate anime

## Tech Stack

### Frontend
- **Next.js 14** - React framework with server-side rendering
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API requests

### Backend
- **Express.js** - Node.js web framework
- **SQLite** - Lightweight database
- **JWT** - Secure authentication
- **bcrypt** - Password hashing

### Recommendation Engine
- **Python 3** - Programming language
- **Flask** - Python web framework
- **Pandas** - Data manipulation
- **NumPy** - Numerical computing
- **scikit-learn** - Machine learning (cosine similarity)

## Project Structure

```
.
├── frontend/               # Next.js frontend application
│   ├── components/         # React components
│   ├── context/            # React context (Auth)
│   ├── lib/                # API client utilities
│   ├── pages/              # Next.js pages
│   │   ├── anime/          # Dynamic anime routes
│   │   ├── index.js        # Homepage
│   │   ├── login.js        # Login page
│   │   ├── register.js     # Registration page
│   │   └── profile.js      # User profile
│   └── styles/             # Global styles
│
├── backend/                # Express API server
│   ├── config/             # Configuration (database)
│   ├── middleware/         # Custom middleware (auth)
│   ├── routes/             # API routes
│   │   ├── auth.js         # Authentication endpoints
│   │   ├── anime.js        # Anime endpoints
│   │   ├── ratings.js      # Rating endpoints
│   │   └── recommendations.js # Recommendation endpoints
│   └── server.js           # Main server file
│
├── recommender/            # Python recommendation engine
│   ├── database.py         # Database connection
│   ├── collaborative_filtering.py # CF algorithm
│   └── api.py              # Flask API server
│
├── database/               # Database setup
│   ├── schema.sql          # Database schema
│   ├── seed-data.json      # Sample data
│   └── init.js             # Initialization script
│
└── package.json            # Root package file
```

## Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher)
- **npm** or **yarn**
- **pip** (Python package manager)

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd Web-Application-with-User-based-collaborative-filtering-recommender
```

### Step 2: Install Root Dependencies

```bash
npm install
```

### Step 3: Set Up the Database

```bash
cd database
npm install
npm run init
cd ..
```

This will:
- Install required Node.js packages (sqlite3, bcrypt)
- Create the SQLite database
- Set up tables (users, anime, ratings)
- Populate with 10 sample anime
- Create 3 demo users with sample ratings

**Demo User Credentials:**
- Username: `demo_user` | Password: `password123`
- Username: `anime_fan` | Password: `password123`
- Username: `otaku_master` | Password: `password123`

### Step 4: Set Up the Backend

```bash
cd backend
npm install
cd ..
```

### Step 5: Set Up the Frontend

```bash
cd frontend
npm install
cd ..
```

### Step 6: Set Up the Recommendation Engine

```bash
cd recommender
pip install -r requirements.txt
cd ..
```

**Note**: Consider using a virtual environment:
```bash
cd recommender
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

## Running the Application

### Option 1: Run All Services Concurrently (Recommended)

From the root directory:

```bash
npm run dev
```

This starts all three services simultaneously:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Recommendation API: http://localhost:5001

### Option 2: Run Services Individually

**Terminal 1 - Backend API:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

**Terminal 3 - Recommendation Engine:**
```bash
cd recommender
python api.py
```

## API Documentation

### Backend API (Port 5000)

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (requires auth)

#### Anime
- `GET /api/anime` - Get all anime (with pagination)
- `GET /api/anime/top` - Get top-rated anime
- `GET /api/anime/search?q=query` - Search anime
- `GET /api/anime/:slug` - Get anime details
- `GET /api/anime/:slug/similar` - Get similar anime

#### Ratings
- `POST /api/ratings` - Submit/update rating (requires auth)
- `GET /api/ratings/user` - Get user's ratings (requires auth)
- `GET /api/ratings/anime/:animeId` - Get ratings for an anime
- `DELETE /api/ratings/:animeId` - Delete rating (requires auth)

#### Recommendations
- `GET /api/recommendations` - Get personalized recommendations (requires auth)
- `GET /api/recommendations/for-anime/:animeId` - Get recommendations based on anime
- `POST /api/recommendations/refresh` - Refresh recommendation model (requires auth)

### Recommendation API (Port 5001)

- `GET /recommend/:userId` - Get recommendations for a user
- `GET /recommend/anime/:animeId` - Get recommendations based on anime
- `POST /refresh` - Retrain recommendation model
- `GET /stats` - Get system statistics

## How the Collaborative Filtering Works

### User-Based Collaborative Filtering Algorithm

1. **User-Item Matrix**: Create a matrix with users as rows and anime as columns, filled with ratings

2. **Similarity Calculation**: Compute cosine similarity between users based on their rating patterns
   ```
   similarity(A, B) = cos(θ) = (A · B) / (||A|| × ||B||)
   ```

3. **Find Similar Users**: For a target user, identify the K most similar users (K=10)

4. **Generate Predictions**:
   - For each anime the user hasn't rated
   - Take weighted average of ratings from similar users
   - Weight = user similarity score

5. **Rank & Return**: Sort anime by predicted rating and return top N recommendations

### Example

If User A and User B both highly rated "Attack on Titan" and "Death Note", they are considered similar. If User B also loved "Steins;Gate" (which User A hasn't seen), the system will recommend "Steins;Gate" to User A.

## Configuration

### Backend Environment Variables

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your-secret-key
DB_PATH=../database/anime.db
RECOMMENDER_API_URL=http://localhost:5001
CORS_ORIGINS=http://localhost:3000
```

### Frontend Environment Variables

Edit `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Database Schema

### Users Table
```sql
user_id (PK) | username | email | password_hash | created_at
```

### Anime Table
```sql
anime_id (PK) | title | slug | image_url | genres | description |
release_date | average_rating | total_ratings | created_at
```

### Ratings Table
```sql
rating_id (PK) | user_id (FK) | anime_id (FK) | rating |
created_at | updated_at
```

## Adding More Anime

To add more anime to the database:

1. Edit `database/seed-data.json`
2. Add new anime objects to the `anime` array
3. Re-run the initialization script:
   ```bash
   cd database
   npm run init
   cd ..
   ```

**Note**: This will reset the database and remove all existing data.

## Troubleshooting

### Port Already in Use

If ports 3000, 5000, or 5001 are already in use:

1. **Frontend**: Edit `frontend/package.json`, change the dev script to use a different port:
   ```json
   "dev": "next dev -p 3001"
   ```

2. **Backend**: Edit `backend/.env`, change `PORT=5000` to another port

3. **Recommender**: Edit `recommender/api.py`, change `port=5001` in the last line

### Database Locked

If you get a "database is locked" error, ensure only one instance of the backend is running.

### Python Module Not Found

Ensure you're in the virtual environment (if using one):
```bash
cd recommender
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### CORS Errors

Ensure the backend `.env` file has the correct frontend URL in `CORS_ORIGINS`.

## Production Deployment

### Backend
1. Set `NODE_ENV=production`
2. Use a proper database (PostgreSQL recommended)
3. Set a strong `JWT_SECRET`
4. Use a process manager (PM2)

### Frontend
1. Run `npm run build`
2. Run `npm run start`
3. Or deploy to Vercel/Netlify

### Recommendation Engine
1. Use a production WSGI server (Gunicorn):
   ```bash
   pip install gunicorn
   gunicorn -w 4 -b 0.0.0.0:5001 api:app
   ```

## Future Enhancements

- [ ] Add item-based collaborative filtering
- [ ] Implement matrix factorization (SVD)
- [ ] Add anime watchlist feature
- [ ] Include anime reviews and comments
- [ ] Add anime streaming links
- [ ] Implement social features (follow users)
- [ ] Add anime images upload
- [ ] Switch to PostgreSQL for production
- [ ] Add Redis caching
- [ ] Implement GraphQL API

## License

MIT License

## Credits

Built with ❤️ using Next.js, Express, Python, and collaborative filtering algorithms.
