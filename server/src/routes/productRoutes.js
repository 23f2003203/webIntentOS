const express = require('express');
const Product = require('../models/Product');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, category, brand, minPrice, maxPrice, sort = 'rating' } = req.query;
    const filter = {};

    if (category && category !== 'All') filter.category = category;
    if (brand && brand !== 'All') filter.brand = brand;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { brand: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
      ];
    }

    let sortObj = { rating: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };

    const products = await Product.find(filter).sort(sortObj).lean();
    const brands = await Product.distinct('brand');
    const categories = await Product.distinct('category');

    return sendSuccess(res, { products, brands, categories });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return sendError(res, 'Product not found', 404);
    return sendSuccess(res, { product });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
