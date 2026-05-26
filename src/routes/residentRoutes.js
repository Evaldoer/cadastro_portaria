const express = require('express');
const residentController = require('../controllers/residentController');
const { protect, restrictTo } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validation');

const router = express.Router();

// Todas as rotas de moradores exigem autenticação prévia
router.use(protect);

// Listar e buscar moradores (Liberado para Porteiros, Síndicos e Admins)
router.get('/', residentController.getAll);
router.get('/:id', residentController.getOne);

// Cadastro e Edição (Liberado para Porteiros, Síndicos e Admins)
router.post('/', validateBody('resident'), residentController.create);
router.patch('/:id', residentController.update);

// Apenas Exclusão permanece restrita ao ADMIN e SINDICO
router.delete('/:id', restrictTo('ADMIN', 'SINDICO'), residentController.delete);

module.exports = router;
