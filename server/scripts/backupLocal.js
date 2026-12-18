const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { EJSON } = require('bson');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const backupLocalDB = async () => {
  const uri = process.env.LOCAL_MONGO_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/threads';
  const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  const db = conn.db;

  const collections = await db.listCollections().toArray();
  const backupData = {
    exportedAt: new Date().toISOString(),
    sourceDb: db.databaseName,
    collections: {},
  };

  console.log(`Connected to local DB "${db.databaseName}" (${collections.length} collections)`);

  for (const col of collections) {
    const docs = await db.collection(col.name).find({}).toArray();
    backupData.collections[col.name] = docs;
    console.log(` - ${col.name}: ${docs.length} documents`);
  }

  const backupDir = path.join(__dirname, '../backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const filename = `local-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  const outPath = path.join(backupDir, filename);
  fs.writeFileSync(outPath, EJSON.stringify(backupData, null, 2), 'utf8');
  console.log(`Backup written to: ${outPath}`);

  await conn.close();
};

backupLocalDB().catch((err) => {
  console.error('Backup failed:', err.message);
  process.exit(1);
});
