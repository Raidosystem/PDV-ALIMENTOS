# Device Auto-Discovery

## Overview

The Device Auto-Discovery feature automatically detects and configures printers and scales connected to your system. This eliminates manual configuration and makes hardware setup fast and reliable.

## Features

### Automatic Detection

The system scans for devices across multiple connection types:

- **Network Devices**: Scans local network IP addresses for printers on common ports
- **Serial Ports**: Detects COM ports and USB-to-Serial devices
- **USB Devices**: Identifies directly connected USB printers and scales

### Device Intelligence

The discovery system can:

- Distinguish between printers and scales based on vendor IDs
- Show device manufacturer and model information when available
- Display real-time connection status (online/offline/unknown)
- Automatically configure connection settings based on device type

### One-Click Configuration

- Click any discovered device to auto-fill configuration
- No need to manually enter IP addresses, ports, or baud rates
- Settings are automatically saved and persist between sessions

## How to Use

### From Bridge Local Module

1. Navigate to **Bridge Local** from the main menu
2. Look for the "Descoberta Automática de Dispositivos" card
3. Click **"Descobrir Dispositivos"**
4. The discovery modal will open

### From Configuration Tabs

Each device type (Printer/Scale) has a **"Descobrir"** button in its configuration section:

1. Go to the Printer or Scale tab
2. Click **"Descobrir"** in the top-right corner
3. The discovery modal will open

### Running a Discovery Scan

1. Click **"Iniciar Descoberta"** to start scanning
2. Watch the progress bar as the system scans:
   - Serial ports (0-10%)
   - Network devices (40-80%)
   - USB devices (80-100%)
3. Discovered devices appear in real-time as they're found
4. Devices are grouped by type: **Impressoras** (Printers) and **Balanças** (Scales)

### Selecting a Device

1. Review the discovered devices
2. Each device card shows:
   - Device name
   - Connection type (Network/Serial/USB)
   - Address (IP, COM port, or USB identifier)
   - Manufacturer and model (if available)
   - Status indicator (green=online, red=offline, gray=unknown)
3. Click on a device card to select it
4. Configuration is automatically applied
5. You'll see a success toast notification
6. The modal closes and you're ready to use the device

## Technical Details

### Network Scanning

The system checks common printer IP addresses and ports:

- **IP Addresses**: `192.168.1.50`, `192.168.1.100`, `192.168.1.101`, `192.168.1.200`, `192.168.1.201`, `localhost`
- **Ports**: `9100` (RAW), `9101`, `9102`, `515` (LPD), `631` (IPP), `8000`, `8080`
- **Timeout**: 500ms per device (fast scanning)

### Serial Port Detection

- Supports COM1-COM4 (Windows)
- Supports /dev/ttyUSB0-1 (Linux)
- Uses Web Serial API when available
- Falls back to common port names

### USB Device Detection

- Uses WebUSB API when available
- Identifies vendor and product IDs
- Distinguishes scales by known vendor IDs:
  - `0403` - FTDI (common for scales)
  - `067b` - Prolific
  - `1a86` - QinHeng Electronics
  - `10c4` - Silicon Labs

### Device Type Detection

**Printers** are identified by:
- Common printer ports (9100, 515, 631)
- Network connectivity on printer-specific ports
- Default assumption for network devices

**Scales** are identified by:
- Known scale vendor IDs
- Serial/USB connection type
- Manufacturer information matching scale brands

## Troubleshooting

### No Devices Found

If discovery completes but finds no devices:

1. **Check Power**: Ensure devices are powered on
2. **Check Connections**: Verify cables are securely connected
3. **Check Network**: For network printers, ensure they're on the same network
4. **Check Firewall**: Firewall may block network discovery
5. **Try Manual Configuration**: Use the manual configuration fields as a fallback

### Permission Denied (Browser)

For Serial/USB devices, the browser may require user permission:

1. Click **"Descobrir Dispositivos"** again
2. When prompted, allow access to the device
3. Select your device from the browser's permission dialog

### Device Shows as "Unknown" Status

This is normal for devices that respond to pings but may not be fully accessible:

1. Select the device anyway
2. Use the **"Testar"** button to verify the connection
3. If the test succeeds, the device is configured correctly

### Multiple Devices on the Same Port

If you have multiple devices:

1. Review the manufacturer and model information
2. Look at the address to distinguish devices
3. Select the correct one for your use case
4. Use the test function to verify

## Best Practices

### Network Printers

- **Preferred Method**: Use network connection for thermal printers
- Assign a static IP to your printer in the router
- Keep printers on a reliable network segment
- Document the IP address for future reference

### Serial/USB Devices

- Connect before starting discovery
- Don't change ports between uses (for consistency)
- On Linux, ensure your user has permission to access serial ports
- Consider using USB-to-Serial adapters for reliability

### Scales

- Configure the scale's protocol (Toledo, Filizola, Urano) after discovery
- Enable "Aguardar peso estável" for accurate readings
- Test the scale immediately after configuration
- Keep the scale on a stable surface

## Integration with Bridge Local

The device discovery feature works seamlessly with Bridge Local:

1. **Bridge Local Running**: Discovery can detect devices managed by Bridge Local
2. **Network Printers**: Bridge Local typically exposes printers on `localhost:9100`
3. **Serial Scales**: Bridge Local handles serial communication reliably
4. **Status Sync**: Device status reflects Bridge Local connection state

## API Reference

### Device Discovery Hook

```typescript
import { useDeviceDiscovery } from '@/hooks/use-device-discovery';

const {
  discovering,          // boolean: scan in progress
  progress,            // DiscoveryProgress: scan status and progress
  discoveredDevices,   // DiscoveredDevice[]: found devices
  startDiscovery,      // () => Promise<void>: start scan
  stopDiscovery,       // () => void: stop scan
  clearDevices,        // () => void: clear results
} = useDeviceDiscovery();
```

### Device Types

```typescript
interface DiscoveredDevice {
  id: string;                    // Unique identifier
  name: string;                  // Display name
  type: 'printer' | 'scale';     // Device type
  connectionType: 'network' | 'serial' | 'usb';
  address: string;               // IP, COM port, or USB ID
  port?: string;                 // Network port number
  manufacturer?: string;         // Device manufacturer
  model?: string;                // Device model
  protocol?: string;             // For scales: toledo, filizola, etc.
  status: 'online' | 'offline' | 'unknown';
  lastSeen: string;              // ISO timestamp
}
```

## Future Enhancements

Planned improvements for device discovery:

- **Bluetooth Device Support**: Scan for Bluetooth LE printers and scales
- **mDNS/Bonjour**: Use network service discovery protocols
- **Device History**: Remember previously connected devices
- **Auto-Reconnect**: Automatically reconnect to last used device
- **Batch Configuration**: Configure multiple devices at once
- **Device Groups**: Organize devices by location or function
- **Cloud Sync**: Sync device configurations across multiple terminals

## Support

For additional help with device auto-discovery:

1. Check that devices are compatible (ESC/POS printers, serial scales)
2. Review the Bridge Local documentation for advanced setup
3. Consult your device manufacturer's manual for connection details
4. Use manual configuration if auto-discovery doesn't work for your device
