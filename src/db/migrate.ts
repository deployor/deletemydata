import { migrate } from 'drizzle-orm/libsql/migrator';
import { db } from './index';

async function runMigrate() {
  console.log('Running migrations...');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations completed!');
}

runMigrate().catch((err) => {
  console.error('Migration failed!', err);
  process.exit(1);
});
