import express from 'express';
import { getInvoices, getInvoiceById, createInvoice, updateInvoiceStatus, deleteInvoice } from '../controllers/invoiceController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .get(getInvoices)
  .post(createInvoice);

router.route('/:id')
  .get(getInvoiceById)
  .delete(deleteInvoice);

router.patch('/:id/status', updateInvoiceStatus);

export default router;
