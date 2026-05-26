const BaseRepository = require('./baseRepository');

class UserRepository extends BaseRepository {
  constructor() {
    super('users');
  }

  /**
   * Encontra um usuário pelo nome de login (username)
   */
  async findByUsername(username) {
    if (!username) return null;
    const users = await this.findAll();
    return users.find(u => u.username.toLowerCase() === username.toLowerCase().trim()) || null;
  }
}

module.exports = new UserRepository();
