const mongoose = require('mongoose');
const transactionSchema = new mongoose.Schema({
 referenceId: { type: String, required: true, unique: true },
 accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
 type: { type: String, enum: ['Deposit', 'Withdrawal', 'Transfer'], required: true },
 amount: { type: Number, required: true, min: 1 },
 balanceAfter: { type: Number, required: true },
 description: { type: String, default: '' },
 processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
module.exports = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);