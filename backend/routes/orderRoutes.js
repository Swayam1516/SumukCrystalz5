const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const paymentController = require('../controllers/paymentController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { paymentLimiter } = require('../middleware/rateLimiter');

// Public/optional-auth checkout initialization endpoints enforcing server-side store_settings
router.post('/create-razorpay-order', optionalAuth, paymentLimiter, paymentController.createOrder);
router.post('/create-cod-order', optionalAuth, paymentLimiter, paymentController.createCodOrder);

router.use(authenticate);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);
router.post('/:id/cancel', orderController.cancelOrder);

module.exports = router;
