import {NextResponse} from 'next/server';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {validatePublishedFeed} from '@/features/catalog/published-model';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(){try{const offers=validatePublishedFeed(JSON.parse(await readFile(join(process.cwd(),'data','catalog-published.json'),'utf8')));return NextResponse.json({offers},{headers:{'Cache-Control':'no-store'}});}catch(e){console.error('Published catalog unavailable',e);return NextResponse.json({error:'Не вдалося прочитати перевірений каталог.'},{status:503});}}
