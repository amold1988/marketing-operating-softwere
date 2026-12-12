
require('dotenv').config({
  path: require('path').join(__dirname, '../../.env'),
});

const dns = require('node:dns');

// Set DNS before MongoDB connection
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const { connectDB } = require('../config/database');
const User = require('../models/User');

async function createAdmin() {
  try {
    const name = process.env.CREATE_ADMIN_NAME;
    const email = process.env.CREATE_ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.CREATE_ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error('Admin details missing in backend/.env');
    }

    if (password.length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    console.log('Connecting to MongoDB Atlas...');

    await connectDB();

    console.log('MongoDB Atlas connected successfully.');

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log(`User already exists: ${email}`);
      console.log('No changes made.');
      return;
    }

    const admin = new User({
      name,
      email,
      password,
      role: 'super_admin',
      department: 'Administration',
      isActive: true,
      twoFAEnabled: false,
    });

    await admin.save();

    console.log('====================================');
    console.log('MOS SUPER ADMIN CREATED SUCCESSFULLY');
    console.log('Name:', admin.name);
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
    console.log('====================================');

  } catch (error) {
    console.error('Admin creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

createAdmin();