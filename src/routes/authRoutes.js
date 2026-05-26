const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// Rotas públicas
router.post('/login', authController.login);

// Rotas protegidas
router.get('/me', protect, authController.getMe);

module.exports = router;
