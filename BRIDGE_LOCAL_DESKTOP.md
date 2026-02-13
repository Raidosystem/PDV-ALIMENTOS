# Bridge Local - Desktop Application

## Overview

The Bridge Local desktop application is a lightweight service that runs on the POS computer to enable real-time communication with hardware devices (thermal printers and scales) that the web browser cannot directly access.

## Architecture

```
┌─────────────────┐          ┌──────────────────┐          ┌─────────────┐
│   Web Browser   │◄────────►│  Bridge Desktop  │◄────────►│   Hardware  │
│   (PDV Pro)     │  HTTP/WS │   Application    │  Serial  │  Devices    │
└─────────────────┘          └──────────────────┘   USB    └─────────────┘
                                                    Network
```

### Communication Protocols

- **Web ↔ Bridge**: HTTP REST API + WebSocket for real-time updates
- **Bridge ↔ Printer**: ESC/POS commands via TCP/IP, Serial, or USB
- **Bridge ↔ Scale**: Serial communication using manufacturer-specific protocols

## API Endpoints

### Health Check
```
GET /health
Response: { "status": "ok", "version": "1.0.0" }
```

### Printer Configuration
```
POST /printer/configure
Body: {
  "connectionType": "network" | "serial" | "usb",
  "networkIp": "192.168.1.100",
  "networkPort": "9100",
  "serialPort": "COM1",
  "baudRate": "9600",
  "paperWidth": "80",
  "enabled": true
}
Response: { "connected": true }
```

### Print Request
```
POST /printer/print
Body: {
  "type": "receipt" | "label" | "text",
  "content": "...",
  "config": {
    "paperWidth": "80",
    "fontSize": "medium",
    "bold": false,
    "align": "left",
    "cuts": 1
  }
}
Response: { "success": true }
```

### Scale Configuration
```
POST /scale/configure
Body: {
  "connectionType": "serial" | "usb",
  "serialPort": "COM2",
  "baudRate": "9600",
  "protocol": "toledo" | "filizola" | "urano" | "generic",
  "stableWeight": true,
  "autoTare": false,
  "enabled": true
}
Response: { "connected": true }
```

### Weight Reading
```
GET /scale/read
Response: {
  "weight": 1.234,
  "unit": "kg",
  "stable": true,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Tare Scale
```
POST /scale/tare
Response: { "success": true }
```

## WebSocket Events

Connect to `ws://localhost:9876/ws` to receive real-time updates:

### Status Updates
```json
{
  "type": "status",
  "printer": "connected" | "disconnected" | "error",
  "scale": "connected" | "disconnected" | "error"
}
```

### Weight Updates (Continuous)
```json
{
  "type": "weight",
  "weight": 1.234,
  "unit": "kg",
  "stable": true,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Error Events
```json
{
  "type": "error",
  "error": "Error message description"
}
```

## Hardware Communication

### Thermal Printer - ESC/POS Protocol

The bridge supports standard ESC/POS commands for thermal printers:

**Common Commands:**
- `ESC @` - Initialize printer
- `ESC d n` - Feed n lines
- `ESC i` - Cut paper
- `ESC a n` - Alignment (0=left, 1=center, 2=right)
- `ESC E n` - Bold (1=on, 0=off)
- `GS V m` - Cut paper (m=0: full cut, m=1: partial cut)

**Connection Types:**
1. **Network (TCP/IP)**: Port 9100 (RAW printing)
2. **Serial**: 9600-115200 baud, 8N1
3. **USB**: Virtual COM port

### Scale Protocols

#### Toledo Protocol
- Baud Rate: 9600
- Format: Continuous ASCII stream
- Example: `+00001.234 kg\r\n`
- Status: First character indicates stability (+/-)

#### Filizola Protocol
- Baud Rate: 4800
- Format: On-demand with command
- Command: `0x05` (ENQ - Request weight)
- Response: 10 bytes binary

#### Urano Protocol
- Baud Rate: 9600
- Format: Mixed (continuous + on-demand)
- Command: `W\r` (Request weight)
- Response: ASCII format

#### Generic Protocol
- Configurable baud rate
- Attempts to parse common formats
- Regex-based weight extraction

## Building the Desktop Application

### Technology Stack Recommendation

**Node.js + Electron** (Cross-platform)
- Express.js for HTTP server
- ws library for WebSocket server
- serialport for serial communication
- net for TCP/IP communication

### Project Structure

```
bridge-local-desktop/
├── src/
│   ├── main.js                 # Electron main process
│   ├── server/
│   │   ├── index.js            # Express + WebSocket server
│   │   ├── routes/
│   │   │   ├── printer.js      # Printer endpoints
│   │   │   └── scale.js        # Scale endpoints
│   │   └── hardware/
│   │       ├── printer.js      # Printer communication
│   │       ├── scale.js        # Scale communication
│   │       └── protocols/
│   │           ├── escpos.js   # ESC/POS implementation
│   │           ├── toledo.js   # Toledo protocol
│   │           ├── filizola.js # Filizola protocol
│   │           └── urano.js    # Urano protocol
│   ├── renderer/
│   │   └── index.html          # Tray icon UI
│   └── preload.js
├── package.json
└── electron-builder.json       # Build configuration
```

### Dependencies

```json
{
  "dependencies": {
    "electron": "^28.0.0",
    "express": "^4.18.0",
    "ws": "^8.14.0",
    "serialport": "^12.0.0",
    "node-thermal-printer": "^4.4.0",
    "cors": "^2.8.5"
  }
}
```

### Building for Distribution

```bash
# Windows
npm run build:win

