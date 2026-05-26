const BaseRepository = require('./baseRepository');

class PackageRepository extends BaseRepository {
  constructor() {
    super('packages');
  }

  /**
   * Retorna apenas encomendas PENDENTES de retirada
   */
  async findPending() {
    const packages = await this.findAll();
    return packages.filter(p => p.status === 'PENDENTE');
  }

  /**
   * Filtra e busca encomendas com base em vários critérios
   */
  async search(query = '', statusFilter = '', categoryFilter = '') {
    let packages = await this.findAll();
    const cleanQuery = query.toLowerCase().trim();

    // 1. Filtrar por Status (PENDENTE ou ENTREGUE)
    if (statusFilter) {
      packages = packages.filter(p => p.status === statusFilter.toUpperCase().trim());
    }

    // 2. Filtrar por Categoria (CORRESPONDENCIA, PACOTE, ELETRO, OUTROS)
    if (categoryFilter) {
      packages = packages.filter(p => p.category === categoryFilter.toUpperCase().trim());
    }

    // 3. Busca por texto (Destinatário, Bloco, Apto, Código de Rastreio)
    if (cleanQuery) {
      packages = packages.filter(p => {
        const matchesRecipient = p.recipientName.toLowerCase().includes(cleanQuery);
        const matchesApt = p.apartment.includes(cleanQuery);
        const matchesBlock = p.block.toLowerCase() === cleanQuery;
        const matchesTracking = p.trackingCode ? p.trackingCode.toLowerCase().includes(cleanQuery) : false;

        return matchesRecipient || matchesApt || matchesBlock || matchesTracking;
      });
    }

    // Ordenar por data de recebimento decrescente (mais recente primeiro)
    return packages.sort((a, b) => new Date(b.receivedAt) - new Date(a.receivedAt));
  }
}

module.exports = new PackageRepository();
