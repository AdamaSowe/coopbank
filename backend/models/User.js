const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
 fullName: { type: String, required: true, trim: true },
 email: { type: String, required: true, unique: true, lowercase: true },
 password: { type: String, required: true },
 phone: { type: String, required: true },
 nationalId: { type: String, required: true },
 role: { type: String, enum: ['customer', 'teller', 'admin'], default: 'customer' }
}, { timestamps: true });
module.exports = mongoose.models.User || mongoose.model('User', userSchema);