require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isProd = process.env.NODE_ENV === "production";
const allowAll = !isProd || allowedOrigins.length === 0 || allowedOrigins.includes("*");

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowAll) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    }
  })
);
app.use(express.json({ limit: "2mb" }));

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartphones")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "mongodbproject-backend" });
});

app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);

const port = process.env.PORT || 5000;
app.listen(port, "0.0.0.0", () => console.log(`Server running on ${port}`));
