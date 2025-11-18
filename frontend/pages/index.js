/**
 * Homepage
 * Displays top anime and personalized recommendations
 */

import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import AnimeCard from '../components/AnimeCard';
import { animeAPI, recommendationsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [topAnime, setTopAnime] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [isAuthenticated]);

  const loadData = async () => {
    setLoading(true);

    try {
      // Fetch top anime
      const topResponse = await animeAPI.getTop(12);
      if (topResponse.success) {
        setTopAnime(topResponse.data);
      }

      // Fetch personalized recommendations if authenticated
      if (isAuthenticated) {
        try {
          const recResponse = await recommendationsAPI.getRecommendations(12);
          if (recResponse.success) {
            setRecommendations(recResponse.data);
          }
        } catch (error) {
          console.error('Error fetching recommendations:', error);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="AnimeRec - Home">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Discover Your Next Favorite Anime
          </h1>
          <p className="text-xl text-gray-600">
            Personalized recommendations powered by collaborative filtering
          </p>
        </div>

        {/* Personalized Recommendations (Authenticated Users Only) */}
        {isAuthenticated && recommendations.length > 0 && (
          <section className="mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              Recommended For You
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {recommendations.map((anime) => (
                <AnimeCard key={anime.anime_id} anime={anime} />
              ))}
            </div>
          </section>
        )}

        {/* Top Rated Anime */}
        <section>
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Top Rated Anime
          </h2>

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
              <p className="mt-4 text-gray-600">Loading anime...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {topAnime.map((anime) => (
                <AnimeCard key={anime.anime_id} anime={anime} />
              ))}
            </div>
          )}
        </section>

        {/* CTA for non-authenticated users */}
        {!isAuthenticated && (
          <div className="mt-12 bg-primary-50 rounded-lg p-8 text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Get Personalized Recommendations
            </h3>
            <p className="text-gray-600 mb-6">
              Sign up to rate anime and receive recommendations tailored to your taste!
            </p>
            <a href="/register" className="btn btn-primary">
              Create Free Account
            </a>
          </div>
        )}
      </div>
    </Layout>
  );
}
