const Product = require("../models/Product");

const buildFilters = (query) => {
  const filters = {};
  const brand = (query.brand || "").trim();
  const brands = (query.brands || "").trim();
  const tag = (query.tag || "").trim();
  const maxPrice = query.maxPrice;
  const minPrice = query.minPrice;
  const includeOutOfStock = query.includeOutOfStock === "true";

  if (brand) {
    filters.brand = brand;
  }

  if (brands) {
    const list = brands
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (list.length > 0) {
      filters.brand = { $in: list };
    }
  }

  if (tag) {
    filters.tags = tag;
  }

  if (maxPrice || minPrice) {
    filters.price = {};
    if (maxPrice) {
      filters.price.$lte = Number(maxPrice);
    }
    if (minPrice) {
      filters.price.$gte = Number(minPrice);
    }
  }

  if (!includeOutOfStock) {
    filters.stock = { $gt: 0 };
  }

  return filters;
};

const withTiming = async (work) => {
  const start = process.hrtime.bigint();
  const result = await work();
  const end = process.hrtime.bigint();
  const executionTimeMs = Number(end - start) / 1e6;
  return { result, executionTimeMs };
};

const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const respond = (res, data, meta, { devMode = false, wrap = false } = {}) => {
  if (devMode || wrap) {
    return res.json({ data, meta });
  }
  return res.json(data);
};

const normalizeSearchQuery = (value) =>
  value
    .replace(/(\S)-(\w)/g, "$1 -$2")
    .replace(/\s+/g, " ")
    .trim();

const buildPagination = (query) => {
  const hasPagination = query.page || query.limit;
  if (!hasPagination) {
    return { hasPagination: false, page: 1, limit: null, skip: 0 };
  }

  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (Number.isNaN(page) || page < 1) page = 1;
  if (Number.isNaN(limit) || limit < 1) limit = 12;
  if (limit > 50) limit = 50;

  const skip = (page - 1) * limit;
  return { hasPagination: true, page, limit, skip };
};

