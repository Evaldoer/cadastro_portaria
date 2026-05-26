/**
 * Classe personalizada para erros operacionais da aplicação
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Middleware Global de Tratamento de Erros do Express
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Registrar erro no console do servidor
  console.error(`[Server Error] [${req.method}] ${req.originalUrl}`);
  console.error(err.stack);

  // Resposta estruturada para o cliente
  res.status(err.statusCode).json({
    status: err.status,
    message: err.message || 'Ocorreu um erro interno no servidor.',
    // Enviar detalhes do stack trace apenas em ambiente de desenvolvimento
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = {
  AppError,
  errorHandler
};
