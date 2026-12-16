import { NextResponse } from 'next/server';
import { DEMO_CATALOG, storeById, validProduct, type Product } from '@/features/catalog/model';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const store=new URL(request.url).searchParams.get('store');
 if(store&&!storeById(store))return NextResponse.json({error:'Магазин не знайдено.'},{status:404});
 const source=process.env.FUDO_CATALOG_SOURCE==='postgres'?'postgres':'demo';
 try {
  let products:Product[]=DEMO_CATALOG;
  if(source==='postgres'){
   const {db}=await import('@/features/fudo-account/server/db');
   const rows=await db.fudoCatalogProduct.findMany({where:store?{storeId:store}:undefined,orderBy:{id:'asc'}});
   products=rows.map(r=>r.payload).filter(validProduct);
   if(products.length!==rows.length)throw Error('Invalid catalog record');
  }
  return NextResponse.json({products:store?products.filter(p=>p.storeId===store):products,source,demonstration:true},{headers:{'Cache-Control':'no-store'}});
 }catch(error){console.error('Catalog read failed',error);return NextResponse.json({error:'Каталог тимчасово недоступний. Перевірте налаштування джерела.'},{status:503});}
}
