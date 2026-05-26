class Visitor {
  constructor({
    id,
    name,
    document,
    phone,
    type,
    company,
    targetBlock,
    targetApartment,
    entryTime,
    exitTime,
    authorizedBy,
    operatorName
  }) {
    this.id = id || `vis_${Math.random().toString(36).substr(2, 9)}`;
    this.name = name ? name.trim() : '';
    this.document = document ? document.trim() : '';
    this.phone = phone ? phone.trim() : '';
    this.type = type || 'VISITANTE'; // VISITANTE ou PRESTADOR
    this.company = company ? company.trim() : '';
    this.targetBlock = targetBlock ? targetBlock.trim().toUpperCase() : '';
    this.targetApartment = targetApartment ? targetApartment.trim() : '';
    this.entryTime = entryTime || new Date().toISOString();
    this.exitTime = exitTime || null;
    this.authorizedBy = authorizedBy ? authorizedBy.trim() : '';
    this.operatorName = operatorName ? operatorName.trim() : 'Sistema';
  }

  static validate(data) {
    const errors = [];
    if (!data.name || data.name.trim().length < 2) {
      errors.push('O nome do visitante/prestador é obrigatório.');
    }
    if (!data.document || data.document.trim().length < 5) {
      errors.push('O documento (RG/CPF) é obrigatório.');
    }
    if (!['VISITANTE', 'PRESTADOR'].includes(data.type)) {
      errors.push('O tipo de visitante deve ser "VISITANTE" ou "PRESTADOR".');
    }
    if (data.type === 'PRESTADOR' && (!data.company || data.company.trim().length === 0)) {
      errors.push('Para prestadores de serviço, a empresa é obrigatória.');
    }
    if (!data.targetBlock || data.targetBlock.trim().length === 0) {
      errors.push('O bloco de destino é obrigatório.');
    }
    if (!data.targetApartment || data.targetApartment.trim().length === 0) {
      errors.push('O apartamento de destino é obrigatório.');
    }
    if (!data.authorizedBy || data.authorizedBy.trim().length === 0) {
      errors.push('O nome do morador que autorizou a entrada é obrigatório.');
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = Visitor;
