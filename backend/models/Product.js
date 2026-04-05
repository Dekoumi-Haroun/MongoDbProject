const mongoose = require("mongoose");

const pricePointSchema = new mongoose.Schema(
  {
    price: { type: Number, required: true },
    date: { type: Date, default: Date.now }
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true, trim: true },
    storage: { type: String, required: true, trim: true },
    stock: { type: Number, default: 0, min: 0 },
    imageUrl: { type: String, default: "" }
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    specs: {
      ram: { type: String, default: "" },
      storage: { type: [String], default: [] },
      battery: { type: String, default: "" },
      display: { type: String, default: "" },
      chipset: { type: String, default: "" },
      camera: { type: String, default: "" }
    },
    tags: { type: [String], default: [] },
    rating: {
      avg: { type: Number, default: 0 },
      count: { type: Number, default: 0 }
    },
    sales: {
      sold: { type: Number, default: 0 }
    },
    stock: { type: Number, default: 0 },
    variants: { type: [variantSchema], default: [] },
    imageUrl: { type: String, default: "" },
    priceHistory: { type: [pricePointSchema], default: [] }
  },
  { timestamps: true }
);

productSchema.index({ name: "text", brand: "text", description: "text", tags: "text" });

productSchema.pre("save", function updatePriceHistory(next) {
  if ((!this.variants || this.variants.length === 0) && this.specs?.storage?.length) {
    const storages = this.specs.storage.filter(Boolean);
    if (storages.length > 0) {
      const totalStock = Number.isFinite(this.stock) ? this.stock : 0;
      const baseStock = storages.length ? Math.floor(totalStock / storages.length) : 0;
      let remaining = totalStock;
      this.variants = storages.map((storage, index) => {
        const isLast = index === storages.length - 1;
        const stock = isLast ? remaining : baseStock;
        remaining -= stock;
        return { color: "Standard", storage, stock, imageUrl: this.imageUrl || "" };
      });
    }
  }

  if (this.variants && this.variants.length > 0) {
    const total = this.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
    this.stock = total;
  }

  if (this.isNew && this.priceHistory.length === 0) {
    this.priceHistory.push({ price: this.price });
  }

  if (!this.isNew && this.isModified("price")) {
    this.priceHistory.push({ price: this.price });
  }

  next();
});

module.exports = mongoose.model("Product", productSchema);
