import Invoice from '../models/Invoice.js';
import Expense from '../models/Expense.js';
import SalesOrder from '../models/SalesOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';

// @desc    Get monthly report data
// @route   GET /api/reports/monthly/:year
// @access  Private
export const getMonthlyReport = async (req, res) => {
  try {
    const { year } = req.params;
    const yearNum = parseInt(year);
    
    // Validate year
    if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      return res.status(400).json({ error: 'Invalid year' });
    }
    
    // Initialize monthly data
    const monthlyData = Array(12).fill().map(() => ({
      revenue: 0,
      expenses: 0,
      profit: 0
    }));
    
    // Get all paid invoices for the year
    const invoices = await Invoice.find({
      createdBy: req.user._id,
      status: 'paid',
      issueDate: {
        $gte: new Date(yearNum, 0, 1),
        $lt: new Date(yearNum + 1, 0, 1)
      }
    });
    
    // Calculate monthly revenue
    invoices.forEach(invoice => {
      const month = new Date(invoice.issueDate).getMonth();
      monthlyData[month].revenue += invoice.total;
    });
    
    // Get all paid expenses for the year
    const expenses = await Expense.find({
      createdBy: req.user._id,
      status: 'paid',
      date: {
        $gte: new Date(yearNum, 0, 1),
        $lt: new Date(yearNum + 1, 0, 1)
      }
    });
    
    // Calculate monthly expenses
    expenses.forEach(expense => {
      const month = new Date(expense.date).getMonth();
      monthlyData[month].expenses += expense.amount;
    });
    
    // Calculate monthly profit
    monthlyData.forEach(month => {
      month.profit = month.revenue - month.expenses;
    });
    
    res.json(monthlyData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get category report data
// @route   GET /api/reports/category/:year/:month?
// @access  Private
export const getCategoryReport = async (req, res) => {
  try {
    const { year, month } = req.params;
    const yearNum = parseInt(year);
    const monthNum = month ? parseInt(month) - 1 : null; // 0-based month
    
    // Validate year
    if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      return res.status(400).json({ error: 'Invalid year' });
    }
    
    // Validate month if provided
    if (month && (isNaN(monthNum) || monthNum < 0 || monthNum > 11)) {
      return res.status(400).json({ error: 'Invalid month' });
    }
    
    // Set date range
    let startDate, endDate;
    if (monthNum !== null) {
      startDate = new Date(yearNum, monthNum, 1);
      endDate = new Date(yearNum, monthNum + 1, 0);
    } else {
      startDate = new Date(yearNum, 0, 1);
      endDate = new Date(yearNum, 11, 31);
    }
    
    // Get all expenses for the period
    const expenses = await Expense.find({
      createdBy: req.user._id,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    });
    
    // Group expenses by category
    const categoryData = {};
    expenses.forEach(expense => {
      const category = expense.category;
      if (!categoryData[category]) {
        categoryData[category] = 0;
      }
      categoryData[category] += expense.amount;
    });
    
    // Convert to array format for frontend
    const result = Object.entries(categoryData).map(([category, amount]) => ({
      category,
      amount
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Get summary report data
// @route   GET /api/reports/summary/:year/:month?
// @access  Private
export const getSummaryReport = async (req, res) => {
  try {
    const { year, month } = req.params;
    const yearNum = parseInt(year);
    const monthNum = month ? parseInt(month) - 1 : null; // 0-based month
    
    // Validate year
    if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      return res.status(400).json({ error: 'Invalid year' });
    }
    
    // Validate month if provided
    if (month && (isNaN(monthNum) || monthNum < 0 || monthNum > 11)) {
      return res.status(400).json({ error: 'Invalid month' });
    }
    
    // Set date range
    let startDate, endDate;
    if (monthNum !== null) {
      startDate = new Date(yearNum, monthNum, 1);
      endDate = new Date(yearNum, monthNum + 1, 0);
    } else {
      startDate = new Date(yearNum, 0, 1);
      endDate = new Date(yearNum, 11, 31);
    }
    
    // Get counts and totals
    const [
      invoiceCount,
      invoiceTotal,
      expenseCount,
      expenseTotal,
      salesOrderCount,
      purchaseOrderCount
    ] = await Promise.all([
      Invoice.countDocuments({
        createdBy: req.user._id,
        issueDate: { $gte: startDate, $lte: endDate }
      }),
      Invoice.aggregate([
        {
          $match: {
            createdBy: req.user._id,
            issueDate: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$total' }
          }
        }
      ]),
      Expense.countDocuments({
        createdBy: req.user._id,
        date: { $gte: startDate, $lte: endDate }
      }),
      Expense.aggregate([
        {
          $match: {
            createdBy: req.user._id,
            date: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$amount' }
          }
        }
      ]),
      SalesOrder.countDocuments({
        createdBy: req.user._id,
        orderDate: { $gte: startDate, $lte: endDate }
      }),
      PurchaseOrder.countDocuments({
        createdBy: req.user._id,
        orderDate: { $gte: startDate, $lte: endDate }
      })
    ]);
    
    // Calculate totals and profit
    const totalRevenue = invoiceTotal.length > 0 ? invoiceTotal[0].total : 0;
    const totalExpenses = expenseTotal.length > 0 ? expenseTotal[0].total : 0;
    const profit = totalRevenue - totalExpenses;
    
    res.json({
      invoiceCount,
      totalRevenue,
      expenseCount,
      totalExpenses,
      profit,
      salesOrderCount,
      purchaseOrderCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
