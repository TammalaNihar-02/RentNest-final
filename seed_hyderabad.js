const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DB = 'mongodb://127.0.0.1:27017/RentNest';

async function run() {
  await mongoose.connect(DB);

  const userSchema = new mongoose.Schema({ name: String, email: String, password: String, role: String, created_at: Date });
  const propertySchema = new mongoose.Schema({ title: String, location: String, price: Number, details: String, image_url: String, status: String, owner_id: mongoose.Schema.Types.ObjectId, created_at: Date });

  const User = mongoose.model('User', userSchema);
  const Property = mongoose.model('Property', propertySchema);

  let owner = await User.findOne({ email: 'hyderabad.owner@example.com' });
  if (!owner) {
    const hashed = await bcrypt.hash('ownerpass', 10);
    owner = await User.create({ name: 'Hyderabad Owner', email: 'hyderabad.owner@example.com', password: hashed, role: 'owner', created_at: new Date() });
    console.log('Created owner:', owner.email);
  } else {
    console.log('Using existing owner:', owner.email);
  }

  const sample = [
    { title: 'Banjara Hills 2BHK', location: 'Banjara Hills, Hyderabad', price: 25000, details: 'Spacious 2BHK with parking and balcony', image_url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=60' },
    { title: 'Gachibowli Cozy Apartment', location: 'Gachibowli, Hyderabad', price: 18000, details: 'Comfortable 1BHK near IT hubs', image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=60' },
    { title: 'Hitech City Modern Flat', location: 'Hitech City, Hyderabad', price: 30000, details: 'Modern 3BHK with amenities and gym access', image_url: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=800&q=60' },
    { title: 'Jubilee Hills Luxury Suite', location: 'Jubilee Hills, Hyderabad', price: 40000, details: 'Luxury suite with pool access and security', image_url: 'https://images.unsplash.com/photo-1505691723518-36a58b5b9c84?auto=format&fit=crop&w=800&q=60' },
    { title: 'Madhapur Compact Studio', location: 'Madhapur, Hyderabad', price: 12000, details: 'Affordable studio close to transport', image_url: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=60' }
  ];

  for (const p of sample) {
    const exists = await Property.findOne({ title: p.title, location: p.location });
    if (!exists) {
      await Property.create({ ...p, owner_id: owner._id, status: 'available', created_at: new Date() });
      console.log('Inserted property:', p.title);
    } else {
      console.log('Property already exists:', p.title);
    }
  }

  console.log('Done seeding.');
  mongoose.disconnect();
}

run().catch(err => { console.error(err); process.exit(1); });