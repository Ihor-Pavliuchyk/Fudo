import {BasketPage} from '@/features/catalog/cart-client';
import {readFile} from 'node:fs/promises';
import {validatePublishedFeed} from '@/features/catalog/published-model';
export const dynamic='force-dynamic';
export default async function Cart(){
  const data=await readFile('data/catalog-published.json','utf8');
  return <BasketPage offers={validatePublishedFeed(JSON.parse(data))}/>;
}
