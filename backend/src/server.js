require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');
const { seedCategories } = require('./modules/mcq/categories/category.seed');
const { revokeStaleBootTokens } = require('./modules/auth/services/token.service');

const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'OTP_SECRET'];
for (const key of required) {
  if (!process.env[key] || process.env[key].startsWith('replace_with_')) {
    console.error(`Set ${key} in backend/.env before starting.`);
    process.exit(1);
  }
}

const port = Number(process.env.PORT || 5000);

async function start() {
  try {
    await connectDB();
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  }

  try {
    // Invalidate refresh sessions from prior server runs so rerunning the server requires re-login.
    await revokeStaleBootTokens();
    // Makes the PDF upload category list usable on a fresh database. Only creates missing categories.
    const created = await seedCategories();
    if (created) console.log(`Seeded ${created} default categories.`);
  } catch (error) {
    console.error('Startup initialization warning (continuing):', error.message);
  }

  app.listen(port, () => console.log(`CadetX API running on http://localhost:${port}`));
}

start();
