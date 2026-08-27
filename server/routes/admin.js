// Rutas protegidas del panel: textos, imagen de portada, colaboraciones y mensajes de
// contacto. Se montan detrás de auth.requireAdmin en index.js.

const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const asyncHandler = require('../asyncHandler');
const { ObjectId } = require('mongodb');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Formato de imagen no soportado. Usá JPG, PNG, WEBP o GIF.'));
    }
    cb(null, true);
  }
});

function withMulterErrors(field) {
  const mw = upload.single(field);
  return (req, res, next) => {
    mw(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  };
}

// ---------- Textos ----------

router.get('/content', asyncHandler(async (req, res) => {
  const contentDoc = await db.getDb().collection('content').findOne({ _id: 'main' });
  const { _id, ...content } = contentDoc || {};
  res.json({ content });
}));

router.put('/content', asyncHandler(async (req, res) => {
  const updates = req.body || {};
  const keys = Object.keys(updates);
  if (keys.length === 0) return res.status(400).json({ error: 'No hay campos para actualizar.' });

  const clean = {};
  for (const key of keys) clean[key] = String(updates[key] ?? '');

  await db.getDb().collection('content').updateOne({ _id: 'main' }, { $set: clean }, { upsert: true });

  res.json({ ok: true });
}));

router.post('/content/image', withMulterErrors('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió ninguna imagen.' });
  const url = `/uploads/${req.file.filename}`;

  const { key } = req.body || {};
  if (key) {
    await db.getDb().collection('content').updateOne({ _id: 'main' }, { $set: { [key]: url } }, { upsert: true });
  }

  res.json({ ok: true, url });
}));

// Subir una imagen suelta (para usar en una colaboración) sin atarla a un campo de
// contenido fijo - devuelve la URL para guardarla donde haga falta.
router.post('/upload', withMulterErrors('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió ninguna imagen.' });
  res.json({ ok: true, url: `/uploads/${req.file.filename}` });
}));

// ---------- Colaboraciones ----------

router.get('/colaboraciones', asyncHandler(async (req, res) => {
  const items = await db.getDb().collection('colaboraciones').find().sort({ position: 1, _id: 1 }).toArray();
  res.json({ items: items.map(({ _id, nombre, descripcion, contacto, url, imagen, position }) => ({ id: _id, nombre, descripcion, contacto, url, imagen, position })) });
}));

router.post('/colaboraciones', asyncHandler(async (req, res) => {
  const { nombre, descripcion, contacto, url, imagen } = req.body || {};
  if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'Falta el nombre.' });

  const mongo = db.getDb();
  const last = await mongo.collection('colaboraciones').find().sort({ position: -1 }).limit(1).toArray();
  const nextPos = last.length > 0 ? last[0].position + 1 : 0;

  const result = await mongo.collection('colaboraciones').insertOne({
    nombre: nombre.trim(),
    descripcion: (descripcion || '').trim(),
    contacto: (contacto || '').trim(),
    url: (url || '').trim(),
    imagen: (imagen || '').trim(),
    position: nextPos
  });

  res.json({ ok: true, id: result.insertedId });
}));

router.put('/colaboraciones/reorder', asyncHandler(async (req, res) => {
  const { order } = req.body || {};
  if (!Array.isArray(order)) return res.status(400).json({ error: 'Falta el array "order".' });

  const ops = order.map((id, index) => ({
    updateOne: { filter: { _id: new ObjectId(id) }, update: { $set: { position: index } } }
  }));
  if (ops.length > 0) await db.getDb().collection('colaboraciones').bulkWrite(ops);

  res.json({ ok: true });
}));

router.put('/colaboraciones/:id', asyncHandler(async (req, res) => {
  const mongo = db.getDb();
  const row = await mongo.collection('colaboraciones').findOne({ _id: new ObjectId(req.params.id) });
  if (!row) return res.status(404).json({ error: 'No existe esa colaboración.' });

  const { nombre, descripcion, contacto, url, imagen } = req.body || {};
  await mongo.collection('colaboraciones').updateOne(
    { _id: row._id },
    {
      $set: {
        nombre: nombre ?? row.nombre,
        descripcion: descripcion ?? row.descripcion,
        contacto: contacto ?? row.contacto,
        url: url ?? row.url,
        imagen: imagen ?? row.imagen
      }
    }
  );
  res.json({ ok: true });
}));

router.delete('/colaboraciones/:id', asyncHandler(async (req, res) => {
  const result = await db.getDb().collection('colaboraciones').deleteOne({ _id: new ObjectId(req.params.id) });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'No existe esa colaboración.' });
  res.json({ ok: true });
}));

// ---------- Mensajes de contacto ----------

router.get('/messages', asyncHandler(async (req, res) => {
  const items = await db.getDb().collection('contact_messages').find().sort({ created_at: -1 }).toArray();
  res.json({ items: items.map(({ _id, name, email, phone, message, created_at, is_read }) => ({ id: _id, name, email, phone, message, created_at, is_read })) });
}));

router.put('/messages/:id/read', asyncHandler(async (req, res) => {
  const result = await db.getDb().collection('contact_messages').updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: { is_read: true } }
  );
  if (result.matchedCount === 0) return res.status(404).json({ error: 'No existe ese mensaje.' });
  res.json({ ok: true });
}));

router.delete('/messages/:id', asyncHandler(async (req, res) => {
  const result = await db.getDb().collection('contact_messages').deleteOne({ _id: new ObjectId(req.params.id) });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'No existe ese mensaje.' });
  res.json({ ok: true });
}));

module.exports = router;
