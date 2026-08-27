// Conexión a MongoDB Atlas + contenido semilla. Mismo patrón que los demás sitios
// (Celine, Le Coin, Leprett, Candilejas): sin SQLite, base externa desde el arranque.

const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error(
    'Falta la variable de entorno MONGODB_URI (el connection string de MongoDB Atlas). ' +
    'Copiá .env.example a .env y completala antes de arrancar el servidor.'
  );
}

const client = new MongoClient(uri);
let db = null;

function getDb() {
  if (!db) throw new Error('La base de datos todavía no está conectada. Llamá a connect() primero.');
  return db;
}

async function connect() {
  await client.connect();
  db = client.db();
  await ensureIndexes();
  await seedIfEmpty();
  console.log('Conectado a MongoDB Atlas.');
}

async function ensureIndexes() {
  await db.collection('colaboraciones').createIndex({ position: 1 });
  await db.collection('contact_messages').createIndex({ created_at: -1 });
}

// --- Contenido semilla, tomado del flyer de Tentarte ---
const DEFAULT_CONTENT = {
  site_name: 'Tentarte',
  site_tagline: 'Tinta Sensorial, Regalos Con Sentido',

  nav_home_label: 'Inicio',
  nav_nosotros_label: 'Qué es Tentarte',
  nav_colaboraciones_label: 'Colaboraciones',
  nav_contacto_label: 'Contacto',

  banner_image: '',
  banner_title: 'Tentarte',
  banner_subtitle: 'Tinta Sensorial, Regalos Con Sentido',

  nosotros_heading: 'Qué es Tentarte',
  nosotros_text: 'Tentarte es un espacio dedicado al arte terapia y la aromaterapia, pensado para acompañar procesos de conexión y bienestar a través de regalos con sentido.',

  colaboraciones_heading: 'Colaboraciones',
  colaboraciones_intro: 'Espacios amigos con los que compartimos el camino del arte terapia y el bienestar.',

  contact_heading: 'Contacto',
  contact_subheading: 'Escribinos y te respondemos a la brevedad.',

  footer_text: 'Tentarte'
};

// Las dos colaboraciones que ya aparecen en el flyer - Celine puede agregar, editar o
// borrar desde el panel cuando quiera sumar otras.
const DEFAULT_COLABORACIONES = [
  {
    nombre: 'Chispa Mística Velas',
    descripcion: '',
    contacto: '11-5721-3177',
    url: 'https://instagram.com/chispamisticavelas'
  },
  {
    nombre: 'Arcones Terapéuticos',
    descripcion: 'Alquimia Interior',
    contacto: '',
    url: ''
  }
];

async function seedIfEmpty() {
  const contentDoc = await db.collection('content').findOne({ _id: 'main' });
  if (!contentDoc) {
    await db.collection('content').insertOne({ _id: 'main', ...DEFAULT_CONTENT });
  } else {
    const missing = {};
    for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
      if (!(key in contentDoc)) missing[key] = value;
    }
    if (Object.keys(missing).length > 0) {
      await db.collection('content').updateOne({ _id: 'main' }, { $set: missing });
    }
  }

  const colabCount = await db.collection('colaboraciones').countDocuments();
  if (colabCount === 0) {
    await db.collection('colaboraciones').insertMany(
      DEFAULT_COLABORACIONES.map((item, i) => ({ ...item, position: i }))
    );
  }

  const adminDoc = await db.collection('admin_user').findOne({ _id: 'admin' });
  if (!adminDoc) {
    const password = process.env.ADMIN_PASSWORD || 'cambiar-esta-clave';
    const hash = bcrypt.hashSync(password, 10);
    await db.collection('admin_user').insertOne({ _id: 'admin', password_hash: hash });
    if (!process.env.ADMIN_PASSWORD) {
      console.warn(
        '[aviso] No hay ADMIN_PASSWORD en .env: se creó el usuario admin con la clave por defecto ' +
        '"cambiar-esta-clave". Copiá .env.example a .env y definí una clave propia antes de publicar el sitio.'
      );
    }
  }
}

module.exports = { connect, getDb, ObjectId };
