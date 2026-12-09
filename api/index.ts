import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../apps/api/dist/app.js';
import { connectDatabase } from '../apps/api/dist/config/database.js';

const app = createApp();
let dbInitPromise: Promise<boolean> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!dbInitPromise) {
    dbInitPromise = connectDatabase().catch((err: unknown) => {
      dbInitPromise = null;
      throw err;
    });
  }
  await dbInitPromise;
  return app(req as never, res as never);
}
