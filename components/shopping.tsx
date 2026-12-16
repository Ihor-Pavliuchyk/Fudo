'use client';

import {createContext,useContext,useState,useEffect,type ReactNode} from 'react';
import {saveShopping} from '@/features/fudo-account/server/shopping';

import {createStore,type Initial} from '@/lib/shopping-store';
const Context=createContext<ReturnType<typeof createStore>|null>(null);
export function useShopping(){return useContext(Context)!;}
export function ShoppingProvider({initial,children}:{initial:Initial,children:ReactNode}){
  const [message,report]=useState('');
  const [store]=useState(()=>createStore(initial,report,saveShopping));
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){if(store.busy()){e.preventDefault();e.returnValue=true;}}
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[store]);
  return <Context.Provider value={store}>{children}
    {message&&<div role="status" style={{position:'fixed',bottom:16,right:16,zIndex:9999,maxWidth:350,background:'#193e31',color:'white',padding:14,borderRadius:12}}>{message}</div>}
  </Context.Provider>;
}