# Linux
npm run build:linux

# macOS
npm run build:mac
```

### electron-builder Configuration

```json
{
  "appId": "com.pdvpro.bridge",
  "productName": "PDV Pro Bridge",
  "directories": {
    "output": "dist"
  },
  "files": [
    "src/**/*",
    "node_modules/**/*"
  ],
  "win": {
    "target": ["nsis"],
    "icon": "assets/icon.ico"
  },
  "linux": {
    "target": ["AppImage", "deb"],
    "icon": "assets/icon.png",
    "category": "Office"
  },
  "mac": {
    "target": ["dmg"],
    "icon": "assets/icon.icns",
    "category": "public.app-category.business"
  }
}
```

## Installation Guide

### Windows

1. Download `PDV-Pro-Bridge-Setup.exe`
2. Run the installer
3. The service starts automatically on login
4. Configure devices via the web interface

### Linux

```bash
# AppImage
chmod +x PDV-Pro-Bridge.AppImage
./PDV-Pro-Bridge.AppImage

# Debian/Ubuntu
sudo dpkg -i pdv-pro-bridge_1.0.0_amd64.deb

# Add user to dialout group for serial port access
sudo usermod -a -G dialout $USER
```

### macOS

1. Download `PDV-Pro-Bridge.dmg`
2. Drag to Applications folder
3. Grant permissions for serial port access in System Preferences

## Troubleshooting

### Printer Issues

**Problem**: Printer not detected
- Check physical connection (cable, network)
- Verify IP address (ping test)
- Test port connectivity: `telnet 192.168.1.100 9100`
- Check firewall settings

**Problem**: Garbled output
- Verify character encoding (UTF-8 recommended)
- Check baud rate setting
- Ensure correct ESC/POS commands

### Scale Issues

**Problem**: No weight reading
- Check serial port selection (Device Manager on Windows)
- Verify baud rate matches scale configuration
- Test with scale manufacturer software
- Check cable quality (recommend max 3m)

**Problem**: Unstable readings
- Enable "stable weight" option
- Check scale calibration
- Verify power supply stability
- Keep away from vibration sources

### Bridge Connection Issues

**Problem**: Web app can't connect to bridge
- Verify bridge is running (system tray icon)
- Check port 9876 is not blocked
- Disable firewall temporarily to test
- Confirm localhost/127.0.0.1 access

## Security Considerations

- Bridge only listens on localhost (127.0.0.1) by default
- No authentication required for local connections
- For remote access, implement API key authentication
- Use HTTPS/WSS for remote connections
- Validate all input parameters
- Sanitize printer commands to prevent injection

## Performance Optimization

- Connection pooling for network printers
- Async I/O for serial communication
- WebSocket for push updates (avoid polling)
- Print queue management for high volume
- Weight reading throttling (max 10 Hz)

## Future Enhancements

- [ ] Barcode scanner support
- [ ] Cash drawer control
- [ ] Customer display support
- [ ] Multiple printer support
- [ ] Printing templates
- [ ] Device discovery automation
- [ ] Cloud device management
- [ ] Encrypted communication
- [ ] Remote diagnostics
- [ ] Automatic firmware updates

## License

Proprietary - PDV Pro System
