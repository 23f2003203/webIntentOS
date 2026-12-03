const mongoose = require('mongoose');
const env = require('./env');

let supportsTransactions = false;

async function connectDB() {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(env.mongoUri);

  try {
    const admin = mongoose.connection.db.admin();
    const serverStatus = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(serverStatus.setName);
  } catch {
    supportsTransactions = false;
  }

  console.log(
    `[DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name} (transactions: ${supportsTransactions ? 'replica-set' : 'atomic-standalone'})`
  );
  return conn;
}

function canUseTransactions() {
  return supportsTransactions;
}

module.exports = { connectDB, canUseTransactions };
