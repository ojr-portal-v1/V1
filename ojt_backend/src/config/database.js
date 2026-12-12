import { MongoClient } from 'mongodb';
import { DB_TARGETS } from './collections.js';

let client;
let clientPromise;

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to the backend .env file.');
  }

  if (!clientPromise) {
    const newClient = new MongoClient(uri, {
      tls: true,
      family: 4,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    client = newClient;
    clientPromise = newClient.connect()
      .then(() => newClient.db('Student'))
      .catch(async (error) => {
        client = undefined;
        clientPromise = undefined;

        try {
          await newClient.close();
        } catch (closeError) {
          console.error('Could not close the failed MongoDB client:', closeError);
        }

        throw error;
      });
  }

  return clientPromise;
}

export async function getCollection(targetKey) {
  const normalizedKey = String(targetKey || '').trim();
  const target =
    DB_TARGETS[normalizedKey] ||
    DB_TARGETS[normalizedKey.toUpperCase()] ||
    Object.values(DB_TARGETS).find(
      (item) => item.db.toLowerCase() === normalizedKey.toLowerCase()
    );

  if (!target) {
    throw new Error(`Unknown OJT collection: ${targetKey}`);
  }

  await connectToDatabase();
  return client.db(target.db).collection(target.collection);
}

export async function closeDatabase() {
  if (!client) {
    return;
  }

  const activeClient = client;
  try {
    await activeClient.close();
  } finally {
    if (client === activeClient) {
      client = undefined;
      clientPromise = undefined;
    }
  }
}