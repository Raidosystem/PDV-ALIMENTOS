export interface PrinterConfig {
  connectionType: 'network' | 'serial' | 'usb';
  networkIp: string;
  networkPort: string;
  serialPort: string;
  baudRate: string;
  paperWidth: '58' | '80';
  enabled: boolean;
}

export interface ScaleConfig {
  connectionType: 'serial' | 'usb';
  serialPort: string;
  baudRate: string;
  protocol: 'toledo' | 'filizola' | 'urano' | 'generic';
  stableWeight: boolean;
  autoTare: boolean;
  enabled: boolean;
}

export interface BridgeStatus {
  running: boolean;
  version: string;
  printerConnected: boolean;
  scaleConnected: boolean;
  lastActivity: string | null;
}

export interface DiscoveredDevice {
  id: string;
  name: string;
  type: 'printer' | 'scale';
  connectionType: 'network' | 'serial' | 'usb';
  address: string;
  port?: string;
  manufacturer?: string;
  model?: string;
  protocol?: string;
  status: 'online' | 'offline' | 'unknown';
  lastSeen: string;
}

export interface SerialPortInfo {
  path: string;
  manufacturer?: string;
  serialNumber?: string;
  pnpId?: string;
  locationId?: string;
  productId?: string;
  vendorId?: string;
}

export interface NetworkDeviceInfo {
  ip: string;
  port: string;
  hostname?: string;
  mac?: string;
  manufacturer?: string;
  model?: string;
  type: 'printer' | 'scale' | 'unknown';
}

export interface DiscoveryProgress {
  status: 'idle' | 'scanning' | 'complete' | 'error';
  progress: number;
  message: string;
  devicesFound: number;
}
