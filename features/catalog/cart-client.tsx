'use client';
import {useSyncExternalStore,useState} from 'react';
import {useShopping} from '@/components/shopping';
import {parseBasket,changeQuantity,total} from './basket';
import {money,STORES} from './model';
import type {PublishedOffer} from './published-model';
import Link from 'next/link';
import styles from './catalog.module.css';

const key='fudo:published:cart:v1';
function subscribe(fn:()=>void){
  window.addEventListener(key,fn);
  window.addEventListener('storage',fn);
  return ()=>{window.removeEventListener(key,fn);window.removeEventListener('storage',fn)};
}
export function useBasket(){
  const store=useShopping();
  function read(){try{return store.getItem(key)||'{}'}catch{return '{}'}}
  const cart=parseBasket(useSyncExternalStore(subscribe,read,()=>'{}'));
  function change(id:string,delta:number){
    try{
      store.setItem(key,JSON.stringify(changeQuantity(parseBasket(read()),id,delta)));
      window.dispatchEvent(new Event(key));
    }catch{window.alert('Не вдалося зберегти кошик. Перевір дозволи браузера.')}
  }
  return {cart,change,count:Object.values(cart).reduce((s,n)=>s+n,0)};
}
export function Add({id}:{id:string}){
  const {cart,change}=useBasket();
  return <button className={styles.buy} disabled={cart[id]>=99} onClick={()=>change(id,1)}>
    {cart[id]?'Додати ще · у кошику '+cart[id]:'У кошик'}
  </button>
}
export function BasketPage({offers}:{offers:PublishedOffer[]}){
  const {cart,change,count}=useBasket();
  const [photos,setPhotos]=useState<string[]>([]);
  const chosen=offers.filter(p=>cart[p.id]);
  return <main className={styles.page+' site-container'}>
    <nav className={styles.actions}><Link href="/stores?mode=published">← До магазинів</Link>
      <Link href="/stores?mode=demo#catalog-cart-title">Демо-кошик і групові замовлення →</Link></nav>
    <h1>Кошик · {count}</h1>
    <p>Розрахунок з умовними знижками Fudo. Ціни в магазинах можуть відрізнятися.</p>
    {!count&&<p className={styles.empty}>Кошик порожній. Додай товари з каталогу.</p>}
    {STORES.map(s=>{
      const rows=chosen.filter(p=>p.storeId===s.id);
      if(!rows.length)return null;
      return <section key={s.id} className={styles.bundle}>
        <h2><Link href={'/stores/'+s.id+'?mode=published'}>{s.name}</Link></h2>
        {rows.map(p=><div className={styles.line} key={p.id}>
          <img width="76" height="76" style={{objectFit:'contain'}} referrerPolicy="no-referrer" alt=""
            src={photos.includes(p.id)?p.illustration:p.image||p.photoUrl||p.illustration}
            onError={()=>setPhotos(a=>a.includes(p.id)?a:[...a,p.id])}/>
          <Link href={'/stores/'+s.id+'/'+p.id}>{p.name}<br/><small>{p.weight} · {money(p.priceKop)}</small></Link>
          <div><button aria-label={'Зменшити '+p.name} disabled={cart[p.id]===1} onClick={()=>change(p.id,-1)}>−</button> {cart[p.id]} <button aria-label={'Збільшити '+p.name} disabled={cart[p.id]>=99} onClick={()=>change(p.id,1)}>+</button></div>
          <strong>{money(p.priceKop*cart[p.id])}</strong>
          <button onClick={()=>change(p.id,-99)}>Видалити</button>
        </div>)}
        <h3>Разом у магазині · {money(total(rows,cart))}</h3>
      </section>
    })}
    {Object.keys(cart).filter(id=>!chosen.some(p=>p.id===id)).map(id=><p key={id}>Товар більше недоступний · {id} <button onClick={()=>change(id,-99)}>Видалити</button></p>)}
    <h2 aria-live="polite">Разом · {money(total(chosen,cart))}</h2>
  </main>
}
