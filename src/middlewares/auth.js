const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { AppError } = require('./errorHandler');

/**
 * Middleware para proteger rotas e garantir que o usuário está autenticado
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Verificar se o token JWT foi enviado no cabeçalho Authorization
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Você não está logado. Por favor, faça login para obter acesso.', 401));
    }

    // 2. Verificar/Decodificar o token JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'san_marino_secret_key_2026_super_secure_987654321');
    } catch (err) {
      return next(new AppError('Token de acesso inválido ou expirado. Por favor, faça login novamente.', 401));
    }

    // 3. Verificar se o usuário dono do token ainda existe no banco
    const currentUser = await userRepository.findById(decoded.id);
    if (!currentUser) {
      return next(new AppError('O usuário portador deste token não existe mais.', 401));
    }

    // 4. Injetar o usuário autenticado na requisição para uso nos controladores
    req.user = {
      id: currentUser.id,
      name: currentUser.name,
      username: currentUser.username,
      role: currentUser.role
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware para restringir o acesso apenas a determinados níveis de acesso (roles)
 * Ex: restrictTo('ADMIN', 'SINDICO')
 */
const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    // req.user foi injetado pelo middleware 'protect' executado anteriormente
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError('Você não tem permissão para executar esta ação.', 403));
    }
    next();
  };
};

module.exports = {
  protect,
  restrictTo
};
