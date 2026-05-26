const residentRepository = require('../repositories/residentRepository');
const Resident = require('../models/Resident');
const { AppError } = require('../middlewares/errorHandler');

const residentController = {
  /**
   * Listar todos os moradores ou filtrar por busca textual/bloco
   */
  async getAll(req, res, next) {
    try {
      const { q, block } = req.query;
      const residents = await residentRepository.search(q, block);

      res.status(200).json({
        status: 'success',
        results: residents.length,
        data: { residents }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Obter dados de um único morador pelo ID
   */
  async getOne(req, res, next) {
    try {
      const resident = await residentRepository.findById(req.params.id);

      if (!resident) {
        return next(new AppError('Nenhum morador encontrado com este ID.', 404));
      }

      res.status(200).json({
        status: 'success',
        data: { resident }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Cadastrar um novo morador
   */
  async create(req, res, next) {
    try {
      const { name, block, apartment, phone, email, vehicles } = req.body;

      // 1. Validar se já existe morador registrado nesse Bloco + Apartamento
      const existingResident = await residentRepository.findByBlockAndApartment(block, apartment);
      if (existingResident) {
        return next(new AppError(`Já existe um morador cadastrado no bloco ${block.toUpperCase()}, apartamento ${apartment}.`, 400));
      }

      // 2. Instanciar a entidade para padronizar e limpar os campos
      const newResident = new Resident({
        name,
        block,
        apartment,
        phone,
        email,
        vehicles
      });

      // 3. Persistir
      const savedResident = await residentRepository.create(newResident);

      res.status(201).json({
        status: 'success',
        data: { resident: savedResident }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Atualizar dados de um morador existente
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, block, apartment, phone, email, vehicles } = req.body;

      // 1. Verificar se o morador existe
      const resident = await residentRepository.findById(id);
      if (!resident) {
        return next(new AppError('Nenhum morador encontrado com este ID.', 404));
      }

      // 2. Se estiver alterando Bloco ou Apartamento, verificar duplicidade em outro registro
      if (block && apartment && (block !== resident.block || apartment !== resident.apartment)) {
        const existingResident = await residentRepository.findByBlockAndApartment(block, apartment);
        if (existingResident && existingResident.id !== id) {
          return next(new AppError(`Já existe outro morador cadastrado no bloco ${block.toUpperCase()}, apartamento ${apartment}.`, 400));
        }
      }

      // 3. Normalizar dados com a entidade antes de salvar
      const updatedEntity = new Resident({
        id,
        name: name || resident.name,
        block: block || resident.block,
        apartment: apartment || resident.apartment,
        phone: phone !== undefined ? phone : resident.phone,
        email: email !== undefined ? email : resident.email,
        vehicles: vehicles !== undefined ? vehicles : resident.vehicles,
        createdAt: resident.createdAt
      });

      // 4. Salvar atualização
      const updatedResident = await residentRepository.update(id, updatedEntity);

      res.status(200).json({
        status: 'success',
        data: { resident: updatedResident }
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Remover um morador
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;

      const deleted = await residentRepository.delete(id);
      if (!deleted) {
        return next(new AppError('Nenhum morador encontrado com este ID para exclusão.', 404));
      }

      res.status(204).json({
        status: 'success',
        data: null
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = residentController;
