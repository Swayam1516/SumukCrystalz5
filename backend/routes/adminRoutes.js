const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.use(authenticate, requireAdmin);

// Orders & Logistics
router.get('/orders', adminController.getAllOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);

// Inventory & Low Stock Alerts
router.get('/inventory/low-stock', adminController.getLowStockAlerts);

// Product Management (Full CRUD)
router.get('/products', adminController.getAllProducts);
router.post('/products', adminController.createProduct);
router.put('/products/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);

// Customers / Patrons
router.get('/customers', adminController.getCustomers);

// Modalities & Services
router.get('/services', adminController.getServices);
router.patch('/services/:id', adminController.updateServiceStatus);

// Announcements
router.get('/announcements', adminController.getAnnouncement);
router.post('/announcements', adminController.saveAnnouncement);

// Delivery & Store Settings
router.get('/delivery-settings', adminController.getDeliverySettings);
router.post('/delivery-settings', adminController.saveDeliverySettings);
router.get('/store-settings', adminController.getDeliverySettings);
router.post('/store-settings', adminController.saveDeliverySettings);

// Media upload helper for admin buckets (store-banners, service-images, testimonials, brand-assets)
router.post('/media/upload', adminController.uploadAdminMedia);

module.exports = router;
