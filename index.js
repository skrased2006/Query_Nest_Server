const express = require('express');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const cors = require('cors');
const port = process.env.PORT || 3000;

app.use(cors({
   origin: ['http://localhost:5173', 'https://querynest-c0266.web.app'], 
  methods: ['GET', 'POST', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.jogbo5m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


const admin = require("firebase-admin");

const serviceAccount = require("./querynest.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verifyFirebaseToken=async(req,res,next)=>{
 const authHeader=req.headers?.authorization;
 if(!authHeader || !authHeader.startsWith('Bearer ')){
  return res.status(401).send({message:'Unauthorized access'});
 }
 const token=authHeader.split(' ')[1];
try{
  const decodedUser=await admin.auth().verifyIdToken(token);
  req.decodedUser=decodedUser;
  console.log(decodedUser);
  next()
}
 catch(error){
  return res.status(403).send({message:'Forbidden access'});

 }




 
 

}

async function run() {
  try {
    await client.connect();

    const queriesCollection = client.db("queryNestDB").collection('queries');
    const answersCollection = client.db("queryNestDB").collection("answers");

    // Create a query
    app.post('/queries', async (req, res) => {
      const query = req.body;
      const result = await queriesCollection.insertOne(query);
      res.json(result);
    });

    // Get all queries
    app.get('/queries', async (req, res) => {
      const result = await queriesCollection.find().toArray();
      res.json(result);
    });

    // Get query by ID
    app.get('/queries/id/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await queriesCollection.findOne(query);
      res.json(result);
    });

    // Get queries by user email
    app.get('/queries/email/:email', verifyFirebaseToken, async (req, res) => {
      const email = req.params.email;
      if(email!==req.decodedUser.email){
        return res.status(403).send({message:'Forbidden access'});
      }
      const query = { userEmail: email };
      const result = await queriesCollection.find(query).toArray();
      res.json(result);
    });

    // Delete a query
    app.delete('/queries/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await queriesCollection.deleteOne(query);
      res.json(result);
    });

    // Update a query
    app.patch('/queries/id/:id', async (req, res) => {
      const id = req.params.id;
      const updateQuery = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updateDoc = { $set: updateQuery };
      const result = await queriesCollection.updateOne(filter, updateDoc, options);
      res.json(result);
    });

    // Get most recent 6 queries
    app.get('/recentQuery', async (req, res) => {
      const result = await queriesCollection.find().sort({ date: -1 }).limit(6).toArray();
      res.json(result);
    });

    // Add a recommendation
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

    // Get recommendations for a specific product
    app.get('/recommendation/:id', async (req, res) => {
      const id = req.params.id;
      const query = { recommendedProductId: id };
      const result = await answersCollection.find(query).toArray();
      res.send(result);
    });

    // ❗ FIXED: Delete a recommendation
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
    if (typeof queryId === 'string') {
      queryId = new ObjectId(queryId);
    }

    const updateResult = await queriesCollection.updateOne(
      { _id: queryId },
      { $inc: { recommendationCount: -1 } }
    );

    res.json({ message: 'Recommendation deleted and count updated', updateResult });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


    // Get recommendations made by a specific user
    app.get('/my-recommendations',verifyFirebaseToken, async (req, res) => {
      const email = req.query.email;
     
      const query = { recommenderEmail: email };
      const result = await answersCollection.find(query).toArray();
      res.json(result);
    });

    app.delete('/my-recommendations/:id',async(req,res)=>{
      const id=req.params.id;
      const query={_id:new ObjectId(id)};
      const result= await answersCollection.deleteOne(query);
      res.json(result);
      
      
    })

    // Get recommendations made for a user's queries
    app.get('/recommendations-for-me', verifyFirebaseToken,async (req, res) => {
      const email = req.query.email;
      const userQueries = await queriesCollection.find({ userEmail: email }).toArray();
      const queryIds = userQueries.map(q => q._id);

      const recommendations = await answersCollection.find({
        queryId: { $in: queryIds }
      }).toArray();

      res.json(recommendations);
    });

    // Confirm DB connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
   
  }
}

run().catch(console.dir);

// Root endpoint
app.get('/', (req, res) => {
  res.send('Query Nest is more commiing coming!');
});

// Start server
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
