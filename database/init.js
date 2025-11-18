/**
 * Database Initialization Script
 * Creates SQLite database, sets up schema, and populates with sample data
 */

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const DB_PATH = path.join(__dirname, 'anime.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const SEED_DATA_PATH = path.join(__dirname, 'seed-data.json');

// Delete existing database if it exists (for clean initialization)
if (fs.existsSync(DB_PATH)) {
    console.log('Removing existing database...');
    fs.unlinkSync(DB_PATH);
}

// Create new database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error creating database:', err);
        process.exit(1);
    }
    console.log('Connected to SQLite database');
});

/**
 * Execute SQL schema to create tables
 */
function createSchema() {
    return new Promise((resolve, reject) => {
        const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
        db.exec(schema, (err) => {
            if (err) {
                reject(err);
            } else {
                console.log('✓ Database schema created successfully');
                resolve();
            }
        });
    });
}

/**
 * Insert anime data into database
 */
function insertAnime(animeList) {
    return new Promise((resolve, reject) => {
        const stmt = db.prepare(`
            INSERT INTO anime (title, slug, image_url, genres, description, release_date)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        let completed = 0;
        animeList.forEach((anime) => {
            stmt.run(
                anime.title,
                anime.slug,
                anime.image_url,
                anime.genres,
                anime.description,
                anime.release_date,
                (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        completed++;
                        if (completed === animeList.length) {
                            stmt.finalize();
                            console.log(`✓ Inserted ${animeList.length} anime entries`);
                            resolve();
                        }
                    }
                }
            );
        });
    });
}

/**
 * Insert sample users with hashed passwords
 */
async function insertUsers(userList) {
    const stmt = db.prepare(`
        INSERT INTO users (username, email, password_hash)
        VALUES (?, ?, ?)
    `);

    for (const user of userList) {
        // Hash password using bcrypt
        const hashedPassword = await bcrypt.hash(user.password, 10);

        await new Promise((resolve, reject) => {
            stmt.run(user.username, user.email, hashedPassword, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    }

    stmt.finalize();
    console.log(`✓ Inserted ${userList.length} sample users`);
}

/**
 * Insert sample ratings and update anime average ratings
 */
function insertRatings(ratingsList) {
    return new Promise((resolve, reject) => {
        // First, get user and anime IDs
        db.all('SELECT user_id, username FROM users', (err, users) => {
            if (err) {
                reject(err);
                return;
            }

            db.all('SELECT anime_id, slug FROM anime', (err, animeList) => {
                if (err) {
                    reject(err);
                    return;
                }

                // Create lookup maps
                const userMap = {};
                users.forEach(u => userMap[u.username] = u.user_id);

                const animeMap = {};
                animeList.forEach(a => animeMap[a.slug] = a.anime_id);

                const stmt = db.prepare(`
                    INSERT INTO ratings (user_id, anime_id, rating)
                    VALUES (?, ?, ?)
                `);

                let completed = 0;
                ratingsList.forEach((rating) => {
                    const userId = userMap[rating.username];
                    const animeId = animeMap[rating.anime_slug];

                    if (userId && animeId) {
                        stmt.run(userId, animeId, rating.rating, (err) => {
                            if (err) {
                                reject(err);
                            } else {
                                completed++;
                                if (completed === ratingsList.length) {
                                    stmt.finalize();
                                    console.log(`✓ Inserted ${ratingsList.length} sample ratings`);
                                    resolve();
                                }
                            }
                        });
                    } else {
                        completed++;
                        if (completed === ratingsList.length) {
                            stmt.finalize();
                            resolve();
                        }
                    }
                });
            });
        });
    });
}

/**
 * Update average ratings for all anime based on user ratings
 */
function updateAverageRatings() {
    return new Promise((resolve, reject) => {
        const query = `
            UPDATE anime
            SET average_rating = (
                SELECT AVG(rating)
                FROM ratings
                WHERE ratings.anime_id = anime.anime_id
            ),
            total_ratings = (
                SELECT COUNT(*)
                FROM ratings
                WHERE ratings.anime_id = anime.anime_id
            )
            WHERE anime_id IN (SELECT DISTINCT anime_id FROM ratings)
        `;

        db.run(query, (err) => {
            if (err) {
                reject(err);
            } else {
                console.log('✓ Updated average ratings for anime');
                resolve();
            }
        });
    });
}

/**
 * Main initialization function
 */
async function initialize() {
    try {
        // Read seed data
        const seedData = JSON.parse(fs.readFileSync(SEED_DATA_PATH, 'utf8'));

        // Create schema
        await createSchema();

        // Insert data
        await insertAnime(seedData.anime);
        await insertUsers(seedData.sample_users);
        await insertRatings(seedData.sample_ratings);
        await updateAverageRatings();

        console.log('\n✓ Database initialization completed successfully!');
        console.log('\nSample credentials for testing:');
        console.log('Username: demo_user | Password: password123');
        console.log('Username: anime_fan | Password: password123');
        console.log('Username: otaku_master | Password: password123');

    } catch (error) {
        console.error('Error during initialization:', error);
        process.exit(1);
    } finally {
        db.close((err) => {
            if (err) {
                console.error('Error closing database:', err);
            }
            console.log('\nDatabase connection closed.');
        });
    }
}

// Run initialization
initialize();
