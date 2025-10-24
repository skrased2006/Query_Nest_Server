const Query = require('../models/Query');

exports.createQuery = async (req, res) => {
  const query = await Query.create(req.body);
  res.json(query);
};

exports.getAllQueries = async (req, res) => {
  const queries = await Query.find().sort({ date: -1 });
  res.json(queries);
};

exports.getQueryById = async (req, res) => {
  const query = await Query.findById(req.params.id);
  res.json(query);
};

exports.getQueriesByEmail = async (req, res) => {
  const email = req.params.email;
  if (email !== req.decodedUser.email) {
    return res.status(403).send({ message: 'Forbidden access' });
  }
  const queries = await Query.find({ userEmail: email });
  res.json(queries);
};

exports.deleteQuery = async (req, res) => {
  const result = await Query.findByIdAndDelete(req.params.id);
  res.json(result);
};

exports.updateQuery = async (req, res) => {
  const updated = await Query.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(updated);
};
