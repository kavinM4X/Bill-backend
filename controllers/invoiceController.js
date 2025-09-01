import Invoice from '../models/Invoice.js';

// Generate invoice number
const generateInvoiceNumber = async () => {
  const date = new Date();
  const year = date.getFullYear().toString().substr(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  
  // Get count of invoices for this month
  const count = await Invoice.countDocuments({
    createdAt: {
      $gte: new Date(date.getFullYear(), date.getMonth(), 1),
      $lt: new Date(date.getFullYear(), date.getMonth() + 1, 1)
    }
  });
  
  // Format: INV-YY-MM-XXXX
  return `INV-${year}-${month}-${(count + 1).toString().padStart(4, '0')}`;
};

// @desc    Get all invoices
// @route   GET /api/invoices
// @access  Private
export const getInvoices = async (req, res) => {
  try {
    const { search, status, dateRange } = req.query;
    
    // Build query
    const query = { createdBy: req.user._id };
    
    // Add search filter
    if (search) {
      query.$or = [
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } }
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
          query.issueDate = { $gte: startDate };
          break;
        case 'week':
          startDate = new Date(today.setDate(today.getDate() - 7));
          query.issueDate = { $gte: startDate };
          break;
        case 'month':
          startDate = new Date(today.setMonth(today.getMonth() - 1));
          query.issueDate = { $gte: startDate };
          break;
        case 'year':
          startDate = new Date(today.setFullYear(today.getFullYear() - 1));
          query.issueDate = { $gte: startDate };
          break;
      }
    }
    
    // Execute query
    const invoices = await Invoice.find(query).sort({ createdAt: -1 });
    
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get invoice by ID
// @route   GET /api/invoices/:id
// @access  Private
export const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Check if user owns this invoice
    if (invoice.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to access this invoice' });
    }
    
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Create a new invoice
// @route   POST /api/invoices
// @access  Private
export const createInvoice = async (req, res) => {
  try {
    const {
      customer,
      issueDate,
      dueDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      total,
      notes,
      status,
      paymentMethod
    } = req.body;
    
    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber();
    
    // Create invoice
    const invoice = await Invoice.create({
      invoiceNumber,
      customer,
      issueDate: issueDate || Date.now(),
      dueDate,
      items,
      subtotal,
      taxRate,
      taxAmount,
      total,
      notes,
      status: status || 'draft',
      paymentMethod,
      createdBy: req.user._id
    });
    
    res.status(201).json(invoice);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update invoice status
// @route   PATCH /api/invoices/:id/status
// @access  Private
export const updateInvoiceStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    // Find invoice
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Check if user owns this invoice
    if (invoice.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this invoice' });
    }
    
    // Update status
    invoice.status = status;
    
    // If status is paid, set payment date
    if (status === 'paid' && !invoice.paymentDate) {
      invoice.paymentDate = Date.now();
    }
    
    // Save invoice
    const updatedInvoice = await invoice.save();
    
    res.json(updatedInvoice);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete an invoice
// @route   DELETE /api/invoices/:id
// @access  Private
export const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }
    
    // Check if user owns this invoice
    if (invoice.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this invoice' });
    }
    
    await invoice.deleteOne();
    
    res.json({ message: 'Invoice removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
