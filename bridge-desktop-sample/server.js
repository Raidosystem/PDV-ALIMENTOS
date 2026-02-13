const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const { SerialPort } = require('serialport');
const http = require('http');

const PORT = process.env.PORT || 9876;
const SIMULATE = process.env.SIMULATE === 'true';

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

app.use(cors());
app.use(express.json());

let printerConnection = null;
let scaleConnection = null;
let printerConfig = null;
let scaleConfig = null;

const clients = new Set();

wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  clients.add(ws);

  ws.send(JSON.stringify({
    type: 'status',
    printer: printerConnection ? 'connected' : 'disconnected',
    scale: scaleConnection ? 'connected' : 'disconnected'
  }));

  ws.on('close', () => {
    clients.delete(ws);
    console.log('WebSocket client disconnected');
  });
});

function broadcast(message) {
  const data = JSON.stringify(message);
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    simulate: SIMULATE
  });
});

app.post('/printer/configure', async (req, res) => {
  try {
    printerConfig = req.body;
    console.log('Configuring printer:', printerConfig);

    if (SIMULATE) {
      printerConnection = { simulated: true };
      broadcast({ type: 'status', printer: 'connected' });
      return res.json({ connected: true });
    }

    if (printerConfig.connectionType === 'network') {
      const net = require('net');
      printerConnection = new net.Socket();
      
      await new Promise((resolve, reject) => {
        printerConnection.connect(
          parseInt(printerConfig.networkPort),
          printerConfig.networkIp,
          () => {
            console.log('Printer connected');
            resolve();
          }
        );
        
        printerConnection.on('error', reject);
        setTimeout(() => reject(new Error('Connection timeout')), 5000);
      });

      broadcast({ type: 'status', printer: 'connected' });
      res.json({ connected: true });
    } else if (printerConfig.connectionType === 'serial' || printerConfig.connectionType === 'usb') {
      printerConnection = new SerialPort({
        path: printerConfig.serialPort,
        baudRate: parseInt(printerConfig.baudRate)
      });

      printerConnection.on('open', () => {
        console.log('Serial printer connected');
        broadcast({ type: 'status', printer: 'connected' });
      });

      printerConnection.on('error', (err) => {
        console.error('Serial printer error:', err);
        broadcast({ type: 'status', printer: 'error' });
      });

      res.json({ connected: true });
    }
  } catch (error) {
    console.error('Printer configuration error:', error);
    broadcast({ type: 'status', printer: 'error' });
    res.status(500).json({ error: error.message });
  }
});

