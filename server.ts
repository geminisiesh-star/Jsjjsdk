import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer } from 'ws';
import http from 'http';
import path from 'path';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/tunnel' });
  const PORT = 3000;

  // 1. BACKEND (Nube): High-Speed Gateway & WebSocket Tunnel
  wss.on('connection', (ws, req) => {
    console.log('New tunnel connection established from:', req.socket.remoteAddress);
    
    // Assign a Virtual IP to this connection
    const virtualIp = `10.64.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
    
    // Send connection confirmation and Virtual IP
    ws.send(JSON.stringify({ 
      type: 'CONNECTED', 
      virtualIp, 
      message: 'Túnel 5G Cloud ISP establecido' 
    }));

    // Handle encapsulated requests from the PWA
    ws.on('message', (message) => {
      // In a full implementation, this would parse the encapsulated packet 
      // and retransmit it to the global internet.
      // For now, we echo an ACK to maintain the tunnel alive.
      ws.send(JSON.stringify({ type: 'ACK', bytes: message.length }));
    });

    ws.on('close', () => {
      console.log('Tunnel connection closed for Virtual IP:', virtualIp);
    });
  });

  // 2. ARCHIVO DE SISTEMA (Config): PAC and MobileConfig
  app.get('/api/config/pac', (req, res) => {
    const host = req.headers.host || 'localhost:3000';
    const pacContent = `
function FindProxyForURL(url, host) {
    // Redirigir todo el tráfico HTTP/HTTPS al Cloud ISP
    if (url.substring(0, 5) === "http:" || url.substring(0, 6) === "https:") {
        return "PROXY ${host}; DIRECT";
    }
    return "DIRECT";
}
    `;
    res.setHeader('Content-Type', 'application/x-ns-proxy-autoconfig');
    res.setHeader('Content-Disposition', 'attachment; filename="cloud_isp.pac"');
    res.send(pacContent.trim());
  });

  app.get('/api/config/mobileconfig', (req, res) => {
    const host = req.headers.host || 'localhost:3000';
    const mobileConfig = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>HTTPEnable</key>
            <integer>1</integer>
            <key>HTTPPort</key>
            <integer>80</integer>
            <key>HTTPProxy</key>
            <string>${host.split(':')[0]}</string>
            <key>PayloadDescription</key>
            <string>Configura el dispositivo para usar el Cloud ISP Virtual 5G.</string>
            <key>PayloadDisplayName</key>
            <string>WiFi Virtual 5G Proxy</string>
            <key>PayloadIdentifier</key>
            <string>com.cloudisp.proxy</string>
            <key>PayloadType</key>
            <string>com.apple.sysprefs.macproxy</string>
            <key>PayloadUUID</key>
            <string>12345678-1234-1234-1234-1234567890AB</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
        </dict>
    </array>
    <key>PayloadDisplayName</key>
    <string>WiFi Virtual 5G</string>
    <key>PayloadIdentifier</key>
    <string>com.cloudisp.profile</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>87654321-4321-4321-4321-BA0987654321</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>`;
    res.setHeader('Content-Type', 'application/x-apple-aspen-config');
    res.setHeader('Content-Disposition', 'attachment; filename="wifi_virtual_5g.mobileconfig"');
    res.send(mobileConfig);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(\`Cloud ISP Gateway running on http://localhost:\${PORT}\`);
  });
}

startServer();
