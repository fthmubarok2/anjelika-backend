const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const ibuController = require('../controllers/ibuController');
const driverController = require('../controllers/driverController');

const verifySession = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

// === AUTH ROUTES ===
router.post('/auth/register/ibu', ibuController.registerIbu);
router.post('/auth/register/driver', driverController.registerDriver);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authController.logout);

// === ADMIN ROUTES ===
router.post('/admin/register/ibu', verifySession, allowRoles('admin'), adminController.registerIbuByAdmin);
router.post('/admin/register/driver', verifySession, allowRoles('admin'), adminController.registerDriverByAdmin);

router.get('/admin/users', verifySession, allowRoles('admin'), adminController.getAllUsers);
router.get('/admin/users/pending', verifySession, allowRoles('admin'), adminController.getPendingUsers);
router.get('/admin/users/:id', verifySession, allowRoles('admin'), adminController.getUserById);
router.get('/admin/users/role/:role', verifySession, allowRoles('admin'), adminController.getUsersByRole);

router.patch('/admin/users/:id', verifySession, allowRoles('admin'), adminController.updateUserById);
router.patch('/admin/users/:id/approve', verifySession, allowRoles('admin'), adminController.approveUser);
router.patch('/admin/users/:id/reject', verifySession, allowRoles('admin'), adminController.rejectUser);

router.delete('/admin/users/:id', verifySession, allowRoles('admin'), adminController.deleteUser);
router.delete('/admin/users/', verifySession, allowRoles('admin'), adminController.deleteAllUsers);

// Admin Direct Routes
router.get('/admin/directs', verifySession, allowRoles('admin'), adminController.getAllDirects);
router.get('/admin/direct/:id', verifySession, allowRoles('admin'), adminController.getDetailDirectById); 
router.patch('/admin/direct/:id/verify', verifySession, allowRoles('admin'), adminController.verifyCompletion);
router.delete('/admin/direct/:id', verifySession, allowRoles('admin'), adminController.cancelDirect);

// === DRIVER ROUTES ===
router.get('/driver/profile', verifySession, allowRoles('driver'), driverController.getProfileDriver);
router.patch('/driver/profile', verifySession, allowRoles('driver'), driverController.updateProfileDriver);

// Driver Direct Routes
router.get('/driver/directs', verifySession, allowRoles('driver'), driverController.getIncomingDirects);
router.get('/driver/direct/:id', verifySession, allowRoles('driver'), driverController.getDetailDirectById); 
router.patch('/driver/direct/:id/accept', verifySession, allowRoles('driver'), driverController.acceptDirect);
router.patch('/driver/direct/:id/reject', verifySession, allowRoles('driver'), driverController.rejectDirect);
router.patch('/driver/direct/:id/status', verifySession, allowRoles('driver'), driverController.confirmDirectStep);

// === IBU ROUTES ===
router.get('/ibu/profile', verifySession, allowRoles('ibu'), ibuController.getProfileIbu);
router.patch('/ibu/profile', verifySession, allowRoles('ibu'), ibuController.updateProfileIbu);

// Ibu Direct Routes
router.post('/ibu/direct', verifySession, allowRoles('ibu'), ibuController.createDirect);
router.get('/ibu/direct/history', verifySession, allowRoles('ibu'), ibuController.getDirectHistory); // harus di atas
router.get('/ibu/direct/:id', verifySession, allowRoles('ibu'), ibuController.getDetailDirectById); 
router.delete('/ibu/direct/:id', verifySession, allowRoles('ibu'), ibuController.cancelDirect);

module.exports = router;
