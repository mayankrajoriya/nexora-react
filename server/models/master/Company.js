import mongoose from 'mongoose'

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    dbName: { type: String, required: true, unique: true },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    gstNumber: { type: String, default: '' },
    logo: { type: String, default: '' },
    signature: { type: String, default: '' },
    currency: { type: String, default: 'INR' },
    lowStockThreshold: { type: Number, default: 10 },
    isActive: { type: Boolean, default: true },
    smtpHost: String,
    smtpPort: Number,
    smtpUser: String,
    smtpPass: String,
    smtpFrom: String,
    smtpFromName: String,
    // Empty array = plan default pages. Non-empty = super_admin customised subset of plan pages.
    allowedPages: { type: [String], default: [] },
    subscription: {
      plan: { type: String, enum: ['free', 'starter', 'pro', 'max'], default: 'free' },
      status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
      startDate: { type: Date },
      endDate: { type: Date },
      transactionId: { type: String },
    },
  },
  { timestamps: true }
)

export default mongoose.models.Company || mongoose.model('Company', companySchema)
