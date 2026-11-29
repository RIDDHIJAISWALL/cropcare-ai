const mongoose = require('mongoose');

const DEFAULT_MONGO_URI = "mongodb+srv://riddhijaiswal1406_db_user:Riddhi1406@gullyeatscluster.uhjsulm.mongodb.net/cropcare_db?appName=GullyEatsCluster";

let isConnecting = false;

const connectDB = async () => {
  // If already connected, reuse existing connection
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

    if (isConnecting) return;
    isConnecting = true;

    const uri = process.env.MONGO_URI || DEFAULT_MONGO_URI;

    try {
      console.log('Connecting to MongoDB Atlas...');
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000 // 5s timeout to avoid hanging indefinitely
      });
      console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
      isConnecting = false;
      return conn;
    } catch (atlasError) {
      console.warn(`⚠️ MongoDB Atlas Connection Warning: ${atlasError.message}`);
      isConnecting = false;
    }

    // Only fall back to MongoMemoryServer in local development (not in Vercel serverless)
    if (!process.env.VERCEL) {
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongoServer = await MongoMemoryServer.create();
        const memoryUri = mongoServer.getUri();
        const conn = await mongoose.connect(memoryUri);
        console.log(`✅ Local In-Memory MongoDB Connected: ${conn.connection.host}`);
        return conn;
      } catch (fallbackError) {
        console.error(`⚠️ In-Memory MongoDB warning: ${fallbackError.message}`);
      }
    }
  };

  module.exports = connectDB;
