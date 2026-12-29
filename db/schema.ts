import { integer, sqliteTable, text,primaryKey,check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
export const records=sqliteTable('records',{space:text('space').notNull(),id:text('id').notNull(),body:text('body').notNull(),expires:integer('expires').notNull()},t=>[primaryKey({columns:[t.space,t.id]})])
export const revisions=sqliteTable('revisions',{space:text('space').primaryKey(),rev:integer('rev').notNull(),expires:integer('expires').notNull()},t=>[check('atomic_revision',sql`${t.rev} >= 0`)])
export const throttle=sqliteTable('throttle',{key:text('key').primaryKey(),n:integer('n').notNull(),expires:integer('expires').notNull()})
