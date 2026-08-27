// Ruta pública: todo lo que necesita la página principal en una sola llamada.

const express = require('express');
const db = require('../db');
const asyncHandler = require('../asyncHandler');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  const mongo = db.getDb();

  const contentDoc = await mongo.collection('content').findOne({ _id: 'main' });
  const { _id, ...content } = contentDoc || {};

  const colaboraciones = await mongo
    .collection('colaboraciones')
    .find()
    .sort({ position: 1, _id: 1 })
    .toArray();

  res.json({
    content,
    colaboraciones: colaboraciones.map(({ _id, nombre, descripcion, contacto, url, imagen }) => ({
      id: _id, nombre, descripcion, contacto, url, imagen
    }))
  });
}));

module.exports = router;
