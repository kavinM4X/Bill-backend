import Product from '../models/Product.js';

// @desc    Get all products
// @route   GET /api/products
// @access  Private
export const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;

    // Build query
    const query = {
      // Only return products created by the current user
      createdBy: req.user._id
    };

    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } }
      ];
    }

    // Add category filter
    if (category && category !== 'all') {
      query.category = category;
    }

    // Execute query
    const products = await Product.find(query).sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get product by ID
// @route   GET /api/products/:id
// @access  Private
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Private
export const createProduct = async (req, res) => {
  try {
    const { name, description, category, price, stock, sku } = req.body;

    // Generate a unique SKU if not provided
    let productSku = sku;
    if (!productSku) {
      // Generate a random SKU based on product name and timestamp
      const timestamp = new Date().getTime().toString().slice(-6);
      const namePrefix = name.slice(0, 3).toUpperCase();
      productSku = `${namePrefix}-${timestamp}`;

      // Check if generated SKU already exists
      const existingProduct = await Product.findOne({ sku: productSku });
      if (existingProduct) {
        // Add a random number if SKU already exists
        productSku = `${namePrefix}-${timestamp}-${Math.floor(Math.random() * 100)}`;
      }
    } else {
      // Check if provided SKU already exists
      const existingProduct = await Product.findOne({ sku: productSku });
      if (existingProduct) {
        return res.status(400).json({ error: 'Product with this SKU already exists' });
      }
    }

    // Create product
    const product = await Product.create({
      name,
      description,
      category,
      price,
      stock,
      sku: productSku,
      createdBy: req.user._id
    });

    res.status(201).json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private
export const updateProduct = async (req, res) => {
  try {
    const { name, description, category, price, stock, sku } = req.body;

    // Find product (ensure it belongs to the current user)
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check if SKU already exists (if changed)
    if (sku && sku !== product.sku) {
      const existingProduct = await Product.findOne({ sku });
      if (existingProduct) {
        return res.status(400).json({ error: 'Product with this SKU already exists' });
      }
    }

    // Update fields
    product.name = name || product.name;
    product.description = description || product.description;
    product.category = category || product.category;
    product.price = price !== undefined ? price : product.price;
    product.stock = stock !== undefined ? stock : product.stock;
    product.sku = sku || product.sku;

    // Save product
    const updatedProduct = await product.save();

    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private
export const deleteProduct = async (req, res) => {
  try {
    // Find product (ensure it belongs to the current user)
    const product = await Product.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await product.deleteOne();

    res.json({ message: 'Product removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
