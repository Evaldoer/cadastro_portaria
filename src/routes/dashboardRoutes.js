const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// A rota de estatísticas exige que o operador esteja logado
router.get('/metrics', protect, dashboardController.getMetrics);

module.exports = router;
