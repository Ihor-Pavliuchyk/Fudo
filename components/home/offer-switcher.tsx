'use client';
import { useState } from 'react';
import { Offers as DemoOffers } from './offers';
import { Offers as PublishedOffers } from './published-offers';
import styles from '@/app/home.module.css';

export function OfferSwitcher() {
  const [demo,setDemo]=useState(false);
  return <>
    {demo ? (
        <div className={styles.titleRow}><div><h2 id="offers-title">Вигідне на сьогодні <span className={styles.orangeStar}>✳</span></h2><p>Обирай те, що смакує. Усі пропозиції нижче — демонстраційні приклади.</p></div><span className={styles.updateBadge}>✦ Демо-пропозиції</span></div>
    ) : (
        <div className={styles.titleRow}><div><h2 id="offers-title">Вигідне на сьогодні <span className={styles.orangeStar}>✳</span></h2><p>Обирай те, що смакує. Переглядай товари з опублікованими цінами магазинів.</p></div><span className={styles.updateBadge}>✦ Опубліковані ціни</span></div>
    )}
    <div role="group" aria-label="Джерело пропозицій" style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>
      {['Опубліковані ціни','Демо-пропозиції'].map((label,i)=>{
        const active=demo===(i===1);
        return <button key={label} type="button" aria-pressed={active} onClick={()=>setDemo(i===1)}
          style={{border:'1px solid #c5dbcf',borderRadius:24,padding:'10px 16px',fontWeight:600,cursor:'pointer',background:active?'#196642':'white',color:active?'white':'#194833'}}>{label}</button>;
      })}
    </div>
    {demo ? <DemoOffers/> : <PublishedOffers/>}
  </>;
}
