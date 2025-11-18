/**
 * Anime Card Component
 * Displays anime information in a card format
 */

import Link from 'next/link';
import Image from 'next/image';

export default function AnimeCard({ anime }) {
  return (
    <Link href={`/anime/${anime.slug}`}>
      <div className="card cursor-pointer h-full">
        {/* Anime Image */}
        <div className="relative h-64 bg-gray-200">
          <Image
            src={anime.image_url || '/placeholder-anime.png'}
            alt={anime.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>

        {/* Anime Info */}
        <div className="p-4">
          <h3 className="font-bold text-lg mb-2 line-clamp-2 h-14">
            {anime.title}
          </h3>

          {/* Genres */}
          <div className="flex flex-wrap gap-1 mb-2">
            {anime.genres?.slice(0, 3).map((genre, index) => (
              <span
                key={index}
                className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded"
              >
                {genre}
              </span>
            ))}
          </div>

          {/* Rating */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 text-yellow-400 fill-current"
                viewBox="0 0 20 20"
              >
                <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
              </svg>
              <span className="ml-1 text-sm font-semibold">
                {anime.average_rating ? anime.average_rating.toFixed(1) : 'N/A'}
              </span>
            </div>

            {anime.total_ratings > 0 && (
              <span className="text-xs text-gray-500">
                {anime.total_ratings} ratings
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
