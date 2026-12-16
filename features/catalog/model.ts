/** Fudo / Markiian: all monetary values are integer kopecks; data is fictional. */
export const MIN_DISCOUNT = 20;
export const STORES = [
 {id:'silpo',name:'Сільпо',color:'#e96f28',symbol:'С'},
 {id:'atb',name:'АТБ',color:'#194b93',symbol:'А'},
 {id:'auchan',name:'Ашан',color:'#c62535',symbol:'Аш'},
 {id:'rukavychka',name:'Рукавичка',color:'#268449',symbol:'Р'},
 {id:'blyzenko',name:'Близенько',color:'#1565c0',symbol:'Б'},
 {id:'simi',name:'Сімі',color:'#8846a4',symbol:'Сі'},
] as const;
export const CATEGORIES = ['Випічка','Готові страви','Швидке приготування','Напої','Перекуси','Молочні продукти'] as const;
export type Category = typeof CATEGORIES[number];
export type Product = {id:string;storeId:string;templateId:string;name:string;category:Category;description:string;weight:string;oldPriceKop:number;priceKop:number;stock:number;startMinute:number;endMinute:number;image:string;ingredients:string;allergens:string;energyKcal:number|null;storage:string};
// Product types are original demo examples, not a claim about these chains' stock or recipes.
const templates: [string,string,Category,string,string,number,string,string][] = [
 ['croissant','Круасан з шоколадом','Випічка','85 г','Листкова випічка з шоколадною начинкою до чаю.',4800,'борошно, шоколад, масло','пшениця, молоко'],
 ['bun','Булочка з корицею','Випічка','95 г','М’яка солодка булочка для швидкого перекусу.',3900,'борошно, кориця, цукор','пшениця'],
 ['baguette','Мінібагет','Випічка','150 г','Хрусткий багет для бутербродів у гуртожитку.',3200,'борошно, дріжджі, сіль','пшениця'],
 ['cheese-pastry','Слойка з сиром','Випічка','100 г','Ситна листкова випічка із сирною начинкою.',5100,'листкове тісто, сир','пшениця, молоко'],
 ['pizza','Мініпіца з куркою','Готові страви','180 г','Порційна піца з куркою та сиром для вечері.',8900,'тісто, курка, сир, томати','пшениця, молоко'],
 ['sandwich','Сендвіч з куркою','Готові страви','160 г','Готовий сендвіч з овочами та куркою.',7900,'хліб, курка, салат, соус','пшениця, яйця'],
 ['wrap','Рол з овочами','Готові страви','190 г','Тортилья з овочевою начинкою для перекусу.',8500,'тортилья, овочі, соус','пшениця'],
 ['rice','Рис з овочами','Готові страви','250 г','Порція рису з овочами, яку зручно розігріти.',9200,'рис, морква, горошок','не перевірено'],
 ['salad','Салат овочевий','Готові страви','180 г','Легкий салат із сезонних овочів.',6900,'огірок, томат, зелень','не перевірено'],
 ['noodles','Локшина швидкого приготування','Швидке приготування','70 г','Бюджетна локшина; достатньо гарячої води.',3100,'локшина, спеції','пшениця, соя'],
 ['oats','Вівсянка швидкого приготування','Швидке приготування','60 г','Зручний сніданок, який не потребує плити.',2700,'вівсяні пластівці','овес'],
 ['soup','Суп-пюре швидкого приготування','Швидке приготування','45 г','Порційний сухий суп для швидкого обіду.',3400,'сухі овочі, спеції','не перевірено'],
 ['tea','Холодний чай з лимоном','Напої','500 мл','Освіжальний безалкогольний напій.',3500,'чай, вода, лимонний смак','не перевірено'],
 ['water','Вода негазована','Напої','500 мл','Питна вода для навчання та прогулянок.',1800,'вода','не перевірено'],
 ['juice','Яблучний сік','Напої','200 мл','Невелика порція соку до перекусу.',2900,'яблучний сік','не перевірено'],
 ['lemonade','Лимонад','Напої','500 мл','Безалкогольний напій із цитрусовим смаком.',3600,'вода, цукор, цитрус','не перевірено'],
 ['crackers','Крекери солоні','Перекуси','80 г','Хрусткий перекус між парами.',3300,'борошно, олія, сіль','пшениця'],
 ['bar','Злаковий батончик','Перекуси','40 г','Компактний солодкий перекус у рюкзак.',2800,'злаки, сироп','злаки, можливі горіхи'],
 ['yogurt','Йогурт полуничний','Молочні продукти','150 г','Порційний йогурт для сніданку.',4200,'молоко, закваска, полуниця','молоко'],
 ['kefir','Кефір','Молочні продукти','450 мл','Кисломолочний напій до випічки.',4900,'молоко, закваска','молоко'],
];
export const DEMO_CATALOG: Product[] = STORES.flatMap((store,s) => templates.map((t,i) => {
 const [templateId,name,category,weight,description,base,ingredients,allergens] = t;
 const oldPriceKop=base+((s*7+i*3)%9)*100; const discount=20+((s*11+i*7)%31);
 return {id:`${store.id}-${templateId}`,storeId:store.id,templateId,name,category,weight,description,oldPriceKop,priceKop:Math.floor(oldPriceKop*(100-discount)/100),stock:(i+s)%13===0?0:3+(i*3+s)%12,startMinute:1200,endMinute:1380,image:`/catalog/${templateId}.svg`,ingredients,allergens,energyKcal:null,storage:'Дотримуватися умов і терміну на упаковці. Точний термін у демо не перевірений.'};
}));
export const storeById=(id:string)=>STORES.find(s=>s.id===id);
export const storeByName=(name:string)=>STORES.find(s=>s.name===name);
export const discountOf=(p:Product)=>Math.floor((p.oldPriceKop-p.priceKop)*100/p.oldPriceKop);
export const money=(kop:number)=>`${(kop/100).toLocaleString('uk-UA',{minimumFractionDigits:2,maximumFractionDigits:2})} ₴`;
export function kyivMinute(now=new Date()):number {const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now); return Number(parts.find(p=>p.type==='hour')?.value)*60+Number(parts.find(p=>p.type==='minute')?.value);}
export const clockLabel=(minute:number)=>`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
export function offerStatus(p:Product,minute:number){return !p.stock?'soldout':minute<p.startMinute?'upcoming':minute>=p.endMinute?'ended':'active';}
export function validProduct(value:unknown):value is Product {
 if(!value||typeof value!=='object')return false;const p=value as Product;
 return typeof p.id==='string'&&/^[a-z0-9-]{1,100}$/.test(p.id)&&typeof p.storeId==='string'&&!!storeById(p.storeId)&&p.id.startsWith(p.storeId+'-')&&typeof p.templateId==='string'&&templates.some(t=>t[0]===p.templateId)&&[p.name,p.description,p.weight,p.ingredients,p.allergens,p.storage].every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=1000)&&CATEGORIES.includes(p.category)&&Number.isSafeInteger(p.oldPriceKop)&&p.oldPriceKop>0&&p.oldPriceKop<=10000000&&Number.isSafeInteger(p.priceKop)&&p.priceKop>0&&p.priceKop*100<=p.oldPriceKop*(100-MIN_DISCOUNT)&&Number.isInteger(p.stock)&&p.stock>=0&&p.stock<=10000&&Number.isInteger(p.startMinute)&&Number.isInteger(p.endMinute)&&p.startMinute>=0&&p.endMinute<=1440&&p.startMinute<p.endMinute&&p.image===`/catalog/${p.templateId}.svg`&&(p.energyKcal===null||Number.isInteger(p.energyKcal)&&p.energyKcal>=0&&p.energyKcal<=10000);
}
export type Filters={query:string;category:string;minDiscount:number;budgetKop:number|null;favoritesOnly:boolean;favorites:string[];activeOnly:boolean;showEnded?:boolean;sort:string;minute:number};
export function filterProducts(products:Product[],f:Filters){const q=f.query.trim().toLocaleLowerCase('uk');return products.filter(p=>(!q||[p.name,p.description,p.category,storeById(p.storeId)?.name].some(t=>t?.toLocaleLowerCase('uk').includes(q)))&&(!f.category||p.category===f.category)&&discountOf(p)>=f.minDiscount&&(f.budgetKop===null||p.priceKop<=f.budgetKop)&&(!f.favoritesOnly||f.favorites.includes(p.id))&&(f.showEnded!==false||offerStatus(p,f.minute)!=='ended')&&(!f.activeOnly||offerStatus(p,f.minute)==='active')).sort((a,b)=>f.sort==='price-asc'?a.priceKop-b.priceKop:f.sort==='price-desc'?b.priceKop-a.priceKop:f.sort==='discount'?discountOf(b)-discountOf(a):0);}
export function compareProducts(products:Product[],templateId:string){return products.filter(p=>p.templateId===templateId).sort((a,b)=>a.priceKop-b.priceKop);}
export type Cart=Record<string,number>;
export function cartRows(cart:Cart,products:Product[]){return products.flatMap(p=>Number.isInteger(cart[p.id])&&cart[p.id]>0?[{product:p,quantity:Math.min(cart[p.id],5)}]:[]);}
export function cartTotals(rows:ReturnType<typeof cartRows>){return rows.reduce((a,{product:p,quantity:q})=>({count:a.count+q,priceKop:a.priceKop+p.priceKop*q,savingsKop:a.savingsKop+(p.oldPriceKop-p.priceKop)*q}),{count:0,priceKop:0,savingsKop:0});}
export function changeCart(cart:Cart,p:Product,delta:number,minute:number):Cart {const next={...cart};const q=(next[p.id]||0)+delta;if(q<=0){delete next[p.id];return next;}if(delta>0&&(offerStatus(p,minute)!=='active'||q>Math.min(5,p.stock)))throw Error('Пропозиція недоступна або перевищено залишок / ліміт 5 шт.');next[p.id]=q;return next;}
export const HANDOFF_KEY='fudo:catalog:handoff:v1';
export const CART_KEY='fudo:catalog:cart:v2';
export type CatalogTransfer={storeId:string;shopName:string;createdAt:number;lines:{product:Product;quantity:number}[]};
export function makeTransfer(rows:ReturnType<typeof cartRows>,minute:number,now=Date.now()):CatalogTransfer{if(!rows.length)throw Error('Кошик порожній.');const storeId=rows[0].product.storeId; if(new Set(rows.map(r=>r.product.id)).size!==rows.length||rows.some(({product:p,quantity:q})=>!validProduct(p)||p.storeId!==storeId||offerStatus(p,minute)!=='active'||!Number.isInteger(q)||q<1||q>Math.min(5,p.stock)))throw Error('Для групи оберіть доступні товари одного магазину в межах залишку.');return {storeId,shopName:storeById(storeId)!.name,createdAt:now,lines:rows};}
export function validTransfer(value:unknown,now=Date.now()):value is CatalogTransfer{if(!value||typeof value!=='object')return false;const v=value as CatalogTransfer;return typeof v.storeId==='string'&&storeById(v.storeId)?.name===v.shopName&&Number.isSafeInteger(v.createdAt)&&now-v.createdAt>=0&&now-v.createdAt<=30*60000&&Array.isArray(v.lines)&&v.lines.length>0&&v.lines.length<=120&&new Set(v.lines.map(l=>l?.product?.id)).size===v.lines.length&&v.lines.every(l=>l&&validProduct(l.product)&&l.product.storeId===v.storeId&&Number.isInteger(l.quantity)&&l.quantity>0&&l.quantity<=Math.min(5,l.product.stock));}

/** Only the latest locally completed demo group counts; never claim actual purchases. */
export function completedGroupSavings(group:unknown){
 const result={count:0,savingsKop:0};if(!group||typeof group!=='object')return result;
 const g=group as {status?:string;payments?:{memberId:string;status:string}[];lines?:{memberId:string;productId:string;quantity:number;priceKop:number;oldPriceKop?:number}[]};
 if(g.status!=='completed'||!Array.isArray(g.payments)||!Array.isArray(g.lines))return result;
 const paid=new Set(g.payments.filter(p=>p&&p.status==='paid').map(p=>p.memberId));
 for(const l of g.lines){if(!l||!paid.has(l.memberId)||!Number.isSafeInteger(l.quantity)||l.quantity<1||l.quantity>5||!Number.isSafeInteger(l.priceKop)||l.priceKop<=0||typeof l.oldPriceKop!=='number'||!Number.isSafeInteger(l.oldPriceKop)||l.oldPriceKop<l.priceKop)continue;result.count+=l.quantity;result.savingsKop+=(l.oldPriceKop-l.priceKop)*l.quantity;}
 return result;
}
export function removeTransferred(cart:Cart,transfer:CatalogTransfer):Cart {const next={...cart};for(const {product,quantity} of transfer.lines){const remaining=(next[product.id]||0)-quantity;if(remaining>0)next[product.id]=remaining;else delete next[product.id];}return next;}

/** Greedy illustrative meal plan: at most one main, one drink and one snack, one chain. */
export function budgetBundle(products:Product[],budgetKop:number,minute:number,storeId?:string){
 if(!Number.isSafeInteger(budgetKop)||budgetKop<=0)return [];
 const groups=[['Готові страви','Швидке приготування'],['Напої'],['Випічка','Перекуси','Молочні продукти']];
 const choices=STORES.filter(s=>!storeId||s.id===storeId).map(s=>{let left=budgetKop;const selected:Product[]=[];for(const cats of groups){const candidate=products.filter(p=>p.storeId===s.id&&cats.includes(p.category)&&offerStatus(p,minute)==='active'&&p.priceKop<=left).sort((a,b)=>a.priceKop-b.priceKop)[0];if(candidate){selected.push(candidate);left-=candidate.priceKop;}}return {selected,left};});
 return choices.sort((a,b)=>b.selected.length-a.selected.length||b.left-a.left)[0]?.selected??[];
}
