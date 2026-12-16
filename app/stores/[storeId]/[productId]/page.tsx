import {notFound} from 'next/navigation';
import {storeById} from '@/features/catalog/model';
import {CatalogMode} from '@/features/catalog/published-client';
export default async function ProductPage({params}:{params:Promise<{storeId:string;productId:string}>}){const {storeId,productId}=await params;if(!storeById(storeId)||!productId.startsWith(storeId+'-'))notFound();return <CatalogMode storeId={storeId} productId={productId}/>;}
