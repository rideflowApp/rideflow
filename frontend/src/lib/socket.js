import {io} from 'socket.io-client'; export const socket=io(import.meta.env.VITE_SOCKET_URL||'https://ridebooking-u5mx.onrender.com',{autoConnect:false});
