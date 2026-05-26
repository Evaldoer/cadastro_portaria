/**
 * API Client - Sistema de Portaria San Marino
 * Gerencia chamadas HTTP, armazenamento do token JWT e cabeçalhos de autorização.
 */
const API = {
  BASE_URL: '/api',

  /**
   * Obtém o token JWT guardado no localStorage
   */
  getToken() {
    return localStorage.getItem('sam_marino_token');
  },

  /**
   * Salva o token JWT no localStorage
   */
  setToken(token) {
    localStorage.setItem('sam_marino_token', token);
  },

  /**
   * Remove o token JWT (Logout)
   */
  clearToken() {
    localStorage.removeItem('sam_marino_token');
    localStorage.removeItem('sam_marino_user');
  },

  /**
   * Salva dados do usuário logado
   */
  setUser(user) {
    localStorage.setItem('sam_marino_user', JSON.stringify(user));
  },

  /**
   * Obtém dados do usuário logado
   */
  getUser() {
    const user = localStorage.getItem('sam_marino_user');
    return user ? JSON.parse(user) : null;
  },

  /**
   * Verifica se o operador está autenticado
   */
  isAuthenticated() {
    return !!this.getToken();
  },

  /**
   * Wrapper genérico para fetch assíncrono com cabeçalho de autenticação
   */
  async request(endpoint, options = {}) {
    const url = `${this.BASE_URL}${endpoint}`;
    
    // Injetar headers padrão
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Injetar Token JWT se o usuário estiver logado
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      
      // Se responder 204 No Content
      if (response.status === 204) {
        return { success: true };
      }

      const result = await response.json();

      if (!response.ok) {
        // Se o token expirou ou é inválido, forçar logout
        if (response.status === 401 && this.isAuthenticated()) {
          this.clearToken();
          window.dispatchEvent(new CustomEvent('auth-expired'));
        }
        
        throw new Error(result.message || 'Erro ao processar requisição.');
      }

      return result;
    } catch (error) {
      console.error(`[API Request Error] ${url}:`, error);
      throw error;
    }
  },

  // === MÓDULO DE AUTENTICAÇÃO ===
  async login(username, password) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (response.status === 'success') {
      this.setToken(response.token);
      this.setUser(response.data.user);
    }
    return response.data.user;
  },

  async getMe() {
    const response = await this.request('/auth/me');
    return response.data.user;
  },

  // === MÓDULO DE DASHBOARD ===
  async getDashboardMetrics() {
    return await this.request('/dashboard/metrics');
  },

  // === MÓDULO DE MORADORES ===
  async getResidents(searchQuery = '', blockFilter = '') {
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (blockFilter) params.append('block', blockFilter);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await this.request(`/residents${queryString}`);
  },

  async getResident(id) {
    return await this.request(`/residents/${id}`);
  },

  async createResident(residentData) {
    return await this.request('/residents', {
      method: 'POST',
      body: JSON.stringify(residentData),
    });
  },

  async updateResident(id, residentData) {
    return await this.request(`/residents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(residentData),
    });
  },

  async deleteResident(id) {
    return await this.request(`/residents/${id}`, {
      method: 'DELETE',
    });
  },

  // === MÓDULO DE VISITANTES ===
  async getVisitors(searchQuery = '', typeFilter = '', activeOnly = false) {
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (typeFilter) params.append('type', typeFilter);
    if (activeOnly) params.append('active', 'true');

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await this.request(`/visitors${queryString}`);
  },

  async registerVisitorEntry(visitorData) {
    return await this.request('/visitors', {
      method: 'POST',
      body: JSON.stringify(visitorData),
    });
  },

  async registerVisitorExit(id) {
    return await this.request(`/visitors/${id}/exit`, {
      method: 'PATCH',
    });
  },

  // === MÓDULO DE ENCOMENDAS ===
  async getPackages(searchQuery = '', statusFilter = '', categoryFilter = '') {
    const params = new URLSearchParams();
    if (searchQuery) params.append('q', searchQuery);
    if (statusFilter) params.append('status', statusFilter);
    if (categoryFilter) params.append('category', categoryFilter);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await this.request(`/packages${queryString}`);
  },

  async receivePackage(packageData) {
    return await this.request('/packages', {
      method: 'POST',
      body: JSON.stringify(packageData),
    });
  },

  async deliverPackage(id, deliveredTo) {
    return await this.request(`/packages/${id}/deliver`, {
      method: 'PATCH',
      body: JSON.stringify({ deliveredTo }),
    });
  }
};

window.API = API;
