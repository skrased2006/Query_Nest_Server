const express = require('express')
require('dotenv').config();
const { MongoClient, ServerApiVersion,ObjectId } = require('mongodb');
const app = express()
const cors = require('cors')
const port = process.env.PORT || 3000;

app.use(cors())
app.use(express.json())





const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.jogbo5m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
async function run() {
  try {
 
    await client.connect();

    const queriesCollection=client.db("queryNestDB").collection('queries');
    const answersCollection = client.db("queryNestDB").collection("answers");



  app.post('/queries',async(req,res)=>{
    const query = req.body;
    const result=await queriesCollection.insertOne(query);
    res.json(result)
  })

  app.get('/queries',async(req,res)=>{
    const query = req.body;
    const result=await queriesCollection.find().toArray();
    res.json(result)
  })

  app.get('/queries/id/:id', async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await queriesCollection.findOne(query);
  res.json(result);
});

// email দিয়ে find
app.get('/queries/email/:email', async (req, res) => {
  const email = req.params.email;
  const query = { userEmail: email };
  const result = await queriesCollection.find(query).toArray();
  res.json(result);
});


  app.delete('/queries/:id',async(req,res)=>{
    const id = req.params.id;
    const query={_id:new ObjectId(id)}
    const result=await queriesCollection.deleteOne(query);
    res.json(result)

  })

  app.patch('/queries/id/:id',async(req,res)=>{
    const id = req.params.id;
    const updateQuery= req.body;
    const filter={_id :new ObjectId(id)};
    const options = { upsert: true };
    const updateDoc={$set:updateQuery};
    const result=await queriesCollection.updateOne(filter,updateDoc,options);
    res.json(result)


  })

  app.get('/recentQuery',async(req,res)=>{
    const result=await queriesCollection.find().sort({date:-1}).limit(6).toArray();
    res.json(result)
  })


  


  



  app.post('/recommendation', async (req, res) => {
  const query = req.body;
  query.queryId = new ObjectId(query.queryId);
  query.timestamp = new Date();

  const result = await answersCollection.insertOne(query);

  await queriesCollection.updateOne(
    { _id: query.queryId },
    { $inc: { recommendationCount: 1 } }
  );

  res.json(result);
});







    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
   
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('Qurey nest is coming !')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})



