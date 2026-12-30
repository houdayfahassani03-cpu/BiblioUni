import mongoose from "mongoose";

const connectMongoDB = async () => {
  try {
    const connection = await mongoose.connect(
      process.env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 5000,
      }
    );

    console.log("MongoDB connecté avec succès");
    console.log(`Serveur : ${connection.connection.host}`);
    console.log(`Base : ${connection.connection.name}`);

  } catch (error) {
    console.error("Erreur MongoDB :", error.message);
    throw error;
  }
};

export default connectMongoDB;