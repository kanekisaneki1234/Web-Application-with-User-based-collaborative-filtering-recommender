"""
Flask API for Recommendation Engine
Exposes collaborative filtering recommendations via REST API
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(__file__))

from collaborative_filtering import get_recommender
from database import get_database

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize recommender (singleton)
recommender = None


@app.before_request
def initialize_recommender():
    """Initialize recommender before first request"""
    global recommender
    if recommender is None:
        try:
            recommender = get_recommender()
        except Exception as e:
            print(f"Error initializing recommender: {e}")


@app.route('/', methods=['GET'])
def index():
    """Root endpoint - API information"""
    return jsonify({
        'success': True,
        'message': 'Anime Recommendation Engine API',
        'version': '1.0.0',
        'endpoints': {
            '/recommend/<user_id>': 'GET - Get recommendations for a user',
            '/recommend/anime/<anime_id>': 'GET - Get recommendations based on an anime',
            '/refresh': 'POST - Refresh recommendation model',
            '/health': 'GET - Health check'
        }
    })


@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'success': True,
        'status': 'healthy',
        'model_trained': recommender is not None
    })


@app.route('/recommend/<int:user_id>', methods=['GET'])
def recommend_for_user(user_id):
    """
    Get personalized recommendations for a user

    Args:
        user_id: User ID (from URL)

    Query params:
        limit: Number of recommendations (default: 10)

    Returns:
        JSON with recommendations
    """
    try:
        # Get limit from query params
        limit = request.args.get('limit', default=10, type=int)
        limit = min(limit, 50)  # Cap at 50

        # Get recommendations
        recommendations = recommender.get_recommendations(user_id, limit)

        return jsonify({
            'success': True,
            'user_id': user_id,
            'recommendations': recommendations,
            'count': len(recommendations),
            'method': 'collaborative_filtering'
        })

    except Exception as e:
        print(f"Error generating recommendations for user {user_id}: {e}")
        return jsonify({
            'success': False,
            'message': f'Error generating recommendations: {str(e)}'
        }), 500


@app.route('/recommend/anime/<int:anime_id>', methods=['GET'])
def recommend_for_anime(anime_id):
    """
    Get recommendations based on a specific anime

    Args:
        anime_id: Anime ID (from URL)

    Query params:
        limit: Number of recommendations (default: 10)

    Returns:
        JSON with recommendations
    """
    try:
        # Get limit from query params
        limit = request.args.get('limit', default=10, type=int)
        limit = min(limit, 50)  # Cap at 50

        # Get recommendations
        recommendations = recommender.get_anime_based_recommendations(anime_id, limit)

        return jsonify({
            'success': True,
            'anime_id': anime_id,
            'recommendations': recommendations,
            'count': len(recommendations)
        })

    except Exception as e:
        print(f"Error generating recommendations for anime {anime_id}: {e}")
        return jsonify({
            'success': False,
            'message': f'Error generating recommendations: {str(e)}'
        }), 500


@app.route('/refresh', methods=['POST'])
def refresh_model():
    """
    Refresh the recommendation model

    Retrains the collaborative filtering model with latest data
    from the database.

    Returns:
        JSON with refresh status
    """
    try:
        global recommender

        print("Refreshing recommendation model...")
        recommender.train()

        return jsonify({
            'success': True,
            'message': 'Recommendation model refreshed successfully'
        })

    except Exception as e:
        print(f"Error refreshing model: {e}")
        return jsonify({
            'success': False,
            'message': f'Error refreshing model: {str(e)}'
        }), 500


@app.route('/stats', methods=['GET'])
def get_stats():
    """
    Get statistics about the recommendation system

    Returns:
        JSON with system statistics
    """
    try:
        db = get_database()

        # Get ratings matrix
        ratings_matrix = db.get_ratings_matrix()

        stats = {
            'total_users': ratings_matrix.shape[0],
            'total_anime': ratings_matrix.shape[1],
            'total_ratings': int(ratings_matrix.count().sum()),
            'sparsity': float(1 - (ratings_matrix.count().sum() / (ratings_matrix.shape[0] * ratings_matrix.shape[1])))
        }

        return jsonify({
            'success': True,
            'stats': stats
        })

    except Exception as e:
        print(f"Error fetching stats: {e}")
        return jsonify({
            'success': False,
            'message': f'Error fetching stats: {str(e)}'
        }), 500


# Error handlers
@app.errorhandler(404)
def not_found(error):
    """404 error handler"""
    return jsonify({
        'success': False,
        'message': 'Endpoint not found'
    }), 404


@app.errorhandler(500)
def internal_error(error):
    """500 error handler"""
    return jsonify({
        'success': False,
        'message': 'Internal server error'
    }), 500


if __name__ == '__main__':
    print("═══════════════════════════════════════════════════")
    print("  Anime Recommendation Engine API")
    print("═══════════════════════════════════════════════════")
    print("  ✓ Initializing recommender...")
    print("  ✓ Starting Flask server on port 5001")
    print("═══════════════════════════════════════════════════")

    # Run Flask app
    app.run(
        host='0.0.0.0',
        port=5001,
        debug=True,
        use_reloader=False  # Disable reloader to prevent double initialization
    )
