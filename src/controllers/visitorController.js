const visitorRepository = require('../repositories/visitorRepository');
const Visitor = require('../models/Visitor');
const { AppError } = require('../middlewares/errorHandler');

const visitorController = {
  /**
   * Listar todos os acessos de visitantes/prestadores com suporte a busca e filtros
   */
  async getAll(req, res, next) {
    try {
      const { q, type, active } = req.query;
      const isActiveOnly = active === 'true';

      const visitors = await visitorRepository.search(q, type, isActiveOnly);

      res.status(200).json({
        status: 'success',
        results: visitors.length,
        data: { visitors }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Obter um registro de acesso individual pelo ID
   */
  async getOne(req, res, next) {
    try {
      const visitor = await visitorRepository.findById(req.params.id);

      if (!visitor) {
        return next(new AppError('Registro de acesso não encontrado.', 404));
      }

      res.status(200).json({
        status: 'success',
        data: { visitor }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Registrar a ENTRADA de um visitante ou prestador de serviço
   */
  async registerEntry(req, res, next) {
    try {
      const { name, document, phone, type, company, targetBlock, targetApartment, authorizedBy } = req.body;

      // 1. Verificar se esse visitante já está registrado como ATIVO dentro do condomínio (para evitar duplo cadastro de entrada)
      const activeVisitors = await visitorRepository.findActive();
      const isAlreadyInside = activeVisitors.some(v => v.document === document.trim());
      
      if (isAlreadyInside) {
        return next(new AppError(`O visitante/prestador com documento ${document} já se encontra dentro do condomínio.`, 400));
      }

      // 2. Instanciar a entidade definindo carimbo de data/hora automático e o operador logado
      const newVisitor = new Visitor({
        name,
        document,
        phone,
        type,
        company,
        targetBlock,
        targetApartment,
        authorizedBy,
        entryTime: new Date().toISOString(),
        exitTime: null,
        operatorName: req.user ? req.user.name : 'Sistema'
      });

      // 3. Persistir
      const savedVisitor = await visitorRepository.create(newVisitor);

      res.status(201).json({
        status: 'success',
        data: { visitor: savedVisitor }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Registrar a SAÍDA de um visitante ou prestador de serviço (dar baixa)
   */
  async registerExit(req, res, next) {
    try {
      const { id } = req.params;

      // 1. Buscar registro de acesso
      const visitor = await visitorRepository.findById(id);
      if (!visitor) {
        return next(new AppError('Registro de acesso não encontrado.', 404));
      }

      // 2. Verificar se já foi dada baixa na saída
      if (visitor.exitTime) {
        return next(new AppError('A saída deste visitante/prestador já foi registrada anteriormente.', 400));
      }

      // 3. Atualizar com carimbo de saída atual
      const updatedVisitor = await visitorRepository.update(id, {
        exitTime: new Date().toISOString()
      });

      res.status(200).json({
        status: 'success',
        data: { visitor: updatedVisitor }
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = visitorController;
