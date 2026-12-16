'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import styles from './maps.module.css';

const StoreMap = dynamic(() => import('../../components/map/StoreMap'), {
  ssr: false,
  loading: () => <div className={styles.loading}>Завантаження карти…</div>,
});

const brands = ['Усі', 'Сільпо', 'Рукавичка', 'Близенько', 'Сімі'];

export default function MapsPage() {
  const [brand, setBrand] = useState('Усі');
  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <span className={styles.eyebrow}>Fudo · Карти</span>
        <h1>Магазини на карті</h1>
        <p>Шукай магазини Львова за назвою або адресою. Створюй групи та ділися приблизною локацією на 15 хвилин.</p>
      </div>
      <div className={styles.filters} aria-label="Фільтр за мережею">
        {brands.map((item) => (
          <button key={item} type="button" aria-pressed={brand === item} className={brand === item ? styles.active : styles.filter} onClick={() => setBrand(item)}>{item}</button>
        ))}
      </div>
      <div className={styles.map}><StoreMap brand={brand} /></div>
      <p className={styles.notice}>Магазини й адреси на карті надані OpenStreetMap. Дані можуть бути неповними.</p>
    </main>
  );
}

