import express from 'express';
import { 
  getSalesOrders, 
  getSalesOrderById, 
  createSalesOrder, 
  updateSalesOrderStatus, 
  updateSalesOrderPaymentStatus, 
  deleteSalesOrder 
} from '../controllers/salesOrderController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getSalesOrders)
  .post(createSalesOrder);

router.route('/:id')
  .get(getSalesOrderById)
  .delete(deleteSalesOrder);

router.patch('/:id/status', updateSalesOrderStatus);
router.patch('/:id/payment-status', updateSalesOrderPaymentStatus);

export default router;
