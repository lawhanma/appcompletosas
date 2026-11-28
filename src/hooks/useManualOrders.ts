import {useEffect,useState,useCallback,useRef} from 'react';
import {supabase} from '../lib/supabase';
import {useCloudAccount} from '../context/CloudAccount';
export interface ManualOrder {id:string;order_ref:string;product:string;quantity:number;status:'registered'|'dispatched'|'cancelled';created_at:string;customer_email?:string;customer_name?:string}
export function useOrdersAdmin(){
 const owner=useCloudAccount()?.profile.id;const [allowed,setAllowed]=useState(false);
 useEffect(()=>{let live=true;setAllowed(false);if(owner&&supabase)void supabase.rpc('is_shopgo_orders_admin').then(({data,error})=>{if(live)setAllowed(!error&&data===true);});return()=>{live=false;};},[owner]);
 return allowed;
}
export function useManualOrders(){
 const owner=useCloudAccount()?.profile.id;
 const [data,setData]=useState<{total:number;items:ManualOrder[]}>({total:0,items:[]});
 const [loading,setLoading]=useState(Boolean(owner));
 const [error,setError]=useState('');
 const request=useRef(0);
 const reload=useCallback(async()=>{
  if(!owner||!supabase)return;
  const current=++request.current;
  try{
   const result=await supabase.rpc('get_customer_orders');
   if(result.error)throw result.error;
   if(current===request.current){setData(result.data);setError('');}
  }catch{
   if(current===request.current)setError('Não foi possível consultar os pedidos.');
  }finally{
   if(current===request.current)setLoading(false);
  }
 },[owner]);
 useEffect(()=>{
  setData({total:0,items:[]});setError('');setLoading(Boolean(owner&&supabase));void reload();
  const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void reload();},30000);
  return()=>{request.current++;clearInterval(timer);};
 },[owner,reload]);
 return {...data,loading,error,reload};
}
