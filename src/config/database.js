const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Garantir que as variáveis de ambiente sejam carregadas
dotenv.config();

const DATA_DIR = path.resolve(process.env.DATA_PATH || path.join(__dirname, '../data'));

// Caminhos dos arquivos JSON
const FILES = {
  users: path.join(DATA_DIR, 'users.json'),
  residents: path.join(DATA_DIR, 'residents.json'),
  visitors: path.join(DATA_DIR, 'visitors.json'),
  packages: path.join(DATA_DIR, 'packages.json'),
};

/**
 * Utilitário de Persistência Assíncrona Atômica
 */
const db = {
  /**
   * Inicializa o banco de dados criando diretórios, arquivos e seeds se não existirem
   */
  async initialize() {
    try {
      // 1. Criar diretório de dados se não existir
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        console.log(`[Database] Diretório criado em: ${DATA_DIR}`);
      }

      // 2. Criar arquivos base se não existirem
      for (const [key, filepath] of Object.entries(FILES)) {
        if (!fs.existsSync(filepath)) {
          fs.writeFileSync(filepath, JSON.stringify([], null, 2), 'utf8');
          console.log(`[Database] Arquivo criado: ${path.basename(filepath)}`);
        }
      }

      // 3. Executar Seeds se tabelas estiverem vazias
      await this.seedUsers();
      await this.seedResidents();
      await this.seedVisitorsAndPackages();

      console.log('[Database] Inicialização concluída com sucesso.');
    } catch (error) {
      console.error('[Database Error] Falha ao inicializar o banco de dados:', error);
      throw error;
    }
  },

  /**
   * Lê os dados de um arquivo JSON específico de forma assíncrona e segura
   */
  async read(table) {
    const filepath = FILES[table];
    if (!filepath) {
      throw new Error(`Tabela inexistente no banco de dados: ${table}`);
    }

    try {
      const content = await fs.promises.readFile(filepath, 'utf8');
      return JSON.parse(content || '[]');
    } catch (error) {
      console.error(`[Database Error] Erro ao ler a tabela ${table}:`, error);
      return [];
    }
  },

  /**
   * Escreve os dados em um arquivo JSON de forma ATÔMICA
   * Para evitar corrupção, escreve primeiro em um arquivo temporário e depois o renomeia.
   */
  async write(table, data) {
    const filepath = FILES[table];
    if (!filepath) {
      throw new Error(`Tabela inexistente no banco de dados: ${table}`);
    }

    const tempPath = `${filepath}.tmp`;

    try {
      const jsonContent = JSON.stringify(data, null, 2);
      await fs.promises.writeFile(tempPath, jsonContent, 'utf8');
      await fs.promises.rename(tempPath, filepath);
      return true;
    } catch (error) {
      console.error(`[Database Error] Erro ao gravar atómicamente a tabela ${table}:`, error);
      // Limpar o arquivo temporário se ainda existir
      if (fs.existsSync(tempPath)) {
        try { fs.unlinkSync(tempPath); } catch (_) {}
      }
      throw error;
    }
  },

  /**
   * Seeds para usuários de acesso (Porteiros, Síndico, Admin)
   */
  async seedUsers() {
    const users = await this.read('users');
    if (users.length === 0) {
      console.log('[Database Seed] Populando usuários iniciais (Admin, Porteiro, Síndico)...');
      
      const salt = await bcrypt.genSalt(10);
      const hashedPasswordAdmin = await bcrypt.hash('admin123', salt);
      const hashedPasswordPorteiro = await bcrypt.hash('porteiro123', salt);
      const hashedPasswordSindico = await bcrypt.hash('sindico123', salt);

      const seedData = [
        {
          id: 'usr_admin_01',
          name: 'Administrador Geral',
          username: 'admin',
          password: hashedPasswordAdmin,
          role: 'ADMIN',
          createdAt: new Date().toISOString()
        },
        {
          id: 'usr_porteiro_01',
          name: 'Porteiro Noturno - Roberto',
          username: 'roberto',
          password: hashedPasswordPorteiro,
          role: 'PORTEIRO',
          createdAt: new Date().toISOString()
        },
        {
          id: 'usr_porteiro_02',
          name: 'Porteiro Diurno - Cláudio',
          username: 'claudio',
          password: hashedPasswordPorteiro,
          role: 'PORTEIRO',
          createdAt: new Date().toISOString()
        },
        {
          id: 'usr_sindico_01',
          name: 'Síndica Sandra Regina',
          username: 'sandra',
          password: hashedPasswordSindico,
          role: 'SINDICO',
          createdAt: new Date().toISOString()
        }
      ];

      await this.write('users', seedData);
      console.log('[Database Seed] Usuários iniciais cadastrados com sucesso!');
    }
  },

  /**
   * Seeds para moradores (Cadastro para demonstração de busca e filtros)
   */
  async seedResidents() {
    const residents = await this.read('residents');
    if (residents.length === 0) {
      console.log('[Database Seed] Populando moradores iniciais...');

      const seedData = [
        {
          id: 'res_01',
          name: 'Carlos Henrique Silva',
          block: 'A',
          apartment: '101',
          phone: '(11) 98765-4321',
          email: 'carlos.henrique@email.com',
          vehicles: [
            { plate: 'ABC-1234', model: 'Honda Civic', color: 'Cinza' }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'res_02',
          name: 'Mariana Costa Souza',
          block: 'A',
          apartment: '404',
          phone: '(11) 99888-7766',
          email: 'mariana.costa@email.com',
          vehicles: [],
          createdAt: new Date().toISOString()
        },
        {
          id: 'res_03',
          name: 'Fernando Alonso Ramos',
          block: 'B',
          apartment: '12',
          phone: '(11) 97766-5544',
          email: 'fernando.alonso@email.com',
          vehicles: [
            { plate: 'XYZ-9876', model: 'Toyota Corolla', color: 'Preto' }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'res_04',
          name: 'Patricia Nogueira Melo',
          block: 'B',
          apartment: '102',
          phone: '(11) 96543-2109',
          email: 'patricia.melo@email.com',
          vehicles: [
            { plate: 'EFG-5678', model: 'Jeep Compass', color: 'Branco' }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: 'res_05',
          name: 'Roberto Carlos Braga',
          block: 'C',
          apartment: '302',
          phone: '(11) 95432-1098',
          email: 'roberto.braga@email.com',
          vehicles: [
            { plate: 'RC-1941', model: 'Chevrolet Cruze', color: 'Azul' }
          ],
          createdAt: new Date().toISOString()
        }
      ];

      await this.write('residents', seedData);
      console.log('[Database Seed] Moradores iniciais cadastrados com sucesso!');
    }
  },

  /**
   * Seeds para visitantes ativos e encomendas pendentes para alimentar o Dashboard Operacional
   */
  async seedVisitorsAndPackages() {
    const visitors = await this.read('visitors');
    const packages = await this.read('packages');

    const now = new Date();

    if (visitors.length === 0) {
      console.log('[Database Seed] Populando visitantes de teste...');
      
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
      const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();

      const seedData = [
        {
          id: 'vis_01',
          name: 'Ricardo Oliveira Ramos',
          document: '321.654.987-00',
          phone: '(11) 91111-2222',
          type: 'PRESTADOR', // VISITANTE ou PRESTADOR
          company: 'Net Banda Larga',
          targetBlock: 'A',
          targetApartment: '101',
          entryTime: twoHoursAgo,
          exitTime: null, // Ainda no condomínio (dentro)
          authorizedBy: 'Carlos Henrique Silva',
          operatorName: 'Porteiro Diurno - Cláudio'
        },
        {
          id: 'vis_02',
          name: 'Juliana Pires Martins',
          document: '123.456.789-11',
          phone: '(11) 93333-4444',
          type: 'VISITANTE',
          company: '',
          targetBlock: 'B',
          targetApartment: '102',
          entryTime: oneHourAgo,
          exitTime: null, // Ainda no condomínio (dentro)
          authorizedBy: 'Patricia Nogueira Melo',
          operatorName: 'Porteiro Diurno - Cláudio'
        },
        {
          id: 'vis_03',
          name: 'Antônio Alves (Eletricista)',
          document: '456.789.123-22',
          phone: '(11) 95555-6666',
          type: 'PRESTADOR',
          company: 'Volts Elétrica',
          targetBlock: 'C',
          targetApartment: '302',
          entryTime: threeHoursAgo,
          exitTime: oneHourAgo, // Já saiu (histórico)
          authorizedBy: 'Roberto Carlos Braga',
          operatorName: 'Porteiro Diurno - Cláudio'
        }
      ];

      await this.write('visitors', seedData);
    }

    if (packages.length === 0) {
      console.log('[Database Seed] Populando encomendas de teste...');
      
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();

      const seedData = [
        {
          id: 'pkg_01',
          recipientName: 'Carlos Henrique Silva',
          block: 'A',
          apartment: '101',
          category: 'ELETRO', // CORRESPONDENCIA, PACOTE, ELETRO, OUTROS
          trackingCode: 'BR987654321BR',
          receivedAt: yesterday,
          status: 'PENDENTE', // PENDENTE ou ENTREGUE
          photoPath: '', // Caminho da foto se capturada
          deliveredAt: null,
          deliveredTo: null,
          operatorName: 'Porteiro Diurno - Cláudio'
        },
        {
          id: 'pkg_02',
          recipientName: 'Mariana Costa Souza',
          block: 'A',
          apartment: '404',
          category: 'PACOTE',
          trackingCode: 'AMZ-554433-BR',
          receivedAt: now.toISOString(),
          status: 'PENDENTE',
          photoPath: '',
          deliveredAt: null,
          deliveredTo: null,
          operatorName: 'Porteiro Diurno - Cláudio'
        },
        {
          id: 'pkg_03',
          recipientName: 'Fernando Alonso Ramos',
          block: 'B',
          apartment: '12',
          category: 'CORRESPONDENCIA',
          trackingCode: 'CORREIOS-C1',
          receivedAt: twoDaysAgo,
          status: 'ENTREGUE',
          photoPath: '',
          deliveredAt: yesterday,
          deliveredTo: 'Fernando Alonso Ramos (Próprio)',
          operatorName: 'Porteiro Noturno - Roberto'
        }
      ];

      await this.write('packages', seedData);
    }
  }
};

module.exports = db;
