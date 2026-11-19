const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const connectDB = async () => {
  let uri = process.env.MONGO_URI;

  if (uri) {
    try {
      console.log('Connecting to MongoDB Atlas...');
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000 // 5s timeout to avoid hanging indefinitely
      });
      console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
      return;
    } catch (atlasError) {
      console.warn(`⚠️ MongoDB Atlas Connection Warning: ${atlasError.message}`);
      console.log('🔄 Falling back to local in-memory MongoDB so the backend runs without crashing...');
    }
  }

  try {
    const mongoServer = await MongoMemoryServer.create();
    const memoryUri = mongoServer.getUri();
    const conn = await mongoose.connect(memoryUri);
    console.log(`✅ Local In-Memory MongoDB Connected: ${conn.connection.host}`);
  } catch (fallbackError) {
    console.error(`❌ Fatal Database Error: ${fallbackError.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
