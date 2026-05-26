const express = require('express');
const visitorController = require('../controllers/visitorController');
const { protect } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validation');

const router = express.Router();

// Todas as rotas de visitantes exigem autenticação
router.use(protect);

router.get('/', visitorController.getAll);
router.get('/:id', visitorController.getOne);

router.post('/', validateBody('visitor'), visitorController.registerEntry);
router.patch('/:id/exit', visitorController.registerExit);

module.exports = router;
