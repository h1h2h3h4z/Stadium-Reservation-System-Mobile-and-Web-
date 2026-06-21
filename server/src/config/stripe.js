const stripe = require('stripe')(process.env.STRIPE_CLEINTSECRETKEY);


module.exports = stripe;