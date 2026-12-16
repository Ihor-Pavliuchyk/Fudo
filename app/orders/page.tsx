import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/features/fudo-account/server/db';
import { getFudoUser } from '@/features/fudo-account/server/current-user';
import { formatMoney, getPaidItemTotal, type GroupOrder } from '@/lib/fudo-group-order';

const status={collecting:'Збір',awaiting_pickup:'Очікує отримання',picked_up:'Отримано',completed:'Завершено',cancelled:'Скасовано'};
export default async function Orders(){
  const user=await getFudoUser();
  if(!user)redirect('/login?next=/orders');
  const rows=await db.fudoGroupOrder.findMany({where:{userId:user.id},orderBy:{updatedAt:'desc'},take:50});
  return <main className="site-container" style={{paddingBlock:44}}>
    <h1>Мої замовлення</h1>
    <p>Останні 50 груп. Оплати демонстраційні.</p>
    <Link href="/group-orders">Перейти до поточної групи →</Link>
    {!rows.length&&<p>Ви ще не створили жодної групи в цьому акаунті.</p>}
    {rows.map(row=>{
      const g=row.snapshot as unknown as GroupOrder;
      return <details key={row.orderId} style={{marginTop:18,padding:20,border:'1px solid #c8d9cd',borderRadius:16}}>
        <summary style={{cursor:'pointer'}}><strong>{g.shopName}</strong> · {status[g.status]} · {row.updatedAt.toLocaleString('uk-UA',{timeZone:'Europe/Kyiv'})}</summary>
        <p>{g.id} · {g.pickupPoint}</p>
        {g.members.map(m=><div key={m.id}><strong>{m.name}</strong>
          <ul>{g.lines.filter(l=>l.memberId===m.id).map(l=><li key={l.id}>{l.title} × {l.quantity} — {formatMoney(l.quantity*l.priceKop)}</li>)}</ul>
        </div>)}
        <p>Оплачено за товари без збору — {formatMoney(getPaidItemTotal(g))}</p>
        <ol>{g.history.map((item,i)=><li key={i}>{item.text}</li>)}</ol>
      </details>;
    })}
  </main>;
}
