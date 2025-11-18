/**
 * Ratings Routes
 * Handles user ratings for anime
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { query, get, run } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

/**
 * POST /api/ratings
 * Submit or update a rating for an anime (requires authentication)
 */
router.post('/', authenticateToken, [
    body('animeId').isInt().withMessage('Valid anime ID is required'),
    body('rating').isFloat({ min: 0, max: 10 }).withMessage('Rating must be between 0 and 10')
], async (req, res) => {
    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }

    const { animeId, rating } = req.body;
    const userId = req.user.userId;

    try {
        // Check if anime exists
        const anime = await get('SELECT anime_id FROM anime WHERE anime_id = ?', [animeId]);

        if (!anime) {
            return res.status(404).json({
                success: false,
                message: 'Anime not found'
            });
        }

        // Check if user already rated this anime
        const existingRating = await get(
            'SELECT rating_id FROM ratings WHERE user_id = ? AND anime_id = ?',
            [userId, animeId]
        );

        if (existingRating) {
            // Update existing rating
            await run(
                'UPDATE ratings SET rating = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND anime_id = ?',
                [rating, userId, animeId]
            );

            // Update anime average rating
            await updateAnimeAverageRating(animeId);

            res.json({
                success: true,
                message: 'Rating updated successfully',
                data: { rating }
            });
        } else {
            // Insert new rating
            await run(
                'INSERT INTO ratings (user_id, anime_id, rating) VALUES (?, ?, ?)',
                [userId, animeId, rating]
            );

            // Update anime average rating
            await updateAnimeAverageRating(animeId);

            res.status(201).json({
                success: true,
                message: 'Rating submitted successfully',
                data: { rating }
            });
        }

    } catch (error) {
        console.error('Rating submission error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error submitting rating'
        });
    }
});

/**
 * GET /api/ratings/user
 * Get all ratings by the authenticated user
 */
router.get('/user', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;

        const ratings = await query(
            `SELECT r.*, a.title, a.slug, a.image_url, a.genres
             FROM ratings r
             JOIN anime a ON r.anime_id = a.anime_id
             WHERE r.user_id = ?
             ORDER BY r.updated_at DESC`,
            [userId]
        );

        const transformedRatings = ratings.map(rating => ({
            ...rating,
            genres: rating.genres.split(',')
        }));

        res.json({
            success: true,
            data: transformedRatings
        });

    } catch (error) {
        console.error('User ratings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching ratings'
        });
    }
});

/**
 * GET /api/ratings/anime/:animeId
 * Get all ratings for a specific anime
 */
router.get('/anime/:animeId', async (req, res) => {
    try {
        const { animeId } = req.params;
        const { limit = 10, offset = 0 } = req.query;

        const ratings = await query(
            `SELECT r.rating, r.created_at, u.username
             FROM ratings r
             JOIN users u ON r.user_id = u.user_id
             WHERE r.anime_id = ?
             ORDER BY r.created_at DESC
             LIMIT ? OFFSET ?`,
            [animeId, parseInt(limit), parseInt(offset)]
        );

        res.json({
            success: true,
            data: ratings
        });

    } catch (error) {
        console.error('Anime ratings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching anime ratings'
        });
    }
});

/**
 * DELETE /api/ratings/:animeId
 * Delete a user's rating for an anime
 */
router.delete('/:animeId', authenticateToken, async (req, res) => {
    try {
        const { animeId } = req.params;
        const userId = req.user.userId;

        const result = await run(
            'DELETE FROM ratings WHERE user_id = ? AND anime_id = ?',
            [userId, animeId]
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Rating not found'
            });
        }

        // Update anime average rating
        await updateAnimeAverageRating(animeId);

        res.json({
            success: true,
            message: 'Rating deleted successfully'
        });

    } catch (error) {
        console.error('Delete rating error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting rating'
        });
    }
});

/**
 * Helper function to update anime average rating
 * @param {number} animeId - The anime ID to update
 */
async function updateAnimeAverageRating(animeId) {
    await run(
        `UPDATE anime
         SET average_rating = (
             SELECT COALESCE(AVG(rating), 0)
             FROM ratings
             WHERE anime_id = ?
         ),
         total_ratings = (
             SELECT COUNT(*)
             FROM ratings
             WHERE anime_id = ?
         )
         WHERE anime_id = ?`,
        [animeId, animeId, animeId]
    );
}

module.exports = router;
