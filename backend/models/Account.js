const mongoose = require('mongoose');
const accountSchema = new mongoose.Schema({
 accountNumber: { type: String, required: true, unique: true },
 userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
 accountType: { type: String, enum: ['Savings', 'Current'], default: 'Savings' },
 balance: { type: Number, required: true, default: 0, min: 0 },
 status: { type: String, enum: ['Active', 'Frozen'], default: 'Active' }
}, { timestamps: true });
module.exports = mongoose.models.Account || mongoose.model('Account', accountSchema);