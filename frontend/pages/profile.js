/**
 * User Profile Page
 * Displays user's ratings and recommendations
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import AnimeCard from '../components/AnimeCard';
import { useAuth } from '../context/AuthContext';
import { ratingsAPI, recommendationsAPI } from '../lib/api';

export default function Profile() {
  const router = useRouter();
  const { isAuthenticated, user, loading: authLoading } = useAuth();

  const [userRatings, setUserRatings] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ratings'); // 'ratings' or 'recommendations'

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      loadProfileData();
    }
  }, [isAuthenticated, authLoading]);

  const loadProfileData = async () => {
    setLoading(true);

    try {
      // Fetch user ratings
      const ratingsResponse = await ratingsAPI.getUserRatings();
      if (ratingsResponse.success) {
        setUserRatings(ratingsResponse.data);
      }

      // Fetch recommendations
      const recsResponse = await recommendationsAPI.getRecommendations(20);
      if (recsResponse.success) {
        setRecommendations(recsResponse.data);
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <Layout title="Profile - AnimeRec">
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Profile - AnimeRec">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-primary-600 flex items-center justify-center text-white text-2xl font-bold">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{user?.username}</h1>
              <p className="text-gray-600">{user?.email}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">Total Ratings</p>
              <p className="text-2xl font-bold text-primary-600">{userRatings.length}</p>
            </div>
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">Average Rating</p>
              <p className="text-2xl font-bold text-primary-600">
                {userRatings.length > 0
                  ? (userRatings.reduce((sum, r) => sum + r.rating, 0) / userRatings.length).toFixed(1)
                  : 'N/A'}
              </p>
            </div>
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">Member Since</p>
              <p className="text-2xl font-bold text-primary-600">
                {new Date(user?.created_at).getFullYear()}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('ratings')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'ratings'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              My Ratings ({userRatings.length})
            </button>
            <button
              onClick={() => setActiveTab('recommendations')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'recommendations'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Recommendations ({recommendations.length})
            </button>
          </nav>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        ) : (
          <>
            {activeTab === 'ratings' && (
              <div>
                {userRatings.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4">You haven't rated any anime yet</p>
                    <a href="/" className="btn btn-primary">
                      Browse Anime
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {userRatings.map((rating) => (
                      <div key={rating.anime_id}>
                        <AnimeCard
                          anime={{
                            ...rating,
                            average_rating: rating.rating,
                          }}
                        />
                        <div className="mt-2 text-center">
                          <span className="text-sm text-gray-600">Your rating: </span>
                          <span className="text-sm font-semibold text-primary-600">
                            {rating.rating}/10
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'recommendations' && (
              <div>
                {recommendations.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4">
                      Rate more anime to get personalized recommendations
                    </p>
                    <a href="/" className="btn btn-primary">
                      Browse Anime
                    </a>
                  </div>
                ) : (
                  <>
                    <p className="text-gray-600 mb-6">
                      Based on your ratings and users with similar tastes
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                      {recommendations.map((anime) => (
                        <AnimeCard key={anime.anime_id} anime={anime} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
