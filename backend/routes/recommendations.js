/**
 * Recommendations Routes
 * Handles fetching personalized recommendations from Python API
 */

const express = require('express');
const router = express.Router();
const axios = require('axios');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('../config/database');

// Python recommendation API URL
const RECOMMENDER_API_URL = process.env.RECOMMENDER_API_URL || 'http://localhost:5001';

/**
 * GET /api/recommendations
 * Get personalized recommendations for authenticated user
 */
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const { limit = 10 } = req.query;

        // Call Python recommendation API
        const response = await axios.get(`${RECOMMENDER_API_URL}/recommend/${userId}`, {
            params: { limit },
            timeout: 10000 // 10 second timeout
        });

        if (response.data.success) {
            res.json({
                success: true,
                data: response.data.recommendations,
                method: response.data.method
            });
        } else {
            // Fallback to popular anime if recommendation fails
            const popularAnime = await getPopularAnime(parseInt(limit));
            res.json({
                success: true,
                data: popularAnime,
                method: 'popular_fallback',
                message: 'Showing popular anime (recommendation unavailable)'
            });
        }

    } catch (error) {
        console.error('Recommendation error:', error.message);

        // Fallback to popular anime on error
        try {
            const { limit = 10 } = req.query;
            const popularAnime = await getPopularAnime(parseInt(limit));
            res.json({
                success: true,
                data: popularAnime,
                method: 'popular_fallback',
                message: 'Showing popular anime (recommendation service unavailable)'
            });
        } catch (fallbackError) {
            console.error('Fallback error:', fallbackError);
            res.status(500).json({
                success: false,
                message: 'Unable to fetch recommendations'
            });
        }
    }
});

/**
 * GET /api/recommendations/for-anime/:animeId
 * Get recommendations based on a specific anime (collaborative filtering)
 */
router.get('/for-anime/:animeId', async (req, res) => {
    try {
        const { animeId } = req.params;
        const { limit = 10 } = req.query;

        // Call Python recommendation API for anime-based recommendations
        const response = await axios.get(`${RECOMMENDER_API_URL}/recommend/anime/${animeId}`, {
            params: { limit },
            timeout: 10000
        });

        if (response.data.success) {
            res.json({
                success: true,
                data: response.data.recommendations
            });
        } else {
            // Fallback to genre-based similar anime
            const similar = await getSimilarByGenre(parseInt(animeId), parseInt(limit));
            res.json({
                success: true,
                data: similar,
                method: 'genre_similarity'
            });
        }

    } catch (error) {
        console.error('Anime recommendation error:', error.message);

        // Fallback to genre-based similar anime
        try {
            const { animeId } = req.params;
            const { limit = 10 } = req.query;
            const similar = await getSimilarByGenre(parseInt(animeId), parseInt(limit));
            res.json({
                success: true,
                data: similar,
                method: 'genre_similarity'
            });
        } catch (fallbackError) {
            console.error('Fallback error:', fallbackError);
            res.status(500).json({
                success: false,
                message: 'Unable to fetch recommendations'
            });
        }
    }
});

/**
 * POST /api/recommendations/refresh
 * Trigger recommendation model refresh (requires authentication)
 */
router.post('/refresh', authenticateToken, async (req, res) => {
    try {
        // Call Python API to refresh recommendation model
        const response = await axios.post(`${RECOMMENDER_API_URL}/refresh`, {}, {
            timeout: 30000 // 30 second timeout for model training
        });

        res.json({
            success: true,
            message: 'Recommendation model refreshed successfully',
            data: response.data
        });

    } catch (error) {
        console.error('Refresh error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Error refreshing recommendation model'
        });
    }
});

/**
 * Helper: Get popular anime as fallback
 */
async function getPopularAnime(limit) {
    const anime = await query(
        `SELECT * FROM anime
         WHERE total_ratings > 0
         ORDER BY average_rating DESC, total_ratings DESC
         LIMIT ?`,
        [limit]
    );

    return anime.map(a => ({
        ...a,
        genres: a.genres.split(',')
    }));
}

/**
 * Helper: Get similar anime by genre
 */
async function getSimilarByGenre(animeId, limit) {
    // Get the source anime
    const anime = await query('SELECT * FROM anime WHERE anime_id = ?', [animeId]);

    if (anime.length === 0) {
        return [];
    }

    const genres = anime[0].genres.split(',');
    const genreConditions = genres.map(() => 'genres LIKE ?').join(' OR ');
    const genreParams = genres.map(g => `%${g.trim()}%`);

    const similar = await query(
        `SELECT * FROM anime
         WHERE anime_id != ? AND (${genreConditions})
         ORDER BY average_rating DESC
         LIMIT ?`,
        [animeId, ...genreParams, limit]
    );

    return similar.map(a => ({
        ...a,
        genres: a.genres.split(',')
    }));
}

module.exports = router;
