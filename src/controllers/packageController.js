const packageRepository = require('../repositories/packageRepository');
const Package = require('../models/Package');
const { AppError } = require('../middlewares/errorHandler');

const packageController = {
  /**
   * Listar todas as encomendas ou realizar buscas filtradas
   */
  async getAll(req, res, next) {
    try {
      const { q, status, category } = req.query;
      const packages = await packageRepository.search(q, status, category);

      res.status(200).json({
        status: 'success',
        results: packages.length,
        data: { packages }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Buscar uma encomenda pelo ID
   */
  async getOne(req, res, next) {
    try {
      const pkg = await packageRepository.findById(req.params.id);

      if (!pkg) {
        return next(new AppError('Encomenda não encontrada.', 404));
      }

      res.status(200).json({
        status: 'success',
        data: { package: pkg }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Registrar o RECEBIMENTO de uma nova encomenda na portaria
   */
  async receive(req, res, next) {
    try {
      const { recipientName, block, apartment, category, trackingCode, photoPath } = req.body;

      // 1. Instanciar a entidade para aplicar validação padrão de domínio
      const newPackage = new Package({
        recipientName,
        block,
        apartment,
        category,
        trackingCode,
        photoPath: photoPath || '', // Imagem da etiqueta tirada pela webcam
        status: 'PENDENTE',
        receivedAt: new Date().toISOString(),
        operatorName: req.user ? req.user.name : 'Sistema'
      });

      // 2. Salvar no banco
      const savedPackage = await packageRepository.create(newPackage);

      res.status(201).json({
        status: 'success',
        data: { package: savedPackage }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Registrar a RETIRADA da encomenda pelo morador (Entrega concluída)
   */
  async deliver(req, res, next) {
    try {
      const { id } = req.params;
      const { deliveredTo } = req.body; // Nome de quem retirou a encomenda (ex: morador próprio, filho, funcionário)

      // 1. Validar se o nome de quem retirou foi informado
      if (!deliveredTo || deliveredTo.trim().length < 2) {
        return next(new AppError('É obrigatório informar o nome legível de quem retirou a encomenda.', 400));
      }

      // 2. Buscar a encomenda
      const pkg = await packageRepository.findById(id);
      if (!pkg) {
        return next(new AppError('Encomenda não encontrada.', 404));
      }

      // 3. Verificar se já foi entregue anteriormente
      if (pkg.status === 'ENTREGUE') {
        return next(new AppError('Esta encomenda já foi retirada anteriormente.', 400));
      }

      // 4. Efetuar a entrega
      const updatedPackage = await packageRepository.update(id, {
        status: 'ENTREGUE',
        deliveredAt: new Date().toISOString(),
        deliveredTo: deliveredTo.trim(),
        operatorName: req.user ? req.user.name : pkg.operatorName // atualiza com o porteiro que efetuou a entrega
      });

      res.status(200).json({
        status: 'success',
        data: { package: updatedPackage }
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = packageController;
