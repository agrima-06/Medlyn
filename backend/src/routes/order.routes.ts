import { Router } from 'express';
import { placeOrder, getOrders, updateOrderStatus } from '../controllers/order.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.post('/', authenticate, authorize(['RETAILER']), placeOrder);
router.get('/', authenticate, getOrders);
router.patch('/:order_id/status', authenticate, authorize(['WHOLESALER', 'ADMIN']), updateOrderStatus);

export default router;
