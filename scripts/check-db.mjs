import 'dotenv/config';
import pg from 'pg';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createGroup, addProduct} from '../lib/fudo-group-order.ts';
import {update,orderKey} from '../lib/storage-schema.ts';
const id='check-'+randomUUID();
const group=createGroup('Тест','Хол гуртожитку');
const order=addProduct(group,group.organizerId,'salad');
const patch=update.parse({owner:id,version:0,changes:{[orderKey]:order,'fudo:catalog:cart:v2':{salad:1}}});
assert(!update.safeParse({...patch,changes:{'fudo:catalog:cart:v2':{salad:-1}}}).success);
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try{
  await db.query('BEGIN');
  await db.query('INSERT INTO "FudoUser"(id,name,email,"passwordHash","updatedAt") VALUES ($1,$1,$2,$3,now())',[id,id+'@example.invalid','disabled']);
  await db.query('INSERT INTO "FudoShoppingState"("userId",data,"updatedAt") VALUES($1,$2,now())',[id,patch.changes]);
  await db.query('INSERT INTO "FudoGroupOrder"("userId","orderId",status,snapshot,"updatedAt") VALUES($1,$2,$3,$4,now())',[id,order.id,order.status,order]);
  const result=await db.query('SELECT s.data,o.snapshot FROM "FudoUser" u JOIN "FudoShoppingState" s ON u.id=s."userId" JOIN "FudoGroupOrder" o ON u.id=o."userId" WHERE u.id=$1',[id]);
  assert.deepEqual(result.rows,[{data:patch.changes,snapshot:order}]);
  assert((await db.query('SELECT id FROM "FudoCatalogProduct" LIMIT 1')).rowCount);
  console.log('PostgreSQL read/write OK. Rolling back test data.');
}finally{await db.query('ROLLBACK');await db.end();}
