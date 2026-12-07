import { BRAND_NAME } from "../brand";
import React,{useEffect,useRef,useState} from 'react';
import {ClipboardList,Search,Plus,RefreshCw,PackageCheck} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {ManualOrder,useOrdersAdmin} from '../hooks/useManualOrders';
type Customer={id:string;name:string;email:string};
const field='block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100';
const statusName={registered:'Registrado',dispatched:'Despachado',cancelled:'Cancelado'};
export function OrdersView(){
 const allowed=useOrdersAdmin();const [email,setEmail]=useState(''),[customer,setCustomer]=useState<Customer|null>(null),[orders,setOrders]=useState<ManualOrder[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[failed,setFailed]=useState(false);
 const requestId=useRef<string|null>(null);const lock=useRef(false);const form=useRef<HTMLFormElement>(null);
 async function load(value=''){
  if(!supabase)return;const result=await supabase.rpc('get_admin_orders',{email_:value.trim()||null});
  if(result.error)throw new Error('Cliente não encontrado ou consulta indisponível. Confira o e-mail.');
  setCustomer(result.data.customer);setOrders(result.data.items);requestId.current=null;
 }
 useEffect(()=>{if(allowed)void load().catch(e=>{setFailed(true);setMessage(e.message);});},[allowed]);
 async function find(e:React.FormEvent){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setMessage('');try{await load(email);setFailed(false);}catch(e){setFailed(true);setMessage((e as Error).message);setCustomer(null);}finally{lock.current=false;setBusy(false);}}
 async function save(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current||!customer||!supabase)return;
  const values=new FormData(e.currentTarget),quantity=Number(values.get('quantity')),product=String(values.get('product')||'').trim(),ref=String(values.get('order_ref')||'').trim();
  if(!Number.isInteger(quantity)||quantity<1||quantity>10000||!product||!ref)return;
  lock.current=true;setBusy(true);setMessage('');requestId.current ||= crypto.randomUUID();
  try{const result=await supabase.rpc('register_customer_order',{id_:requestId.current,user_id_:customer.id,order_ref_:ref,product_:product,quantity_:quantity});if(result.error)throw new Error('Não foi possível registrar. Confira se o identificador já foi usado para este cliente.');requestId.current=null;form.current?.reset();await load(customer.email);setFailed(false);setMessage('Pedido registrado e disponível para o cliente.');}catch(e){setFailed(true);setMessage((e as Error).message);}finally{lock.current=false;setBusy(false);}
 }
 async function change(id:string,status:string){if(lock.current||!supabase)return;lock.current=true;setBusy(true);try{const r=await supabase.rpc('update_customer_order_status',{id_:id,status_:status});if(r.error)throw new Error('Não foi possível atualizar o pedido.');await load(customer?.email||'');setFailed(false);setMessage('Status atualizado.');}catch(e){setFailed(true);setMessage((e as Error).message);}finally{lock.current=false;setBusy(false);}}
 async function grantCredits(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (lock.current || !customer || !supabase) return;
  const grantForm = event.currentTarget;
  const formData = new FormData(grantForm);
  const reference = String(formData.get('payment_reference') ?? '').trim();
  if (!formData.has('payment_verified') || reference.length < 3) return;

  lock.current = true;
  setBusy(true);
  setMessage('');
  try {
   const result = await supabase.rpc('grant_campaign_credits', {customer_id_: customer.id, payment_reference_: reference});
   if (result.error) {
    throw new Error(result.error.message === 'Payment reference already used'
     ? 'Esse pagamento já foi usado para outra conta.'
     : 'Não foi possível liberar os créditos. Confira o cadastro do cliente.');
   }
   grantForm.reset();
   setFailed(false);
   setMessage(`Créditos ilimitados liberados para ${customer.email}.`);
  } catch (error) {
   setFailed(true);
   setMessage(error instanceof Error ? error.message : 'Não foi possível liberar os créditos.');
  } finally {
   lock.current = false;
   setBusy(false);
  }
 }
 if(!allowed)return <p role="status" className="p-6 text-sm text-slate-500">Verificando acesso aos pedidos…</p>;
 const valid=orders.filter(o=>o.status!=='cancelled');
 return <div className="space-y-6"><header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5"><div><p className="text-xs font-semibold uppercase tracking-widest text-orange-600">Gestão {BRAND_NAME}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Pedidos</h1><p className="mt-2 text-sm text-slate-500">Registre pedidos dos clientes e acompanhe o despacho.</p></div><ClipboardList className="h-8 w-8 text-orange-500"/></header>
 <div className="grid grid-cols-2 gap-3"><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Pedidos na lista</p><p className="mt-2 text-3xl font-bold">{valid.reduce((n,o)=>n+o.quantity,0)}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Unidades despachadas</p><p className="mt-2 text-3xl font-bold text-emerald-600">{valid.filter(o=>o.status==='dispatched').reduce((n,o)=>n+o.quantity,0)}</p></div></div>
 <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 className="font-semibold text-slate-950">Registrar para um cliente</h2><form onSubmit={find} className="mt-4 flex flex-col gap-3 sm:flex-row"><label className="flex-1 text-xs font-medium text-slate-600">E-mail do cliente<input type="email" value={email} onChange={e=>{setEmail(e.target.value);setCustomer(null);requestId.current=null;}} required placeholder="cliente@email.com" className={field+' mt-2'}/></label><button disabled={busy} className="self-end w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Search size={16}/>Localizar</button></form>
 {customer&&<div className="mt-5 border-t border-slate-100 pt-5"><p className="text-sm font-semibold">{customer.name||customer.email}</p><p className="text-xs text-slate-500 mt-1">{customer.email}</p><form ref={form} onSubmit={save} onChange={()=>{requestId.current=null;}} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Identificador do pedido<input name="order_ref" required maxLength={100} className={field+' mt-2'}/></label><label className="text-xs font-medium text-slate-600">Quantidade de pedidos<input name="quantity" type="number" min={1} max={10000} step={1} required defaultValue={1} className={field+' mt-2'}/></label><label className="text-xs font-medium text-slate-600 sm:col-span-2">Produto<input name="product" required maxLength={200} className={field+' mt-2'}/></label><p className="text-xs leading-relaxed text-slate-400 sm:col-span-2">Informe pedidos efetivamente recebidos. Este registro atualiza a quantidade do cliente e não gera comissões adicionais.</p><button disabled={busy} className="sm:col-span-2 flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Plus size={17}/>{busy?'Salvando…':'Registrar pedidos'}</button></form></div>}
 {customer&&<form key={customer.id} onSubmit={grantCredits} className="mt-5 space-y-3 rounded-xl border border-slate-200 p-4">
  <h3 className="text-sm font-semibold text-slate-950">Liberar créditos ilimitados</h3>
  <p className="text-xs text-slate-600">No CNCheckout, confirme o pagamento do produto Créditos ilimitados e confira o e-mail {customer.email}.</p>
  <label className="block text-xs font-medium text-slate-600">Identificador do pagamento<input required name="payment_reference" minLength={3} maxLength={150} className={field+' mt-2'}/></label>
  <label className="flex gap-2 text-sm text-slate-700"><input required name="payment_verified" type="checkbox"/>Confirmei o pagamento para este cliente</label>
  <button disabled={busy} type="submit" className="min-h-11 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50">Liberar créditos</button>
 </form>}
 {message&&<p role={failed?'alert':'status'} className={'mt-4 text-sm '+(failed?'text-rose-600':'text-emerald-700')}>{message}</p>}</section>
 <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{customer?'Pedidos do cliente':'Pedidos recentes'}</h2><button disabled={busy} onClick={()=>{void load().catch(e=>{setFailed(true);setMessage(e.message);});}} className="flex items-center gap-2 text-xs font-semibold text-slate-500"><RefreshCw size={14}/>Ver todos</button></div><p className="mt-2 text-xs text-slate-400">Últimos 100 registros. Cancelados não entram nos totais.</p>
 {!orders.length?<div className="mt-5 rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400"><PackageCheck className="mx-auto mb-3"/><p className="text-sm">Nenhum pedido registrado ainda.</p></div>:<div className="mt-5 space-y-3">{orders.map(o=><article key={o.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-100 p-4"><div className="min-w-0"><p className="font-semibold text-sm break-words">{o.product}</p><p className="mt-1 text-xs text-slate-500 break-all">{o.customer_name||o.customer_email} · {o.customer_email}</p><p className="mt-2 text-xs text-slate-400">{o.quantity} pedidos · {o.order_ref} · {new Date(o.created_at).toLocaleDateString('pt-BR')}</p></div><label className="text-xs text-slate-500 shrink-0">Status<select aria-label={'Status do pedido '+o.order_ref} disabled={busy} value={o.status} onChange={e=>{void change(o.id,e.target.value);}} className={field+' mt-1'}>{Object.entries(statusName).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label></article>)}</div>}</section></div>;
}
