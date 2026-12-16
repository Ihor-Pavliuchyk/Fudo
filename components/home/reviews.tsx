'use client';
import {useShopping} from '@/components/shopping';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import Link from 'next/link';
import styles from '@/app/home.module.css';

type Review = { id: string; name: string; text: string; rating: number; demo?: boolean };
const seed: Review[] = [
  { id:'sample-1', name:'Марія К.', rating:5, demo:true, text:'Зручно було б знаходити вечерю після пар і не переплачувати. Особливо подобається ідея вечірніх наборів.' },
  { id:'sample-2', name:'Олег П.', rating:5, demo:true, text:'Круте рішення для гуртожитку — те, чого бракує. Можна зібрати друзів і замовити разом.' },
  { id:'sample-3', name:'Ірина М.', rating:5, demo:true, text:'Подобається, що хороша їжа не пропадає, а студенти можуть купувати її за приємною ціною.' },
];
const STORAGE_KEY='fudo-home-reviews-v1';

export function Reviews() {
  const storage=useShopping();

  const [reviews,setReviews]=useState<Review[]>(seed);
  const [name,setName]=useState('');
  const [text,setText]=useState('');
  const [rating,setRating]=useState(5);
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    try {
      const saved=JSON.parse(storage.getItem(STORAGE_KEY)||'[]');
      if(Array.isArray(saved)) setReviews([...seed,...saved.filter((r:Review)=>r && typeof r.name==='string' && typeof r.text==='string' && Number.isInteger(r.rating) && r.rating>=1 && r.rating<=5)]);
    } catch { /* Ignore corrupted local demo data and keep sample reviews. */ }
  },[]);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName=name.trim().slice(0,40), cleanText=text.trim().slice(0,500);
    if(cleanName.length<2 || cleanText.length<8) { setNotice('Вкажи ім’я (від 2 символів) і відгук (від 8 символів).'); return; }
    const review:Review={id:`local-${Date.now()}`,name:cleanName,text:cleanText,rating};
    const submitted=[review,...reviews.filter(r=>!r.demo)];
    setReviews([...seed,...submitted]);
    try { storage.setItem(STORAGE_KEY,JSON.stringify(submitted)); } catch { setNotice('Відгук додано до поточного перегляду, але браузер не дозволив його зберегти.'); return; }
    if(!await storage.flush()){setNotice('Відгук не збережено.');return;} setName('');setText('');setRating(5);setNotice(storage.owner?'Відгук збережено в акаунті.':'Відгук збережено в браузері.');
  }
  return <section className={`${styles.reviews} site-container`} id="reviews" aria-labelledby="reviews-title">
    <div className={styles.sectionLabel}>Ваша думка важлива</div>
    <div className={styles.titleRow}><div><h2 id="reviews-title">Що кажуть про ідею fudo.</h2><p>Демо-відгуки та можливість залишити власний відгук.</p></div><Link href="/settings/support" className={styles.softButton}>Підтримка <ArrowRight size={17}/></Link></div>
    <div className={styles.reviewGrid}>
      {reviews.map(review=><article className={styles.reviewCard} key={review.id}><div className={styles.stars} aria-label={`Оцінка ${review.rating} з 5`}>{Array.from({length:5},(_,i)=><Star key={i} className={i<review.rating?'':'starEmpty'}/>)}<span>“</span></div><blockquote>«{review.text}»</blockquote><div className={styles.reviewer}><span>{review.name.charAt(0).toUpperCase()}</span><div><strong>{review.name}</strong><small>{review.demo?'Демонстраційний відгук':'Мій відгук'}</small></div></div></article>)}
    </div>
    <form className={styles.reviewForm} onSubmit={submit} aria-label="Залишити відгук">
      <h3>Поділися своєю думкою</h3><p>Ваші відгуки приватні.</p>
      <label>Ім’я<input value={name} onChange={e=>setName(e.target.value)} maxLength={40} minLength={2} required placeholder="Як до тебе звертатися?"/></label>
      <fieldset><legend>Твоя оцінка</legend><div className={styles.ratingPicker}>{[1,2,3,4,5].map(value=><button type="button" key={value} aria-label={`${value} з 5`} aria-pressed={rating===value} onClick={()=>setRating(value)}><Star fill={value<=rating?'currentColor':'none'}/></button>)}</div></fieldset>
      <label>Відгук<textarea value={text} onChange={e=>setText(e.target.value)} maxLength={500} minLength={8} required rows={4} placeholder="Що думаєш про fudo.?"/><small>{text.length}/500 символів</small></label>
      <button className={styles.reviewSubmit} type="submit">Опублікувати відгук <ArrowRight size={16}/></button><p className={styles.reviewNotice} aria-live="polite">{notice}</p>
    </form>
    <p className={styles.reviewDisclaimer}>* Три початкові відгуки — приклади. {storage.owner?'Відгуки зберігаються у вашому акаунті.':'Гостьові відгуки не надсилаються на сервер і видимі лише в цьому браузері.'}</p>
  </section>;
}
