import 'dotenv/config';
import pg from 'pg';
import { DEMO_CATALOG, validProduct } from '../features/catalog/model.ts';
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
const url=new URL(process.env.DATABASE_URL);const schema=url.searchParams.get('schema')||'public';
if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(schema))throw Error('Invalid database schema');
url.searchParams.delete('schema');
const table=`"${schema}"."FudoCatalogProduct"`;
const pool=new pg.Pool({connectionString:url.toString()});const client=await pool.connect();
try{await client.query('BEGIN');await client.query(`CREATE TABLE IF NOT EXISTS ${table} (id TEXT PRIMARY KEY, "storeId" TEXT NOT NULL, payload JSONB NOT NULL)`);await client.query(`CREATE INDEX IF NOT EXISTS "FudoCatalogProduct_storeId_idx" ON ${table} ("storeId")`);let inserted=0;for(const p of DEMO_CATALOG){if(!validProduct(p))throw Error('Invalid seed');const r=await client.query(`INSERT INTO ${table} (id,"storeId",payload) VALUES ($1,$2,$3::jsonb) ON CONFLICT (id) DO NOTHING`,[p.id,p.storeId,JSON.stringify(p)]);inserted+=r.rowCount;}await client.query('COMMIT');console.log(`Inserted ${inserted} demo products; existing rows preserved.`);}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();await pool.end();}
