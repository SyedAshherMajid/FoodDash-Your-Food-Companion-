import { Router } from 'express';
import { getProfile, updateProfile, addAddress, toggleFavourite, getAllUsers, adminUpdateUser, getAdminStats } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { updateProfileSchema, addAddressSchema } from '../utils/apiValidators';

const router = Router();

router.use(authenticate);

// Admin routes
router.get('/', authorize('admin'), getAllUsers);
router.get('/admin/stats', authorize('admin'), getAdminStats);
router.put('/:id', authorize('admin'), adminUpdateUser);

// Authenticated user routes
router.route('/profile')
  .get(getProfile)
  .put(validateRequest(updateProfileSchema), updateProfile);

router.post('/addresses', validateRequest(addAddressSchema), addAddress);
router.post('/favourites/:restaurantId', toggleFavourite);

export default router;
