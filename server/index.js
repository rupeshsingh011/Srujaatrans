const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const mongoose = require('mongoose');
const Contact = require('./models/Contact');

const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const documentsRoutes = require('./routes/documents');
const siteContentRoutes = require('./routes/siteContent');
const makeListRouter = require('./routes/makeListRouter');
const Review = require('./models/Review');
const WorkItem = require('./models/WorkItem');
const Certification = require('./models/Certification');
const Skill = require('./models/Skill');

const app = express();
const PORT = process.env.PORT || 5000;

// UPLOAD_DIR should point at Render's mounted persistent disk in production
// (e.g. /var/data/uploads) so admin-uploaded images survive restarts and
// redeploys. The repo's server/uploads/ folder is the source of truth for
// the seed images that ship with the code; on first boot with a fresh
// (empty) persistent disk we copy those seeds over so nothing appears
// missing before an admin re-uploads anything.
const REPO_UPLOADS_DIR = path.join(__dirname, 'uploads');
const UPLOAD_DIR = process.env.UPLOAD_DIR || REPO_UPLOADS_DIR;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (path.resolve(UPLOAD_DIR) !== path.resolve(REPO_UPLOADS_DIR)) {
  try {
    const existing = fs.readdirSync(UPLOAD_DIR).filter((f) => f !== '.gitkeep');
    if (existing.length === 0) {
      const seeds = fs.readdirSync(REPO_UPLOADS_DIR).filter((f) => f !== '.gitkeep');
      for (const file of seeds) {
        fs.copyFileSync(path.join(REPO_UPLOADS_DIR, file), path.join(UPLOAD_DIR, file));
      }
      if (seeds.length > 0) {
        console.log(`Seeded ${seeds.length} file(s) into empty UPLOAD_DIR (${UPLOAD_DIR}).`);
      }
    }
  } catch (err) {
    console.error('Failed to seed UPLOAD_DIR from repo uploads/:', err.message);
  }
}

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

const sendHealth = (req, res) => {
  res.json({ status: 'ok', message: 'Srujaatrans API is running' });
};
app.get('/api/health', sendHealth);

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;
if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(() => console.log('Connected to MongoDB Cloud'))
    .catch((err) => console.error('MongoDB connection error:', err));
} else {
  console.warn('MONGODB_URI is not defined in .env file. Skipping database connection.');
}

// Nodemailer transporter setup
const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email provider
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

app.post('/api/contact', async (req, res) => {
  const fullName = req.body['Full Name'];
  const email = req.body['Email'];
  const phone = req.body['Phone'];
  const sendMessage = req.body['Send Message'];

  if (!fullName || !email || !sendMessage) {
    return res.status(400).json({ error: 'Full Name, email, and message are required.' });
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.EMAIL_USER, // Sending it to yourself
    subject: `New Contact Form Submission from ${fullName}`,
    html: `
      <h3>New Contact Details:</h3>
      <ul>
        <li><strong>Full Name:</strong> ${fullName}</li>
        <li><strong>Email:</strong> ${email}</li>
        <li><strong>Phone:</strong> ${phone || 'Not provided'}</li>
      </ul>
      <h3>Message:</h3>
      <p>${sendMessage}</p>
    `,
  };

  try {
    // Save to MongoDB
    if (mongoose.connection.readyState === 1) {
      const newContact = new Contact({
        "Full Name": fullName,
        "Email": email,
        "Phone": phone,
        "Send Message": sendMessage
      });
      await newContact.save();
    }

    // Send email
    await transporter.sendMail(mailOptions);
    res.status(200).json({ success: true, message: 'Email sent and saved successfully!' });
  } catch (error) {
    console.error('Error processing contact form:', error);
    res.status(500).json({ success: false, error: 'Failed to process request. Please try again later.' });
  }
});

app.use('/api/admin', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/site-content', siteContentRoutes);
app.use('/api/reviews', makeListRouter(Review));
app.use('/api/work-items', makeListRouter(WorkItem));
app.use('/api/certifications', makeListRouter(Certification));
app.use('/api/skills', makeListRouter(Skill));

// Unknown API/upload paths must 404 rather than fall through to the frontend.
app.use(['/api', '/uploads'], (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// On AWS this server also serves the built frontend (`npm run build` in the
// repo root creates dist/). On Render only server/ is deployed and Vercel hosts
// the frontend, so without a build "/" stays a plain health check.
const FRONTEND_DIR = path.resolve(process.env.FRONTEND_DIR || path.join(__dirname, '..', 'dist'));
if (fs.existsSync(path.join(FRONTEND_DIR, 'index.html'))) {
  app.use(express.static(FRONTEND_DIR));
  app.use('/assets', (req, res) => res.status(404).end());
  // React Router paths such as /admin
  app.get('/{*path}', (req, res) => {
    res.sendFile('index.html', { root: FRONTEND_DIR });
  });
} else {
  console.warn(`No frontend build found in ${FRONTEND_DIR}. Serving the API only.`);
  app.get('/', sendHealth);
}

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
