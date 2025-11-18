/**
 * Anime Routes
 * Handles anime listing, details, and search
 */

const express = require('express');
const router = express.Router();
const { query, get } = require('../config/database');
const { optionalAuth } = require('../middleware/auth');

/**
 * GET /api/anime
 * Get list of all anime with optional filters
 * Query params: genre, limit, offset, sort
 */
router.get('/', optionalAuth, async (req, res) => {
    try {
        const { genre, limit = 20, offset = 0, sort = 'average_rating' } = req.query;

        let sql = 'SELECT * FROM anime';
        const params = [];

        // Filter by genre if specified
        if (genre) {
            sql += ' WHERE genres LIKE ?';
            params.push(`%${genre}%`);
        }

        // Sort results
        const validSortFields = ['average_rating', 'release_date', 'title', 'total_ratings'];
        const sortField = validSortFields.includes(sort) ? sort : 'average_rating';
        sql += ` ORDER BY ${sortField} DESC`;

        // Add pagination
        sql += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const animeList = await query(sql, params);

        // Transform genres from CSV to array
        const transformedAnime = animeList.map(anime => ({
            ...anime,
            genres: anime.genres.split(',')
        }));

        res.json({
            success: true,
            data: transformedAnime,
            pagination: {
                limit: parseInt(limit),
                offset: parseInt(offset),
                total: transformedAnime.length
            }
        });

    } catch (error) {
        console.error('Anime list error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching anime list'
        });
    }
});

/**
 * GET /api/anime/top
 * Get top-rated anime
 */
router.get('/top', async (req, res) => {
    try {
        const { limit = 10 } = req.query;

        const topAnime = await query(
            `SELECT * FROM anime
             WHERE total_ratings > 0
             ORDER BY average_rating DESC, total_ratings DESC
             LIMIT ?`,
            [parseInt(limit)]
        );

        const transformedAnime = topAnime.map(anime => ({
            ...anime,
            genres: anime.genres.split(',')
        }));

        res.json({
            success: true,
            data: transformedAnime
        });

    } catch (error) {
        console.error('Top anime error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching top anime'
        });
    }
});

/**
 * GET /api/anime/search
 * Search anime by title
 */
router.get('/search', async (req, res) => {
    try {
        const { q, limit = 10 } = req.query;

        if (!q || q.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const results = await query(
            `SELECT * FROM anime
             WHERE title LIKE ? OR description LIKE ?
             ORDER BY average_rating DESC
             LIMIT ?`,
            [`%${q}%`, `%${q}%`, parseInt(limit)]
        );

        const transformedAnime = results.map(anime => ({
            ...anime,
            genres: anime.genres.split(',')
        }));

        res.json({
            success: true,
            data: transformedAnime,
            query: q
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during search'
        });
    }
});

/**
 * GET /api/anime/:slug
 * Get detailed information about a specific anime
 */
router.get('/:slug', optionalAuth, async (req, res) => {
    try {
        const { slug } = req.params;

        // Get anime details
        const anime = await get(
            'SELECT * FROM anime WHERE slug = ?',
            [slug]
        );

        if (!anime) {
            return res.status(404).json({
                success: false,
                message: 'Anime not found'
            });
        }

        // Get user's rating for this anime if authenticated
        let userRating = null;
        if (req.user) {
            const rating = await get(
                'SELECT rating FROM ratings WHERE user_id = ? AND anime_id = ?',
                [req.user.userId, anime.anime_id]
            );
            userRating = rating ? rating.rating : null;
        }

        res.json({
            success: true,
            data: {
                ...anime,
                genres: anime.genres.split(','),
                userRating
            }
        });

    } catch (error) {
        console.error('Anime detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching anime details'
        });
    }
});

/**
 * GET /api/anime/:animeId/similar
 * Get similar anime based on genres
 */
router.get('/:slug/similar', async (req, res) => {
    try {
        const { slug } = req.params;
        const { limit = 5 } = req.query;

        // Get the anime
        const anime = await get('SELECT * FROM anime WHERE slug = ?', [slug]);

        if (!anime) {
            return res.status(404).json({
                success: false,
                message: 'Anime not found'
            });
        }

        // Get similar anime based on shared genres
        const genres = anime.genres.split(',');
        const genreConditions = genres.map(() => 'genres LIKE ?').join(' OR ');
        const genreParams = genres.map(g => `%${g.trim()}%`);

        const similar = await query(
            `SELECT * FROM anime
             WHERE anime_id != ? AND (${genreConditions})
             ORDER BY average_rating DESC
             LIMIT ?`,
            [anime.anime_id, ...genreParams, parseInt(limit)]
        );

        const transformedAnime = similar.map(a => ({
            ...a,
            genres: a.genres.split(',')
        }));

        res.json({
            success: true,
            data: transformedAnime
        });

    } catch (error) {
        console.error('Similar anime error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching similar anime'
        });
    }
});

module.exports = router;
