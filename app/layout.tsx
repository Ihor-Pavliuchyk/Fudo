import { ShoppingProvider } from '@/components/shopping';
import { getFudoUser } from '@/features/fudo-account/server/current-user';
import { db } from '@/features/fudo-account/server/db';
import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: 'Fudo — смачно їж, менше витрачай',
  description: 'Fudo — студентський проєкт вигідних пропозицій їжі, карти магазинів та групових замовлень.',
  icons: { icon: '/brand/fudo-icon.png' },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user=await getFudoUser();
  const row=user?await db.fudoShoppingState.findUnique({where:{userId:user.id}}):null;
  const initial={owner:user?.id??'',version:row?.version??0,data:(row?.data??{}) as Record<string,unknown>};
  return <html lang="uk"><body><ShoppingProvider key={initial.owner} initial={initial}><SiteHeader signedIn={!!user} />{children}</ShoppingProvider></body></html>;
}