app.post('/printer/print', async (req, res) => {
  try {
    const { type, content, config } = req.body;
    console.log('Print request:', { type, contentLength: content.length });

    if (!printerConnection) {
      return res.status(400).json({ error: 'Printer not configured' });
    }

    if (SIMULATE) {
      console.log('SIMULATED PRINT:\n' + content);
      return res.json({ success: true });
    }

    const escpos = generateESCPOS(content, config);

    if (printerConfig.connectionType === 'network') {
      printerConnection.write(escpos);
      res.json({ success: true });
    } else {
      printerConnection.write(escpos, (err) => {
        if (err) {
          console.error('Print error:', err);
          return res.status(500).json({ error: err.message });
        }
        res.json({ success: true });
      });
    }
  } catch (error) {
    console.error('Print error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/scale/configure', async (req, res) => {
  try {
    scaleConfig = req.body;
    console.log('Configuring scale:', scaleConfig);

    if (SIMULATE) {
      scaleConnection = { simulated: true };
      broadcast({ type: 'status', scale: 'connected' });
      startSimulatedWeightReading();
      return res.json({ connected: true });
    }

    scaleConnection = new SerialPort({
      path: scaleConfig.serialPort,
      baudRate: parseInt(scaleConfig.baudRate)
    });

    scaleConnection.on('open', () => {
      console.log('Scale connected');
      broadcast({ type: 'status', scale: 'connected' });
      startWeightReading();
    });

    scaleConnection.on('error', (err) => {
      console.error('Scale error:', err);
      broadcast({ type: 'status', scale: 'error' });
    });

    res.json({ connected: true });
  } catch (error) {
    console.error('Scale configuration error:', error);
    broadcast({ type: 'status', scale: 'error' });
    res.status(500).json({ error: error.message });
  }
});

app.get('/scale/read', async (req, res) => {
  try {
    if (!scaleConnection) {
      return res.status(400).json({ error: 'Scale not configured' });
    }

    if (SIMULATE) {
      const weight = Math.random() * 5 + 0.1;
      return res.json({
        weight: parseFloat(weight.toFixed(3)),
        unit: 'kg',
        stable: true,
        timestamp: new Date().toISOString()
      });
    }

    const reading = await readScaleWeight();
    res.json(reading);
  } catch (error) {
    console.error('Scale read error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/scale/tare', async (req, res) => {
  try {
    if (!scaleConnection) {
      return res.status(400).json({ error: 'Scale not configured' });
    }

    if (SIMULATE) {
      console.log('SIMULATED TARE');
      return res.json({ success: true });
    }

    await sendScaleCommand('TARE');
    res.json({ success: true });
  } catch (error) {
    console.error('Tare error:', error);
    res.status(500).json({ error: error.message });
  }
});

function generateESCPOS(content, config = {}) {
  const ESC = '\x1B';
  const GS = '\x1D';
  
  let commands = ESC + '@';
  
  if (config.align === 'center') {
    commands += ESC + 'a' + '\x01';
  } else if (config.align === 'right') {
    commands += ESC + 'a' + '\x02';
  } else {
    commands += ESC + 'a' + '\x00';
  }
  
  if (config.bold) {
    commands += ESC + 'E' + '\x01';
  }
  
  if (config.fontSize === 'large') {
    commands += GS + '!' + '\x11';
  } else if (config.fontSize === 'medium') {
    commands += GS + '!' + '\x00';
  } else {
    commands += GS + '!' + '\x00';
  }
  
  commands += content;
  
  commands += ESC + 'E' + '\x00';
  
  if (config.cuts && config.cuts > 0) {
    for (let i = 0; i < config.cuts; i++) {
      commands += ESC + 'd' + '\x03';
      commands += GS + 'V' + '\x00';
    }
  }
  
  return Buffer.from(commands, 'binary');
}

function startWeightReading() {
  if (!scaleConnection || scaleConnection.simulated) return;

  const { ReadlineParser } = require('@serialport/parser-readline');
  const parser = scaleConnection.pipe(new ReadlineParser({ delimiter: '\r\n' }));

  parser.on('data', (data) => {
    try {
      const weight = parseScaleData(data, scaleConfig.protocol);
      if (weight) {
        broadcast({
          type: 'weight',
          ...weight
        });
      }
    } catch (error) {
      console.error('Weight parsing error:', error);
    }
  });
}

function startSimulatedWeightReading() {
  setInterval(() => {
    const weight = Math.random() * 5 + 0.1;
    broadcast({
      type: 'weight',
      weight: parseFloat(weight.toFixed(3)),
      unit: 'kg',
      stable: Math.random() > 0.3,
      timestamp: new Date().toISOString()
    });
  }, 1000);
}

function parseScaleData(data, protocol) {
  console.log('Scale data:', data);

  switch (protocol) {
    case 'toledo':
      const match = data.match(/([+-]?)(\d+\.?\d*)\s*(kg|g|lb)?/i);
      if (match) {
        return {
          weight: parseFloat(match[2]),
          unit: (match[3] || 'kg').toLowerCase(),
          stable: match[1] === '+' || match[1] === '',
          timestamp: new Date().toISOString()
        };
      }
      break;

    case 'filizola':
    case 'urano':
    case 'generic':
      const genericMatch = data.match(/(\d+\.?\d*)/);
      if (genericMatch) {
        return {
          weight: parseFloat(genericMatch[1]),
          unit: 'kg',
          stable: true,
          timestamp: new Date().toISOString()
        };
      }
      break;
  }

  return null;
}

async function readScaleWeight() {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Scale read timeout'));
    }, 5000);

    if (scaleConfig.protocol === 'filizola' || scaleConfig.protocol === 'urano') {
      scaleConnection.write(Buffer.from([0x05]));
    }

    scaleConnection.once('data', (data) => {
      clearTimeout(timeout);
      const weight = parseScaleData(data.toString(), scaleConfig.protocol);
      if (weight) {
        resolve(weight);
      } else {
        reject(new Error('Failed to parse weight data'));
      }
    });
  });
}

async function sendScaleCommand(command) {
  return new Promise((resolve, reject) => {
    let cmd;
    switch (command) {
      case 'TARE':
        cmd = Buffer.from('T\r\n');
        break;
      default:
        return reject(new Error('Unknown command'));
    }

    scaleConnection.write(cmd, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Bridge Local server running on http://127.0.0.1:${PORT}`);
  console.log(`WebSocket server running on ws://127.0.0.1:${PORT}/ws`);
  if (SIMULATE) {
    console.log('Running in SIMULATION mode');
  }
});

process.on('SIGINT', () => {
  console.log('Shutting down...');
  if (printerConnection && !printerConnection.simulated) {
    if (printerConnection.destroy) printerConnection.destroy();
    else printerConnection.close();
  }
  if (scaleConnection && !scaleConnection.simulated) {
    scaleConnection.close();
  }
  server.close(() => {
    process.exit(0);
  });
});
