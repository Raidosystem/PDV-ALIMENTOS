# Integração com Impressora Térmica

Este sistema suporta impressão térmica direta (ESC/POS) para etiquetas e comprovantes, essencial para operação profissional em pontos de venda.

## Métodos de Conexão

### 1. Rede (IP) - **RECOMENDADO**
Conecta via IP usando o **Bridge Local** ou impressora de rede.

**Vantagens:**
- Mais estável e confiável
- Não depende de APIs experimentais do navegador
- Funciona em qualquer navegador moderno
- Suporta múltiplas estações conectadas à mesma impressora

**Configuração:**
1. Instale e rode o Bridge Local no computador conectado à impressora
2. Configure em **Configurações → Impressora**:
   - Tipo: Rede (IP/Bridge Local)
   - IP: `localhost` (se Bridge Local na mesma máquina) ou IP da impressora
   - Porta: `9100` (padrão) ou conforme configurado

### 2. Serial (Web Serial API)
Conexão direta via porta serial usando Web Serial API.

**Requisitos:**
- Chrome/Edge 89+ ou navegadores baseados em Chromium
- Usuário deve conceder permissão de acesso à porta serial

**Configuração:**
1. Conecte a impressora via USB/Serial
2. Configure em **Configurações → Impressora**:
   - Tipo: Serial
3. Na primeira impressão, o navegador solicitará seleção da porta

### 3. USB (WebUSB)
Conexão direta via USB usando WebUSB API.

**Limitações:**
- Suporte limitado (nem todas impressoras compatíveis)
- Requer navegadores Chromium
- Permissões necessárias a cada sessão

## Bridge Local (Aplicativo Auxiliar)

### O que é?
Um aplicativo leve que roda em segundo plano no computador do caixa, facilitando comunicação entre o navegador e dispositivos locais (impressoras e balanças).

### Funcionalidades
- ✅ Impressão térmica ESC/POS via USB/Serial/Rede
- ✅ Leitura de balança via Serial/USB
- ✅ Servidor HTTP local (porta 9100 padrão)
- ✅ Reconexão automática
- ✅ Log de operações
- ✅ Interface de configuração

### Como Funciona
```
Navegador (PDV Pro) → HTTP → Bridge Local → Serial/USB → Impressora/Balança
```

### Instalação do Bridge Local

#### Opção 1: Node.js (Desenvolvimento)
```bash
# Clonar repositório ou criar pasta
mkdir pdv-bridge && cd pdv-bridge

# Instalar dependências
npm install express serialport body-parser

# Criar arquivo server.js (veja código abaixo)

# Executar
node server.js
```

#### Opção 2: Executável (Produção)
Download do executável compilado para Windows/Linux/Mac (futura release).

### Código do Bridge Local (server.js)

```javascript
const express = require('express');
const bodyParser = require('body-parser');
const { SerialPort } = require('serialport');

const app = express();
const PORT = 9100;

app.use(bodyParser.text({ type: 'text/plain' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Impressora
let printerPort = null;

// Configurar porta da impressora (ajuste conforme necessário)
const PRINTER_PATH = 'COM3'; // Windows: COM3, Linux: /dev/ttyUSB0, Mac: /dev/tty.usbserial

async function connectPrinter() {
  try {
    printerPort = new SerialPort({
      path: PRINTER_PATH,
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: 'none'
    });
    console.log('✓ Impressora conectada');
  } catch (error) {
    console.error('✗ Erro ao conectar impressora:', error.message);
  }
}

// Endpoint de impressão
app.post('/print', async (req, res) => {
  try {
    if (!printerPort || !printerPort.isOpen) {
      await connectPrinter();
    }

    const data = req.body;
    
    printerPort.write(data, (error) => {
      if (error) {
        console.error('Erro ao imprimir:', error);
        res.status(500).json({ error: error.message });
      } else {
        console.log('Impressão enviada');
        res.json({ success: true });
      }
    });
  } catch (error) {
    console.error('Erro:', error);
    res.status(500).json({ error: error.message });
  }
});

// Balança
let scalePort = null;
const SCALE_PATH = 'COM4'; // Ajuste conforme necessário

async function connectScale() {
  try {
    scalePort = new SerialPort({
      path: SCALE_PATH,
      baudRate: 9600,
    });
    console.log('✓ Balança conectada');
  } catch (error) {
    console.error('✗ Erro ao conectar balança:', error.message);
  }
}

// Endpoint para ler peso
app.get('/scale/read', async (req, res) => {
  try {
    if (!scalePort || !scalePort.isOpen) {
      await connectScale();
    }

    // Aguardar leitura estável (protocolo depende do modelo da balança)
    scalePort.once('data', (data) => {
      const weight = parseWeightData(data); // Implementar parser conforme protocolo
      res.json({ weight });
    });

    // Timeout se não receber dados
    setTimeout(() => {
      res.status(408).json({ error: 'Timeout aguardando leitura' });
    }, 5000);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function parseWeightData(buffer) {
  // Exemplo genérico - ajustar conforme protocolo da balança
  const data = buffer.toString('ascii');
  const match = data.match(/(\d+\.\d+)/);
  return match ? parseFloat(match[1]) : 0;
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    printer: printerPort?.isOpen ? 'connected' : 'disconnected',
    scale: scalePort?.isOpen ? 'connected' : 'disconnected',
  });
});

// Iniciar servidor
app.listen(PORT, async () => {
  console.log(`\n🚀 PDV Bridge Local rodando na porta ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log('\n📋 Endpoints:`);
  console.log(`  POST /print - Enviar comando ESC/POS`);
  console.log(`  GET  /scale/read - Ler peso da balança`);
  console.log(`  GET  /health - Status do sistema\n`);
  
  await connectPrinter();
  await connectScale();
});
```

### Configuração de Porta

**Windows:**
- Impressora: `COM1`, `COM2`, `COM3`, etc.
- Verificar em: Gerenciador de Dispositivos → Portas (COM e LPT)

**Linux:**
- Impressora: `/dev/ttyUSB0`, `/dev/ttyS0`, etc.
- Verificar: `ls /dev/tty*`
- Dar permissão: `sudo chmod 666 /dev/ttyUSB0`

**macOS:**
- Impressora: `/dev/tty.usbserial`, `/dev/cu.usbserial`, etc.
- Verificar: `ls /dev/tty.*`

## Formatos de Etiqueta

### Etiqueta de Peso (POS)
```
        FILÉ DE TILÁPIA
        
