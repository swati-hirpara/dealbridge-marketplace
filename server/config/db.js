import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let memoryServer = null;

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dealbridge';
  const isLocalUri = uri.includes('127.0.0.1') || uri.includes('localhost');

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isLocalUri ? 2500 : 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    if (!isLocalUri || process.env.NODE_ENV === 'production') {
      console.error('MongoDB connection error:', err.message);
      process.exit(1);
    }

    console.log('Local MongoDB not detected on 127.0.0.1:27017 — starting built-in portable MongoDB...');
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const dbPath = path.resolve(__dirname, '../.local-db');
      fs.mkdirSync(dbPath, { recursive: true });

      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'dealbridge',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });

      const memUri = memoryServer.getUri('dealbridge');
      const conn = await mongoose.connect(memUri);
      console.log(`Portable MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (memErr) {
      console.error('Failed to start portable MongoDB:', memErr.message);
      process.exit(1);
    }
  }
};

export default connectDB;
