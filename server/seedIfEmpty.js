import dotenv from 'dotenv';
import connectDB from './config/db.js';
import Product from './models/Product.js';
import { seedDatabase } from './seed.js';

dotenv.config();

const run = async () => {
  await connectDB();
  const count = await Product.countDocuments();
  if (count === 0) {
    console.log('Empty DealBridge database detected — seeding 50 products and demo accounts...');
    await seedDatabase(true);
  } else {
    console.log(`Database ready (${count} products found). Skipping seed.`);
    process.exit(0);
  }
};

run().catch((err) => {
  console.error('Auto-seed check failed:', err.message);
  process.exit(1);
});
