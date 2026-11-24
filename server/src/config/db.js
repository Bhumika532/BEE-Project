import mongoose from 'mongoose';
import dns from 'node:dns';

// Ensure reliable DNS resolution for MongoDB Atlas SRV/TXT records across ISPs
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Fallback to system DNS if setServers not permitted
}

/**
 * Connect to MongoDB (MongoDB Atlas or local fallback)
 */
export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`[Database Error] Failed to connect: ${error.message}`);
    process.exit(1);
  }
};
