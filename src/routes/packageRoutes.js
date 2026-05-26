const express = require('express');
const packageController = require('../controllers/packageController');
const { protect } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validation');

const router = express.Router();

// Todas as rotas de encomendas exigem autenticação
router.use(protect);

router.get('/', packageController.getAll);
router.get('/:id', packageController.getOne);

router.post('/', validateBody('package'), packageController.receive);
router.patch('/:id/deliver', packageController.deliver);

module.exports = router;
