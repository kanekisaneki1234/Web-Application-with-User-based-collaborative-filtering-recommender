/**
 * Rating Input Component
 * Allows users to rate anime on a scale of 1-10
 */

import { useState } from 'react';
import { ratingsAPI } from '../lib/api';

export default function RatingInput({ animeId, initialRating = null, onRatingSubmit }) {
  const [rating, setRating] = useState(initialRating);
  const [hover, setHover] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleRatingClick = async (ratingValue) => {
    setLoading(true);
    setMessage('');

    try {
      const response = await ratingsAPI.submitRating(animeId, ratingValue);

      if (response.success) {
        setRating(ratingValue);
        setMessage('Rating submitted successfully!');

        if (onRatingSubmit) {
          onRatingSubmit(ratingValue);
        }

        // Clear success message after 3 seconds
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to submit rating');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg p-4 shadow">
      <h3 className="text-lg font-semibold mb-3">Rate this anime</h3>

      {/* Star Rating */}
      <div className="flex items-center space-x-1 mb-2">
        {[...Array(10)].map((_, index) => {
          const ratingValue = index + 1;

          return (
            <button
              key={index}
              type="button"
              onClick={() => !loading && handleRatingClick(ratingValue)}
              onMouseEnter={() => setHover(ratingValue)}
              onMouseLeave={() => setHover(null)}
              disabled={loading}
              className="focus:outline-none disabled:opacity-50"
            >
              <svg
                className={`w-6 h-6 ${
                  ratingValue <= (hover || rating)
                    ? 'text-yellow-400 fill-current'
                    : 'text-gray-300 fill-current'
                } transition-colors duration-150`}
                viewBox="0 0 20 20"
              >
                <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
              </svg>
            </button>
          );
        })}
        {rating && (
          <span className="ml-2 text-gray-700 font-semibold">
            {rating}/10
          </span>
        )}
      </div>

      {/* Message */}
      {message && (
        <p
          className={`text-sm ${
            message.includes('success') ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {message}
        </p>
      )}

      {loading && <p className="text-sm text-gray-500">Submitting...</p>}
    </div>
  );
}
