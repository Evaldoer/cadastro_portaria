const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const { AppError } = require('../middlewares/errorHandler');

/**
 * Utilitário para assinar tokens JWT
 */
const signToken = (id) => {
  return jwt.sign(
    { id }, 
    process.env.JWT_SECRET || 'san_marino_secret_key_2026_super_secure_987654321', 
    { expiresIn: '24h' } // Token expira em 1 dia
  );
};

const authController = {
  /**
   * Login do Operador/Administrador/Síndico
   */
  async login(req, res, next) {
    try {
      const { username, password } = req.body;

      // 1. Verificar se o nome de usuário e a senha foram fornecidos
      if (!username || !password) {
        return next(new AppError('Por favor, informe o usuário e a senha.', 400));
      }

      // 2. Buscar usuário no repositório
      const user = await userRepository.findByUsername(username);

      // 3. Verificar se o usuário existe e se a senha está correta
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return next(new AppError('Usuário ou senha incorretos.', 401));
      }

      // 4. Se tudo estiver correto, gerar o token JWT e responder
      const token = signToken(user.id);

      res.status(200).json({
        status: 'success',
        token,
        data: {
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            role: user.role
          }
        }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Retorna os dados do usuário autenticado no momento
   */
  async getMe(req, res, next) {
    try {
      // req.user já está disponível graças ao middleware 'protect'
      res.status(200).json({
        status: 'success',
        data: {
          user: req.user
        }
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = authController;
