console.log("🚀 Starting RentNest server...");

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();

// ================== Middleware ==================
app.use(express.json());
app.use(cors());

// ================== MongoDB Connection ==================
console.log("📡 Attempting to connect to MongoDB...");

mongoose.set('strictQuery', false);

// Monitor Mongoose connection events
mongoose.connection.on('connected', () => {
  console.log('✅ MongoDB connected successfully');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB disconnected');
});

// Connect to MongoDB
mongoose
  .connect("mongodb://127.0.0.1:27017/RentNest", {
    serverSelectionTimeoutMS: 5000 // Wait 5 seconds before timing out
  })
  .catch((err) => {
    console.error("❌ Initial MongoDB connection error:", err);
  });

// ================== Schemas & Models ==================
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  // include admin role
  role: { type: String, enum: ["tenant", "owner", "admin"], required: true },
  created_at: { type: Date, default: Date.now },
});

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  location: { type: String, required: true },
  price: { type: Number, required: true },
  details: String,
  image_url: { type: String, default: "https://via.placeholder.com/300" },
  status: { type: String, enum: ["available", "rented"], default: "available" },
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  created_at: { type: Date, default: Date.now },
});

const inquirySchema = new mongoose.Schema({
  property_id: { type: mongoose.Schema.Types.ObjectId, ref: "Property" },
  tenant_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  message: String,
  created_at: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Property = mongoose.model("Property", propertySchema);
const Inquiry = mongoose.model("Inquiry", inquirySchema);

// ================== Serve Frontend ==================
app.use(express.static(path.join(__dirname, "public")));

// ================== JWT Secret ==================
const JWT_SECRET = "yourSecretKey"; // ⚠️ Move to .env in production
const ADMIN_KEY = "supersecretadminkey"; // change this and move to .env in production

// ================== Auth Middleware ==================
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token)
    return res.status(401).json({ success: false, message: "No token provided" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
}

// ================== Routes ==================

// Base test route
app.get("/", (req, res) => {
  res.json({ success: true, message: "🚀 RentNest API is running!" });
});

// ---------- USER AUTH ----------

// Register
app.post("/api/users", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ success: false, message: "All fields required" });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ success: false, message: "Email already registered" });

    // If attempting to register as admin, require a valid adminKey
    if (role === 'admin') {
      const { adminKey } = req.body;
      if (!adminKey || adminKey !== ADMIN_KEY) {
        return res.status(403).json({ success: false, message: 'Invalid admin key' });
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const newUser = await User.create({ name, email, password: hashed, role });

    res.json({ success: true, data: newUser, message: "User created successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ success: false, message: "Invalid email or password" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(401).json({ success: false, message: "Invalid email or password" });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ---------- PROPERTY ROUTES ----------

// Get all properties (with optional filter)
app.get("/api/properties", async (req, res) => {
  try {
    // Supported query params: search, minPrice, maxPrice, location, status
    const { search = "", minPrice, maxPrice, location, status } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { title: new RegExp(search, "i") },
        { location: new RegExp(search, "i") },
        { details: new RegExp(search, "i") },
      ];
    }

    if (location) {
      // append location filter (case-insensitive substring match)
      query.location = { $regex: new RegExp(location, "i") };
    }

    if (status) {
      query.status = status;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const properties = await Property.find(query).populate("owner_id", "name email role");
    res.json({ success: true, data: properties, message: "Properties fetched" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Add property (OWNER only)
app.post("/api/properties", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "owner")
      return res.status(403).json({ success: false, message: "Only owners can add properties" });

    const newProperty = new Property({
      ...req.body,
      owner_id: req.user.id,
    });

    await newProperty.save();
    res.json({ success: true, data: newProperty, message: "Property added successfully" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Mark as rented (OWNER only)
app.put("/api/properties/:id/rent", authMiddleware, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ success: false, message: "Property not found" });

    if (req.user.role !== "owner" || property.owner_id.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: "Not authorized" });

    property.status = "rented";
    await property.save();
    res.json({ success: true, data: property, message: "Property marked as rented" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ---------- INQUIRIES ----------

// Send inquiry (TENANT only)
app.post("/api/inquiries", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "tenant")
      return res.status(403).json({ success: false, message: "Only tenants can send inquiries" });

    const { property_id, message } = req.body;
    const inquiry = await Inquiry.create({
      property_id,
      tenant_id: req.user.id,
      message,
    });

    res.json({ success: true, data: inquiry, message: "Inquiry sent!" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Get inquiries for a property (OWNER only)
app.get("/api/inquiries/:propertyId", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "owner")
      return res.status(403).json({ success: false, message: "Only owners can view inquiries" });

    const inquiries = await Inquiry.find({ property_id: req.params.propertyId }).populate(
      "tenant_id",
      "name email"
    );

    res.json({ success: true, data: inquiries, message: "Inquiries fetched" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------- ADMIN ROUTES -----------------
// Delete user (admin only) with safety checks
app.delete('/api/users/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Only admins can delete users' });

    const userId = req.params.id;
    const userToDelete = await User.findById(userId);
    if (!userToDelete) return res.status(404).json({ success: false, message: 'User not found' });

    // If owner: ensure they have no available properties
    if (userToDelete.role === 'owner') {
      const availableProps = await Property.find({ owner_id: userId, status: 'available' }).limit(1);
      if (availableProps.length > 0) {
        return res.status(400).json({ success: false, message: 'Owner has available properties. Mark them rented or remove listings before deletion.' });
      }

      // Delete owner's properties (they should all be rented or none) and related inquiries
      const ownerProperties = await Property.find({ owner_id: userId });
      const propIds = ownerProperties.map(p => p._id);
      await Inquiry.deleteMany({ property_id: { $in: propIds } });
      await Property.deleteMany({ owner_id: userId });
    }

    // If tenant: ensure they have no inquiries on available properties
    if (userToDelete.role === 'tenant') {
      // Find inquiries by tenant
      const tenantInquiries = await Inquiry.find({ tenant_id: userId }).populate('property_id', 'status');
      const active = tenantInquiries.find(i => i.property_id && i.property_id.status === 'available');
      if (active) {
        return res.status(400).json({ success: false, message: 'Tenant has inquiries on available properties. Resolve or delete those inquiries first.' });
      }

      // Safe to remove tenant's inquiries
      await Inquiry.deleteMany({ tenant_id: userId });
    }

    // Finally remove user
    await User.findByIdAndDelete(userId);

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Admin: list users (no passwords)
app.get('/api/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Only admins can list users' });

    const users = await User.find({}, '-password').sort({ created_at: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================== Start Server ==================
const PORT = 5000;
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
