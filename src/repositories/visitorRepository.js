const BaseRepository = require('./baseRepository');

class VisitorRepository extends BaseRepository {
  constructor() {
    super('visitors');
  }

  /**
   * Retorna os visitantes/prestadores que estão ATUALMENTE no condomínio (sem horário de saída)
   */
  async findActive() {
    const visitors = await this.findAll();
    return visitors.filter(v => v.exitTime === null);
  }

  /**
   * Busca e filtragem no histórico de acessos
   */
  async search(query = '', typeFilter = '', isActiveOnly = false) {
    let visitors = await this.findAll();
    const cleanQuery = query.toLowerCase().trim();

    // 1. Filtrar por visitantes ainda dentro (ativos)
    if (isActiveOnly) {
      visitors = visitors.filter(v => v.exitTime === null);
    }

    // 2. Filtrar por tipo (VISITANTE ou PRESTADOR)
    if (typeFilter) {
      visitors = visitors.filter(v => v.type === typeFilter.toUpperCase().trim());
    }

    // 3. Busca por texto
    if (cleanQuery) {
      visitors = visitors.filter(v => {
        const matchesName = v.name.toLowerCase().includes(cleanQuery);
        const matchesDoc = v.document.toLowerCase().includes(cleanQuery);
        const matchesPhone = v.phone.includes(cleanQuery);
        const matchesCompany = v.company ? v.company.toLowerCase().includes(cleanQuery) : false;
        const matchesApt = v.targetApartment.includes(cleanQuery);
        const matchesAuth = v.authorizedBy.toLowerCase().includes(cleanQuery);

        return matchesName || matchesDoc || matchesPhone || matchesCompany || matchesApt || matchesAuth;
      });
    }

    // Retornar ordenado por horário de entrada decrescente (mais recente primeiro)
    return visitors.sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
  }
}

module.exports = new VisitorRepository();
