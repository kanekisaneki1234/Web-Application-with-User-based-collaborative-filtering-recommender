"""
User-Based Collaborative Filtering Recommendation Engine
Implements user similarity calculation and recommendation generation
"""

import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Tuple, Dict
from database import get_database


class CollaborativeFilteringRecommender:
    """
    User-based collaborative filtering recommender system

    Uses cosine similarity to find similar users and recommends anime
    that similar users have rated highly but the target user hasn't seen.
    """

    def __init__(self):
        """Initialize the recommender"""
        self.db = get_database()
        self.ratings_matrix = None
        self.user_similarity = None
        self.anime_data = None

    def train(self):
        """
        Train the recommendation model by computing user similarities

        Steps:
        1. Load ratings matrix from database
        2. Fill missing values with 0 (user hasn't rated that anime)
        3. Compute cosine similarity between all users
        4. Cache anime data for faster lookups
        """
        print("Training collaborative filtering model...")

        # Load ratings matrix
        self.ratings_matrix = self.db.get_ratings_matrix()
        print(f"  ✓ Loaded ratings matrix: {self.ratings_matrix.shape[0]} users x {self.ratings_matrix.shape[1]} anime")

        # Fill NaN values with 0 (user hasn't rated)
        ratings_filled = self.ratings_matrix.fillna(0)

        # Compute user-user similarity using cosine similarity
        # Cosine similarity: measures angle between rating vectors
        # Range: -1 (opposite) to 1 (identical), 0 (orthogonal/no correlation)
        self.user_similarity = cosine_similarity(ratings_filled)
        print(f"  ✓ Computed user similarity matrix: {self.user_similarity.shape}")

        # Cache anime data
        self.anime_data = self.db.get_all_anime()
        print(f"  ✓ Cached {len(self.anime_data)} anime records")

        print("✓ Model training complete!")

    def get_recommendations(self, user_id: int, n_recommendations: int = 10) -> List[Dict]:
        """
        Get personalized recommendations for a user

        Algorithm:
        1. Find K most similar users to the target user
        2. Get anime rated highly by similar users
        3. Exclude anime the user has already rated
        4. Rank by weighted average of ratings from similar users
        5. Return top N recommendations

        Args:
            user_id: Target user ID
            n_recommendations: Number of recommendations to return

        Returns:
            List of recommended anime with details and scores
        """
        # Check if model is trained
        if self.ratings_matrix is None or self.user_similarity is None:
            print("Model not trained, training now...")
            self.train()

        # Get user index in similarity matrix
        if user_id not in self.ratings_matrix.index:
            print(f"User {user_id} not found in ratings matrix")
            return self._get_popular_fallback(n_recommendations)

        user_idx = self.ratings_matrix.index.get_loc(user_id)

        # Get similarity scores for this user with all other users
        user_similarities = self.user_similarity[user_idx]

        # Create a Series with user IDs and their similarity scores
        similarity_scores = pd.Series(user_similarities, index=self.ratings_matrix.index)

        # Remove the user themselves from similar users
        similarity_scores = similarity_scores.drop(user_id)

        # Sort by similarity (descending) and get top K similar users
        k_similar_users = 10  # Number of similar users to consider
        similar_users = similarity_scores.nlargest(k_similar_users)

        # Get anime already rated by target user
        user_rated_anime = set(self.ratings_matrix.loc[user_id].dropna().index)

        # Calculate weighted scores for all anime based on similar users' ratings
        anime_scores = {}

        for similar_user_id, similarity_score in similar_users.items():
            # Skip users with very low similarity
            if similarity_score <= 0:
                continue

            # Get ratings from this similar user
            similar_user_ratings = self.ratings_matrix.loc[similar_user_id].dropna()

            for anime_id, rating in similar_user_ratings.items():
                # Skip anime already rated by target user
                if anime_id in user_rated_anime:
                    continue

                # Weight the rating by user similarity
                weighted_rating = rating * similarity_score

                # Accumulate weighted ratings
                if anime_id not in anime_scores:
                    anime_scores[anime_id] = {
                        'total_weighted_rating': 0,
                        'total_similarity': 0
                    }

                anime_scores[anime_id]['total_weighted_rating'] += weighted_rating
                anime_scores[anime_id]['total_similarity'] += similarity_score

        # Calculate final prediction scores (weighted average)
        predictions = {}
        for anime_id, scores in anime_scores.items():
            if scores['total_similarity'] > 0:
                predictions[anime_id] = scores['total_weighted_rating'] / scores['total_similarity']

        # Sort by predicted rating (descending)
        sorted_predictions = sorted(predictions.items(), key=lambda x: x[1], reverse=True)

        # Get top N recommendations
        top_anime_ids = [anime_id for anime_id, score in sorted_predictions[:n_recommendations]]

        # Fetch anime details
        recommendations = self._format_recommendations(top_anime_ids, predictions)

        return recommendations

    def get_anime_based_recommendations(self, anime_id: int, n_recommendations: int = 10) -> List[Dict]:
        """
        Get recommendations based on a specific anime (item-based CF)

        Finds users who rated this anime highly and recommends other anime
        they also rated highly.

        Args:
            anime_id: Source anime ID
            n_recommendations: Number of recommendations to return

        Returns:
            List of recommended anime
        """
        # Check if model is trained
        if self.ratings_matrix is None:
            self.train()

        # Get users who rated this anime
        anime_ratings = self.db.get_anime_ratings(anime_id)

        if anime_ratings.empty:
            print(f"No ratings found for anime {anime_id}")
            return self._get_popular_fallback(n_recommendations)

        # Focus on users who rated it highly (>= 7.0)
        high_raters = anime_ratings[anime_ratings['rating'] >= 7.0]['user_id'].tolist()

        if not high_raters:
            high_raters = anime_ratings['user_id'].tolist()

        # Aggregate ratings from these users
        anime_scores = {}

        for user_id in high_raters:
            if user_id not in self.ratings_matrix.index:
                continue

            user_ratings = self.ratings_matrix.loc[user_id].dropna()

            for other_anime_id, rating in user_ratings.items():
                # Skip the source anime
                if other_anime_id == anime_id:
                    continue

                if other_anime_id not in anime_scores:
                    anime_scores[other_anime_id] = []

                anime_scores[other_anime_id].append(rating)

        # Calculate average ratings
        avg_scores = {
            anime_id: np.mean(ratings)
            for anime_id, ratings in anime_scores.items()
        }

        # Sort by average rating
        sorted_predictions = sorted(avg_scores.items(), key=lambda x: x[1], reverse=True)

        # Get top N
        top_anime_ids = [aid for aid, score in sorted_predictions[:n_recommendations]]

        # Fetch anime details
        recommendations = self._format_recommendations(top_anime_ids, avg_scores)

        return recommendations

    def _format_recommendations(self, anime_ids: List[int], scores: Dict[int, float]) -> List[Dict]:
        """
        Format anime recommendations with full details

        Args:
            anime_ids: List of anime IDs
            scores: Dict mapping anime ID to recommendation score

        Returns:
            List of anime dicts with details
        """
        if not anime_ids:
            return []

        # Get anime details from database
        anime_details = self.db.get_anime_details(anime_ids)

        recommendations = []
        for _, anime in anime_details.iterrows():
            recommendations.append({
                'anime_id': int(anime['anime_id']),
                'title': anime['title'],
                'slug': anime['slug'],
                'image_url': anime['image_url'],
                'genres': anime['genres'].split(','),
                'description': anime['description'],
                'release_date': anime['release_date'],
                'average_rating': float(anime['average_rating']) if anime['average_rating'] else 0.0,
                'total_ratings': int(anime['total_ratings']) if anime['total_ratings'] else 0,
                'recommendation_score': float(scores.get(anime['anime_id'], 0.0))
            })

        return recommendations

    def _get_popular_fallback(self, n: int = 10) -> List[Dict]:
        """
        Fallback to popular anime when collaborative filtering can't be used

        Args:
            n: Number of anime to return

        Returns:
            List of popular anime
        """
        popular = self.anime_data.nlargest(n, 'average_rating')

        recommendations = []
        for _, anime in popular.iterrows():
            recommendations.append({
                'anime_id': int(anime['anime_id']),
                'title': anime['title'],
                'slug': anime['slug'],
                'image_url': anime['image_url'],
                'genres': anime['genres'].split(','),
                'description': anime['description'],
                'release_date': anime['release_date'],
                'average_rating': float(anime['average_rating']) if anime['average_rating'] else 0.0,
                'total_ratings': int(anime['total_ratings']) if anime['total_ratings'] else 0,
                'recommendation_score': 0.0
            })

        return recommendations


# Singleton instance
_recommender_instance = None


def get_recommender() -> CollaborativeFilteringRecommender:
    """
    Get or create recommender singleton instance

    Returns:
        CollaborativeFilteringRecommender instance
    """
    global _recommender_instance

    if _recommender_instance is None:
        _recommender_instance = CollaborativeFilteringRecommender()
        _recommender_instance.train()

    return _recommender_instance
