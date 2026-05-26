const BaseRepository = require('./baseRepository');

class ResidentRepository extends BaseRepository {
  constructor() {
    super('residents');
  }

  /**
   * Encontra um morador pela combinação exata de Bloco e Apartamento
   */
  async findByBlockAndApartment(block, apartment) {
    const residents = await this.findAll();
    return residents.find(r => 
      r.block.toUpperCase() === block.toUpperCase().trim() && 
      r.apartment === apartment.trim()
    ) || null;
  }

  /**
   * Busca avançada por termo (nome, telefone, veículo/placa) e filtro de bloco
   */
  async search(query = '', blockFilter = '') {
    let residents = await this.findAll();
    const cleanQuery = query.toLowerCase().trim();

    // 1. Filtrar por bloco se especificado
    if (blockFilter) {
      residents = residents.filter(r => r.block.toUpperCase() === blockFilter.toUpperCase().trim());
    }

    // 2. Aplicar busca por texto (se houver termo de busca)
    if (cleanQuery) {
      residents = residents.filter(r => {
        const matchesName = r.name.toLowerCase().includes(cleanQuery);
        const matchesPhone = r.phone.includes(cleanQuery);
        const matchesApt = r.apartment.includes(cleanQuery);
        
        // Buscar em veículos do morador
        const matchesVehicle = r.vehicles.some(v => 
          v.plate.toLowerCase().includes(cleanQuery) || 
          v.model.toLowerCase().includes(cleanQuery)
        );

        return matchesName || matchesPhone || matchesApt || matchesVehicle;
      });
    }

    // Ordenar moradores alfabeticamente por bloco, apartamento e depois nome
    return residents.sort((a, b) => {
      const blockCompare = a.block.localeCompare(b.block);
      if (blockCompare !== 0) return blockCompare;
      
      const aptCompare = parseInt(a.apartment) - parseInt(b.apartment);
      if (!isNaN(aptCompare) && aptCompare !== 0) return aptCompare;
      
      return a.name.localeCompare(b.name);
    });
  }
}

module.exports = new ResidentRepository();
