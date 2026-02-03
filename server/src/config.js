require("dotenv").config();
module.exports = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  baseUrl: process.env.BASE_URL || "http://localhost:3000",
};
