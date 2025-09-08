// Script to insert dummy products into MongoDB
const mongoose = require('mongoose');
const Product = require('./Product');
const dummyProducts = require('./dummyProducts');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/yourdbname';

async function seedProducts() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    await Product.deleteMany({}); // Optional: clear existing products
    await Product.insertMany(dummyProducts);
    console.log('Dummy products inserted successfully!');
    mongoose.disconnect();
  } catch (err) {
    console.error('Error inserting dummy products:', err);
    mongoose.disconnect();
  }
}

seedProducts();
