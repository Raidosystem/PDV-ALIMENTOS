# Bridge Local - Quick Integration Guide

## For Frontend Developers

### Using the Bridge Service in React Components

```tsx
import { useBridgeService } from '@/hooks/use-bridge-service';

function MyComponent() {
  const {
    status,                    // Connection status object
    lastWeightReading,         // Latest weight reading (null if none)
    configurePrinter,          // Configure printer connection
    configureScale,            // Configure scale connection
    print,                     // Send print job
    readWeight,                // Read weight once
    tareScale,                 // Zero the scale
    testPrinter,               // Print test page
    isConnected,               // Boolean: bridge connected
    isPrinterConnected,        // Boolean: printer ready
    isScaleConnected          // Boolean: scale ready
  } = useBridgeService();

  // Print a label
  const printLabel = async () => {
    await print({
      type: 'text',
      content: 'Product: Fish\nWeight: 1.234 kg\nPrice: R$ 15.50\n',
      config: {
        align: 'center',
        bold: true,
        cuts: 1
      }
    });
  };

  // Read weight
  const handleWeightRead = async () => {
    const reading = await readWeight();
    console.log(`Weight: ${reading.weight} ${reading.unit}`);
  };

  return (
    <div>
      <p>Bridge: {isConnected ? 'Connected' : 'Disconnected'}</p>
      <p>Printer: {isPrinterConnected ? 'Ready' : 'Not Ready'}</p>
      <p>Scale: {isScaleConnected ? 'Ready' : 'Not Ready'}</p>
      
      {lastWeightReading && (
        <p>Current Weight: {lastWeightReading.weight} {lastWeightReading.unit}</p>
      )}
      
      <button onClick={printLabel}>Print Label</button>
      <button onClick={handleWeightRead}>Read Weight</button>
    </div>
  );
}
```

### Print Request Types

**Simple Text**
```tsx
await print({
  type: 'text',
  content: 'Hello World\n',
  config: {
    align: 'center',
    fontSize: 'large',
    cuts: 1
  }
});
```

**Formatted Receipt**
```tsx
const receipt = `
================================
         MY STORE
================================
Product 1              R$ 10.00
Product 2              R$ 15.50
--------------------------------
TOTAL                  R$ 25.50
================================
Thank you for your purchase!
`;

await print({
  type: 'receipt',
  content: receipt,
  config: {
    paperWidth: '80',
    cuts: 1
  }
});
```

**Weight Label**
```tsx
const label = `
Product: Fresh Fish
Weight: ${weight} kg
Price/kg: R$ 25.00
Total: R$ ${total}
Batch: L240115-001
Exp: 20/01/2024
`;

await print({
  type: 'label',
  content: label,
  config: {
    align: 'center',
    bold: false,
    cuts: 1
  }
});
```

### Scale Integration

**One-time Reading**
```tsx
const reading = await readWeight();
// Returns: { weight: 1.234, unit: 'kg', stable: true, timestamp: '...' }
```

**Continuous Readings (via lastWeightReading)**
```tsx
// Automatically updates when scale sends new readings
useEffect(() => {
  if (lastWeightReading) {
    console.log('New weight:', lastWeightReading.weight);
  }
}, [lastWeightReading]);
```

**Tare (Zero) Scale**
```tsx
await tareScale();
```

### Configuration

**Printer Setup**
```tsx
await configurePrinter({
  connectionType: 'network',
  networkIp: '192.168.1.100',
  networkPort: '9100',
  serialPort: 'COM1',
  baudRate: '9600',
  paperWidth: '80',
  enabled: true
});
```

**Scale Setup**
```tsx
await configureScale({
  connectionType: 'serial',
  serialPort: 'COM2',
  baudRate: '9600',
  protocol: 'toledo',  // 'toledo' | 'filizola' | 'urano' | 'generic'
  stableWeight: true,
  autoTare: false,
  enabled: true
});
```

## For Backend/Bridge Developers

### Running the Desktop Bridge

```bash
cd bridge-desktop-sample
npm install
npm start  # Starts on http://localhost:9876
```

### Development with Simulation

```bash
SIMULATE=true npm start
```

This runs the bridge in simulation mode:
- No actual hardware required
- Printer commands logged to console
- Random weight readings generated
- Perfect for UI development

### API Endpoints

All endpoints are on `http://localhost:9876`:

- `GET /health` - Check service status
- `POST /printer/configure` - Configure printer
- `POST /printer/print` - Send print job
- `POST /scale/configure` - Configure scale
- `GET /scale/read` - Read weight once
- `POST /scale/tare` - Zero the scale

### WebSocket Connection

