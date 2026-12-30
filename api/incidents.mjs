import { getDb, setCors } from './_db.mjs';

const COLLECTION = 'web_incidents';
const MAX_RETURN = 150;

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
        .sort({ logged_at: -1 })
        .limit(MAX_RETURN)
        .toArray();

      // Also return aggregate delta counters for live runs stored in Atlas
      const agg = await col
        .aggregate([
          {
            $group: {
              _id: null,
              incidents: { $sum: 1 },
              detections: { $sum: { $ifNull: ['$rule_result.recent_count', 1] } },
              passed: { $sum: { $cond: [{ $eq: ['$sandbox_status', 'pass'] }, 1, 0] } },
              failed: { $sum: { $cond: [{ $eq: ['$sandbox_status', 'fail'] }, 1, 0] } },
              autoRemediated: {
                $sum: { $cond: [{ $eq: ['$type', 'auto_remediated'] }, 1, 0] },
              },
              escalated: {
                $sum: { $cond: [{ $eq: ['$type', 'escalated'] }, 1, 0] },
              },
            },
          },
        ])
        .toArray();

      const s = agg[0] || {
        incidents: 0,
        detections: 0,
        passed: 0,
        failed: 0,
        autoRemediated: 0,
        escalated: 0,
      };

      return res.status(200).json({
        ok: true,
        items,
        delta: {
          detections: s.detections,
          contexts: s.incidents,
          remediations: s.incidents,
          verified: s.incidents,
          incidents: s.incidents,
          passed: s.passed,
          failed: s.failed,
          autoRemediated: s.autoRemediated,
          escalated: s.escalated,
        },
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || !body.id || !body.signature) {
        return res.status(400).json({ ok: false, error: 'Missing required incident fields (id, signature)' });
      }
      const doc = {
        ...body,
        logged_at: body.logged_at || new Date().toISOString(),
        is_live_run: true,
        synced_at: new Date().toISOString(),
      };
      await col.updateOne({ id: doc.id }, { $set: doc }, { upsert: true });
      return res.status(201).json({ ok: true, id: doc.id });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body || !body.id || !['approved', 'rejected'].includes(body.feedback)) {
        return res.status(400).json({ ok: false, error: 'Valid id and feedback (approved|rejected) required' });
      }
      await col.updateOne({ id: body.id }, { $set: { feedback: body.feedback } });
      return res.status(200).json({ ok: true, id: body.id, feedback: body.feedback });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id;
      if (id) {
        await col.deleteOne({ id: String(id) });
        return res.status(200).json({ ok: true, deleted: id });
      }
      return res.status(400).json({ ok: false, error: 'Provide ?id=INC-XXXX to delete a single record' });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Database operation failed' });
  }
}
