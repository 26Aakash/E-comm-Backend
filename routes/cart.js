const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const auth = require('../middleware/auth');

const router = express.Router();

// GET /cart - Get current user's cart
router.get('/', auth, async (req, res) => {
  try {
    const cartItems = await Cart.find({ userId: req.user._id })
      .populate('productId', 'name description price image category stock isActive')
      .sort({ createdAt: -1 });

    // Filter out items with inactive products
    const activeCartItems = cartItems.filter(item => item.productId && item.productId.isActive);

    // Calculate totals
    const subtotal = activeCartItems.reduce((total, item) => {
      return total + (item.quantity * item.productId.price);
    }, 0);

    const totalItems = activeCartItems.reduce((total, item) => total + item.quantity, 0);

    res.json({
      cartItems: activeCartItems,
      summary: {
        totalItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        itemCount: activeCartItems.length
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({ message: 'Server error while fetching cart' });
  }
});

// POST /cart/add - Add product to cart
router.post('/add', auth, async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    // Validate input
    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required' });
    }

    if (quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    // Check if product exists and is active
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (!product.isActive) {
      return res.status(400).json({ message: 'Product is not available' });
    }

    // Check stock availability
    if (product.stock < quantity) {
      return res.status(400).json({ 
        message: `Only ${product.stock} items available in stock` 
      });
    }

    // Check if item already exists in cart
    const existingCartItem = await Cart.findOne({
      userId: req.user._id,
      productId: productId
    });

    if (existingCartItem) {
      // Update quantity
      const newQuantity = existingCartItem.quantity + quantity;
      
      // Check stock again with new quantity
      if (product.stock < newQuantity) {
        return res.status(400).json({ 
          message: `Only ${product.stock} items available in stock. You already have ${existingCartItem.quantity} in your cart.` 
        });
      }

      existingCartItem.quantity = newQuantity;
      await existingCartItem.save();
      await existingCartItem.populate('productId', 'name description price image category stock isActive');

      res.json({
        message: 'Cart item quantity updated',
        cartItem: existingCartItem
      });
    } else {
      // Create new cart item
      const cartItem = new Cart({
        userId: req.user._id,
        productId: productId,
        quantity: quantity
      });

      await cartItem.save();
      await cartItem.populate('productId', 'name description price image category stock isActive');

      res.status(201).json({
        message: 'Product added to cart',
        cartItem
      });
    }
  } catch (error) {
    console.error('Add to cart error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Product already in cart' });
    }
    res.status(500).json({ message: 'Server error while adding to cart' });
  }
});

// PUT /cart/update/:id - Update cart item quantity
router.put('/update/:id', auth, async (req, res) => {
  try {
    const { quantity } = req.body;
    const cartItemId = req.params.id;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    const cartItem = await Cart.findOne({
      _id: cartItemId,
      userId: req.user._id
    }).populate('productId', 'name description price image category stock isActive');

    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    // Check stock availability
    if (cartItem.productId.stock < quantity) {
      return res.status(400).json({ 
        message: `Only ${cartItem.productId.stock} items available in stock` 
      });
    }

    cartItem.quantity = quantity;
    await cartItem.save();

    res.json({
      message: 'Cart item updated',
      cartItem
    });
  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({ message: 'Server error while updating cart' });
  }
});

// DELETE /cart/remove/:id - Remove product from cart
router.delete('/remove/:id', auth, async (req, res) => {
  try {
    const cartItemId = req.params.id;

    const cartItem = await Cart.findOneAndDelete({
      _id: cartItemId,
      userId: req.user._id
    });

    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    res.json({ message: 'Product removed from cart' });
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ message: 'Server error while removing from cart' });
  }
});

// DELETE /cart/clear - Clear entire cart
router.delete('/clear', auth, async (req, res) => {
  try {
    await Cart.deleteMany({ userId: req.user._id });

    res.json({ message: 'Cart cleared successfully' });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({ message: 'Server error while clearing cart' });
  }
});

// GET /cart/count - Get cart item count
router.get('/count', auth, async (req, res) => {
  try {
    const count = await Cart.countDocuments({ userId: req.user._id });
    res.json({ count });
  } catch (error) {
    console.error('Get cart count error:', error);
    res.status(500).json({ message: 'Server error while getting cart count' });
  }
});

module.exports = router;
