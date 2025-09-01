import PurchaseOrder from '../models/PurchaseOrder.js';

// Generate order number
const generateOrderNumber = async () => {
  const date = new Date();
  const year = date.getFullYear().toString().substr(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  
  // Get count of orders for this month
  const count = await PurchaseOrder.countDocuments({
    createdAt: {
      $gte: new Date(date.getFullYear(), date.getMonth(), 1),
      $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1)
    }
  });
  
  // Format: PO-YY-MM-XXXX
  return `PO-${year}-${month}-${(count + 1).toString().padStart(4, '0')}`;
};

// @desc    Get all purchase orders
// @route   GET /api/purchase-orders
// @access  Private
export const getPurchaseOrders = async (req, res) => {
  try {
    const { search, status, dateRange } = req.query;
    
    // Build query
    const query = { createdBy: req.user._id };
    
    // Add search filter
    if (search) {
      query.$or = [
        { 'vendor.name': { $regex: search, $options: 'i' } },
        { 'vendor.email': { $regex: search, $options: 'i' } },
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
    const purchaseOrders = await PurchaseOrder.find(query).sort({ createdAt: -1 });
    
    res.json({ purchaseOrders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get purchase order by ID
// @route   GET /api/purchase-orders/:id
// @access  Private
export const getPurchaseOrderById = async (req, res) => {
  try {
    const purchaseOrder = await PurchaseOrder.findById(req.params.id);
    
    if (!purchaseOrder) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Check if user owns this purchase order
    if (purchaseOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to access this purchase order' });
    }
    
    res.json(purchaseOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Create a new purchase order
// @route   POST /api/purchase-orders
// @access  Private
export const createPurchaseOrder = async (req, res) => {
  try {
    const {
      vendor,
      orderDate,
      deliveryDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      total,
      notes,
      status,
      paymentStatus,
      shippingAddress,
      billingAddress,
      paymentTerms,
      paymentMethod
    } = req.body;
    
    // Generate order number
    const orderNumber = await generateOrderNumber();
    
    // Create purchase order
    const purchaseOrder = await PurchaseOrder.create({
      orderNumber,
      vendor,
      orderDate: orderDate || Date.now(),
      deliveryDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      total,
      notes,
      status: status || 'pending',
      paymentStatus: paymentStatus || 'pending',
      shippingAddress,
      billingAddress,
      paymentTerms,
      paymentMethod,
      createdBy: req.user._id
    });
    
    res.status(201).json(purchaseOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update purchase order status
// @route   PATCH /api/purchase-orders/:id/status
// @access  Private
export const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    // Find purchase order
    const purchaseOrder = await PurchaseOrder.findById(req.params.id);
    
    if (!purchaseOrder) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Check if user owns this purchase order
    if (purchaseOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this purchase order' });
    }
    
    // Update status
    purchaseOrder.status = status;
    
    // Save purchase order
    const updatedPurchaseOrder = await purchaseOrder.save();
    
    res.json(updatedPurchaseOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update purchase order payment status
// @route   PATCH /api/purchase-orders/:id/payment-status
// @access  Private
export const updatePurchaseOrderPaymentStatus = async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    
    // Find purchase order
    const purchaseOrder = await PurchaseOrder.findById(req.params.id);
    
    if (!purchaseOrder) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Check if user owns this purchase order
    if (purchaseOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this purchase order' });
    }
    
    // Update payment status
    purchaseOrder.paymentStatus = paymentStatus;
    
    // Save purchase order
    const updatedPurchaseOrder = await purchaseOrder.save();
    
    res.json(updatedPurchaseOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete a purchase order
// @route   DELETE /api/purchase-orders/:id
// @access  Private
export const deletePurchaseOrder = async (req, res) => {
  try {
    const purchaseOrder = await PurchaseOrder.findById(req.params.id);
    
    if (!purchaseOrder) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Check if user owns this purchase order
    if (purchaseOrder.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this purchase order' });
    }
    
    await purchaseOrder.deleteOne();
    
    res.json({ message: 'Purchase order removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};