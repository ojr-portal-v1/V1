import 'dotenv/config';
import { closeDatabase, connectToDatabase } from './config/database.js';

let exitCode = 0;

try {
  const database = await connectToDatabase();
  await database.command({ ping: 1 });
  console.log(`MongoDB connection successful. Database: ${database.databaseName}`);
} catch (error) {
  console.error('MongoDB connection check failed:', error.message);
  exitCode = 1;
}

try {
  await closeDatabase();
} catch (error) {
  console.error('Could not close the MongoDB connection cleanly:', error.message);
  exitCode = 1;
}

process.exitCode = exitCode;
