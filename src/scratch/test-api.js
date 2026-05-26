/**
 * Script de Testes de Integração e Verificação Automatizada da API
 * Executa chamadas HTTP reais simulando a jornada operacional do porteiro e regras administrativas.
 */
const http = require('http');
const dotenv = require('dotenv');

dotenv.config();

// Limpar banco de dados de teste anterior para garantir testes idênticos e limpos
const fs = require('fs');
const path = require('path');
const dataDir = path.resolve(__dirname, '../data');
if (fs.existsSync(dataDir)) {
  const files = ['users.json', 'residents.json', 'visitors.json', 'packages.json'];
  files.forEach(f => {
    const filePath = path.join(dataDir, f);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (_) {}
    }
  });
  console.log('[Test Setup] Banco de dados de teste resetado com sucesso.');
}

const PORT = 3999; // Porta temporária exclusiva para rodar os testes
process.env.PORT = PORT;
process.env.NODE_ENV = 'test';

// Importa e inicializa o servidor de teste
const server = require('../server');

// Cores para o console
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';
const BLUE = '\x1b[34m';

/**
 * Utilitário para fazer requisições HTTP na API do servidor de teste
 */
function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: headers
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({
            statusCode: res.statusCode,
            body: parsed
          });
        } catch (err) {
          resolve({
            statusCode: res.statusCode,
            body: data
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

/**
 * Suite Principal de Testes
 */
async function runTests() {
  console.log(`\n${BLUE}===========================================================`);
  console.log('   INICIANDO SUITE DE TESTES INTEGRADOS - PORTARIA SAN MARINO   ');
  console.log(`===========================================================${RESET}\n`);

  let tokenPorteiro = null;
  let tokenAdmin = null;
  let testResidentId = null;
  let testVisitorId = null;
  let testPackageId = null;

  try {
    // ----------------------------------------------------
    // TESTE 1: PING ENDPOINT
    // ----------------------------------------------------
    console.log(`${YELLOW}[Teste 1]${RESET} Verificando status geral do servidor (/ping)...`);
    const resPing = await request('GET', '/ping');
    if (resPing.statusCode === 200 && resPing.body.status === 'success') {
      console.log(`  ${GREEN}✔ Sucesso: Servidor está online e respondendo.${RESET}`);
    } else {
      throw new Error('Falha no ping inicial do servidor');
    }

    // ----------------------------------------------------
    // TESTE 2: LOGIN DO PORTEIRO
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 2]${RESET} Realizando login com o operador "roberto" (Porteiro)...`);
    const resLogin = await request('POST', '/api/auth/login', {
      username: 'roberto',
      password: 'porteiro123'
    });
    if (resLogin.statusCode === 200 && resLogin.body.token) {
      tokenPorteiro = resLogin.body.token;
      console.log(`  ${GREEN}✔ Sucesso: Porteiro autenticado. Token JWT gerado.${RESET}`);
    } else {
      throw new Error(`Falha no login do porteiro: ${JSON.stringify(resLogin.body)}`);
    }

    // ----------------------------------------------------
    // TESTE 3: LOGIN DO ADMINISTRADOR
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 3]${RESET} Realizando login com o operador "admin" (Admin)...`);
    const resLoginAdmin = await request('POST', '/api/auth/login', {
      username: 'admin',
      password: 'admin123'
    });
    if (resLoginAdmin.statusCode === 200 && resLoginAdmin.body.token) {
      tokenAdmin = resLoginAdmin.body.token;
      console.log(`  ${GREEN}✔ Sucesso: Administrador autenticado.${RESET}`);
    } else {
      throw new Error(`Falha no login do administrador`);
    }

    // ----------------------------------------------------
    // TESTE 4: CADASTRO DE MORADOR (ADMINISTRATIVO)
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 4]${RESET} Cadastrando novo morador (com token do Administrador)...`);
    const newResident = {
      name: 'Reginaldo Rossi Faria',
      block: 'B',
      apartment: '404',
      phone: '(11) 91234-5678',
      email: 'reginaldo.rossi@email.com',
      vehicles: [{ plate: 'RGS-2026', model: 'Chevrolet Blazer', color: 'Verde' }]
    };
    const resCreateRes = await request('POST', '/api/residents', newResident, tokenAdmin);
    if (resCreateRes.statusCode === 201 && resCreateRes.body.data.resident) {
      testResidentId = resCreateRes.body.data.resident.id;
      console.log(`  ${GREEN}✔ Sucesso: Morador '${newResident.name}' cadastrado. ID: ${testResidentId}${RESET}`);
    } else {
      throw new Error(`Falha ao cadastrar morador: ${JSON.stringify(resCreateRes.body)}`);
    }

    // ----------------------------------------------------
    // TESTE 5: SEGURANÇA - TENTATIVA DE CADASTRO POR PORTEIRO
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 5]${RESET} Segurança: Tentando cadastrar morador com token de Porteiro (Bloqueio esperado)...`);
    const resBlockRes = await request('POST', '/api/residents', newResident, tokenPorteiro);
    if (resBlockRes.statusCode === 403) {
      console.log(`  ${GREEN}✔ Sucesso: Acesso negado com status 403. Proteção de Roles ativa!${RESET}`);
    } else {
      throw new Error('Falha de segurança: Porteiro conseguiu acessar endpoint administrativo!');
    }

    // ----------------------------------------------------
    // TESTE 6: VALIDAÇÃO - TENTATIVA DE DUPLICIDADE (BLOCO + APTO)
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 6]${RESET} Validação: Tentando duplicar morador no mesmo apartamento (Bloqueio esperado)...`);
    const resDupRes = await request('POST', '/api/residents', newResident, tokenAdmin);
    if (resDupRes.statusCode === 400) {
      console.log(`  ${GREEN}✔ Sucesso: Duplicidade interceptada. Mensagem recebida: '${resDupRes.body.message}'${RESET}`);
    } else {
      throw new Error('Falha na validação: Sistema aceitou morador duplicado no mesmo bloco/apartamento!');
    }

    // ----------------------------------------------------
    // TESTE 7: CADASTRO DE VISITANTE (ENTRADA PORTEIRO)
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 7]${RESET} Registrando entrada de Visitante (com token do Porteiro)...`);
    const newVisitor = {
      name: 'Marcos Vinícius Cordeiro',
      document: '444.555.666-77',
      phone: '(11) 94444-5555',
      type: 'VISITANTE',
      targetBlock: 'B',
      targetApartment: '404',
      authorizedBy: 'Reginaldo Rossi Faria'
    };
    const resCreateVis = await request('POST', '/api/visitors', newVisitor, tokenPorteiro);
    if (resCreateVis.statusCode === 201 && resCreateVis.body.data.visitor) {
      testVisitorId = resCreateVis.body.data.visitor.id;
      console.log(`  ${GREEN}✔ Sucesso: Entrada gravada com carimbo de horário automático. ID: ${testVisitorId}${RESET}`);
    } else {
      throw new Error(`Falha ao cadastrar visitante: ${JSON.stringify(resCreateVis.body)}`);
    }

    // ----------------------------------------------------
    // TESTE 8: SAÍDA DE VISITANTE (BAIXA PORTEIRO)
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 8]${RESET} Registrando saída do Visitante (Baixa com token do Porteiro)...`);
    const resExitVis = await request('PATCH', `/api/visitors/${testVisitorId}/exit`, null, tokenPorteiro);
    if (resExitVis.statusCode === 200 && resExitVis.body.data.visitor.exitTime) {
      console.log(`  ${GREEN}✔ Sucesso: Saída confirmada em: ${resExitVis.body.data.visitor.exitTime}${RESET}`);
    } else {
      throw new Error(`Falha ao dar baixa no visitante`);
    }

    // ----------------------------------------------------
    // TESTE 9: LOGÍSTICA - RECEBER ENCOMENDA COM FOTO WEBCAM
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 9]${RESET} Recebendo nova Encomenda na portaria (com tag Base64 de webcam)...`);
    const newPackage = {
      recipientName: 'Reginaldo Rossi Faria',
      block: 'B',
      apartment: '404',
      category: 'PACOTE',
      trackingCode: 'AMZ-TEST-9988',
      photoPath: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP...' // simulado
    };
    const resCreatePkg = await request('POST', '/api/packages', newPackage, tokenPorteiro);
    if (resCreatePkg.statusCode === 201 && resCreatePkg.body.data.package) {
      testPackageId = resCreatePkg.body.data.package.id;
      console.log(`  ${GREEN}✔ Sucesso: Encomenda registrada e associada ao destinatário. ID: ${testPackageId}${RESET}`);
    } else {
      throw new Error(`Falha ao registrar encomenda`);
    }

    // ----------------------------------------------------
    // TESTE 10: LOGÍSTICA - CONCLUIR ENTREGA DO PACOTE
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 10]${RESET} Registrando retirada/entrega do Pacote para o morador...`);
    const resDeliverPkg = await request('PATCH', `/api/packages/${testPackageId}/deliver`, {
      deliveredTo: 'Cônjuge do Reginaldo (Valéria)'
    }, tokenPorteiro);
    if (resDeliverPkg.statusCode === 200 && resDeliverPkg.body.data.package.status === 'ENTREGUE') {
      console.log(`  ${GREEN}✔ Sucesso: Retirada confirmada para: '${resDeliverPkg.body.data.package.deliveredTo}' em: ${resDeliverPkg.body.data.package.deliveredAt}${RESET}`);
    } else {
      throw new Error(`Falha ao efetuar entrega da encomenda`);
    }

    // ----------------------------------------------------
    // TESTE 11: METRICAS E FEED DO DASHBOARD OPERACIONAL
    // ----------------------------------------------------
    console.log(`\n${YELLOW}[Teste 11]${RESET} Carregando feed de ações recentes do Dashboard em tempo real...`);
    const resMetrics = await request('GET', '/api/dashboard/metrics', null, tokenPorteiro);
    if (resMetrics.statusCode === 200 && resMetrics.body.data.activityFeed) {
      const feed = resMetrics.body.data.activityFeed;
      console.log(`  ${GREEN}✔ Sucesso: Métricas lidas. Encontrados ${feed.length} eventos no feed consolidado.${RESET}`);
      console.log(`  Feed mais recente: [${feed[0].type}] - ${feed[0].title}: ${feed[0].description}`);
    } else {
      throw new Error('Falha ao compilar métricas do Dashboard');
    }

    // ----------------------------------------------------
    // CONCLUINDO E LIMPANDO OS DADOS DE TESTE
    // ----------------------------------------------------
    console.log(`\n${GREEN}===========================================================`);
    console.log('   TODOS OS TESTES FORAM CONCLUÍDOS COM 100% DE SUCESSO!   ');
    console.log(`===========================================================${RESET}`);

  } catch (error) {
    console.error(`\n${RED}🔴 ERRO NA SUITE DE TESTES: ${error.message}${RESET}`);
    process.exit(1);
  } finally {
    // Encerrar servidor de testes e fechar script
    console.log(`\nDesconectando servidor de testes...`);
    process.exit(0);
  }
}

// Pequeno atraso para dar tempo do database se inicializar e criar as pastas
setTimeout(() => {
  runTests();
}, 800);
