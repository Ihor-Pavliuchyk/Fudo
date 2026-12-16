import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {parse} from 'dotenv';
if(!existsSync('.env')){
  const config=readFileSync('.env.example','utf8').replace('replace-with-a-long-random-secret-at-least-32-chars',randomBytes(40).toString('hex'));
  writeFileSync('.env',config,{flag:'wx',mode:0o600});
}
const config=parse(readFileSync('.env'));
const url=new URL(process.env.DATABASE_URL||config.DATABASE_URL);
if(!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!='/fudo'||!['5432',''].includes(url.port))
  throw Error('Automatic setup is limited to local PostgreSQL /fudo on port 5432.');
if(!config.AUTH_SECRET||config.AUTH_SECRET.startsWith('replace-'))throw Error('Set AUTH_SECRET in .env');
function run(command,args){
  execFileSync(command,args,{stdio:'inherit'});
}
run('docker',['compose','up','-d','--wait','fudo-postgres']);
for(const args of [['validate'],['db','push'],['generate']])
  run(process.execPath,['node_modules/prisma/build/index.js',...args]);
run(process.execPath,['scripts/seed-catalog.mjs']);
run(process.execPath,['scripts/check-db.mjs']);
