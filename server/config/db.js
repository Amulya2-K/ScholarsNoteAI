import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/scholarsnote";
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected cleanly: ${conn.connection.host}`);
  } catch (error) {
    console.log(`[MongoDB Notice] Could not connect to local MongoDB (${error.message}).`);
    console.log(`[MongoDB Notice] Backend server is running in standalone mode. To persist data in MongoDB, ensure MongoDB service or MongoDB Atlas is running.`);
  }
};
