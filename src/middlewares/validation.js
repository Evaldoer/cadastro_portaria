const { AppError } = require('./errorHandler');
const User = require('../models/User');
const Resident = require('../models/Resident');
const Visitor = require('../models/Visitor');
const Package = require('../models/Package');

/**
 * Mapeamento de entidades para validação estática
 */
const ENTITY_VALIDATORS = {
  user: User.validate,
  resident: Resident.validate,
  visitor: Visitor.validate,
  package: Package.validate,
};

/**
 * Middleware Dinâmico para Validação de Entrada de Dados (Payloads)
 * Exemplo de uso: router.post('/', validateBody('resident'), residentController.create)
 */
const validateBody = (entityName) => {
  return (req, res, next) => {
    const validator = ENTITY_VALIDATORS[entityName];
    if (!validator) {
      return next(new AppError(`Validador para a entidade '${entityName}' não foi encontrado.`, 500));
    }

    const { isValid, errors } = validator(req.body);

    if (!isValid) {
      // Cria uma mensagem concatenada profissional e amigável
      const joinedMessage = errors.join(' | ');
      return res.status(400).json({
        status: 'fail',
        message: 'Dados de entrada inválidos.',
        errors // Retorna o array de erros completo para que o frontend exiba toasts detalhados
      });
    }

    next();
  };
};

module.exports = {
  validateBody
};
