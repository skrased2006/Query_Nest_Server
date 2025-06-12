const express = require('express');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const cors = require('cors');
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Firebase Setup
const admin = require("firebase-admin");
const serviceAccount = require("./querynest.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Firebase Token Verify Middleware
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized access' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decodedUser = await admin.auth().verifyIdToken(token);
    req.decodedUser = decodedUser;
    next();
  } catch (error) {
    return res.status(403).send({ message: 'Forbidden access' });
  }
};

// Global MongoDB Connection Handling (⭐ Main part here ⭐)
let cachedClient = null;
let cachedDb = null;

async function connectToDatabase() {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.jogbo5m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
  const client = new MongoClient(uri, {
    serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
  });

  await client.connect();
  const db = client.db("queryNestDB");
  cachedClient = client;
  cachedDb = db;

  console.log("✅ Connected to MongoDB (cached)");
  return { client, db };
}

// All Routes inside main function
async function main() {
  const { db } = await connectToDatabase();
  const queriesCollection = db.collection('queries');
  const answersCollection = db.collection('answers');

  // Create Query
  app.post('/queries', async (req, res) => {
    const query = req.body;
    const result = await queriesCollection.insertOne(query);
    res.json(result);
  });

  // Get All Queries
  app.get('/queries', async (req, res) => {
    const result = await queriesCollection.find().toArray();
    res.json(result);
  });

  // Get Single Query By ID
  app.get('/queries/id/:id', async (req, res) => {
    const id = req.params.id;
    const result = await queriesCollection.findOne({ _id: new ObjectId(id) });
    res.json(result);
  });

  // Get User Queries by Email (secured)
  app.get('/queries/email/:email', verifyFirebaseToken, async (req, res) => {
    const email = req.params.email;
    if (email !== req.decodedUser.email) {
      return res.status(403).send({ message: 'Forbidden access' });
    }
    const result = await queriesCollection.find({ userEmail: email }).toArray();
    res.json(result);
  });

  // Delete Query
  app.delete('/queries/:id', async (req, res) => {
    const id = req.params.id;
    const result = await queriesCollection.deleteOne({ _id: new ObjectId(id) });
    res.json(result);
  });

  // Update Query
  app.patch('/queries/id/:id', async (req, res) => {
    const id = req.params.id;
    const updateDoc = { $set: req.body };
    const result = await queriesCollection.updateOne(
      { _id: new ObjectId(id) },
      updateDoc,
      { upsert: true }
    );
    res.json(result);
  });

  // Recent Queries (sorted by date desc, limit 6)
  app.get('/recentQuery', async (req, res) => {
    const result = await queriesCollection.find().sort({ date: -1 }).limit(6).toArray();
    res.json(result);
  });

  // Post Recommendation
  app.post('/recommendation', async (req, res) => {
    const query = req.body;
    if (!query.recommendedProductId) {
      return res.status(400).json({ error: "recommendedProductId is required" });
    }
    query.queryId = new ObjectId(query.queryId);
    query.timestamp = new Date();

    const result = await answersCollection.insertOne(query);
    await queriesCollection.updateOne(
      { _id: query.queryId },
      { $inc: { recommendationCount: 1 } }
    );
    res.json(result);
  });

  // Get Recommendations for a product
  app.get('/recommendation/:id', async (req, res) => {
    const id = req.params.id;
    const result = await answersCollection.find({ recommendedProductId: id }).toArray();
    res.send(result);
  });

  // Delete Recommendation & update count
  app.delete('/recommendation/:id', async (req, res) => {
    const recommendationId = req.params.id;
    if (!ObjectId.isValid(recommendationId)) {
      return res.status(400).json({ error: 'Invalid recommendation ID' });
    }
    try {
      const deleted = await answersCollection.findOneAndDelete({ _id: new ObjectId(recommendationId) });
      if (!deleted || !deleted.value) {
        return res.status(404).json({ error: 'Recommendation not found' });
      }
      let queryId = deleted.value.queryId;
      if (typeof queryId === 'string') queryId = new ObjectId(queryId);
      await queriesCollection.updateOne(
        { _id: queryId },
        { $inc: { recommendationCount: -1 } }
      );
      res.json({ message: 'Deleted & count updated' });
    } catch (error) {
      console.error('Delete error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // My Recommendations
  app.get('/my-recommendations', verifyFirebaseToken, async (req, res) => {
    const email = req.query.email;
    const result = await answersCollection.find({ recommenderEmail: email }).toArray();
    res.json(result);
  });

  // Delete My Recommendation
  app.delete('/my-recommendations/:id', async (req, res) => {
    const id = req.params.id;
    const result = await answersCollection.deleteOne({ _id: new ObjectId(id) });
    res.json(result);
  });

  // Recommendations For Me
  app.get('/recommendations-for-me', verifyFirebaseToken, async (req, res) => {
    const email = req.query.email;
    const userQueries = await queriesCollection.find({ userEmail: email }).toArray();
    const queryIds = userQueries.map(q => q._id);
    const recommendations = await answersCollection.find({ queryId: { $in: queryIds } }).toArray();
    res.json(recommendations);
  });

  app.get('/', (req, res) => {
    res.send('Query Nest is running perfectly!');
  });

}

// Start everything
main().catch(err => console.error('Failed to start app:', err));

app.listen(port, () => {
  console.log(`🚀 Server listening on port ${port}`);
});
