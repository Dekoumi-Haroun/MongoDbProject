require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Product = require("./models/Product");
const User = require("./models/User");

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartphones");

  // Append-only seed: do not delete existing data.

  const slugify = (value) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

  const brandCatalog = [
    {
      brand: "Google",
      description: "Clean Android experience with flagship AI camera tools.",
      price: 125000,
      specs: {
        ram: "8GB",
        storage: ["128GB", "256GB"],
        battery: "4700mAh",
        display: "6.4\" OLED 120Hz",
        chipset: "Tensor G3",
        camera: "50MP Main + 12MP Ultra"
      },
      tags: ["android", "camera", "oled"],
      rating: { avg: 4.6, count: 1240 },
      sales: { sold: 2300 },
      stock: 12,
      imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
      models: [
        "Pixel Nova 8",
        "Pixel Nova 8 Pro",
        "Pixel Nova 8a",
        "Pixel Nova 9",
        "Pixel Nova 9 Pro"
      ]
    },
    {
      brand: "Apple",
      description: "Premium build with cinematic video and smooth performance.",
      price: 210000,
      specs: {
        ram: "6GB",
        storage: ["128GB", "256GB", "512GB"],
        battery: "4300mAh",
        display: "6.1\" Super Retina XDR",
        chipset: "A17",
        camera: "48MP Main + 12MP Ultra"
      },
      tags: ["ios", "premium", "video"],
      rating: { avg: 4.8, count: 1880 },
      sales: { sold: 4100 },
      stock: 8,
      imageUrl: "https://images.unsplash.com/photo-1512499617640-c2f999018b72?auto=format&fit=crop&w=900&q=80",
      models: [
        "iPhone Aurora 15",
        "iPhone Aurora 15 Pro",
        "iPhone Aurora 15 Pro Max",
        "iPhone Aurora 14",
        "iPhone Aurora 14 Pro",
        "iPhone Aurora 13"
      ]
    },
    {
      brand: "Samsung",
      description: "Bold design with a pro-grade zoom camera.",
      price: 195000,
      specs: {
        ram: "12GB",
        storage: ["256GB", "512GB"],
        battery: "5000mAh",
        display: "6.7\" AMOLED 120Hz",
        chipset: "Snapdragon 8 Gen 3",
        camera: "50MP Main + 10MP Tele"
      },
      tags: ["android", "zoom", "amoled"],
      rating: { avg: 4.7, count: 1420 },
      sales: { sold: 3500 },
      stock: 10,
      imageUrl: "https://images.unsplash.com/photo-1510557880182-3c5e6dcb6f39?auto=format&fit=crop&w=900&q=80",
      models: [
        "Galaxy Eclipse S24",
        "Galaxy Eclipse S24+",
        "Galaxy Eclipse S24 Ultra",
        "Galaxy Eclipse S23",
        "Galaxy Eclipse S23 FE",
        "Galaxy Eclipse A55"
      ]
    },
    {
      brand: "Xiaomi",
      description: "Fast charging with flagship-level performance.",
      price: 98000,
      specs: {
        ram: "12GB",
        storage: ["256GB"],
        battery: "5000mAh",
        display: "6.67\" AMOLED 120Hz",
        chipset: "Snapdragon 8 Gen 2",
        camera: "50MP Main + 8MP Ultra"
      },
      tags: ["fast-charge", "value", "amoled"],
      rating: { avg: 4.4, count: 920 },
      sales: { sold: 2800 },
      stock: 20,
      imageUrl: "https://images.unsplash.com/photo-1523206489230-c012c64b2b48?auto=format&fit=crop&w=900&q=80",
      models: [
        "Xiaomi Velocity 13",
        "Xiaomi Velocity 13 Pro",
        "Xiaomi Velocity 12",
        "Xiaomi Velocity 12T",
        "Xiaomi Velocity 11",
        "Xiaomi Velocity 11 Lite"
      ]
    },
    {
      brand: "Oppo",
      description: "Stylish design with balanced performance and fast charging.",
      price: 89000,
      specs: {
        ram: "8GB",
        storage: ["128GB", "256GB"],
        battery: "4800mAh",
        display: "6.6\" AMOLED 120Hz",
        chipset: "Snapdragon 7 Gen 3",
        camera: "50MP Main + 8MP Ultra"
      },
      tags: ["camera", "style", "fast-charge"],
      rating: { avg: 4.3, count: 760 },
      sales: { sold: 2100 },
      stock: 18,
      imageUrl: "https://images.unsplash.com/photo-1481277542470-605612bd2d61?auto=format&fit=crop&w=900&q=80",
      models: [
        "Oppo Zenith X7",
        "Oppo Zenith X7 Pro",
        "Oppo Zenith X6",
        "Oppo Zenith X6 Lite",
        "Oppo Zenith R5",
        "Oppo Zenith R5 Pro"
      ]
    },
    {
      brand: "Nokia",
      description: "Reliable build with clean software and long battery life.",
      price: 62000,
      specs: {
        ram: "6GB",
        storage: ["128GB", "256GB"],
        battery: "5000mAh",
        display: "6.5\" LCD 90Hz",
        chipset: "Snapdragon 6 Gen 1",
        camera: "50MP Main + 2MP Depth"
      },
      tags: ["reliable", "battery", "value"],
      rating: { avg: 4.1, count: 540 },
      sales: { sold: 1500 },
      stock: 24,
      imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
      models: [
        "Nokia Horizon G50",
        "Nokia Horizon G60",
        "Nokia Horizon X30",
        "Nokia Horizon X20",
        "Nokia Horizon C32"
      ]
    },
    {
      brand: "Realme",
      description: "Affordable performance with a bright display.",
      price: 67000,
      specs: {
        ram: "8GB",
        storage: ["128GB"],
        battery: "5000mAh",
        display: "6.6\" LCD 120Hz",
        chipset: "Dimensity 8200",
        camera: "64MP Main + 8MP Ultra"
      },
      tags: ["value", "lcd", "battery"],
      rating: { avg: 4.2, count: 390 },
      sales: { sold: 900 },
      stock: 26,
      imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
      models: [
        "Realme Flux 11",
        "Realme Flux 11 Pro",
        "Realme Flux 10",
        "Realme Flux 10 Pro",
        "Realme Flux 9",
        "Realme Flux 9i"
      ]
    }
  ];

  const products = brandCatalog.flatMap((entry) =>
    entry.models.map((name, index) => ({
      name,
      brand: entry.brand,
      description: entry.description,
      price: Math.max(45000, Math.round(entry.price + index * 3500 + (index % 2 === 0 ? 1500 : -1000))),
      specs: entry.specs,
      tags: entry.tags,
      rating: {
        avg: Math.max(3.8, Math.min(4.9, entry.rating.avg - index * 0.03)),
        count: entry.rating.count + index * 120
      },
      sales: { sold: entry.sales.sold + index * 180 },
      stock: Math.max(3, entry.stock + (index % 4) * 3 - (index % 2)),
      imageUrl: `/images/products/${slugify(name)}.jpg`
    }))
  );

  const brandColors = {
    Google: ["Obsidian", "Snow"],
    Apple: ["Midnight", "Starlight", "Blue Titanium"],
    Samsung: ["Phantom Black", "Lavender"],
    Xiaomi: ["Cosmic Gray", "Glacier Blue"],
    Oppo: ["Glacier Blue", "Midnight Black"],
    Nokia: ["Graphite Gray", "Polar Blue"],
    Realme: ["Meteor Silver", "Storm Black"]
  };

  const buildVariants = (product) => {
    const colors = brandColors[product.brand] || ["Black"];
    const storages = product.specs?.storage?.length ? product.specs.storage : ["128GB"];
    const totalStock = Number.isFinite(product.stock) ? product.stock : 10;
    const totalVariants = colors.length * storages.length;
    const baseStock = Math.max(1, Math.floor(totalStock / totalVariants));
    let remaining = totalStock;

    const variants = [];
    colors.forEach((color, colorIndex) => {
      storages.forEach((storage, storageIndex) => {
        const isLast =
          colorIndex === colors.length - 1 && storageIndex === storages.length - 1;
        const stock = isLast ? remaining : Math.max(1, baseStock);
        remaining -= stock;
        const imageUrl = product.imageUrl;
        variants.push({ color, storage, stock, imageUrl });
      });
    });

    return variants;
  };

  const now = new Date();
  const seedProducts = products.map((product, index) => {
    const longAgoPrice = Math.round(product.price * (1 + (index % 3) * 0.03));
    const recentPrice = Math.round(product.price * (1 + (index % 2 === 0 ? 0.08 : -0.04)));
    const variants = buildVariants(product);
    const stock = variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
    return {
      ...product,
      variants,
      stock,
      priceHistory: [
        { price: longAgoPrice, date: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 20) },
        { price: recentPrice, date: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 5) },
        { price: product.price, date: now }
      ]
    };
  });

  for (const product of seedProducts) {
    await Product.updateOne(
      { name: product.name, brand: product.brand },
      { $setOnInsert: product },
      { upsert: true }
    );
  }

  const adminPassword = await bcrypt.hash("haroun3009", 10);
  const userPassword = await bcrypt.hash("user123", 10);

  const existingUsers = await User.find(
    { email: { $in: ["dekoumi.haroun@gmail.com", "user@demo.com"] } },
    { email: 1 }
  );
  const existingEmails = new Set(existingUsers.map((user) => user.email));

  const usersToInsert = [];
  if (!existingEmails.has("dekoumi.haroun@gmail.com")) {
    usersToInsert.push({
      name: "Haroun",
      email: "dekoumi.haroun@gmail.com",
      password: adminPassword,
      role: "admin"
    });
  }
  if (!existingEmails.has("user@demo.com")) {
    usersToInsert.push({
      name: "User",
      email: "user@demo.com",
      password: userPassword,
      role: "user"
    });
  }

  if (usersToInsert.length > 0) {
    await User.insertMany(usersToInsert);
  }

  console.log("Seed complete");
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
