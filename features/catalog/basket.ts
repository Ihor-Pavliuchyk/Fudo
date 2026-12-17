export type Basket=Record<string,number>;
export function parseBasket(raw:string):Basket {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(raw) as Basket).filter(([id,n])=>
      /^[a-z0-9]+-real-[a-z0-9-]+$/.test(id)&&Number.isInteger(n)&&n>0&&n<=99));
  } catch {return {}}
}
export function changeQuantity(cart:Basket,id:string,delta:number){
  const next={...cart};
  const n=Math.min(99,(cart[id]||0)+delta);
  if(n>0) next[id]=n;
  else delete next[id];
  return next;
}
export function total(items:{id:string,priceKop:number}[],cart:Basket){
  return items.reduce((sum,p)=>sum+p.priceKop*(cart[p.id]||0),0);
}
