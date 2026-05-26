/**
 * Core Application Manager - Sistema de Portaria San Marino
 * Gerencia a lógica do cliente SPA: navegação, autenticação, renderização reativa, webcam e atalhos.
 */

// Estado da Aplicação em Memória
const State = {
  currentUser: null,
  currentView: 'dashboard',
  capturedPhoto: '', // Guarda a imagem Base64 atual tirada pela webcam
  isCameraFallback: false // Se a webcam física falhou e estamos no simulador
};

// Mapeamento de Títulos das Telas
const VIEW_INFO = {
  dashboard: { title: 'Painel Operacional', subtitle: 'Status em tempo real das atividades no condomínio' },
  residents: { title: 'Módulo de Moradores', subtitle: 'Gerenciamento e busca de residentes e veículos' },
  visitors: { title: 'Controle de Acessos', subtitle: 'Registro de entrada e saída de visitantes e prestadores' },
  packages: { title: 'Gestão de Encomendas', subtitle: 'Logística de recebimento e entrega de encomendas' }
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

const App = {
  /**
   * Inicialização da Aplicação
   */
  async init() {
    this.setupDOM();
    this.setupListeners();
    this.setupShortcuts();
    this.loadSavedTheme();

    // Verificar se o usuário já possui sessão ativa
    if (API.isAuthenticated()) {
      try {
        const user = await API.getMe();
        State.currentUser = user;
        this.bootApp();
      } catch (error) {
        console.warn('Sessão expirada:', error);
        API.clearToken();
        this.showLoginScreen();
      }
    } else {
      this.showLoginScreen();
    }
  },

  /**
   * Mapeia elementos do DOM com seletores
   */
  setupDOM() {
    this.DOM = {
      loginScreen: document.getElementById('login-screen'),
      loginForm: document.getElementById('login-form'),
      mainApp: document.getElementById('main-app'),
      sidebar: document.querySelector('.sidebar'),
      navItems: document.querySelectorAll('.nav-item'),
      toastContainer: document.getElementById('toast-container'),
      
      // Header
      viewTitle: document.getElementById('current-view-title'),
      viewSubtitle: document.getElementById('current-view-subtitle'),
      profileName: document.getElementById('profile-name'),
      profileRole: document.getElementById('profile-role'),
      headerAvatar: document.getElementById('header-avatar'),
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      themeMoonIcon: document.getElementById('theme-icon-moon'),
      themeSunIcon: document.getElementById('theme-icon-sun'),
      btnLogout: document.getElementById('btn-logout-action'),

      // Telas/View Panels
      views: {
        dashboard: document.getElementById('view-dashboard'),
        residents: document.getElementById('view-residents'),
        visitors: document.getElementById('view-visitors'),
        packages: document.getElementById('view-packages')
      },

      // Métricas Dashboard
      metrics: {
        visitors: document.getElementById('metric-active-visitors'),
        packages: document.getElementById('metric-pending-packages'),
        residents: document.getElementById('metric-total-residents')
      },
      activityFeed: document.getElementById('dashboard-activity-feed'),

      // Tabelas e Listas
      residentsTableBody: document.getElementById('residents-table-body'),
      visitorsTableBody: document.getElementById('visitors-table-body'),
      packagesTableBody: document.getElementById('packages-table-body'),

      // Campos de Busca e Filtros
      residentsSearch: document.getElementById('residents-search'),
      residentsFilterBlock: document.getElementById('residents-filter-block'),
      visitorsSearch: document.getElementById('visitors-search'),
      visitorsFilterType: document.getElementById('visitors-filter-type'),
      visitorsFilterActive: document.getElementById('visitors-filter-active'),
      packagesSearch: document.getElementById('packages-search'),
      packagesFilterCategory: document.getElementById('packages-filter-category'),
      packagesFilterStatus: document.getElementById('packages-filter-status'),

      // Modais
      modals: {
        resident: document.getElementById('modal-resident'),
        visitor: document.getElementById('modal-visitor'),
        package: document.getElementById('modal-package'),
        deliver: document.getElementById('modal-deliver')
      },

      // Formulários
      forms: {
        resident: document.getElementById('resident-form'),
        visitor: document.getElementById('visitor-form'),
        package: document.getElementById('package-form'),
        deliver: document.getElementById('deliver-form')
      },

      // Webcam Elements
      webcam: {
        viewport: document.getElementById('camera-viewport-box'),
        video: document.getElementById('webcam-preview'),
        canvas: document.getElementById('webcam-canvas'),
        capturedImg: document.getElementById('webcam-captured-img'),
        laser: document.getElementById('scanner-laser'),
        btnCapture: document.getElementById('btn-cam-capture'),
        btnReset: document.getElementById('btn-cam-reset')
      }
    };
  },

  /**
   * Conecta ouvintes de eventos padrão do DOM
   */
  setupListeners() {
    // 1. Ouvinte do Formulário de Login
    this.DOM.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const usernameVal = document.getElementById('username').value;
      const passwordVal = document.getElementById('password').value;
      const btnSubmit = document.getElementById('btn-login-submit');

      try {
        btnSubmit.classList.add('loading');
        const user = await API.login(usernameVal, passwordVal);
        State.currentUser = user;
        this.showToast('Login Efetuado', `Seja bem-vindo, ${user.name}!`, 'success');
        this.bootApp();
        this.DOM.loginForm.reset();
      } catch (err) {
        this.showToast('Falha no Login', err.message, 'error');
      } finally {
        btnSubmit.classList.remove('loading');
      }
    });

    // 2. Ouvinte de Logout
    this.DOM.btnLogout.addEventListener('click', () => {
      API.clearToken();
      State.currentUser = null;
      this.showToast('Sessão Encerrada', 'Você saiu do painel de segurança.', 'warning');
      this.showLoginScreen();
    });

    // 3. Ouvintes de Navegação SPA da Sidebar
    this.DOM.navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        const viewName = item.getAttribute('data-view');
        this.switchView(viewName);
      });
    });

    // 4. Ouvinte de Expirar Token (Global)
    window.addEventListener('auth-expired', () => {
      this.showToast('Sessão Expirada', 'Por favor, realize login novamente.', 'error');
      this.showLoginScreen();
    });

    // 5. Alternância de Temas (Dark/Light)
    this.DOM.themeToggleBtn.addEventListener('click', () => {
      const isLight = document.body.classList.toggle('light-theme');
      localStorage.setItem('san_marino_theme', isLight ? 'light' : 'dark');
      this.updateThemeIcons(isLight);
      this.showToast('Aparência Alterada', `Tema ${isLight ? 'Claro' : 'Escuro'} ativado.`, 'success');
    });

    // === ACOPLAMENTO DOS INPUTS DE FILTRO E BUSCA REATIVA ===
    // Residentes
    this.DOM.residentsSearch.addEventListener('input', this.debounce(() => this.loadResidentsView(), 300));
    this.DOM.residentsFilterBlock.addEventListener('change', () => this.loadResidentsView());
    
    // Visitantes
    this.DOM.visitorsSearch.addEventListener('input', this.debounce(() => this.loadVisitorsView(), 300));
    this.DOM.visitorsFilterType.addEventListener('change', () => this.loadVisitorsView());
    this.DOM.visitorsFilterActive.addEventListener('change', () => this.loadVisitorsView());
    
    // Encomendas
    this.DOM.packagesSearch.addEventListener('input', this.debounce(() => this.loadPackagesView(), 300));
    this.DOM.packagesFilterCategory.addEventListener('change', () => this.loadPackagesView());
    this.DOM.packagesFilterStatus.addEventListener('change', () => this.loadPackagesView());

    // === CONECTAR MODAIS (ABRIR / FECHAR) ===
    // Fechar modais pelos botões 'X' ou 'Cancelar'
    const closeButtons = [
      { btn: document.getElementById('btn-close-modal-res'), modal: 'resident' },
      { btn: document.getElementById('btn-cancel-modal-res'), modal: 'resident' },
      { btn: document.getElementById('btn-close-modal-vis'), modal: 'visitor' },
      { btn: document.getElementById('btn-cancel-modal-vis'), modal: 'visitor' },
      { btn: document.getElementById('btn-close-modal-pkg'), modal: 'package' },
      { btn: document.getElementById('btn-cancel-modal-pkg'), modal: 'package' },
      { btn: document.getElementById('btn-close-modal-del'), modal: 'deliver' },
      { btn: document.getElementById('btn-cancel-modal-del'), modal: 'deliver' }
    ];

    closeButtons.forEach(cb => {
      if (cb.btn) {
        cb.btn.addEventListener('click', () => this.closeModal(cb.modal));
      }
    });

    // Botões para abrir Cadastro Morador
    document.getElementById('btn-add-resident').addEventListener('click', () => {
      this.DOM.forms.resident.reset();
      document.getElementById('res-form-id').value = '';
      document.getElementById('modal-resident-title').innerText = 'Cadastrar Novo Morador';
      this.openModal('resident');
    });

    // Botões para abrir Cadastro Visitante
    document.getElementById('btn-add-visitor').addEventListener('click', () => {
      this.DOM.forms.visitor.reset();
      this.openModal('visitor');
    });
    document.getElementById('dash-action-visitor-in').addEventListener('click', () => {
      this.DOM.forms.visitor.reset();
      this.openModal('visitor');
    });
    document.getElementById('dash-action-view-inside').addEventListener('click', () => {
      this.switchView('visitors');
      this.DOM.visitorsFilterActive.value = 'true';
      this.loadVisitorsView();
    });

    // Botão para abrir Encomenda
    document.getElementById('btn-add-package').addEventListener('click', () => {
      this.DOM.forms.package.reset();
      this.openModal('package');
    });
    document.getElementById('dash-action-package-in').addEventListener('click', () => {
      this.DOM.forms.package.reset();
      this.openModal('package');
    });

    // === SUBMIT DE FORMULÁRIOS ===
    // Morador submit
    this.DOM.forms.resident.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('res-form-id').value;
      const data = {
        name: document.getElementById('res-name').value,
        block: document.getElementById('res-block').value,
        apartment: document.getElementById('res-apt').value,
        phone: document.getElementById('res-phone').value,
        email: document.getElementById('res-email').value,
        vehicles: []
      };

      // Adicionar veículo se preenchido
      const plate = document.getElementById('res-car-plate').value;
      const model = document.getElementById('res-car-model').value;
      const color = document.getElementById('res-car-color').value;

      if (plate || model || color) {
        data.vehicles.push({ plate, model, color });
      }

      try {
        if (id) {
          // Edição
          await API.updateResident(id, data);
          this.showToast('Morador Atualizado', 'Os dados do residente foram salvos com sucesso.', 'success');
        } else {
          // Novo
          await API.createResident(data);
          this.showToast('Morador Cadastrado', 'Residente registrado com sucesso no sistema.', 'success');
        }
        this.closeModal('resident');
        this.loadResidentsView();
      } catch (err) {
        this.showToast('Falha ao Salvar', err.message, 'error');
      }
    });

    // Visitante submit
    this.DOM.forms.visitor.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        name: document.getElementById('vis-name').value,
        document: document.getElementById('vis-doc').value,
        phone: document.getElementById('vis-phone').value,
        type: document.getElementById('vis-type').value,
        company: document.getElementById('vis-company').value,
        targetBlock: document.getElementById('vis-block').value,
        targetApartment: document.getElementById('vis-apt').value,
        authorizedBy: document.getElementById('vis-auth-by').value
      };

      try {
        await API.registerVisitorEntry(data);
        this.showToast('Acesso Autorizado', `Entrada de ${data.name} gravada com sucesso.`, 'success');
        this.closeModal('visitor');
        this.loadVisitorsView();
      } catch (err) {
        this.showToast('Falha no Cadastro', err.message, 'error');
      }
    });

    // Encomenda submit
    this.DOM.forms.package.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        recipientName: document.getElementById('pkg-recipient').value,
        block: document.getElementById('pkg-block').value,
        apartment: document.getElementById('pkg-apt').value,
        category: document.getElementById('pkg-category').value,
        trackingCode: document.getElementById('pkg-tracking').value,
        photoPath: State.capturedPhoto // Passa a imagem capturada
      };

      try {
        await API.receivePackage(data);
        this.showToast('Encomenda Recebida', `Correspondência para ${data.recipientName} cadastrada.`, 'success');
        this.closeModal('package');
        this.loadPackagesView();
      } catch (err) {
        this.showToast('Falha no Cadastro', err.message, 'error');
      }
    });

    // Entrega/Retirada submit
    this.DOM.forms.deliver.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('del-pkg-id').value;
      const deliveredTo = document.getElementById('del-recipient-name').value;

      try {
        await API.deliverPackage(id, deliveredTo);
        this.showToast('Entrega Confirmada', 'A encomenda foi entregue com sucesso.', 'success');
        this.closeModal('deliver');
        this.loadPackagesView();
      } catch (err) {
        this.showToast('Erro na Entrega', err.message, 'error');
      }
    });

    // === EVENTOS DA WEBCAM MODAL ===
    this.DOM.webcam.btnCapture.addEventListener('click', () => {
      // Captura o snapshot e converte para Base64
      const imageBase64 = Webcam.capture(
        this.DOM.webcam.video, 
        this.DOM.webcam.canvas, 
        State.isCameraFallback
      );
      
      State.capturedPhoto = imageBase64;

      // Ocultar fluxo de vídeo ao vivo, exibir imagem estática capturada
      this.DOM.webcam.video.style.display = 'none';
      this.DOM.webcam.laser.style.display = 'none';
      
      this.DOM.webcam.capturedImg.src = imageBase64;
      this.DOM.webcam.capturedImg.style.display = 'block';

      this.DOM.webcam.btnCapture.style.display = 'none';
      this.DOM.webcam.btnReset.style.display = 'block';

      this.showToast('Foto Capturada', 'Imagem da etiqueta anexada à encomenda.', 'success');
    });

    this.DOM.webcam.btnReset.addEventListener('click', () => {
      this.startWebcamFeed();
    });
  },

  /**
   * Inicializa atalhos globais de teclado (Alt + Letra) para ergonomia na portaria
   */
  setupShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Verifica se o Alt está pressionado e a tecla correspondente
      if (e.altKey && API.isAuthenticated()) {
        const key = e.key.toLowerCase();
        
        if (key === 'd') {
          e.preventDefault();
          this.switchView('dashboard');
        } else if (key === 'm') {
          e.preventDefault();
          this.switchView('residents');
        } else if (key === 'v') {
          e.preventDefault();
          this.switchView('visitors');
        } else if (key === 'e') {
          e.preventDefault();
          this.switchView('packages');
        }
      }
    });
  },

  /**
   * Tema de Cores Salvo
   */
  loadSavedTheme() {
    const saved = localStorage.getItem('san_marino_theme') || 'dark';
    if (saved === 'light') {
      document.body.classList.add('light-theme');
      this.updateThemeIcons(true);
    } else {
      this.updateThemeIcons(false);
    }
  },

  updateThemeIcons(isLight) {
    if (isLight) {
      this.DOM.themeMoonIcon.style.display = 'none';
      this.DOM.themeSunIcon.style.display = 'block';
    } else {
      this.DOM.themeMoonIcon.style.display = 'block';
      this.DOM.themeSunIcon.style.display = 'none';
    }
  },

  /**
   * Oculta tela de login e ativa o painel principal
   */
  bootApp() {
    this.DOM.loginScreen.classList.add('hide');
    this.DOM.mainApp.classList.remove('hide');

    // Configurar Perfil do Operador
    const user = State.currentUser;
    if (user) {
      this.DOM.profileName.innerText = user.name;
      this.DOM.profileRole.innerText = user.role;
      this.DOM.headerAvatar.innerText = user.name.charAt(0).toUpperCase();

      // Ajustes de controle administrativo baseados na ROLE
      const isAdmin = user.role === 'ADMIN' || user.role === 'SINDICO';
      document.querySelectorAll('.admin-only').forEach(el => {
        el.style.display = isAdmin ? '' : 'none';
      });
    }

    // Inicializar na última view
    this.switchView(State.currentView);
  },

  showLoginScreen() {
    this.DOM.loginScreen.classList.remove('hide');
    this.DOM.mainApp.classList.add('hide');
  },

  /**
   * Alterna dinamicamente entre as abas/telas do painel SPA
   */
  switchView(viewName) {
    if (!this.DOM.views[viewName]) return;

    // Atualizar estado e itens ativos
    State.currentView = viewName;
    
    // Atualizar Sidebar
    this.DOM.navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Atualizar telas ativas
    Object.keys(this.DOM.views).forEach(key => {
      if (key === viewName) {
        this.DOM.views[key].classList.add('active');
      } else {
        this.DOM.views[key].classList.remove('active');
      }
    });

    // Atualizar cabeçalho da página
    const info = VIEW_INFO[viewName];
    if (info) {
      this.DOM.viewTitle.innerText = info.title;
      this.DOM.viewSubtitle.innerText = info.subtitle;
    }

    // Carregar dados específicos da view selecionada
    this.loadViewData(viewName);
  },

  /**
   * Direciona o carregamento de dados reativos para a view correspondente
   */
  loadViewData(viewName) {
    switch (viewName) {
      case 'dashboard':
        this.loadDashboardView();
        break;
      case 'residents':
        this.loadResidentsView();
        break;
      case 'visitors':
        this.loadVisitorsView();
        break;
      case 'packages':
        this.loadPackagesView();
        break;
    }
  },

  // ==========================================
  // VIEW RENDERERS (CARREGADORES DINÂMICOS)
  // ==========================================

  /**
   * Carrega métricas e feed em tempo real no Dashboard
   */
  async loadDashboardView() {
    try {
      this.renderSkeleton(this.DOM.activityFeed, 5);
      
      const res = await API.getDashboardMetrics();
      const { metrics, activityFeed } = res.data;

      // Renderizar estatísticas nos Cards
      this.DOM.metrics.visitors.innerText = metrics.activeVisitors;
      this.DOM.metrics.packages.innerText = metrics.pendingPackages;
      this.DOM.metrics.residents.innerText = metrics.totalResidents;

      // Renderizar Linha do Tempo de Atividades
      this.DOM.activityFeed.innerHTML = '';
      if (activityFeed.length === 0) {
        this.DOM.activityFeed.innerHTML = `
          <div class="empty-state" style="padding: 2rem;">
            <h3>Nenhuma atividade</h3>
            <p>Os eventos do condomínio aparecerão aqui.</p>
          </div>
        `;
        return;
      }

      activityFeed.forEach(item => {
        let iconClass = 'timeline-icon-dot';
        let svgIcon = '';

        // Determinar ícone e classe da timeline com base no evento
        if (item.type === 'VISITOR_ENTRY') {
          iconClass += ' access-in';
          svgIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><polyline points="16 11 19 14 22 11"></polyline></svg>`;
        } else if (item.type === 'VISITOR_EXIT') {
          iconClass += ' access-out';
          svgIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><polyline points="22 11 19 8 16 11"></polyline></svg>`;
        } else if (item.type === 'PACKAGE_RECEIVED') {
          iconClass += ' package-in';
          svgIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect></svg>`;
        } else if (item.type === 'PACKAGE_DELIVERED') {
          iconClass += ' package-out';
          svgIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
        } else {
          svgIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
        }

        const dateFormatted = new Date(item.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        const li = document.createElement('li');
        li.className = 'timeline-item';
        li.innerHTML = `
          <div class="${iconClass}">${svgIcon}</div>
          <div class="timeline-content">
            <span class="timeline-title">${item.title}</span>
            <span class="timeline-desc">${item.description}</span>
            <div class="timeline-meta">
              <span>🕒 ${dateFormatted}</span>
              <span>👤 Operador: ${item.operator}</span>
            </div>
          </div>
        `;
        this.DOM.activityFeed.appendChild(li);
      });

    } catch (err) {
      this.showToast('Erro nas Métricas', err.message, 'error');
    }
  },

  /**
   * Carrega a tabela de moradores filtrada
   */
  async loadResidentsView() {
    try {
      this.renderTableLoader(this.DOM.residentsTableBody, 5);
      
      const query = this.DOM.residentsSearch.value;
      const block = this.DOM.residentsFilterBlock.value;

      const res = await API.getResidents(query, block);
      const residents = res.data.residents;

      this.DOM.residentsTableBody.innerHTML = '';

      if (residents.length === 0) {
        this.DOM.residentsTableBody.innerHTML = `
          <tr>
            <td colspan="5">
              <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                <h3>Nenhum morador encontrado</h3>
                <p>Altere os termos de busca ou filtros.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      const isAdmin = State.currentUser && (State.currentUser.role === 'ADMIN' || State.currentUser.role === 'SINDICO');

      residents.forEach(res => {
        // Veículos Formatados
        let vehiclesStr = '<span style="color: var(--text-muted);">Nenhum veículo</span>';
        if (res.vehicles && res.vehicles.length > 0) {
          vehiclesStr = res.vehicles.map(v => 
            `<div style="font-weight: 500;">🚘 ${v.model} - <span style="font-size: 0.8rem;" class="badge badge-blue">${v.plate}</span> (${v.color})</div>`
          ).join('');
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <div style="font-weight: 600; font-size: 0.95rem;">${res.name}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">Cadastrado em: ${new Date(res.createdAt).toLocaleDateString('pt-BR')}</div>
          </td>
          <td>
            <span class="badge badge-purple" style="font-weight: 700;">BLOCO ${res.block}</span>
            <div style="font-weight: 600; margin-top: 4px;">Apt ${res.apartment}</div>
          </td>
          <td>
            <div style="font-weight: 500;">📞 ${res.phone || 'Sem telefone'}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 2px;">✉️ ${res.email || 'Sem e-mail'}</div>
          </td>
          <td>${vehiclesStr}</td>
          <td>
            <div class="row-actions">
              <button class="btn-icon edit" onclick="App.editResident('${res.id}')" title="Editar dados">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              </button>
              ${isAdmin ? `<button class="btn-icon delete" onclick="App.deleteResident('${res.id}')" title="Remover morador">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>` : ''}
            </div>
          </td>
        `;
        this.DOM.residentsTableBody.appendChild(tr);
      });

    } catch (err) {
      this.showToast('Erro ao carregar moradores', err.message, 'error');
    }
  },

  /**
   * Carrega a tabela de controle de acessos (Visitantes/Prestadores)
   */
  async loadVisitorsView() {
    try {
      this.renderTableLoader(this.DOM.visitorsTableBody, 6);

      const query = this.DOM.visitorsSearch.value;
      const type = this.DOM.visitorsFilterType.value;
      const active = this.DOM.visitorsFilterActive.value === 'true';

      const res = await API.getVisitors(query, type, active);
      const visitors = res.data.visitors;

      this.DOM.visitorsTableBody.innerHTML = '';

      if (visitors.length === 0) {
        this.DOM.visitorsTableBody.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                <h3>Nenhum visitante ativo</h3>
                <p>Nenhuma pessoa correspondente no condomínio atualmente.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      visitors.forEach(vis => {
        // Formatar horários
        const entryTimeFormatted = new Date(vis.entryTime).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        
        let exitTimeStr = '';
        if (vis.exitTime) {
          exitTimeStr = new Date(vis.exitTime).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <div style="font-weight: 600;">${vis.name}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">Porteiro: ${vis.operatorName}</div>
          </td>
          <td>
            <div style="font-weight: 500;">🪪 Doc: ${vis.document}</div>
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 2px;">📞 ${vis.phone || 'Sem telefone'}</div>
          </td>
          <td>
            <span class="badge ${vis.type === 'PRESTADOR' ? 'badge-orange' : 'badge-blue'}">${vis.type}</span>
            ${vis.company ? `<div style="font-size: 0.82rem; margin-top: 4px; font-weight: 500;">🏭 ${vis.company}</div>` : ''}
          </td>
          <td>
            <span class="badge badge-purple" style="font-weight: 700;">BLOCO ${vis.targetBlock} - Apt ${vis.targetApartment}</span>
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px; font-weight: 500;">👤 Aut: ${vis.authorizedBy}</div>
          </td>
          <td style="font-weight: 500; font-size: 0.85rem;">🚪 ${entryTimeFormatted}</td>
          <td>
            ${vis.exitTime 
              ? `<div style="color: var(--text-muted); font-size: 0.85rem;">👋 Saiu em:<br>${exitTimeStr}</div>` 
              : `<button class="btn" style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); color: var(--danger); padding: 0.4rem 0.8rem; font-size: 0.8rem; width: auto; font-weight: 600;" onclick="App.checkoutVisitor('${vis.id}')">REGISTRAR SAÍDA</button>`
            }
          </td>
        `;
        this.DOM.visitorsTableBody.appendChild(tr);
      });

    } catch (err) {
      this.showToast('Erro ao carregar visitantes', err.message, 'error');
    }
  },

  /**
   * Carrega a tabela de encomendas logísticas
   */
  async loadPackagesView() {
    try {
      this.renderTableLoader(this.DOM.packagesTableBody, 7);

      const query = this.DOM.packagesSearch.value;
      const category = this.DOM.packagesFilterCategory.value;
      const status = this.DOM.packagesFilterStatus.value;

      const res = await API.getPackages(query, status, category);
      const packages = res.data.packages;

      this.DOM.packagesTableBody.innerHTML = '';

      if (packages.length === 0) {
        this.DOM.packagesTableBody.innerHTML = `
          <tr>
            <td colspan="7">
              <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect></svg>
                <h3>Nenhuma encomenda</h3>
                <p>Nenhum registro de encomenda correspondente.</p>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      packages.forEach(pkg => {
        const receivedAtFormatted = new Date(pkg.receivedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        
        let deliveredAtStr = '';
        if (pkg.deliveredAt) {
          deliveredAtStr = new Date(pkg.deliveredAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        }

        // Renderizar imagem/thumbnail da etiqueta tirada pela webcam
        let photoMarkup = `<div style="width: 50px; height: 50px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; font-size: 1.2rem;" title="Sem etiqueta fotográfica">📦</div>`;
        if (pkg.photoPath) {
          photoMarkup = `<img src="${pkg.photoPath}" style="width: 55px; height: 40px; border-radius: 6px; object-fit: cover; border: 1px solid var(--border-color); cursor: zoom-in;" onclick="App.zoomPhoto('${pkg.photoPath}')" title="Clique para ampliar etiqueta">`;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${photoMarkup}</td>
          <td>
            <div style="font-weight: 600; font-size: 0.95rem;">${pkg.recipientName}</div>
            <div style="font-size: 0.76rem; color: var(--text-muted);">Porteiro: ${pkg.operatorName}</div>
          </td>
          <td>
            <span class="badge badge-purple" style="font-weight: 700;">BLOCO ${pkg.block}</span>
            <div style="font-weight: 600; margin-top: 4px;">Apt ${pkg.apartment}</div>
          </td>
          <td>
            <span class="badge badge-blue" style="font-size: 0.72rem;">${pkg.category}</span>
            <div style="font-family: monospace; font-size: 0.78rem; font-weight: bold; margin-top: 4px; color: var(--text-secondary);">${pkg.trackingCode || 'Sem Rastreio'}</div>
          </td>
          <td style="font-size: 0.85rem; font-weight: 500;">📅 ${receivedAtFormatted}</td>
          <td>
            ${pkg.status === 'ENTREGUE'
              ? `<span class="badge badge-green" style="margin-bottom: 4px;">ENTREGUE</span>
                 <div style="font-size: 0.75rem; color: var(--text-muted);">Retirado por:<br><strong>${pkg.deliveredTo}</strong> em ${deliveredAtStr}</div>`
              : `<span class="badge badge-orange">AGUARDANDO RETIRADA</span>`
            }
          </td>
          <td>
            ${pkg.status === 'PENDENTE'
              ? `<button class="btn" style="background: var(--grad-success); color:#ffffff; padding: 0.45rem 0.8rem; font-size: 0.78rem; width: auto; font-weight: 600; border: none; box-shadow: 0 4px 10px rgba(16, 185, 129, 0.2);" onclick="App.openDeliverModal('${pkg.id}', '${pkg.recipientName}', 'Bloco ${pkg.block} - Apt ${pkg.apartment}')">ENTREGAR</button>`
              : `<span style="color: var(--text-muted); font-size: 0.8rem; font-weight: 600;">Concluído</span>`
            }
          </td>
        `;
        this.DOM.packagesTableBody.appendChild(tr);
      });

    } catch (err) {
      this.showToast('Erro ao carregar encomendas', err.message, 'error');
    }
  },

  // ==========================================
  // METÓDOS AUXILIARES E INTERAÇÕES (CRUD)
  // ==========================================

  /**
   * Abre o modal de confirmação de entrega física da encomenda
   */
  openDeliverModal(id, recipient, aptInfo) {
    document.getElementById('del-pkg-id').value = id;
    document.getElementById('del-recipient-preview').innerText = recipient;
    document.getElementById('del-apt-preview').innerText = aptInfo;
    document.getElementById('del-recipient-name').value = '';
    this.openModal('deliver');
  },

  /**
   * Registra a saída rápida de um visitante (Dar Baixa)
   */
  async checkoutVisitor(id) {
    try {
      await API.registerVisitorExit(id);
      this.showToast('Saída Registrada', 'Visitante deu baixa e liberou a portaria.', 'success');
      this.loadVisitorsView();
      this.loadDashboardView(); // Recarregar estatísticas do painel
    } catch (err) {
      this.showToast('Falha ao Registrar Saída', err.message, 'error');
    }
  },

  /**
   * Abre formulário de residente pré-preenchido para edição
   */
  async editResident(id) {
    try {
      const res = await API.getResident(id);
      const resident = res.data.resident;

      document.getElementById('res-form-id').value = resident.id;
      document.getElementById('res-name').value = resident.name;
      document.getElementById('res-block').value = resident.block;
      document.getElementById('res-apt').value = resident.apartment;
      document.getElementById('res-phone').value = resident.phone;
      document.getElementById('res-email').value = resident.email;

      // Preencher o veículo
      if (resident.vehicles && resident.vehicles.length > 0) {
        const v = resident.vehicles[0];
        document.getElementById('res-car-plate').value = v.plate;
        document.getElementById('res-car-model').value = v.model;
        document.getElementById('res-car-color').value = v.color;
      } else {
        document.getElementById('res-car-plate').value = '';
        document.getElementById('res-car-model').value = '';
        document.getElementById('res-car-color').value = '';
      }

      document.getElementById('modal-resident-title').innerText = 'Editar Morador';
      this.openModal('resident');
    } catch (err) {
      this.showToast('Erro ao Buscar Cadastro', err.message, 'error');
    }
  },

  /**
   * Remove morador do sistema com confirmação
   */
  async deleteResident(id) {
    if (confirm('Tem certeza absoluta que deseja remover este morador do condomínio? Todos os dados dele serão apagados permanentemente.')) {
      try {
        await API.deleteResident(id);
        this.showToast('Morador Removido', 'Cadastro do residente excluído com sucesso.', 'success');
        this.loadResidentsView();
      } catch (err) {
        this.showToast('Falha na Exclusão', err.message, 'error');
      }
    }
  },

  /**
   * Amplia a imagem da etiqueta anexada
   */
  zoomPhoto(src) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.style.zIndex = '3000';
    overlay.innerHTML = `
      <div class="modal-content" style="max-width: 600px; display: flex; flex-direction: column; align-items: center; padding: 1.5rem;">
        <div class="modal-header" style="width: 100%; margin-bottom: 1rem;">
          <h2 style="font-size: 1.1rem;">Etiqueta da Encomenda Ampliada</h2>
          <button class="btn-close-modal" onclick="this.closest('.modal-overlay').remove()">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <img src="${src}" style="width: 100%; max-height: 400px; object-fit: contain; border-radius: 8px; border: 1px solid var(--border-color);">
        <button class="btn btn-secondary" style="margin-top: 1.2rem; width: auto;" onclick="this.closest('.modal-overlay').remove()">Fechar</button>
      </div>
    `;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
  },

  // ==========================================
  // SISTEMA DE CONTROLE DA WEBCAM
  // ==========================================
  
  /**
   * Abre o stream da câmera no modal
   */
  async startWebcamFeed() {
    this.DOM.webcam.capturedImg.style.display = 'none';
    this.DOM.webcam.video.style.display = 'block';
    this.DOM.webcam.laser.style.display = 'block';

    this.DOM.webcam.btnCapture.style.display = 'block';
    this.DOM.webcam.btnReset.style.display = 'none';

    State.capturedPhoto = '';

    const hasPhysicalCam = await Webcam.start(this.DOM.webcam.video);
    State.isCameraFallback = !hasPhysicalCam;
  },

  /**
   * Libera a câmera ao fechar
   */
  stopWebcamFeed() {
    Webcam.stop();
  },

  // ==========================================
  // UTILITÁRIOS DA REATIVIDADE DE TELA (UI/UX)
  // ==========================================

  openModal(modalKey) {
    const modal = this.DOM.modals[modalKey];
    if (modal) {
      modal.classList.add('active');
      
      // Foco automático ergonômico no primeiro input visível do modal!
      const firstInput = modal.querySelector('input:not([type="hidden"]), select');
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 150);
      }

      // Se for modal de Encomenda, disparar Webcam imediatamente!
      if (modalKey === 'package') {
        this.startWebcamFeed();
      }
    }
  },

  closeModal(modalKey) {
    const modal = this.DOM.modals[modalKey];
    if (modal) {
      modal.classList.remove('active');

      // Se for o de Encomenda, fechar stream para poupar hardware
      if (modalKey === 'package') {
        this.stopWebcamFeed();
      }
    }
  },

  /**
   * Renderizador de Efeito Esqueleto (Skeleton Loader) em elementos textuais
   */
  renderSkeleton(container, rowsCount = 3) {
    container.innerHTML = Array(rowsCount).fill(0).map(() => `
      <li class="timeline-item" style="opacity: 0.5;">
        <div class="timeline-icon-dot" style="background: rgba(255,255,255,0.02); animation: pulse 1.5s infinite ease-in-out;"></div>
        <div class="timeline-content" style="width: 80%;">
          <div style="height: 12px; background: rgba(255,255,255,0.05); border-radius: 4px; width: 45%; margin-bottom: 8px; animation: pulse 1.5s infinite ease-in-out;"></div>
          <div style="height: 10px; background: rgba(255,255,255,0.03); border-radius: 4px; width: 90%; animation: pulse 1.5s infinite ease-in-out;"></div>
        </div>
      </li>
    `).join('');
  },

  /**
   * Renderizador de loaders em tabelas
   */
  renderTableLoader(tbody, colsCount) {
    tbody.innerHTML = Array(4).fill(0).map(() => `
      <tr>
        <td colspan="${colsCount}" style="opacity: 0.6; text-align: center; padding: 1.5rem 0;">
          <div style="display: flex; align-items: center; justify-content: center; gap: 10px;">
            <div class="btn-loader" style="display: block; border-color: rgba(59, 130, 246, 0.2); border-top-color: var(--primary);"></div>
            <span style="font-size: 0.85rem; color: var(--text-secondary);">Sincronizando dados...</span>
          </div>
        </td>
      </tr>
    `).join('');
  },

  /**
   * Dispara um aviso flutuante Toast na tela do operador
   */
  showToast(title, message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'error') {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    } else {
      iconSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    }

    toast.innerHTML = `
      <div class="toast-icon">${iconSvg}</div>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
    `;

    this.DOM.toastContainer.appendChild(toast);

    // Timeout para animar saída e remover o elemento do DOM
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 350);
    }, 4000);
  },

  /**
   * Utilitário Debounce para não inundar o servidor com chamadas a cada caractere digitado
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
};

// Expor utilitários estáticos para botões onclick nas linhas de tabelas
window.App = {
  editResident: App.editResident.bind(App),
  deleteResident: App.deleteResident.bind(App),
  checkoutVisitor: App.checkoutVisitor.bind(App),
  zoomPhoto: App.zoomPhoto.bind(App),
  openDeliverModal: App.openDeliverModal.bind(App)
};
