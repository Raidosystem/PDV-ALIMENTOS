# Bridge Local - Desktop App Sample Implementation

This directory contains a reference implementation for the Bridge Local desktop application.

## Quick Start

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Package for distribution
npm run package:win
npm run package:linux
npm run package:mac
```

## Files

- `server.js` - Express server with hardware communication
- `printer.js` - Printer control module
- `scale.js` - Scale communication module
- `package.json` - Node.js dependencies

## Setup for Development

1. Install Node.js 18+ and npm
2. Clone this directory
3. Run `npm install`
4. Configure your devices in `config.json`
5. Start the server: `npm start`

## Testing Without Hardware

The server includes simulation mode for testing without physical devices:

```bash
SIMULATE=true npm start
```

This will:
- Accept all printer commands (logged to console)
- Return random weight readings from scale
- Simulate connection delays

## Production Deployment

For production, package the application using Electron:

```bash
npm run package
```

This creates distributable installers for Windows, Linux, and macOS in the `dist/` directory.

## API Testing

Use curl or Postman to test endpoints:

```bash
# Health check
curl http://localhost:9876/health

# Configure printer
curl -X POST http://localhost:9876/printer/configure \
  -H "Content-Type: application/json" \
  -d '{"connectionType":"network","networkIp":"192.168.1.100","networkPort":"9100"}'

# Print test
curl -X POST http://localhost:9876/printer/print \
  -H "Content-Type: application/json" \
  -d '{"type":"text","content":"Hello World\n"}'

# Read weight
curl http://localhost:9876/scale/read
```

## WebSocket Testing

```javascript
const ws = new WebSocket('ws://localhost:9876/ws');

ws.on('open', () => {
  console.log('Connected to bridge');
});

ws.on('message', (data) => {
  const message = JSON.parse(data);
  console.log('Received:', message);
});
```
