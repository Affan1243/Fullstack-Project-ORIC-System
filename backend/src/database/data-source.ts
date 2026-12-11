import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database-options';

const url = process.env.DATABASE_URL;
if (!url || !/^postgres(?:ql)?:$/.test(new URL(url).protocol)) {
  throw new Error('A PostgreSQL DATABASE_URL is required');
}

export default new DataSource(databaseOptions(url));
