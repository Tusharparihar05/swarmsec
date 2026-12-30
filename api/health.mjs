import { getDb, setCors } from './_db.mjs';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    const [webIncidents, memoryItems] = await Promise.all([
      db.collection('web_incidents').countDocuments({}),
      db.collection('company_memory').countDocuments({}),
    ]);
    return res.status(200).json({
      ok: true,
      service: 'swarmsec-atlas-api',
      db: db.databaseName,
      counts: { web_incidents: webIncidents, company_memory: memoryItems },
    });
  } catch (err) {
    return res.status(503).json({ ok: false, error: err?.message || 'Database unavailable' });
  }
}
