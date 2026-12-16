import {notFound} from 'next/navigation';
import {storeById} from '@/features/catalog/model';
import {CatalogMode} from '@/features/catalog/published-client';
export default async function StorePage({params}:{params:Promise<{storeId:string}>}){const {storeId}=await params;if(!storeById(storeId))notFound();return <CatalogMode storeId={storeId}/>;}
