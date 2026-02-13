import { PrinterConfig, ScaleConfig, BridgeStatus } from '@/types/bridge';

const DEFAULT_BRIDGE_URL = 'http://localhost:9876';
const WS_RECONNECT_INTERVAL = 5000;
const REQUEST_TIMEOUT = 10000;

export interface BridgeServiceConfig {
  bridgeUrl?: string;
  autoReconnect?: boolean;
}

export interface PrintRequest {
  type: 'receipt' | 'label' | 'text';
  content: string;
  config?: {
    paperWidth?: '58' | '80';
    fontSize?: 'small' | 'medium' | 'large';
    bold?: boolean;
    align?: 'left' | 'center' | 'right';
    cuts?: number;
  };
}

export interface WeightReading {
  weight: number;
  unit: 'kg' | 'g' | 'lb';
  stable: boolean;
  timestamp: string;
}

export interface BridgeConnectionStatus {
  connected: boolean;
  bridgeVersion: string | null;
  printerStatus: 'connected' | 'disconnected' | 'error';
  scaleStatus: 'connected' | 'disconnected' | 'error';
  lastActivity: string | null;
}

type StatusCallback = (status: BridgeConnectionStatus) => void;
type WeightCallback = (reading: WeightReading) => void;

class BridgeService {
  private bridgeUrl: string;
  private ws: WebSocket | null = null;
  private autoReconnect: boolean;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private statusCallbacks: Set<StatusCallback> = new Set();
  private weightCallbacks: Set<WeightCallback> = new Set();
  private connectionStatus: BridgeConnectionStatus = {
    connected: false,
    bridgeVersion: null,
    printerStatus: 'disconnected',
    scaleStatus: 'disconnected',
    lastActivity: null
  };

  constructor(config: BridgeServiceConfig = {}) {
    this.bridgeUrl = config.bridgeUrl || DEFAULT_BRIDGE_URL;
    this.autoReconnect = config.autoReconnect !== false;
  }

  async initialize(): Promise<void> {
    await this.checkBridgeHealth();
    this.connectWebSocket();
  }