// Text Search with optional filters
exports.search = async (req, res) => {
  const rawQuery = (req.query.q || "").trim();
  const q = normalizeSearchQuery(rawQuery);
  const devMode = req.query.dev === "true";
  const strictMode = req.query.strict === "true";
  const pagination = buildPagination(req.query);

  if (!q) {
    return res.status(400).json({ message: "Query (q) is required" });
  }

  const filters = buildFilters(req.query);
  const match = { $text: { $search: q }, ...filters };

  const basePipeline = [
    { $match: match },
    { $addFields: { score: { $meta: "textScore" } } },
    { $sort: { score: -1, price: 1 } }
  ];

  const projection = {
    name: 1,
    brand: 1,
    description: 1,
    price: 1,
    specs: 1,
    tags: 1,
    rating: 1,
    sales: 1,
    stock: 1,
    imageUrl: 1,
    priceHistory: 1,
    score: 1,
    createdAt: 1
  };

  if (pagination.hasPagination) {
    const { result, executionTimeMs } = await withTiming(() =>
      Product.aggregate([
        ...basePipeline,
        {
          $facet: {
            data: [
              { $skip: pagination.skip },
              { $limit: pagination.limit },
              { $project: projection }
            ],
            total: [{ $count: "count" }]
          }
        }
      ])
    );

    const data = result?.[0]?.data || [];
    const total = result?.[0]?.total?.[0]?.count || 0;
    let totalPages = pagination.limit ? Math.max(1, Math.ceil(total / pagination.limit)) : 1;

    const hasNegation = /(^|\s)-\w/.test(q);
    const tokens = q
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token && !token.startsWith("-"));

    const canFallback =
      !strictMode &&
      data.length === 0 &&
      tokens.length > 0 &&
      tokens.every((token) => !token.includes('"')) &&
      !hasNegation;

    if (canFallback) {
      const regexes = tokens.map((token) => {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`^${escaped}`, "i");
      });

      const fallbackFilters = {
        ...filters,
        $and: regexes.map((regex) => ({
          $or: [{ name: { $regex: regex } }, { brand: { $regex: regex } }]
        }))
      };

      const { result: fallbackResult, executionTimeMs: fallbackTime } = await withTiming(() =>
        Promise.all([
          Product.find(fallbackFilters)
            .sort({ createdAt: -1 })
            .skip(pagination.skip)
            .limit(pagination.limit),
          Product.countDocuments(fallbackFilters)
        ])
      );

      const [fallbackData, fallbackTotal] = fallbackResult;
      totalPages = pagination.limit
        ? Math.max(1, Math.ceil(fallbackTotal / pagination.limit))
        : 1;

      return respond(
        res,
        fallbackData,
        {
          executionTimeMs: fallbackTime,
          count: fallbackData.length,
          total: fallbackTotal,
          page: pagination.page,
          limit: pagination.limit,
          totalPages,
          fallback: "prefix-regex"
        },
        { devMode, wrap: true }
      );
    }

    return respond(
      res,
      data,
      {
        executionTimeMs,
        count: data.length,
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages
      },
      { devMode, wrap: true }
    );
  }

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([...basePipeline, { $project: projection }])
  );

  const hasNegation = /(^|\s)-\w/.test(q);
  const tokens = q
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token && !token.startsWith("-"));

  const canFallback =
    !strictMode &&
    result.length === 0 &&
    tokens.length > 0 &&
    tokens.every((token) => !token.includes('"')) &&
    !hasNegation;

  if (canFallback) {
    const regexes = tokens.map((token) => {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`^${escaped}`, "i");
    });

    const fallbackFilters = {
      ...filters,
      $and: regexes.map((regex) => ({
        $or: [{ name: { $regex: regex } }, { brand: { $regex: regex } }]
      }))
    };

    const { result: fallbackResult, executionTimeMs: fallbackTime } = await withTiming(() =>
      Product.find(fallbackFilters).sort({ createdAt: -1 })
    );

    return respond(
      res,
      fallbackResult,
      { executionTimeMs: fallbackTime, count: fallbackResult.length, fallback: "prefix-regex" },
      { devMode }
    );
  }

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Filter Products
exports.filter = async (req, res) => {
  const devMode = req.query.dev === "true";
  const pagination = buildPagination(req.query);
  const filters = buildFilters(req.query);

  if (pagination.hasPagination) {
    const { result, executionTimeMs } = await withTiming(() =>
      Promise.all([
        Product.find(filters)
          .sort({ createdAt: -1 })
          .skip(pagination.skip)
          .limit(pagination.limit),
        Product.countDocuments(filters)
      ])
    );

    const [data, total] = result;
    const totalPages = pagination.limit ? Math.max(1, Math.ceil(total / pagination.limit)) : 1;

    return respond(
      res,
      data,
      {
        executionTimeMs,
        count: data.length,
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages
      },
      { devMode, wrap: true }
    );
  }

  const { result, executionTimeMs } = await withTiming(() =>
    Product.find(filters).sort({ createdAt: -1 })
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Prefix suggestions (top 5)
exports.suggest = async (req, res) => {
  const q = (req.query.q || "").trim();
  const devMode = req.query.dev === "true";
  let limit = parseInt(req.query.limit, 10);

  if (!q || q.length < 2) {
    return res.json([]);
  }

  if (Number.isNaN(limit) || limit < 1) limit = 5;
  if (limit > 10) limit = 10;

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`^${escaped}`, "i");
  const filters = buildFilters(req.query);

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([
      { $match: { ...filters, $or: [{ name: { $regex: regex } }, { brand: { $regex: regex } }] } },
      {
        $addFields: {
          score: {
            $add: [
              { $cond: [{ $regexMatch: { input: "$name", regex } }, 5, 0] },
              { $cond: [{ $regexMatch: { input: "$brand", regex } }, 2, 0] },
              { $ifNull: ["$rating.avg", 0] }
            ]
          }
        }
      },
      { $sort: { score: -1, "sales.sold": -1, name: 1 } },
      { $project: { name: 1, brand: 1, price: 1, imageUrl: 1, score: 1 } },
      { $limit: limit }
    ])
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Top Products by sales
exports.topProducts = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.find().sort({ "sales.sold": -1 }).limit(10)
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Get Product by ID
exports.getById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  if ((!product.variants || product.variants.length === 0) && product.specs?.storage?.length) {
    const storages = product.specs.storage.filter(Boolean);
    if (storages.length > 0) {
      const totalStock = Number.isFinite(product.stock) ? product.stock : 0;
      const baseStock = storages.length ? Math.floor(totalStock / storages.length) : 0;
      let remaining = totalStock;
      product.variants = storages.map((storage, index) => {
        const isLast = index === storages.length - 1;
        const stock = isLast ? remaining : baseStock;
        remaining -= stock;
        return { color: "Standard", storage, stock, imageUrl: product.imageUrl || "" };
      });
      await product.save();
    }
  }
  return res.json(product);
};

// Top Rated Products
exports.topRated = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([
      {
        $addFields: {
          ratingScore: {
            $cond: [
              { $gt: ["$rating.count", 0] },
              { $multiply: ["$rating.avg", "$rating.count"] },
              0
            ]
          }
        }
      },
      { $sort: { ratingScore: -1, "rating.avg": -1 } },
      { $limit: 10 },
      {
        $project: {
          name: 1,
          brand: 1,
          description: 1,
          price: 1,
          specs: 1,
          tags: 1,
          rating: 1,
          sales: 1,
          stock: 1,
          imageUrl: 1,
          priceHistory: 1,
          createdAt: 1
        }
      }
    ])
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Low Stock Alert
exports.lowStock = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.find({ stock: { $lt: 5 } }).sort({ stock: 1 })
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Admin Add Product
exports.addProduct = async (req, res) => {
  const product = new Product(req.body);
  await product.save();
  return res.json(product);
};

// Admin Update Product
exports.updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  Object.keys(req.body || {}).forEach((key) => {
    product[key] = req.body[key];
  });

  await product.save();
  return res.json(product);
};

