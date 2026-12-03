const { connectDB } = require('../config/db');
const { seedProducts } = require('./seedProducts');
const { seedFlights } = require('./seedFlights');
const { seedHotels } = require('./seedHotels');
const { seedDemoUser } = require('./seedDemoUser');

async function seedAll() {
  await seedProducts();
  await seedFlights();
  await seedHotels();
  await seedDemoUser();
}

if (require.main === module) {
  connectDB()
    .then(async () => {
      await seedAll();
      console.log('[Seed] All seed operations completed');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

module.exports = { seedAll };