  private async checkBridgeHealth(): Promise<void> {
    try {
      const response = await fetch(`${this.bridgeUrl}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (response.ok) {
        const data = await response.json();
        this.updateConnectionStatus({
          connected: true,
          bridgeVersion: data.version || '1.0.0',
          lastActivity: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Bridge health check failed:', error);
      this.updateConnectionStatus({
        connected: false,
        bridgeVersion: null
      });
    }
  }

  private connectWebSocket(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const wsUrl = this.bridgeUrl.replace('http', 'ws') + '/ws';
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Bridge WebSocket connected');
        this.updateConnectionStatus({
          connected: true,
          lastActivity: new Date().toISOString()
        });
        this.clearReconnectTimer();
      };

      this.ws.onmessage = (event) => {
        this.handleWebSocketMessage(event.data);
      };

      this.ws.onerror = (error) => {
        console.error('Bridge WebSocket error:', error);
      };

      this.ws.onclose = () => {
        console.log('Bridge WebSocket closed');
        this.updateConnectionStatus({
          connected: false,
          printerStatus: 'disconnected',
          scaleStatus: 'disconnected'
        });
        
        if (this.autoReconnect) {
          this.scheduleReconnect();
        }
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      if (this.autoReconnect) {
        this.scheduleReconnect();
      }
    }
  }

  private handleWebSocketMessage(data: string): void {
    try {
      const message = JSON.parse(data);
      
      switch (message.type) {
        case 'status':
          this.updateConnectionStatus({
            printerStatus: message.printer || 'disconnected',
            scaleStatus: message.scale || 'disconnected',
            lastActivity: new Date().toISOString()
          });
          break;
          
        case 'weight':
          this.notifyWeightReading({
            weight: message.weight,
            unit: message.unit || 'kg',
            stable: message.stable ?? false,
            timestamp: message.timestamp || new Date().toISOString()
          });
          break;
          
        case 'error':
          console.error('Bridge error:', message.error);
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      console.log('Attempting to reconnect to Bridge...');
      this.connectWebSocket();
    }, WS_RECONNECT_INTERVAL);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private updateConnectionStatus(updates: Partial<BridgeConnectionStatus>): void {
    this.connectionStatus = { ...this.connectionStatus, ...updates };
    this.statusCallbacks.forEach(callback => callback(this.connectionStatus));
  }

  private notifyWeightReading(reading: WeightReading): void {
    this.weightCallbacks.forEach(callback => callback(reading));
  }

  onStatusChange(callback: StatusCallback): () => void {
    this.statusCallbacks.add(callback);
    callback(this.connectionStatus);
    return () => this.statusCallbacks.delete(callback);
  }

  onWeightReading(callback: WeightCallback): () => void {
    this.weightCallbacks.add(callback);
    return () => this.weightCallbacks.delete(callback);
  }

  async configurePrinter(config: PrinterConfig): Promise<void> {
    try {
      const response = await fetch(`${this.bridgeUrl}/printer/configure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Failed to configure printer: ${response.statusText}`);
      }

      const result = await response.json();
      this.updateConnectionStatus({
        printerStatus: result.connected ? 'connected' : 'disconnected',
        lastActivity: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to configure printer:', error);
      throw error;
    }
  }

  async configureScale(config: ScaleConfig): Promise<void> {
    try {
      const response = await fetch(`${this.bridgeUrl}/scale/configure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Failed to configure scale: ${response.statusText}`);
      }

      const result = await response.json();
      this.updateConnectionStatus({
        scaleStatus: result.connected ? 'connected' : 'disconnected',
        lastActivity: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to configure scale:', error);
      throw error;
    }
  }

  async print(request: PrintRequest): Promise<void> {
    try {
      const response = await fetch(`${this.bridgeUrl}/printer/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Print failed: ${response.statusText}`);
      }

      this.updateConnectionStatus({
        lastActivity: new Date().toISOString()
      });
    } catch (error) {
      console.error('Print request failed:', error);
      throw error;
    }
  }

  async readWeight(): Promise<WeightReading> {
    try {
      const response = await fetch(`${this.bridgeUrl}/scale/read`, {
        method: 'GET',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Weight reading failed: ${response.statusText}`);
      }

      const reading = await response.json();
      this.updateConnectionStatus({
        lastActivity: new Date().toISOString()
      });

      return {
        weight: reading.weight,
        unit: reading.unit || 'kg',
        stable: reading.stable ?? false,
        timestamp: reading.timestamp || new Date().toISOString()
      };
    } catch (error) {
      console.error('Weight reading failed:', error);
      throw error;
    }
  }

  async tareScale(): Promise<void> {
    try {
      const response = await fetch(`${this.bridgeUrl}/scale/tare`, {
        method: 'POST',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Tare failed: ${response.statusText}`);
      }

      this.updateConnectionStatus({
        lastActivity: new Date().toISOString()
      });
    } catch (error) {
      console.error('Tare failed:', error);
      throw error;
    }
  }

  async testPrinter(): Promise<void> {
    const testReceipt = this.generateTestReceipt();
    await this.print({
      type: 'text',
      content: testReceipt,
      config: {
        align: 'center',
        cuts: 1
      }
    });
  }

  private generateTestReceipt(): string {
    const lines = [
      '================================',
      'TESTE DE IMPRESSORA',
      '================================',
      '',
      `Data: ${new Date().toLocaleDateString('pt-BR')}`,
      `Hora: ${new Date().toLocaleTimeString('pt-BR')}`,
      '',
      'Teste de caracteres:',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      'abcdefghijklmnopqrstuvwxyz',
      '0123456789',
      '!@#$%&*()_+-=[]{}|;:,.<>?',
      '',
      'Teste de acentuação:',
      'áéíóú ÁÉÍÓÚ âêô ãõ ç Ç',
      '',
      '================================',
      'Impressão OK!',
      '================================',
      ''
    ];
    
    return lines.join('\n');
  }

  getConnectionStatus(): BridgeConnectionStatus {
    return { ...this.connectionStatus };
  }

  disconnect(): void {
    this.clearReconnectTimer();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.updateConnectionStatus({
      connected: false,
      printerStatus: 'disconnected',
      scaleStatus: 'disconnected'
    });
  }
}

export const bridgeService = new BridgeService();
