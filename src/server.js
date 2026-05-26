const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const dotenv = require('dotenv');

// Carregar variáveis de ambiente
dotenv.config();

const db = require('./config/database');
const { errorHandler, AppError } = require('./middlewares/errorHandler');

const apiRouter = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Configurar Pipeline de Middlewares Globais
app.use(cors());
app.use(express.json({ limit: '10mb' })); // limite estendido para upload de fotos em Base64
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logger HTTP para desenvolvimento
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Servir arquivos estáticos do Frontend SPA
app.use(express.static(path.join(__dirname, 'public')));

// Inicializar rotas de teste rápidas
app.get('/ping', (req, res) => {
  res.status(200).json({ status: 'success', message: 'Sistema de Portaria San Marino Ativo!', timestamp: new Date() });
});

// Registrar rotas principais da API
app.use('/api', apiRouter);

// Capturar rotas não encontradas (404)
app.all('*', (req, res, next) => {
  next(new AppError(`Não foi possível encontrar a rota ${req.originalUrl} neste servidor!`, 404));
});

// Conectar middleware global de tratamento de erros
app.use(errorHandler);

// Inicializar Banco de Dados e então subir o Servidor
async function startServer() {
  try {
    await db.initialize();
    
    app.listen(PORT, () => {
      console.log(`===========================================================`);
      console.log(`   SISTEMA PORTARIA SAN MARINO - INICIALIZADO COM SUCESSO  `);
      console.log(`   Modo: ${process.env.NODE_ENV}`);
      console.log(`   Porta: ${PORT}`);
      console.log(`   URL Local: http://localhost:${PORT}`);
      console.log(`===========================================================`);
    });
  } catch (error) {
    console.error('Falha grave na inicialização do servidor:', error);
    process.exit(1);
  }
}

startServer();
