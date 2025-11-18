/**
 * Dynamic Anime Detail Page
 * Displays detailed information about a specific anime
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import Layout from '../../components/Layout';
import AnimeCard from '../../components/AnimeCard';
import RatingInput from '../../components/RatingInput';
import { animeAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function AnimeDetail() {
  const router = useRouter();
  const { slug } = router.query;
  const { isAuthenticated } = useAuth();

  const [anime, setAnime] = useState(null);
  const [similarAnime, setSimilarAnime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (slug) {
      loadAnimeData();
    }
  }, [slug]);

  const loadAnimeData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch anime details
      const animeResponse = await animeAPI.getBySlug(slug);
      if (animeResponse.success) {
        setAnime(animeResponse.data);

        // Fetch similar anime
        const similarResponse = await animeAPI.getSimilar(slug, 8);
        if (similarResponse.success) {
          setSimilarAnime(similarResponse.data);
        }
      } else {
        setError('Anime not found');
      }
    } catch (err) {
      console.error('Error loading anime:', err);
      setError('Failed to load anime details');
    } finally {
      setLoading(false);
    }
  };

  const handleRatingSubmit = (newRating) => {
    // Update local anime data with new rating
    setAnime((prev) => ({
      ...prev,
      userRating: newRating,
    }));
  };

  if (loading) {
    return (
      <Layout title="Loading... - AnimeRec">
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-gray-600">Loading anime details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !anime) {
    return (
      <Layout title="Not Found - AnimeRec">
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Anime Not Found</h1>
            <p className="text-gray-600 mb-6">{error || 'The anime you are looking for does not exist.'}</p>
            <a href="/" className="btn btn-primary">
              Back to Home
            </a>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`${anime.title} - AnimeRec`}>
      <div className="bg-white">
        {/* Hero Section */}
        <div className="relative bg-gradient-to-r from-primary-600 to-primary-800 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid md:grid-cols-3 gap-8">
              {/* Anime Image */}
              <div className="md:col-span-1">
                <div className="relative h-96 rounded-lg overflow-hidden shadow-xl">
                  <Image
                    src={anime.image_url || '/placeholder-anime.png'}
                    alt={anime.title}
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
              </div>

              {/* Anime Info */}
              <div className="md:col-span-2">
                <h1 className="text-4xl font-bold mb-4">{anime.title}</h1>

                {/* Genres */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {anime.genres?.map((genre, index) => (
                    <span
                      key={index}
                      className="bg-white bg-opacity-20 px-3 py-1 rounded-full text-sm"
                    >
                      {genre}
                    </span>
                  ))}
                </div>

                {/* Rating & Release Date */}
                <div className="flex items-center space-x-6 mb-6">
                  <div className="flex items-center">
                    <svg
                      className="w-6 h-6 text-yellow-400 fill-current mr-2"
                      viewBox="0 0 20 20"
                    >
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                    <span className="text-xl font-semibold">
                      {anime.average_rating ? anime.average_rating.toFixed(1) : 'N/A'}
                    </span>
                    <span className="ml-2 text-sm opacity-80">
                      ({anime.total_ratings} ratings)
                    </span>
                  </div>

                  {anime.release_date && (
                    <div>
                      <span className="text-sm opacity-80">Released: </span>
                      <span className="font-semibold">
                        {new Date(anime.release_date).getFullYear()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="prose prose-invert max-w-none">
                  <p className="text-lg opacity-90">{anime.description}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Sidebar */}
            <div className="md:col-span-1">
              {/* Rating Section */}
              {isAuthenticated ? (
                <RatingInput
                  animeId={anime.anime_id}
                  initialRating={anime.userRating}
                  onRatingSubmit={handleRatingSubmit}
                />
              ) : (
                <div className="bg-gray-50 rounded-lg p-4 shadow">
                  <h3 className="text-lg font-semibold mb-2">Rate this anime</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Sign in to rate this anime and get personalized recommendations
                  </p>
                  <a href="/login" className="btn btn-primary w-full text-center">
                    Sign In
                  </a>
                </div>
              )}
            </div>

            {/* Similar Anime */}
            <div className="md:col-span-2">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                You Might Also Like
              </h2>

              {similarAnime.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {similarAnime.map((similar) => (
                    <AnimeCard key={similar.anime_id} anime={similar} />
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No similar anime found</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
