import axios from 'axios';
const configuredApiUrl=import.meta.env.VITE_API_URL||'https://ridebooking-u5mx.onrender.com';
const apiBaseUrl=configuredApiUrl.replace(/\/$/, '').endsWith('/api') ? configuredApiUrl.replace(/\/$/, '') : `${configuredApiUrl.replace(/\/$/, '')}/api`;
const api=axios.create({baseURL:apiBaseUrl});
api.interceptors.request.use(config=>{const token=localStorage.getItem('rideflow_token'); if(token) config.headers.Authorization=`Bearer ${token}`; return config});
export default api;
