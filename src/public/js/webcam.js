/**
 * Webcam Capture Manager - Sistema de Portaria San Marino
 * Gerencia a ativação da câmera, captura de frames da etiqueta e fallback elegante em aparelhos sem webcam.
 */
const Webcam = {
  stream: null,

  /**
   * Inicializa e inicia o feed da webcam no elemento de vídeo informado
   */
  async start(videoEl) {
    try {
      this.stop(); // Garante que qualquer track anterior seja limpa
      
      const constraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'environment' // Câmera traseira no celular, ou padrão no PC
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoEl.srcObject = this.stream;
      videoEl.setAttribute('playsinline', true);
      await videoEl.play();
      return true; // Câmera aberta com sucesso
    } catch (error) {
      console.warn('[Webcam] Câmera física não encontrada ou permissão negada. Ativando fallback dinâmico.', error);
      return false; // Falha na inicialização física, usar simulação
    }
  },

  /**
   * Para a transmissão da webcam e libera o hardware da câmera
   */
  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  },

  /**
   * Captura o frame atual do vídeo ou desenha um fallback simulado em um canvas, retornando uma string Base64 (JPEG)
   */
  capture(videoEl, canvasEl, isFallback = false) {
    const ctx = canvasEl.getContext('2d');
    const width = canvasEl.width;
    const height = canvasEl.height;

    if (!isFallback && this.stream && videoEl.readyState === videoEl.HAVE_ENOUGH_DATA) {
      // Captura o frame do vídeo físico
      ctx.drawImage(videoEl, 0, 0, width, height);
    } else {
      // DESENHO DO FALLBACK PREMIUM SIMULADO
      // Preencher fundo com gradiente escuro profissional estilo digital
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Desenhar mira de scanner/etiqueta
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 40, width - 80, height - 80);

      // Cantos do scanner
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 6;
      const len = 30;
      
      // Topo esquerdo
      ctx.beginPath(); ctx.moveTo(40 + len, 40); ctx.lineTo(40, 40); ctx.lineTo(40, 40 + len); ctx.stroke();
      // Topo direito
      ctx.beginPath(); ctx.moveTo(width - 40 - len, 40); ctx.lineTo(width - 40, 40); ctx.lineTo(width - 40, 40 + len); ctx.stroke();
      // Base esquerda
      ctx.beginPath(); ctx.moveTo(40 + len, height - 40); ctx.lineTo(40, height - 40); ctx.lineTo(40, height - 40 - len); ctx.stroke();
      // Base direita
      ctx.beginPath(); ctx.moveTo(width - 40 - len, height - 40); ctx.lineTo(width - 40, height - 40); ctx.lineTo(width - 40, height - 40 - len); ctx.stroke();

      // Linha vermelha de leitura laser no centro (estilo scanner)
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(35, height / 2);
      ctx.lineTo(width - 35, height / 2);
      ctx.stroke();
      
      // Limpar sombras para textos
      ctx.shadowBlur = 0;

      // Código de barra simulado no centro da etiqueta
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(width / 2 - 100, height / 2 - 60, 200, 40);
      
      ctx.fillStyle = '#000000';
      const barcodeStart = width / 2 - 90;
      for (let i = 0; i < 28; i++) {
        const w = (i % 3 === 0 || i % 7 === 0) ? 6 : 2;
        const x = barcodeStart + (i * 6);
        if (x < width / 2 + 90) {
          ctx.fillRect(x, height / 2 - 50, w, 25);
        }
      }

      // Selo do Condomínio
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORTARIA SAN MARINO', width / 2, height / 2 + 40);

      // Marca d'água de Data/Hora
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      const nowStr = new Date().toLocaleString('pt-BR');
      ctx.fillText(`ETIQUETA CAPTURADA - ${nowStr}`, width / 2, height / 2 + 70);
      ctx.fillText('CAMERA VIRTUAL SIMULADA', width / 2, height / 2 + 90);
    }

    // Parar câmera para economizar hardware
    this.stop();

    // Exportar imagem codificada em Base64
    return canvasEl.toDataURL('image/jpeg', 0.85);
  }
};

window.Webcam = {
  start: Webcam.start.bind(Webcam),
  stop: Webcam.stop.bind(Webcam),
  capture: Webcam.capture.bind(Webcam)
};
