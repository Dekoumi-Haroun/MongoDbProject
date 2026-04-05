const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/productController");
const { protect, admin } = require("../middleware/authMiddleware");

router.get("/search", ctrl.search);
router.get("/suggest", ctrl.suggest);
router.get("/filter", ctrl.filter);
router.get("/top", ctrl.topProducts);
router.get("/top-rated", ctrl.topRated);
router.get("/low-stock", protect, admin, ctrl.lowStock);
router.get("/stats/brands", ctrl.brandStats);
router.get("/stats/revenue", ctrl.revenueStats);
router.get("/stats/price-volatility", ctrl.priceVolatility);
router.post("/checkout", ctrl.checkout);
router.get("/:id", ctrl.getById);

router.post("/add", protect, admin, ctrl.addProduct);
router.put("/:id", protect, admin, ctrl.updateProduct);
router.delete("/:delete", protect, admin, ctrl.deleteProduct);

module.exports = router;
