import SalesOrder from '../models/SalesOrder.js';
import Product from '../models/Product.js';

// Generate order number
const generateOrderNumber = async () => {
  const date = new Date();
  const year = date.getFullYear().toString().substr(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');

  // Get count of orders for this month
  const count = await SalesOrder.countDocuments({
    createdAt: {
      $gte: new Date(date.getFullYear(), date.getMonth(), 1),
      $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1)
    }
  });

  // Format: SO-YY-MM-XXXX
  return `SO-${year}-${month}-${(count + 1).toString().padStart(4, '0')}`;
};

// @desc    Get all sales orders
// @route   GET /api/sales-orders
// @access  Private
export const getSalesOrders = async (req, res) => {
  try {
    const { search, status, dateRange } = req.query;

    // Build query
    const query = { createdBy: req.user._id };

    // Add search filter
    if (search) {
      query.$or = [
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } },
        { orderNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Add status filter
    if (status && status !== 'all') {
      query.status = status;
    }

    // Add date range filter
    if (dateRange) {
      const today = new Date();
      let startDate;

      switch (dateRange) {
        case 'today':
          startDate = new Date(today.setHours(0, 0, 0, 0));
          query.orderDate = { $gte: startDate };
          break;
        case 'week':
          startDate = new Date(today.setDate(today.getDate() - 7));
          query.orderDate = { $gte: startDate };
          break;
        case 'month':
          startDate = new Date(today.setMonth(today.getMonth() - 1));
          query.orderDate = { $gte: startDate };
          break;
        case 'year':
          startDate = new Date(today.setFullYear(today.getFullYear() - 1));
          query.orderDate = { $gte: startDate };
          break;
      }
    }

    // Execute query
    const salesOrders = await SalesOrder.find(query).sort({ createdAt: -1 });

    res.json({ salesOrders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get sales order by ID
// @route   GET /api/sales-orders/:id
// @access  Private
export const getSalesOrderById = async (req, res) => {
  try {
    const salesOrder = await SalesOrder.findById(req.params.id);

    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    // Check if user owns this sales order
    if (salesOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to access this sales order' });
    }

    res.json(salesOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Create a new sales order
// @route   POST /api/sales-orders
// @access  Private
export const createSalesOrder = async (req, res) => {
  try {
    const {
      customer,
      orderDate,
      deliveryDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      shippingCost,
      total,
      notes,
      status,
      paymentStatus,
      shippingAddress,
      billingAddress
    } = req.body;

    // Generate order number
    const orderNumber = await generateOrderNumber();

    // Create sales order
    const salesOrder = await SalesOrder.create({
      orderNumber,
      customer,
      orderDate: orderDate || Date.now(),
      deliveryDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      shippingCost,
      total,
      notes,
      status: status || 'pending',
      paymentStatus: paymentStatus || 'pending',
      shippingAddress,
      billingAddress,
      createdBy: req.user._id
    });

    res.status(201).json(salesOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update sales order status
// @route   PATCH /api/sales-orders/:id/status
// @access  Private
export const updateSalesOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    // Find sales order
    const salesOrder = await SalesOrder.findById(req.params.id);

    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    // Check if user owns this sales order
    if (salesOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this sales order' });
    }

    // Check if status is changing to "delivered"
    const isBeingDelivered = status === 'delivered' && salesOrder.status !== 'delivered';

    // Update status
    salesOrder.status = status;

    // Save sales order
    const updatedSalesOrder = await salesOrder.save();

    // If the order is being marked as delivered, update product counts
    if (isBeingDelivered) {
      try {
        console.log(`Sales order ${salesOrder.orderNumber} marked as delivered. Updating product counts...`);

        // Process each item in the order
        for (const item of salesOrder.items) {
          // If the item has a product reference, update its stock
          if (item.product) {
            const productId = item.product.toString();
            const quantity = item.quantity;

            console.log(`Updating product ${productId}: Sold ${quantity} units`);

            // Find the product and update its stock
            const product = await Product.findById(productId);

            if (product) {
              // Increment the sold count (we'll add this field if it doesn't exist)
              product.soldCount = (product.soldCount || 0) + quantity;

              // Update the stock
              if (product.stock >= quantity) {
                product.stock -= quantity;
              } else {
                console.warn(`Warning: Product ${product.name} (${productId}) has insufficient stock. Current: ${product.stock}, Ordered: ${quantity}`);
                product.stock = 0; // Set to zero instead of negative
              }

              await product.save();
              console.log(`Updated product ${product.name}: New stock: ${product.stock}, Total sold: ${product.soldCount}`);
            } else {
              console.warn(`Product with ID ${productId} not found`);
            }
          } else {
            console.log(`Item ${item.name} has no product reference, skipping stock update`);
          }
        }

        console.log(`Completed product updates for sales order ${salesOrder.orderNumber}`);
      } catch (productError) {
        // Log the error but don't fail the status update
        console.error('Error updating product stock:', productError);
      }
    }

    res.json(updatedSalesOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update sales order payment status
// @route   PATCH /api/sales-orders/:id/payment-status
// @access  Private
export const updateSalesOrderPaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;

    // Find sales order
    const salesOrder = await SalesOrder.findById(req.params.id);

    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    // Check if user owns this sales order
    if (salesOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this sales order' });
    }

    // Update payment status
    salesOrder.paymentStatus = paymentStatus;

    // Save sales order
    const updatedSalesOrder = await salesOrder.save();

    res.json(updatedSalesOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete a sales order
// @route   DELETE /api/sales-orders/:id
// @access  Private
export const deleteSalesOrder = async (req, res) => {
  try {
    const salesOrder = await SalesOrder.findById(req.params.id);

    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    // Check if user owns this sales order
    if (salesOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this sales order' });
    }

    await salesOrder.deleteOne();

    res.json({ message: 'Sales order removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
