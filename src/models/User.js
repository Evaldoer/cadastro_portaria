class User {
  constructor({ id, name, username, password, role, createdAt }) {
    this.id = id || `usr_${Math.random().toString(36).substr(2, 9)}`;
    this.name = name ? name.trim() : '';
    this.username = username ? username.toLowerCase().trim() : '';
    this.password = password;
    this.role = role || 'PORTEIRO'; // ADMIN, PORTEIRO, SINDICO
    this.createdAt = createdAt || new Date().toISOString();
  }

  static validate(data) {
    const errors = [];
    if (!data.name || data.name.trim().length < 2) {
      errors.push('Nome do usuário deve conter no mínimo 2 caracteres.');
    }
    if (!data.username || data.username.trim().length < 3) {
      errors.push('O nome de usuário deve conter no mínimo 3 caracteres.');
    }
    if (!data.password || data.password.length < 6) {
      errors.push('A senha deve conter no mínimo 6 caracteres.');
    }
    if (!['ADMIN', 'PORTEIRO', 'SINDICO'].includes(data.role)) {
      errors.push('Nível de acesso inválido. Permitidos: ADMIN, PORTEIRO, SINDICO.');
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = User;
