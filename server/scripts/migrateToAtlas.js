const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { EJSON } = require('bson');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const migrateToAtlas = async () => {
  const atlasUri = process.env.ATLAS_MONGO_URI || process.env.MONGO_URI;
  if (!atlasUri || !atlasUri.startsWith('mongodb+srv://')) {
    console.error('Please set ATLAS_MONGO_URI (or MONGO_URI) to a valid mongodb+srv:// Atlas connection string.');
    process.exit(1);
  }

  const backupDir = path.join(__dirname, '../backups');
  if (!fs.existsSync(backupDir)) {
    console.error('No backups directory found. Run scripts/backupLocal.js first.');
    process.exit(1);
  }

  const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.json')).sort();
  if (files.length === 0) {
    console.error('No backup JSON file found in backups/. Run scripts/backupLocal.js first.');
    process.exit(1);
  }

  const latestBackup = path.join(backupDir, files[files.length - 1]);
  console.log(`Using backup file: ${latestBackup}`);
  const raw = JSON.parse(fs.readFileSync(latestBackup, 'utf8'));

  const conn = await mongoose.createConnection(atlasUri, { serverSelectionTimeoutMS: 10000 }).asPromise();
  const db = conn.db;
  console.log(`Connected to Atlas DB: ${db.databaseName}`);

  const collectionOrder = ['users', 'products', 'customerdemands', 'sales', 'stockmovements'];
  const allNames = Object.keys(raw.collections || {});
  const ordered = [
    ...collectionOrder.filter((c) => allNames.includes(c)),
    ...allNames.filter((c) => !collectionOrder.includes(c)),
  ];

  for (const name of ordered) {
    const docs = raw.collections[name] || [];
    const targetCol = db.collection(name);
    const existingCount = await targetCol.countDocuments();

    if (existingCount > 0 && !process.argv.includes('--merge')) {
      console.log(`SKIPPED ${name}: Atlas already has ${existingCount} documents (pass --merge to insert missing IDs without overwriting).`);
      continue;
    }

    let inserted = 0;
    let skipped = 0;
    for (const rawDoc of docs) {
      const doc = EJSON.deserialize(JSON.parse(JSON.stringify(rawDoc)));
      const exists = await targetCol.findOne({ _id: doc._id });
      if (exists) {
        skipped++;
        continue;
      }
      await targetCol.insertOne(doc);
      inserted++;
    }
    const finalCount = await targetCol.countDocuments();
    console.log(`MIGRATED ${name}: inserted=${inserted}, skipped=${skipped}, atlasTotal=${finalCount} (source=${docs.length})`);
  }

  // Verify references
  const productIds = new Set((await db.collection('products').find({}, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
  const userIds = new Set((await db.collection('users').find({}, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));

  const sales = await db.collection('sales').find({}).toArray();
  const brokenSales = sales.filter((s) => !productIds.has(String(s.productId)) || !userIds.has(String(s.recordedBy)));
  const movements = await db.collection('stockmovements').find({}).toArray();
  const brokenMovements = movements.filter((m) => !productIds.has(String(m.productId)));

  console.log(`Reference check: sales=${sales.length} (broken=${brokenSales.length}), stockmovements=${movements.length} (broken=${brokenMovements.length})`);

  await conn.close();
  console.log('Migration complete.');
};

migrateToAtlas().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});

