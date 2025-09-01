import express from 'express';
import { 
  getPurchaseOrders, 
  getPurchaseOrderById, 
  createPurchaseOrder, 
  updatePurchaseOrderStatus, 
  updatePurchaseOrderPaymentStatus, 
  deletePurchaseOrder 
} from '../controllers/purchaseOrderController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getPurchaseOrders)
  .post(createPurchaseOrder);

router.route('/:id')
  .get(getPurchaseOrderById)
  .delete(deletePurchaseOrder);

router.patch('/:id/status', updatePurchaseOrderStatus);
router.patch('/:id/payment-status', updatePurchaseOrderPaymentStatus);

export default router;
