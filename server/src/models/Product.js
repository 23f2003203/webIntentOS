const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0, index: true },
    originalPrice: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ['Laptops', 'Smartphones', 'Headphones', 'Accessories'],
      index: true,
    },
    image: { type: String, required: true },
    specifications: {
      ram: { type: String, default: '' },
      ramGB: { type: Number, default: 0 },
      storage: { type: String, default: '' },
      storageGB: { type: Number, default: 0 },
      processor: { type: String, default: '' },
      display: { type: String, default: '' },
      battery: { type: String, default: '' },
      connectivity: { type: String, default: '' },
      weight: { type: String, default: '' },
      highlights: [{ type: String }],
    },
    stock: { type: Number, required: true, min: 0, default: 10 },
    rating: { type: Number, min: 0, max: 5, default: 4.5 },
    reviewsCount: { type: Number, default: 120 },
    availability: {
      type: String,
      enum: ['In Stock', 'Low Stock', 'Out of Stock'],
      default: 'In Stock',
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('Product', productSchema);
