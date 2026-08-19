import {createContext,useContext,useEffect,useState} from 'react';
const AuthContext=createContext(null);
export function AuthProvider({children}){const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem('rideflow_user')||'null')); const [token,setToken]=useState(()=>localStorage.getItem('rideflow_token'));
 const login=(u,t)=>{setUser(u);setToken(t);localStorage.setItem('rideflow_user',JSON.stringify(u));localStorage.setItem('rideflow_token',t)}; const logout=()=>{setUser(null);setToken(null);localStorage.removeItem('rideflow_user');localStorage.removeItem('rideflow_token')};
 return <AuthContext.Provider value={{user,token,login,logout,isAuthenticated:!!token}}>{children}</AuthContext.Provider>}
export const useAuth=()=>useContext(AuthContext);
