import mongoose from 'mongoose';
import connectDB from './config/db.js';

await connectDB();
const r = await mongoose.connection.db.collection('orders').deleteMany({});
console.log('Deleted orders:', r.deletedCount);
process.exit(0);