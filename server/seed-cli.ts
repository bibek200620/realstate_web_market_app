import { db } from './db';
import { seedDatabase } from './seed';

seedDatabase();
console.log('EstateHub demo data is ready. Existing records were preserved.');
db.close();
