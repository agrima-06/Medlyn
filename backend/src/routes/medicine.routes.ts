import { Router } from 'express';
import { searchMedicines, addMedicine, updateStock } from '../controllers/medicine.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.get('/search', authenticate, searchMedicines);
router.post('/', authenticate, authorize(['ADMIN']), addMedicine);
router.post('/stock', authenticate, authorize(['WHOLESALER']), updateStock);

export default router;
