import express from 'express';
import { getMonthlyReport, getCategoryReport, getSummaryReport } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.get('/monthly/:year', getMonthlyReport);
router.get('/category/:year/:month?', getCategoryReport);
router.get('/summary/:year/:month?', getSummaryReport);

export default router;
