const mongoose = require('mongoose');
const loanSchema = new mongoose.Schema({
 borrowerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
 accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
 amountRequested: { type: Number, required: true, min: 100 },
 interestRate: { type: Number, default: 5 },
 durationMonths: { type: Number, required: true, min: 1 },
 purpose: { type: String, required: true },
 amountRepaid: { type: Number, default: 0 },
 status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Paid'], default: 'Pending' }
}, { timestamps: true });
module.exports = mongoose.models.Loan || mongoose.model('Loan', loanSchema);