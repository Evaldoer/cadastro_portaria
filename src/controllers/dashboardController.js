const residentRepository = require('../repositories/residentRepository');
const visitorRepository = require('../repositories/visitorRepository');
const packageRepository = require('../repositories/packageRepository');

const dashboardController = {
  /**
   * Compila dados estatísticos e um feed dinâmico de atividades recentes para o painel inicial
   */
  async getMetrics(req, res, next) {
    try {
      // 1. Ler todos os dados simultaneamente
      const [residents, visitors, packages] = await Promise.all([
        residentRepository.findAll(),
        visitorRepository.findAll(),
        packageRepository.findAll(),
      ]);

      // 2. Extrair métricas essenciais para os cards superiores
      const totalResidents = residents.length;
      
      // Visitantes/prestadores ativos dentro
      const activeVisitors = visitors.filter(v => v.exitTime === null).length;
      
      // Encomendas pendentes de retirada
      const pendingPackages = packages.filter(p => p.status === 'PENDENTE').length;

      // 3. Montar um Feed de Atividades recentes consolidado e unificado
      const feedItems = [];

      // A. Acessos recentes (Entradas e Saídas)
      visitors.forEach(v => {
        // Registro de entrada
        feedItems.push({
          id: `feed_vis_in_${v.id}`,
          timestamp: v.entryTime,
          type: 'VISITOR_ENTRY',
          title: `${v.type === 'PRESTADOR' ? 'Prestador' : 'Visitante'} entrou`,
          description: `${v.name} (${v.company || 'Particular'}) foi para Bloco ${v.targetBlock} - Apt ${v.targetApartment}.`,
          operator: v.operatorName,
          category: 'access'
        });

        // Registro de saída (se houver)
        if (v.exitTime) {
          feedItems.push({
            id: `feed_vis_out_${v.id}`,
            timestamp: v.exitTime,
            type: 'VISITOR_EXIT',
            title: `${v.type === 'PRESTADOR' ? 'Prestador' : 'Visitante'} saiu`,
            description: `${v.name} liberou a saída do condomínio.`,
            operator: v.operatorName,
            category: 'access'
          });
        }
      });

      // B. Encomendas recentes (Recebidas e Retiradas)
      packages.forEach(p => {
        // Recebimento
        feedItems.push({
          id: `feed_pkg_rec_${p.id}`,
          timestamp: p.receivedAt,
          type: 'PACKAGE_RECEIVED',
          title: `Encomenda recebida`,
          description: `${p.category} destinado a ${p.recipientName} (Bí ${p.block} - Apt ${p.apartment}).${p.trackingCode ? ` Rastreio: ${p.trackingCode}` : ''}`,
          operator: p.operatorName,
          category: 'package'
        });

        // Entrega (se houver)
        if (p.deliveredAt) {
          feedItems.push({
            id: `feed_pkg_del_${p.id}`,
            timestamp: p.deliveredAt,
            type: 'PACKAGE_DELIVERED',
            title: `Encomenda retirada`,
            description: `Retirada por ${p.deliveredTo}.`,
            operator: p.operatorName,
            category: 'package'
          });
        }
      });

      // C. Novos moradores cadastrados recentemente
      residents.forEach(r => {
        feedItems.push({
          id: `feed_res_new_${r.id}`,
          timestamp: r.createdAt,
          type: 'RESIDENT_CREATED',
          title: `Morador cadastrado`,
          description: `${r.name} registrado no Bloco ${r.block} - Apt ${r.apartment}.`,
          operator: 'Administração',
          category: 'resident'
        });
      });

      // 4. Ordenar o feed consolidado por data/hora decrescente (mais recente primeiro)
      const sortedFeed = feedItems
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 15); // Limitar aos 15 eventos mais recentes para não sobrecarregar

      res.status(200).json({
        status: 'success',
        data: {
          metrics: {
            totalResidents,
            activeVisitors,
            pendingPackages
          },
          activityFeed: sortedFeed
        }
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = dashboardController;