SKU: PEIX-001
--------------------------------
Peso:      1.450 KG

Preco/KG:  R$ 32.90

TOTAL: R$ 47.71
--------------------------------
Lote: L240115-001
Validade: 20/01/2024

Local: Freezer 1

15/01/2024 14:30
```

### Etiqueta de Lote (Inventário)
```
       ETIQUETA DE LOTE
       
       L240115-001
================================

FILÉ DE TILÁPIA
SKU: PEIX-001

Quantidade: 10 KG
Recebimento: 15/01/2024
Validade: 20/01/2024
Local: Freezer 1

       [QR CODE]
       
   Escaneie para detalhes
   
PDV Pro - Sistema de Gestao
     15/01/2024
```

## Comandos ESC/POS

O sistema utiliza comandos ESC/POS padrão:
- `ESC @` - Inicializar impressora
- `ESC a` - Alinhamento (esquerda/centro/direita)
- `ESC E` - Negrito
- `GS !` - Tamanho de fonte
- `GS V` - Corte de papel
- `GS (k` - Imprimir QR Code
- `GS k` - Imprimir código de barras

## Troubleshooting

### Erro: "Impressora não configurada"
**Solução:** Configure a impressora em **Configurações → Impressora**

### Erro: "Erro ao conectar com impressora"
**Solução:** 
1. Verifique se o Bridge Local está rodando
2. Teste o endpoint: `http://localhost:9100/health`
3. Verifique as portas COM/USB no Bridge Local

### Erro: "Web Serial API não disponível"
**Solução:** Use Chrome/Edge ou instale o Bridge Local

### Impressão sai cortada ou desformatada
**Solução:** 
1. Verifique a largura do papel nas configurações (58mm ou 80mm)
2. Ajuste os comandos ESC/POS conforme o modelo da impressora

### QR Code não imprime ou não funciona
**Solução:**
1. Algumas impressoras mais antigas não suportam QR codes via ESC/POS
2. Use código de barras EAN-13 como alternativa
3. Ou use impressão normal do navegador (suporte a QR via imagem)

## Testando a Impressora

1. Vá em **Configurações → Impressora**
2. Configure os parâmetros
3. Clique em **Teste de Impressão**
4. Deve imprimir:
```
        TESTE
        
Impressora configurada com sucesso!

15/01/2024 14:30:00
```

## Alternativa sem Bridge Local

Se não quiser usar o Bridge Local:

1. **Impressão do Navegador:** Use `window.print()` com folhas pré-formatadas
2. **Impressora de Rede:** Configure impressora térmica com IP e conecte diretamente
3. **Compartilhamento:** Compartilhe a impressora na rede e conecte via IP

## Próximos Passos

- [ ] Desenvolver aplicativo Bridge Local com interface gráfica
- [ ] Suporte a múltiplas impressoras simultâneas
- [ ] Auto-detecção de portas USB/Serial
- [ ] Painel de monitoramento em tempo real
- [ ] Suporte a mais protocolos de balança
- [ ] Instalador one-click para Windows/Linux/Mac

## Suporte

Para dúvidas ou problemas:
1. Verifique este guia
2. Teste com "Teste de Impressão"
3. Verifique logs do Bridge Local
4. Consulte documentação da sua impressora
