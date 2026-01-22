import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import SuperAdmin from './models/SuperAdmin.js';

// Load root .env and Server/.env if present
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'Server/.env') });

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MONGODB_URI not found in env. Set MONGODB_URI and try again.');
  process.exit(1);
}

async function migrate() {
  await mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  try {
    const admins = await SuperAdmin.find();
    if (!admins || admins.length === 0) {
      console.log('No SuperAdmin documents found.');
      return;
    }

    let updated = 0;
    for (const admin of admins) {
      const pwd = String(admin.password || '');
      // bcrypt hashes start with $2a$ or $2b$ or $2y$
      if (!pwd.startsWith('$2')) {
        if (!pwd) {
          console.warn(`Skipping SuperAdmin id=${admin._id} — empty password`);
          continue;
        }
        console.log(`Hashing password for SuperAdmin id=${admin._id} (${admin.email || admin.username})`);
        const hashed = await bcrypt.hash(pwd, 10);
        admin.password = hashed;
        await admin.save();
        updated += 1;
      } else {
        console.log(`Already hashed: SuperAdmin id=${admin._id} (${admin.email || admin.username})`);
      }
    }

    console.log(`Migration complete. Updated ${updated} SuperAdmin records.`);
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await mongoose.disconnect();
  }
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
