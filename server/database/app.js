
/*jshint esversion: 8 */
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const port = 3030;

app.use(cors());
app.use(express.json());
app.use(express.text());
app.use(require('body-parser').urlencoded({ extended: false }));

// Read JSON data from the database/data folder
const reviews_data = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, 'data', 'reviews.json'),
    'utf8'
  )
);

const dealerships_data = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, 'data', 'dealerships.json'),
    'utf8'
  )
);

// Connect to MongoDB
mongoose.connect('mongodb://mongo_db:27017/', {
  dbName: 'dealershipsDB'
});

const Reviews = require('./review');
const Dealerships = require('./dealership');

// Load initial data into MongoDB
mongoose.connection.once('open', async () => {
  try {
    await Reviews.deleteMany({});
    await Reviews.insertMany(reviews_data.reviews);

    await Dealerships.deleteMany({});
    await Dealerships.insertMany(dealerships_data.dealerships);

    console.log('Data loaded successfully');
  } catch (error) {
    console.log('Error loading data:', error);
  }
});

// Home route
app.get('/', async (req, res) => {
  res.send('Welcome to the Mongoose API');
});

// Fetch all reviews
app.get('/fetchReviews', async (req, res) => {
  try {
    const documents = await Reviews.find();
    res.json(documents);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// Fetch reviews by dealer ID
app.get('/fetchReviews/dealer/:id', async (req, res) => {
  try {
    const documents = await Reviews.find({
      dealership: Number(req.params.id)
    });
    res.json(documents);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// Fetch all dealerships
app.get('/fetchDealers', async (req, res) => {
  try {
    const documents = await Dealerships.find();
    res.json(documents);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// Fetch dealerships by state
app.get('/fetchDealers/:state', async (req, res) => {
  try {
    const documents = await Dealerships.find({
      state: req.params.state
    });
    res.json(documents);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// Fetch dealer by ID
app.get('/fetchDealer/:id', async (req, res) => {
  try {
    const documents = await Dealerships.find({
      id: Number(req.params.id)
    });
    res.json(documents);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// Insert a review
app.post('/insert_review', async (req, res) => {
  try {
    let data = req.body;

    if (Buffer.isBuffer(data)) {
      data = JSON.parse(data.toString());
    } else if (typeof data === 'string') {
      data = JSON.parse(data);
    }

    if (!data || typeof data !== 'object') {
      return res.status(400).json({
        error: 'Invalid review data'
      });
    }

    // Validate required fields
    const requiredFields = [
      'name',
      'dealership',
      'review',
      'purchase',
      'purchase_date',
      'car_make',
      'car_model',
      'car_year'
    ];

    for (const field of requiredFields) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ''
      ) {
        return res.status(400).json({
          error: `Missing required field: ${field}`
        });
      }
    }

    // Generate the next review ID
    const latestReview = await Reviews.findOne().sort({ id: -1 });

    let new_id = 1;

    if (latestReview) {
      new_id = latestReview.id + 1;
    }

    // Create and save review
    const review = new Reviews({
      id: new_id,
      name: data.name,
      dealership: Number(data.dealership),
      review: data.review,
      purchase: data.purchase,
      purchase_date: data.purchase_date,
      car_make: data.car_make,
      car_model: data.car_model,
      car_year: Number(data.car_year)
    });

    const savedReview = await review.save();

    console.log('Review inserted successfully:', savedReview);

    return res.status(201).json(savedReview);

  } catch (error) {
    console.log('Error inserting review:', error);

    return res.status(500).json({
      error: 'Error inserting review',
      details: error.message
    });
  }
});

// Start Express server
app.listen(port, '0.0.0.0', () => {
  console.log(`Server is running on http://localhost:${port}`);
});
