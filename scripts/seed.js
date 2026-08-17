/**
 * Seed admin, sample public users, alerts, centres, and guides.
 * Usage: npm run seed
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query, testConnection } = require('../src/config/db');

async function seed() {
  await testConnection();

  console.log('Seeding Flood Guardians...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('User@1234', 10);

  // Clear in FK-safe order (optional for re-seed)
  await query('DELETE FROM alerts');
  await query('DELETE FROM evacuation_centres');
  await query('DELETE FROM preparedness_guides');
  await query('DELETE FROM users');

  // Admin
  const adminResult = await query(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES (?, ?, ?, ?, 'admin')`,
    ['Authority Admin', 'admin@floodguardians.np', adminHash, '9800000000']
  );
  const adminId = adminResult.insertId;

  // Public users
  await query(
    `INSERT INTO users (full_name, email, password_hash, phone, role) VALUES
     (?, ?, ?, ?, 'public'),
     (?, ?, ?, ?, 'public'),
     (?, ?, ?, ?, 'public')`,
    [
      'Ram Shrestha', 'ram@example.com', userHash, '9811111111',
      'Sita Gurung', 'sita@example.com', userHash, '9822222222',
      'Bikash Thapa', 'bikash@example.com', userHash, '9833333333',
    ]
  );

  // Alerts
  await query(
    `INSERT INTO alerts (title, message, level, affected_area, status, created_by, published_at) VALUES
     (?, ?, 'Danger', ?, 'active', ?, NOW()),
     (?, ?, 'Warning', ?, 'active', ?, NOW()),
     (?, ?, 'Alert', ?, 'active', ?, NOW()),
     (?, ?, 'Warning', ?, 'draft', ?, NULL)`,
    [
      'Severe Flood Risk – Bagmati Corridor',
      'Heavy rainfall has raised Bagmati River levels above danger mark. Residents in low-lying riverside wards should move to designated evacuation centres immediately.',
      'Kathmandu, Lalitpur – riverside wards',
      adminId,

      'Rising Water Levels – Narayani Basin',
      'Water levels on the Narayani River are rising. Communities in flood-prone areas should prepare emergency kits and monitor official updates.',
      'Chitwan, Nawalparasi',
      adminId,

      'Monsoon Advisory – Eastern Terai',
      'Sustained monsoon rainfall expected over the next 48 hours. Stay alert and avoid unnecessary travel near rivers and streams.',
      'Morang, Sunsari, Jhapa',
      adminId,

      'Draft – Western Region Watch',
      'Internal draft for coordination with district offices. Not yet for public release.',
      'Banke, Bardiya',
      adminId,
    ]
  );

  // Evacuation centres
  await query(
    `INSERT INTO evacuation_centres (name, address, district, capacity, contact_number, status) VALUES
     ('Kathmandu Multipurpose Hall', 'Tinkune, Kathmandu', 'Kathmandu', 500, '01-4000001', 'active'),
     ('Bhaktapur Community Shelter', 'Suryabinayak, Bhaktapur', 'Bhaktapur', 300, '01-6610002', 'active'),
     ('Bharatpur Relief Centre', 'Narayangarh, Bharatpur', 'Chitwan', 400, '056-520001', 'active'),
     ('Nepalgunj District Shelter', 'Ward 10, Nepalgunj', 'Banke', 350, '081-520002', 'active'),
     ('Biratnagar Stadium Annex', 'Biratnagar-5', 'Morang', 450, '021-520003', 'active'),
     ('Closed Temporary Site', 'Old warehouse road', 'Lalitpur', 100, '01-5000099', 'inactive')`
  );

  // Guides
  await query(
    `INSERT INTO preparedness_guides (title, content, category, is_published) VALUES
     (?, ?, 'Before Flood', 1),
     (?, ?, 'During Flood', 1),
     (?, ?, 'After Flood', 1),
     (?, ?, 'Emergency Kit', 1)`,
    [
      'Prepare Before the Monsoon',
      `1. Know your nearest evacuation centre and safe routes.\n2. Store important documents in waterproof bags.\n3. Keep emergency contacts written down (not only on your phone).\n4. Clear drains and gutters around your home.\n5. Move valuables and chemicals to higher shelves.\n6. Follow official Flood Guardians alerts only.`,

      'Stay Safe During a Flood',
      `1. Move immediately to higher ground or your designated centre if advised.\n2. Do not walk or drive through flood water — it can be deeper and faster than it looks.\n3. Switch off electricity at the main board if safe to do so.\n4. Keep children and elderly people together and accounted for.\n5. Use only official information; avoid rumours on social media.\n6. If trapped, signal for help and wait for rescue teams.`,

      'Recover Safely After Flooding',
      `1. Return home only when authorities declare it safe.\n2. Watch for damaged roads, live wires, and contaminated water.\n3. Clean and disinfect surfaces; throw away food that contacted flood water.\n4. Document damage with photos for insurance or relief claims.\n5. Watch for snakes and insects in debris.\n6. Seek medical help for any injuries or water-borne illness symptoms.`,

      'Build a Household Emergency Kit',
      `Pack a kit for at least 72 hours:\n• Drinking water (3 litres per person per day)\n• Ready-to-eat food and baby supplies if needed\n• Torch, batteries, power bank\n• First-aid kit and essential medicines\n• Whistle, multi-tool, cash in small notes\n• Copies of citizenship/IDs and emergency phone numbers\n• Warm clothes, rain protection, and hygiene items`,
    ]
  );

  console.log('Seed complete.');
  console.log('');
  console.log('Admin login:');
  console.log('  email:    admin@floodguardians.np');
  console.log('  password: Admin@123');
  console.log('');
  console.log('Sample public user:');
  console.log('  email:    ram@example.com');
  console.log('  password: User@1234');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
