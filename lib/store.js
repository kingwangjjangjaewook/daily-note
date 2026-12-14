const { MongoClient, ObjectId } = require('mongodb');

let connection;
async function collection() {
  if (!process.env.MONGODB_URI || !process.env.MONGODB_DB) {
    throw new Error('Database configuration missing');
  }
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000
    });
    connection = client.connect().catch(async (error) => {
      connection = undefined;
      await client.close().catch(() => {});
      throw error;
    });
  }
  return (await connection).db(process.env.MONGODB_DB).collection('diaries');
}
module.exports = {
  async close() {
    if (connection) { await (await connection).close(); connection = undefined; }
  },
  async list() {
    return (await collection()).find({}).sort({ date: -1, createdAt: -1 }).toArray();
  },
  async get(id) {
    return (await collection()).findOne({ _id: new ObjectId(id) });
  },
  async create(data) {
    const now = new Date();
    const doc = { ...data, createdAt: now, updatedAt: now };
    const result = await (await collection()).insertOne(doc);
    return { ...doc, _id: result.insertedId };
  },
  async update(id, data) {
    return (await collection()).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...data, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );
  },
  async remove(id) {
    return (await collection()).deleteOne({ _id: new ObjectId(id) });
  }
};
