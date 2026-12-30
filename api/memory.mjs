import { getDb, setCors } from './_db.mjs';

const COLLECTION = 'company_memory';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  let db;
  try {
    db = await getDb();
  } catch (err) {
    return res.status(503).json({ ok: false, error: err?.message || 'Database unavailable' });
  }

  const col = db.collection(COLLECTION);

  try {
    if (req.method === 'GET') {
      const items = await col
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(200)
        .toArray();
      return res.status(200).json({ ok: true, items });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || !body.id || !body.title || !body.content) {
        return res.status(400).json({ ok: false, error: 'Missing required memory fields (id, title, content)' });
      }
      const doc = {
        ...body,
        createdAt: body.createdAt || new Date().toISOString(),
      };
      await col.updateOne({ id: doc.id }, { $set: doc }, { upsert: true });
      return res.status(201).json({ ok: true, id: doc.id });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id;
      if (!id) {
        return res.status(400).json({ ok: false, error: 'Query param ?id=... is required' });
      }
      await col.deleteOne({ id: String(id) });
      return res.status(200).json({ ok: true, deleted: id });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Database operation failed' });
  }
}
