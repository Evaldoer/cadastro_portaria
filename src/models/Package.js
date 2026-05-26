class Package {
  constructor({
    id,
    recipientName,
    block,
    apartment,
    category,
    trackingCode,
    receivedAt,
    status,
    photoPath,
    deliveredAt,
    deliveredTo,
    operatorName
  }) {
    this.id = id || `pkg_${Math.random().toString(36).substr(2, 9)}`;
    this.recipientName = recipientName ? recipientName.trim() : '';
    this.block = block ? block.trim().toUpperCase() : '';
    this.apartment = apartment ? apartment.trim() : '';
    this.category = category || 'PACOTE'; // CORRESPONDENCIA, PACOTE, ELETRO, OUTROS
    this.trackingCode = trackingCode ? trackingCode.trim().toUpperCase() : '';
    this.receivedAt = receivedAt || new Date().toISOString();
    this.status = status || 'PENDENTE'; // PENDENTE ou ENTREGUE
    this.photoPath = photoPath || ''; // Armazena a imagem capturada (Base64 ou URI de arquivo)
    this.deliveredAt = deliveredAt || null;
    this.deliveredTo = deliveredTo || null;
    this.operatorName = operatorName ? operatorName.trim() : 'Sistema';
  }

  static validate(data) {
    const errors = [];
    if (!data.recipientName || data.recipientName.trim().length < 2) {
      errors.push('O nome do destinatário é obrigatório.');
    }
    if (!data.block || data.block.trim().length === 0) {
      errors.push('O bloco é obrigatório.');
    }
    if (!data.apartment || data.apartment.trim().length === 0) {
      errors.push('O apartamento é obrigatório.');
    }
    const category = data.category || 'PACOTE';
    if (!['CORRESPONDENCIA', 'PACOTE', 'ELETRO', 'OUTROS'].includes(category)) {
      errors.push('A categoria de encomenda é inválida. Permitidos: CORRESPONDENCIA, PACOTE, ELETRO, OUTROS.');
    }
    const status = data.status || 'PENDENTE';
    if (!['PENDENTE', 'ENTREGUE'].includes(status)) {
      errors.push('O status da encomenda é inválido. Permitidos: PENDENTE, ENTREGUE.');
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = Package;
