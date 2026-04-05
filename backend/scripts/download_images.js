/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const https = require("https");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const OUTPUT_DIR = path.resolve(__dirname, "../../frontend/public/images/products");

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const downloadFile = (url, dest, redirects = 0) =>
  new Promise((resolve, reject) => {
    if (redirects > 5) {
      return reject(new Error("Too many redirects"));
    }

    https
      .get(url, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          response.resume();
          return resolve(downloadFile(response.headers.location, dest, redirects + 1));
        }

        if (response.statusCode !== 200) {
          response.resume();
          return reject(new Error(`Failed to download ${url} (${response.statusCode})`));
        }

        const fileStream = fs.createWriteStream(dest);
        response.pipe(fileStream);
        fileStream.on("finish", () => {
          fileStream.close(resolve);
        });
      })
      .on("error", reject);
  });

const buildImageUrl = (name, brand) => {
  const query = encodeURIComponent(`${brand} ${name} smartphone`);
  return `https://www.sourcesplash.com/i/random?w=900&h=900&q=${query}`;
};

const run = async () => {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartphones";
  await mongoose.connect(mongoUri);
  ensureDir(OUTPUT_DIR);

  const products = await Product.find().sort({ brand: 1, name: 1 });
  console.log(`Found ${products.length} products.`);

  for (const product of products) {
    const slug = slugify(product.name);
    const filename = `${slug}.jpg`;
    const dest = path.join(OUTPUT_DIR, filename);
    const publicPath = `/images/products/${filename}`;

    if (!fs.existsSync(dest)) {
      const url = buildImageUrl(product.name, product.brand);
      console.log(`Downloading ${product.name} -> ${filename}`);
      try {
        await downloadFile(url, dest);
      } catch (error) {
        console.error(`Failed for ${product.name}: ${error.message}`);
        continue;
      }
    }

    const needsUpdate =
      product.imageUrl !== publicPath ||
      (product.variants || []).some((variant) => variant.imageUrl !== publicPath);

    if (needsUpdate) {
      product.imageUrl = publicPath;
      if (Array.isArray(product.variants)) {
        product.variants = product.variants.map((variant) => {
          const base = typeof variant.toObject === "function" ? variant.toObject() : variant;
          return { ...base, imageUrl: publicPath };
        });
      }
      await product.save();
    }
  }

  await mongoose.disconnect();
  console.log("Image download complete.");
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
