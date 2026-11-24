import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Contact from '../models/Contact.js';
import { connectDB } from './db.js';

dotenv.config();

const sampleContacts = [
  {
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav.sharma@techcorp.com',
    phone: '+91 98765 43210',
    company: 'TechCorp Solutions',
    jobTitle: 'Senior Software Engineer',
    category: 'Work',
    isFavorite: true,
    notes: 'Primary point of contact for the web integration module.',
  },
  {
    firstName: 'Priya',
    lastName: 'Patel',
    email: 'priya.patel@designhub.io',
    phone: '+91 98234 56789',
    company: 'DesignHub Creative',
    jobTitle: 'Product Designer',
    category: 'Client',
    isFavorite: true,
    notes: 'Reviewed mobile UI mockups on Monday.',
  },
  {
    firstName: 'Rohan',
    lastName: 'Verma',
    email: 'rohan.v@gmail.com',
    phone: '+91 91234 56780',
    company: 'Freelance',
    jobTitle: 'Full-Stack Developer',
    category: 'Personal',
    isFavorite: false,
    notes: 'College study group teammate.',
  },
  {
    firstName: 'Ananya',
    lastName: 'Iyer',
    email: 'ananya.iyer@fintechgroup.org',
    phone: '+91 94567 12345',
    company: 'FinTech Innovations',
    jobTitle: 'Business Analyst',
    category: 'Work',
    isFavorite: false,
    notes: 'Discussed project scope and sprint timeline.',
  },
  {
    firstName: 'Vikram',
    lastName: 'Singh',
    email: 'vikram.singh@apexconsulting.com',
    phone: '+91 97890 23456',
    company: 'Apex Consulting',
    jobTitle: 'Technical Project Manager',
    category: 'Client',
    isFavorite: true,
    notes: 'Scheduled for quarterly review next month.',
  },
  {
    firstName: 'Neha',
    lastName: 'Gupta',
    email: 'neha.gupta@cloudscale.net',
    phone: '+91 93456 78901',
    company: 'CloudScale Systems',
    jobTitle: 'DevOps Engineer',
    category: 'Other',
    isFavorite: false,
    notes: 'Assisting with CI/CD deployment pipeline.',
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('[Seed] Clearing existing contacts...');
    await Contact.deleteMany();

    console.log('[Seed] Inserting sample contacts...');
    const inserted = await Contact.insertMany(sampleContacts);
    console.log(`[Seed] Successfully inserted ${inserted.length} sample contacts!`);

    await mongoose.connection.close();
    console.log('[Seed] Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error(`[Seed Error] Failed to seed database: ${error.message}`);
    process.exit(1);
  }
};

seedDatabase();
