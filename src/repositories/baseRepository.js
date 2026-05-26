const db = require('../config/database');

/**
 * Repositório Base Genérico para as Entidades do Sistema (Clean Architecture Repository Pattern)
 */
class BaseRepository {
  constructor(tableName) {
    this.tableName = tableName;
  }

  /**
   * Retorna todos os registros da tabela
   */
  async findAll() {
    return await db.read(this.tableName);
  }

  /**
   * Retorna um registro pelo ID
   */
  async findById(id) {
    const data = await this.findAll();
    return data.find(item => item.id === id) || null;
  }

  /**
   * Adiciona um novo registro à tabela
   */
  async create(item) {
    const data = await this.findAll();
    data.push(item);
    await db.write(this.tableName, data);
    return item;
  }

  /**
   * Atualiza um registro existente
   */
  async update(id, updates) {
    const data = await this.findAll();
    const index = data.findIndex(item => item.id === id);
    
    if (index === -1) {
      return null;
    }

    // Merge dos campos mantendo o ID intacto
    const updatedItem = {
      ...data[index],
      ...updates,
      id // garante que o id original não seja alterado
    };

    data[index] = updatedItem;
    await db.write(this.tableName, data);
    return updatedItem;
  }

  /**
   * Remove um registro da tabela pelo ID
   */
  async delete(id) {
    const data = await this.findAll();
    const filteredData = data.filter(item => item.id !== id);
    
    if (data.length === filteredData.length) {
      return false; // Registro não encontrado
    }

    await db.write(this.tableName, filteredData);
    return true;
  }
}

module.exports = BaseRepository;
