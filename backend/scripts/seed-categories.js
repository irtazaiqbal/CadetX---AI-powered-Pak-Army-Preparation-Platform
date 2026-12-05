require('dotenv').config();
const mongoose = require('mongoose');
const { seedCategories } = require('../src/modules/mcq/categories/category.seed');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const created = await seedCategories();
  console.log(created ? `Seeded ${created} categories.` : 'Categories already up to date.');
}

main()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
