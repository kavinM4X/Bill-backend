import Expense from '../models/Expense.js';

// @desc    Get all expenses
// @route   GET /api/expenses
// @access  Private
export const getExpenses = async (req, res) => {
  try {
    const { search, category, dateRange } = req.query;
    
    // Build query
    const query = { createdBy: req.user._id };
    
    // Add search filter
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'vendor.name': { $regex: search, $options: 'i' } }
      ];
    }
    
    // Add category filter
    if (category && category !== 'all') {
      query.category = category;
    }
    
    // Add date range filter
    if (dateRange) {
      const today = new Date();
      let startDate;
      
      switch (dateRange) {
        case 'today':
          startDate = new Date(today.setHours(0, 0, 0, 0));
          query.date = { $gte: startDate };
          break;
        case 'week':
          startDate = new Date(today.setDate(today.getDate() - 7));
          query.date = { $gte: startDate };
          break;
        case 'month':
          startDate = new Date(today.setMonth(today.getMonth() - 1));
          query.date = { $gte: startDate };
          break;
        case 'year':
          startDate = new Date(today.setFullYear(today.getFullYear() - 1));
          query.date = { $gte: startDate };
          break;
      }
    }
    
    // Execute query
    const expenses = await Expense.find(query).sort({ date: -1 });
    
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get expense by ID
// @route   GET /api/expenses/:id
// @access  Private
export const getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    // Check if user owns this expense
    if (expense.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to access this expense' });
    }
    
    res.json(expense);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Create a new expense
// @route   POST /api/expenses
// @access  Private
export const createExpense = async (req, res) => {
  try {
    const {
      title,
      amount,
      date,
      category,
      description,
      paymentMethod,
      reference,
      vendor,
      receipt,
      status
    } = req.body;
    
    // Create expense
    const expense = await Expense.create({
      title,
      amount,
      date: date || Date.now(),
      category,
      description,
      paymentMethod,
      reference,
      vendor,
      receipt,
      status: status || 'pending',
      createdBy: req.user._id
    });
    
    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Update an expense
// @route   PUT /api/expenses/:id
// @access  Private
export const updateExpense = async (req, res) => {
  try {
    const {
      title,
      amount,
      date,
      category,
      description,
      paymentMethod,
      reference,
      vendor,
      receipt,
      status
    } = req.body;
    
    // Find expense
    const expense = await Expense.findById(req.params.id);
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    // Check if user owns this expense
    if (expense.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to update this expense' });
    }
    
    // Update fields
    expense.title = title || expense.title;
    expense.amount = amount !== undefined ? amount : expense.amount;
    expense.date = date || expense.date;
    expense.category = category || expense.category;
    expense.description = description || expense.description;
    expense.paymentMethod = paymentMethod || expense.paymentMethod;
    expense.reference = reference || expense.reference;
    expense.vendor = vendor || expense.vendor;
    expense.receipt = receipt || expense.receipt;
    expense.status = status || expense.status;
    
    // Save expense
    const updatedExpense = await expense.save();
    
    res.json(updatedExpense);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
// @access  Private
export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    // Check if user owns this expense
    if (expense.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this expense' });
    }
    
    await expense.deleteOne();
    
    res.json({ message: 'Expense removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
