const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

connectDB();

app.get('/', (req, res) => {
  res.send('🔥 QueryNest (Mongoose + Modular Routes) running perfectly!');
});

// Routes
const queryRoutes = require('./routes/queryRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');

app.use('/queries', queryRoutes);
app.use('/recommendation', recommendationRoutes);

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
});
