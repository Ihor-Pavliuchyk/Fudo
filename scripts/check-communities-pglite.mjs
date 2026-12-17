// Isolated QA fixture using Prisma's bundled PGlite dev dependencies. No real DB or .env is used.
import {mock} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
const pg=await PGlite.create();
await pg.exec(`
CREATE TYPE "FudoCommunityKind" AS ENUM ('PERMANENT','TEMPORARY');
CREATE TYPE "FudoCommunityVisibility" AS ENUM ('PUBLIC','PRIVATE');
CREATE TYPE "FudoCommunityRole" AS ENUM ('OWNER','ADMIN','MEMBER');
CREATE TYPE "FudoCommunityStatus" AS ENUM ('OPEN','LOCKED','CANCELLED','ARCHIVED');
CREATE TABLE "FudoUser" (id text PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL, phone text, "passwordHash" text NOT NULL, "tokenVersion" int NOT NULL DEFAULT 0, "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamp(3) NOT NULL);
CREATE TABLE "FudoCommunity" (id text PRIMARY KEY, name text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL, avatar text NOT NULL DEFAULT 'users', kind "FudoCommunityKind" NOT NULL, visibility "FudoCommunityVisibility" NOT NULL, status "FudoCommunityStatus" NOT NULL DEFAULT 'OPEN', "ownerId" text NOT NULL REFERENCES "FudoUser"(id) ON DELETE RESTRICT, "parentId" text REFERENCES "FudoCommunity"(id) ON DELETE RESTRICT, "dormitoryKey" text UNIQUE, "storeId" text, "deadlineAt" timestamp(3), "maxMembers" int, "allowMemberRecruitments" boolean NOT NULL DEFAULT true, "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" timestamp(3) NOT NULL, "archivedAt" timestamp(3));
CREATE TABLE "FudoCommunityMember" ("communityId" text NOT NULL REFERENCES "FudoCommunity"(id) ON DELETE CASCADE, "userId" text NOT NULL REFERENCES "FudoUser"(id) ON DELETE CASCADE, role "FudoCommunityRole" NOT NULL DEFAULT 'MEMBER', "joinedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY ("communityId","userId"));
CREATE TABLE "FudoCommunityInvitation" (id text PRIMARY KEY,"communityId" text NOT NULL REFERENCES "FudoCommunity"(id) ON DELETE CASCADE,"creatorId" text NOT NULL REFERENCES "FudoUser"(id) ON DELETE CASCADE,"tokenHash" text UNIQUE NOT NULL,"expiresAt" timestamp(3) NOT NULL,"usedAt" timestamp(3),"createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
`);
const server=new PGLiteSocketServer({db:pg,port:0,host:'127.0.0.1'});await server.start();
console.log('PGlite socket',server.getServerConn());process.env.COMMUNITIES_TEST_DATABASE_URL=`postgresql://postgres:postgres@${server.getServerConn()}/postgres`;
process.env.COMMUNITIES_TEST_SERIAL='1';
// Fix only the clock for reproducible recruitment scenarios, including runs at night.
mock.timers.enable({apis:['Date'],now:new Date('2026-12-17T10:00:00Z')});
try{await import('./check-communities.mjs');}finally{mock.timers.reset();await server.stop();await pg.close();}
