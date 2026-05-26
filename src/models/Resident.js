class Resident {
  constructor({ id, name, block, apartment, phone, email, vehicles, createdAt }) {
    this.id = id || `res_${Math.random().toString(36).substr(2, 9)}`;
    this.name = name ? name.trim() : '';
    this.block = block ? block.trim().toUpperCase() : '';
    this.apartment = apartment ? apartment.trim() : '';
    this.phone = phone ? phone.trim() : '';
    this.email = email ? email.toLowerCase().trim() : '';
    this.vehicles = Array.isArray(vehicles) ? vehicles.map(v => ({
      plate: v.plate ? v.plate.trim().toUpperCase() : '',
      model: v.model ? v.model.trim() : '',
      color: v.color ? v.color.trim() : ''
    })) : [];
    this.createdAt = createdAt || new Date().toISOString();
  }

  static validate(data) {
    const errors = [];
    if (!data.name || data.name.trim().length < 2) {
      errors.push('O nome do morador é obrigatório.');
    }
    if (!data.block || data.block.trim().length === 0) {
      errors.push('O bloco é obrigatório.');
    }
    if (!data.apartment || data.apartment.trim().length === 0) {
      errors.push('O apartamento é obrigatório.');
    }
    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) {
      errors.push('O formato do e-mail é inválido.');
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = Resident;
