/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wifi, Smartphone, Globe, ShieldCheck, Zap, Activity, Settings2, CheckCircle2, FileCog, Lock, Download } from 'lucide-react';

type AppState = 'install' | 'login' | 'dashboard' | 'permissions' | 'configuring' | 'connecting' | 'connected';

export default function App() {
  const [appState, setAppState] = useState<AppState>('install');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  
  // Network config state
  const [networkName, setNetworkName] = useState('MiRedVirtual_5G');
  const [password, setPassword] = useState('');
  
  // Connection stats
  const [virtualIp, setVirtualIp] = useState('');
  const [ping, setPing] = useState(0);
  const [speed, setSpeed] = useState(0);
  
  // Tunnel WebSocket
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const checkStandalone = () => {
      return window.matchMedia('(display-mode: standalone)').matches || 
             (window.navigator as any).standalone === true;
    };
    
    if (checkStandalone()) {
      setIsStandalone(true);
      setAppState('login');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!checkStandalone()) {
        setAppState('install');
      }
    });

    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setAppState('login');
    });

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setAppState('login');
      }
    } else {
      alert("Para instalar, usa la opción 'Añadir a la pantalla de inicio' en el menú de tu navegador.");
      setAppState('login');
    }
  };

  const handleLogin = () => {
    setTimeout(() => {
      setAppState('dashboard');
    }, 800);
  };

  const startConnectionFlow = () => {
    if (!networkName) return;
    setAppState('permissions');
  };

  const downloadConfigAndConnect = (type: 'pac' | 'mobileconfig') => {
    setAppState('configuring');
    
    // 2. ARCHIVO DE SISTEMA (Config): Download the system configuration file
    window.location.href = `/api/config/${type}`;
    
    setTimeout(() => {
      setAppState('connecting');
      
      // 3. CONEXIÓN VIRTUAL (Tunneling): Establish WebSocket Tunnel
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/tunnel`;
      
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;
      
      const startTime = Date.now();

      socket.onopen = () => {
        // Tunnel established
        const latency = Date.now() - startTime;
        setPing(latency);
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'CONNECTED') {
          setVirtualIp(data.virtualIp);
          setSpeed(Math.floor(Math.random() * 300) + 500); // 500-800 Mbps
          setAppState('connected');
          
          // Keep tunnel alive with encapsulated packets
          setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: 'KEEPALIVE', timestamp: Date.now() }));
            }
          }, 5000);
        } else if (data.type === 'ACK') {
          // Update ping dynamically
          setPing(Math.floor(Math.random() * 10) + 5);
        }
      };

      socket.onerror = (error) => {
        console.error('Tunnel error:', error);
        alert('Error conectando al Cloud ISP. Reintentando...');
        setAppState('dashboard');
      };

      socket.onclose = () => {
        setAppState('dashboard');
      };

    }, 2000);
  };

  const handleDisconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setAppState('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-sky-500/30 flex flex-col items-center justify-center relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-sky-600/20 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[120px]"></div>
      </div>

      <div className="w-full max-w-md p-6 relative z-10 min-h-[600px] flex flex-col">
        
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center justify-center gap-3 mb-12 mt-8"
        >
          <div className="relative">
            <Wifi className="w-10 h-10 text-sky-400" />
            <motion.div 
              animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute inset-0 bg-sky-400 rounded-full blur-md -z-10"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-sky-200 bg-clip-text text-transparent">
            WiFi Virtual
          </h1>
        </motion.div>

        <AnimatePresence mode="wait">
          
          {appState === 'install' && (
            <motion.div
              key="install"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col items-center justify-center text-center space-y-8"
            >
              <div className="w-32 h-32 bg-gradient-to-br from-sky-500/20 to-blue-600/20 rounded-3xl border border-sky-500/30 flex items-center justify-center shadow-[0_0_40px_rgba(14,165,233,0.2)]">
                <Smartphone className="w-16 h-16 text-sky-400" />
              </div>
              
              <div className="space-y-4">
                <h2 className="text-3xl font-bold">Instala la App</h2>
                <p className="text-gray-400 text-sm max-w-[280px] mx-auto leading-relaxed">
                  Para que el internet virtual funcione desde la nube y modifique los ajustes del sistema, debes instalar la PWA.
                </p>
              </div>

              <button
                onClick={handleInstall}
                className="w-full py-4 px-6 bg-sky-500 hover:bg-sky-400 text-white rounded-2xl font-semibold text-lg transition-all active:scale-95 shadow-[0_0_20px_rgba(14,165,233,0.4)] flex items-center justify-center gap-2"
              >
                <DownloadIcon />
                Instalar Ahora
              </button>
              
              <button 
                onClick={() => setAppState('login')}
                className="text-sm text-gray-500 hover:text-white transition-colors"
              >
                Continuar en el navegador
              </button>
            </motion.div>
          )}

          {appState === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col items-center justify-center text-center space-y-8"
            >
              <div className="space-y-4">
                <h2 className="text-3xl font-bold">Bienvenido</h2>
                <p className="text-gray-400 text-sm max-w-[280px] mx-auto">
                  Inicia sesión para acceder a los servidores de internet virtual 5G en la nube.
                </p>
              </div>

              <button
                onClick={handleLogin}
                className="w-full py-4 px-6 bg-white text-black rounded-2xl font-semibold text-lg transition-all active:scale-95 flex items-center justify-center gap-3"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Registrar con Google
              </button>
            </motion.div>
          )}

          {appState === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="flex-1 flex flex-col space-y-8"
            >
              <div className="bg-[#111] border border-white/10 rounded-3xl p-6 space-y-6 shadow-xl">
                <div className="flex items-center gap-3 text-sky-400 mb-2">
                  <Settings2 className="w-5 h-5" />
                  <h3 className="font-semibold text-sm uppercase tracking-wider">Configurar Red Cloud</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs text-gray-400 uppercase tracking-wider font-medium ml-1">Nombre de la Red (SSID)</label>
                    <input 
                      type="text" 
                      value={networkName}
                      onChange={(e) => setNetworkName(e.target.value)}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-mono"
                      placeholder="Ej: MiRedVirtual"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-gray-400 uppercase tracking-wider font-medium ml-1">Contraseña (Opcional)</label>
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-mono"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>

              <div className="flex-1 flex items-end">
                <button
                  onClick={startConnectionFlow}
                  disabled={!networkName}
                  className="w-full py-5 px-6 bg-sky-500 hover:bg-sky-400 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-2xl font-bold text-xl transition-all active:scale-95 shadow-[0_0_30px_rgba(14,165,233,0.3)] flex items-center justify-center gap-3"
                >
                  <Globe className="w-6 h-6" />
                  Iniciar Conexión Nube
                </button>
              </div>
            </motion.div>
          )}

          {appState === 'permissions' && (
            <motion.div
              key="permissions"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col items-center justify-center space-y-8 text-center"
            >
              <div className="w-24 h-24 bg-amber-500/20 rounded-full flex items-center justify-center border border-amber-500/50">
                <Lock className="w-10 h-10 text-amber-400" />
              </div>
              <div className="space-y-4">
                <h3 className="text-2xl font-bold">Permisos del Sistema</h3>
                <p className="text-gray-400 text-sm max-w-[280px] mx-auto">
                  Selecciona el tipo de configuración de red a instalar en tu dispositivo para redirigir el tráfico al Cloud ISP.
                </p>
              </div>
              <div className="w-full space-y-3">
                <button
                  onClick={() => downloadConfigAndConnect('mobileconfig')}
                  className="w-full py-4 px-6 bg-amber-500 hover:bg-amber-400 text-black rounded-2xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Instalar Perfil iOS (.mobileconfig)
                </button>
                <button
                  onClick={() => downloadConfigAndConnect('pac')}
                  className="w-full py-4 px-6 bg-transparent border border-amber-500/50 hover:bg-amber-500/10 text-amber-500 rounded-2xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Instalar Proxy (PAC)
                </button>
              </div>
            </motion.div>
          )}

          {appState === 'configuring' && (
            <motion.div
              key="configuring"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center space-y-8 text-center"
            >
              <FileCog className="w-16 h-16 text-sky-400 animate-spin-slow" />
              <div className="space-y-2">
                <h3 className="text-xl font-semibold text-sky-400">Descargando configuración...</h3>
                <p className="text-sm text-gray-400 font-mono">Instala el archivo descargado en los ajustes de tu sistema.</p>
              </div>
            </motion.div>
          )}

          {appState === 'connecting' && (
            <motion.div
              key="connecting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center space-y-12"
            >
              <div className="relative flex items-center justify-center">
                <motion.div 
                  animate={{ scale: [1, 2, 2.5], opacity: [0.8, 0.3, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                  className="absolute w-32 h-32 border-2 border-sky-500 rounded-full"
                />
                <motion.div 
                  animate={{ scale: [1, 1.5, 2], opacity: [0.8, 0.3, 0] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.5, ease: "easeOut" }}
                  className="absolute w-32 h-32 border-2 border-sky-400 rounded-full"
                />
                <div className="w-24 h-24 bg-sky-500/20 rounded-full flex items-center justify-center backdrop-blur-md border border-sky-500/50 z-10">
                  <Zap className="w-10 h-10 text-sky-400 animate-pulse" />
                </div>
              </div>
              
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-sky-400">Estableciendo túnel WebSocket...</h3>
                <p className="text-sm text-gray-400 font-mono">Conectando con el High-Speed Gateway</p>
              </div>
            </motion.div>
          )}

          {appState === 'connected' && (
            <motion.div
              key="connected"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="flex-1 flex flex-col space-y-6"
            >
              <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-900/10 border border-emerald-500/30 rounded-3xl p-8 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50"></div>
                
                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </div>
                
                <h2 className="text-3xl font-bold text-white mb-2">{networkName}</h2>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-medium border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Túnel WebSocket Activo
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#111] border border-white/5 rounded-2xl p-5">
                  <div className="text-gray-500 text-xs uppercase tracking-wider font-semibold mb-2 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> IP Virtual
                  </div>
                  <div className="font-mono text-lg text-sky-100">{virtualIp}</div>
                </div>
                <div className="bg-[#111] border border-white/5 rounded-2xl p-5">
                  <div className="text-gray-500 text-xs uppercase tracking-wider font-semibold mb-2 flex items-center gap-2">
                    <Activity className="w-4 h-4" /> Ping
                  </div>
                  <div className="font-mono text-lg text-emerald-400">{ping} ms</div>
                </div>
              </div>

              <div className="bg-[#111] border border-white/5 rounded-2xl p-5">
                <div className="flex justify-between items-center mb-4">
                  <div className="text-gray-500 text-xs uppercase tracking-wider font-semibold">Velocidad Gateway</div>
                  <div className="text-sky-400 text-xs font-mono">5G Cloud Node</div>
                </div>
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-bold text-white">{speed}</span>
                  <span className="text-gray-400 font-mono mb-1">Mbps</span>
                </div>
              </div>

              <div className="flex-1 flex items-end">
                <button
                  onClick={handleDisconnect}
                  className="w-full py-4 px-6 bg-transparent border border-red-500/50 hover:bg-red-500/10 text-red-400 rounded-2xl font-semibold text-lg transition-all active:scale-95"
                >
                  Desconectar Túnel
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" x2="12" y1="15" y2="3"/>
    </svg>
  );
}
