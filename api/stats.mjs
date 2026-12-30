import { getDb, setCors } from './_db.mjs';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = await getDb();
    const col = db.collection('web_incidents');
    const [webTotal, webPassed, webFailed, memTotal] = await Promise.all([
      col.countDocuments({}),
      col.countDocuments({ sandbox_status: 'pass' }),
      col.countDocuments({ sandbox_status: 'fail' }),
      db.collection('company_memory').countDocuments({}),
    ]);

    return res.status(200).json({
      ok: true,
      web_incidents: webTotal,
      web_passed: webPassed,
      web_failed: webFailed,
      company_memory: memTotal,
    });
  } catch (err) {
    return res.status(503).json({ ok: false, error: err?.message || 'Database unavailable' });
  }
}
