"""
Database Module for Recommendation Engine
Handles SQLite connection and data fetching for collaborative filtering
"""

import sqlite3
import pandas as pd
import os
from typing import List, Dict, Tuple

# Database path
DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'database', 'anime.db')


class Database:
    """Database connection and query utilities"""

    def __init__(self, db_path: str = DB_PATH):
        """
        Initialize database connection

        Args:
            db_path: Path to SQLite database file
        """
        self.db_path = db_path
        self.connection = None

    def connect(self):
        """Establish database connection"""
        try:
            self.connection = sqlite3.connect(self.db_path)
            self.connection.row_factory = sqlite3.Row  # Access columns by name
            print(f"✓ Connected to database: {self.db_path}")
        except sqlite3.Error as e:
            print(f"✗ Database connection error: {e}")
            raise

    def close(self):
        """Close database connection"""
        if self.connection:
            self.connection.close()
            print("✓ Database connection closed")

    def get_ratings_matrix(self) -> pd.DataFrame:
        """
        Fetch all ratings and create a user-item matrix

        Returns:
            DataFrame with users as rows, anime as columns, ratings as values
        """
        query = """
            SELECT user_id, anime_id, rating
            FROM ratings
            ORDER BY user_id, anime_id
        """

        df = pd.read_sql_query(query, self.connection)

        # Create pivot table: rows=users, columns=anime, values=ratings
        ratings_matrix = df.pivot(index='user_id', columns='anime_id', values='rating')

        return ratings_matrix

    def get_user_ratings(self, user_id: int) -> pd.DataFrame:
        """
        Get all ratings by a specific user

        Args:
            user_id: User ID

        Returns:
            DataFrame with user's ratings
        """
        query = """
            SELECT r.anime_id, r.rating, a.title, a.slug, a.genres
            FROM ratings r
            JOIN anime a ON r.anime_id = a.anime_id
            WHERE r.user_id = ?
            ORDER BY r.rating DESC
        """

        df = pd.read_sql_query(query, self.connection, params=(user_id,))
        return df

    def get_anime_details(self, anime_ids: List[int]) -> pd.DataFrame:
        """
        Get details for multiple anime

        Args:
            anime_ids: List of anime IDs

        Returns:
            DataFrame with anime details
        """
        if not anime_ids:
            return pd.DataFrame()

        placeholders = ','.join('?' * len(anime_ids))
        query = f"""
            SELECT anime_id, title, slug, image_url, genres,
                   description, release_date, average_rating, total_ratings
            FROM anime
            WHERE anime_id IN ({placeholders})
        """

        df = pd.read_sql_query(query, self.connection, params=anime_ids)
        return df

    def get_all_anime(self) -> pd.DataFrame:
        """
        Get all anime from database

        Returns:
            DataFrame with all anime
        """
        query = """
            SELECT anime_id, title, slug, image_url, genres,
                   description, release_date, average_rating, total_ratings
            FROM anime
        """

        df = pd.read_sql_query(query, self.connection)
        return df

    def get_anime_ratings(self, anime_id: int) -> pd.DataFrame:
        """
        Get all ratings for a specific anime

        Args:
            anime_id: Anime ID

        Returns:
            DataFrame with anime ratings
        """
        query = """
            SELECT user_id, rating
            FROM ratings
            WHERE anime_id = ?
            ORDER BY rating DESC
        """

        df = pd.read_sql_query(query, self.connection, params=(anime_id,))
        return df

    def check_user_exists(self, user_id: int) -> bool:
        """
        Check if a user exists in the database

        Args:
            user_id: User ID to check

        Returns:
            True if user exists, False otherwise
        """
        query = "SELECT 1 FROM users WHERE user_id = ?"
        cursor = self.connection.cursor()
        result = cursor.fetchone()
        return result is not None


# Singleton instance
_db_instance = None


def get_database() -> Database:
    """
    Get or create database singleton instance

    Returns:
        Database instance
    """
    global _db_instance

    if _db_instance is None:
        _db_instance = Database()
        _db_instance.connect()

    return _db_instance
