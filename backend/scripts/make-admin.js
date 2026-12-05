require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/modules/auth/models/User');

async function main() {
  const email = (process.argv[2] || '').toLowerCase().trim();
  if (!email) {
    console.error('Usage: npm run make-admin -- user@example.com');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  if (!user) throw new Error('User not found. Register and verify this account first.');
  if (!user.isEmailVerified) throw new Error('Verify the account email before promoting it.');
  user.role = 'admin';
  await user.save();
  console.log(`${email} is now an admin.`);
  await mongoose.disconnect();
}
main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