```javascript
const ws = new WebSocket('ws://localhost:9876/ws');

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  
  switch (message.type) {
    case 'status':
      // Device connection status changed
      console.log('Printer:', message.printer);
      console.log('Scale:', message.scale);
      break;
      
    case 'weight':
      // New weight reading
      console.log('Weight:', message.weight, message.unit);
      console.log('Stable:', message.stable);
      break;
      
    case 'error':
      console.error('Bridge error:', message.error);
      break;
  }
};
```

## Testing Hardware Communication

### Test Printer (Network)

```bash
# Test if printer is reachable
telnet 192.168.1.100 9100

# Send ESC/POS test
echo -e "\x1B@Hello from terminal\x1Bd\x03\x1DVA\x00" | nc 192.168.1.100 9100
```

### Test Scale (Serial)

```bash
# Linux - read from serial port
cat /dev/ttyUSB0

# Windows - use PuTTY or similar terminal
```

### Common Issues

**Printer not responding:**
1. Check IP is correct: `ping 192.168.1.100`
2. Check port is open: `telnet 192.168.1.100 9100`
3. Verify printer is on RAW mode (not IPP)
4. Check firewall settings

**Scale not reading:**
1. Verify COM port in Device Manager (Windows)
2. Check baud rate matches scale settings
3. Ensure cable is properly connected
4. Test with manufacturer software first
5. Linux: user must be in `dialout` group

**Bridge not connecting:**
1. Ensure service is running
2. Check port 9876 is not in use
3. Verify localhost/127.0.0.1 access
4. Check browser console for errors

## Production Deployment

### Building Desktop App

```bash
cd bridge-desktop-sample

# Windows
npm run build

# Creates:
# dist/bridge-local-win.exe

# Linux
npm run build

# Creates:
# dist/bridge-local-linux

# Install as system service (systemd example)
sudo cp bridge-local.service /etc/systemd/system/
sudo systemctl enable bridge-local
sudo systemctl start bridge-local
```

### System Service Configuration

**Windows (NSSM - Non-Sucking Service Manager):**
```cmd
nssm install BridgeLocal "C:\Program Files\PDVPro\bridge-local.exe"
nssm set BridgeLocal Start SERVICE_AUTO_START
nssm start BridgeLocal
```

**Linux (systemd):**
```ini
[Unit]
Description=PDV Pro Bridge Local
After=network.target

[Service]
Type=simple
User=pdvpro
ExecStart=/usr/local/bin/bridge-local
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

**macOS (launchd):**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.pdvpro.bridge</string>
    <key>ProgramArguments</key>
    <array>
        <string>/Applications/PDVPro Bridge.app/Contents/MacOS/bridge-local</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
</dict>
</plist>
```

## ESC/POS Command Reference

### Essential Commands

```
ESC @           Initialize printer         \x1B\x40
ESC d n         Feed n lines              \x1B\x64\xn
GS V m          Cut paper                 \x1D\x56\xm
ESC a n         Alignment (0/1/2)         \x1B\x61\xn
ESC E n         Bold (0/1)                \x1B\x45\xn
GS ! n          Character size            \x1D\x21\xn
```

### JavaScript Helper

```javascript
function buildESCPOS(text, options = {}) {
  const ESC = '\x1B';
  const GS = '\x1D';
  
  let cmd = ESC + '@';  // Initialize
  
  if (options.align === 'center') cmd += ESC + 'a\x01';
  if (options.bold) cmd += ESC + 'E\x01';
  if (options.large) cmd += GS + '!\x11';
  
  cmd += text;
  
  if (options.bold) cmd += ESC + 'E\x00';  // Reset bold
  if (options.cut) cmd += ESC + 'd\x03' + GS + 'V\x00';
  
  return Buffer.from(cmd, 'binary');
}
```

## Scale Protocol Reference

### Toledo Protocol
- Format: ASCII continuous stream
- Example: `+00001.234 kg\r\n`
- `+` = stable, `-` = unstable
- Baud: typically 9600

### Filizola Protocol
- Format: 10-byte binary on request
- Request: `0x05` (ENQ)
- Response: Binary weight data
- Baud: typically 4800

### Urano Protocol
- Format: ASCII on request
- Request: `W\r`
- Response: ASCII weight
- Baud: typically 9600

## Security Notes

- Bridge listens on 127.0.0.1 only (localhost)
- No authentication for local connections
- For remote access: implement API key/JWT
- Validate all inputs to prevent injection
- Sanitize ESC/POS commands from user input

## Performance Tips

- Keep WebSocket open for real-time updates
- Batch print jobs when possible
- Throttle weight readings to max 10 Hz
- Use connection pooling for network printers
- Cache device configurations
