/**
 * Layout Component
 * Wraps all pages with common layout elements
 */

import Navbar from './Navbar';
import Head from 'next/head';

export default function Layout({ children, title = 'AnimeRec' }) {
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content="Anime recommendation website with collaborative filtering" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen flex flex-col">
        <Navbar />

        <main className="flex-1">
          {children}
        </main>

        <footer className="bg-gray-800 text-white py-8 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-sm">
              © 2024 AnimeRec - Anime Recommendation System with Collaborative Filtering
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Built with Next.js, Express, and Python
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