// Admin Delete Product
exports.deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  await product.deleteOne();
  return res.json({ message: "Deleted" });
};

// Checkout (decrease variant + product stock)
exports.checkout = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const receipt = [];
    let total = 0;

    for (const item of items) {
      const productId = item.productId || item.id;
      const variantId = item.variantId || item.variant;
      const quantity = Number.parseInt(item.quantity, 10);

      if (!productId) {
        throw createError(400, "Product id is required");
      }
      if (!Number.isFinite(quantity) || quantity < 1) {
        throw createError(400, "Invalid quantity");
      }

      const product = await Product.findById(productId);
      if (!product) {
        throw createError(404, "Product not found");
      }

      if (product.variants?.length) {
        if (!variantId) {
          throw createError(400, "Variant is required for this product");
        }
        const variant = product.variants.id(variantId);
        if (!variant) {
          throw createError(404, "Variant not found");
        }
        if ((variant.stock || 0) < quantity) {
          throw createError(
            400,
            `Only ${variant.stock} left for ${product.name} (${variant.color} ${variant.storage})`
          );
        }
        variant.stock = (variant.stock || 0) - quantity;
      } else {
        if ((product.stock || 0) < quantity) {
          throw createError(400, `Only ${product.stock} left for ${product.name}`);
        }
        product.stock = (product.stock || 0) - quantity;
      }

      product.sales = product.sales || { sold: 0 };
      product.sales.sold = (product.sales.sold || 0) + quantity;

      await product.save();

      const price = product.price || 0;
      const lineTotal = price * quantity;
      total += lineTotal;

      receipt.push({
        productId: product._id,
        variantId: variantId || null,
        quantity,
        price,
        lineTotal,
        stock: product.stock
      });
    }

    return res.json({ message: "Checkout complete", total, items: receipt });
  } catch (error) {
    console.error(error);
    const status = error.status || 500;
    return res.status(status).json({ message: error.message || "Checkout failed" });
  }
};

// Stats: Most popular brands + average price
exports.brandStats = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([
      {
        $group: {
          _id: "$brand",
          count: { $sum: 1 },
          totalSold: { $sum: "$sales.sold" },
          avgPrice: { $avg: "$price" }
        }
      },
      {
        $project: {
          _id: 0,
          brand: "$_id",
          count: 1,
          totalSold: 1,
          avgPrice: { $round: ["$avgPrice", 0] }
        }
      },
      { $sort: { totalSold: -1, count: -1 } }
    ])
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};

// Stats: Revenue Potential
exports.revenueStats = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ["$price", "$stock"] } },
          totalStock: { $sum: "$stock" },
          totalProducts: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          totalValue: { $round: ["$totalValue", 0] },
          totalStock: 1,
          totalProducts: 1
        }
      }
    ])
  );

  const payload = result[0] || { totalValue: 0, totalStock: 0, totalProducts: 0 };
  return respond(res, payload, { executionTimeMs }, { devMode });
};

// Stats: Price volatility
exports.priceVolatility = async (req, res) => {
  const devMode = req.query.dev === "true";

  const { result, executionTimeMs } = await withTiming(() =>
    Product.aggregate([
      {
        $project: {
          name: 1,
          brand: 1,
          price: 1,
          imageUrl: 1,
          priceHistory: 1,
          historyCount: { $size: "$priceHistory" },
          lastPrice: { $arrayElemAt: ["$priceHistory.price", -1] },
          prevPrice: { $arrayElemAt: ["$priceHistory.price", -2] }
        }
      },
      {
        $addFields: {
          priceChangePct: {
            $cond: [
              {
                $and: [
                  { $gt: ["$historyCount", 1] },
                  { $gt: ["$prevPrice", 0] }
                ]
              },
              {
                $multiply: [
                  { $divide: [{ $subtract: ["$lastPrice", "$prevPrice"] }, "$prevPrice"] },
                  100
                ]
              },
              0
            ]
          }
        }
      },
      { $sort: { priceChangePct: 1 } }
    ])
  );

  return respond(res, result, { executionTimeMs, count: result.length }, { devMode });
};
