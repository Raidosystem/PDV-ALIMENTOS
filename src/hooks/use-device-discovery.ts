import { useState, useCallback } from 'react';
import { DiscoveredDevice, SerialPortInfo, NetworkDeviceInfo, DiscoveryProgress } from '@/types/bridge';

const COMMON_PRINTER_PORTS = [9100, 9101, 9102, 515, 631, 8000, 8080];
const SCALE_VENDORS = ['0403', '067b', '1a86', '10c4'];

interface UseDeviceDiscoveryReturn {
  discovering: boolean;
  progress: DiscoveryProgress;
  discoveredDevices: DiscoveredDevice[];
  startDiscovery: () => Promise<void>;
  stopDiscovery: () => void;
  clearDevices: () => void;
  selectDevice: (device: DiscoveredDevice) => void;
}

export function useDeviceDiscovery(): UseDeviceDiscoveryReturn {
  const [discovering, setDiscovering] = useState(false);
  const [progress, setProgress] = useState<DiscoveryProgress>({
    status: 'idle',
    progress: 0,
    message: 'Pronto para iniciar descoberta',
    devicesFound: 0
  });
  const [discoveredDevices, setDiscoveredDevices] = useState<DiscoveredDevice[]>([]);

  const updateProgress = useCallback((updates: Partial<DiscoveryProgress>) => {
    setProgress(prev => ({ ...prev, ...updates }));
  }, []);

  const scanSerialPorts = useCallback(async (): Promise<DiscoveredDevice[]> => {
    updateProgress({
      status: 'scanning',
      progress: 10,
      message: 'Escaneando portas seriais...'
    });

    const devices: DiscoveredDevice[] = [];

    try {
      if ('serial' in navigator) {
        const ports = await (navigator as any).serial.getPorts();
        
        for (let i = 0; i < ports.length; i++) {
          const port = ports[i];
          const info = port.getInfo();
          
          const isScale = SCALE_VENDORS.includes(info.usbVendorId?.toString(16).padStart(4, '0') || '');
          
          devices.push({
            id: `serial-${i}`,
            name: `Porta Serial ${i + 1}`,
            type: isScale ? 'scale' : 'printer',
            connectionType: 'serial',
            address: `COM${i + 1}`,
            manufacturer: info.usbVendorId ? `VID:${info.usbVendorId.toString(16)}` : undefined,
            model: info.usbProductId ? `PID:${info.usbProductId.toString(16)}` : undefined,
            status: 'online',
            lastSeen: new Date().toISOString()
          });
        }
      }

      const commonPorts = ['COM1', 'COM2', 'COM3', 'COM4', '/dev/ttyUSB0', '/dev/ttyUSB1'];
      commonPorts.forEach((portName, index) => {
        if (!devices.some(d => d.address === portName)) {
          devices.push({
            id: `serial-common-${index}`,
            name: `${portName}`,
            type: 'printer',
            connectionType: 'serial',
            address: portName,
            status: 'unknown',
            lastSeen: new Date().toISOString()
          });
        }
      });

    } catch (error) {
      console.error('Erro ao escanear portas seriais:', error);
    }

    return devices;
  }, [updateProgress]);

  const scanNetworkDevices = useCallback(async (): Promise<DiscoveredDevice[]> => {
    updateProgress({
      status: 'scanning',
      progress: 40,
      message: 'Escaneando rede local...'
    });

    const devices: DiscoveredDevice[] = [];

    const localNetworkBase = '192.168.1';
    const commonIPs = [
      `${localNetworkBase}.100`,
      `${localNetworkBase}.101`,
      `${localNetworkBase}.200`,
      `${localNetworkBase}.201`,
      `${localNetworkBase}.50`,
      'localhost'
    ];

    for (let i = 0; i < commonIPs.length; i++) {
      const ip = commonIPs[i];
      updateProgress({
        progress: 40 + (i / commonIPs.length) * 40,
        message: `Testando ${ip}...`
      });

      for (const port of COMMON_PRINTER_PORTS) {
        try {
          const isReachable = await testNetworkConnection(ip, port.toString());
          
          if (isReachable) {
            devices.push({
              id: `network-${ip}-${port}`,
              name: `Impressora ${ip}`,
              type: 'printer',
              connectionType: 'network',
              address: ip,
              port: port.toString(),
              status: 'online',
              lastSeen: new Date().toISOString()
            });
            break;
          }
        } catch (error) {
          continue;
        }
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return devices;
  }, [updateProgress]);

  const testNetworkConnection = async (ip: string, port: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(false), 500);
      
      try {
        const img = new Image();
        img.onload = () => {
          clearTimeout(timeout);
          resolve(true);
        };
        img.onerror = () => {
          clearTimeout(timeout);
          resolve(false);
        };
        img.src = `http://${ip}:${port}/favicon.ico?_=${Date.now()}`;
      } catch {
        clearTimeout(timeout);
        resolve(false);
      }
    });
  };

  const scanUSBDevices = useCallback(async (): Promise<DiscoveredDevice[]> => {
    updateProgress({
      status: 'scanning',
      progress: 80,
      message: 'Escaneando dispositivos USB...'
    });

    const devices: DiscoveredDevice[] = [];

    try {
      if ('usb' in navigator) {
        const usbDevices = await (navigator as any).usb.getDevices();
        
        for (let i = 0; i < usbDevices.length; i++) {
          const device = usbDevices[i];
          const isScale = SCALE_VENDORS.includes(device.vendorId?.toString(16).padStart(4, '0') || '');
          
          devices.push({
            id: `usb-${device.serialNumber || i}`,
            name: device.productName || `Dispositivo USB ${i + 1}`,
            type: isScale ? 'scale' : 'printer',
            connectionType: 'usb',
            address: `USB-${i + 1}`,
            manufacturer: device.manufacturerName,
            model: device.productName,
            status: 'online',
            lastSeen: new Date().toISOString()
          });
        }
      }
    } catch (error) {
      console.error('Erro ao escanear dispositivos USB:', error);
    }

    return devices;
  }, [updateProgress]);

  const startDiscovery = useCallback(async () => {
    setDiscovering(true);
    setDiscoveredDevices([]);
    
    updateProgress({
      status: 'scanning',
      progress: 0,
      message: 'Iniciando descoberta de dispositivos...',
      devicesFound: 0
    });

    try {
      const serialDevices = await scanSerialPorts();
      const networkDevices = await scanNetworkDevices();
      const usbDevices = await scanUSBDevices();

      const allDevices = [...serialDevices, ...networkDevices, ...usbDevices];

      const uniqueDevices = allDevices.reduce((acc, device) => {
        const exists = acc.find(d => d.id === device.id);
        if (!exists) {
          acc.push(device);
        }
        return acc;
      }, [] as DiscoveredDevice[]);

      setDiscoveredDevices(uniqueDevices);

      updateProgress({
        status: 'complete',
        progress: 100,
        message: `Descoberta concluída: ${uniqueDevices.length} dispositivo(s) encontrado(s)`,
        devicesFound: uniqueDevices.length
      });

    } catch (error) {
      console.error('Erro durante descoberta:', error);
      updateProgress({
        status: 'error',
        progress: 0,
        message: 'Erro durante a descoberta de dispositivos',
        devicesFound: 0
      });
    } finally {
      setDiscovering(false);
    }
  }, [scanSerialPorts, scanNetworkDevices, scanUSBDevices, updateProgress]);

  const stopDiscovery = useCallback(() => {
    setDiscovering(false);
    updateProgress({
      status: 'idle',
      progress: 0,
      message: 'Descoberta interrompida',
      devicesFound: discoveredDevices.length
    });
  }, [discoveredDevices.length, updateProgress]);

  const clearDevices = useCallback(() => {
    setDiscoveredDevices([]);
    updateProgress({
      status: 'idle',
      progress: 0,
      message: 'Pronto para iniciar descoberta',
      devicesFound: 0
    });
  }, [updateProgress]);

  const selectDevice = useCallback((device: DiscoveredDevice) => {
    console.log('Dispositivo selecionado:', device);
  }, []);

  return {
    discovering,
    progress,
    discoveredDevices,
    startDiscovery,
    stopDiscovery,
    clearDevices,
    selectDevice
  };
}
