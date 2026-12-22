import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import SocketContext from './socketContextValue';

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const token = user ? localStorage.getItem('nexora_token') : null;
  const socketRef = useRef(null);
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) return undefined;

    const url =
      import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') ||
      'http://localhost:5000';
    if (/vercel\.app/i.test(url) || /vercel/i.test(import.meta.env.VITE_API_URL || '')) {
      setSocket(null);
      setConnected(false);
      return undefined;
    }
    const socket = io(url, {
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
    });
    const onConnect = () => {
      setSocket(socket);
      setConnected(true);
    };
    const onDisconnect = () => {
      if (socketRef.current === socket) setConnected(false);
    };
    const onConnectError = (error) => {
      console.error('Realtime connection failed:', error);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socketRef.current = socket;

    return () => {
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}
