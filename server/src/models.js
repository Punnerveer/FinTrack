import mongoose from "mongoose";

const base = { userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true } };

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, unique: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  currency: { type: String, default: "INR" },
  locale: { type: String, default: "en-IN" },
  timezone: { type: String, default: "Asia/Kolkata" },
  hasFinancialRecords: { type: Boolean, default: false },
  dismissedInsights: [{ type: String }]
}, { timestamps: true });

const CategorySchema = new mongoose.Schema({
  ...base,
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ["income", "expense"], required: true },
  color: { type: String, default: "#536A68" },
  icon: { type: String, default: "circle" },
  sortOrder: { type: Number, default: 0 },
  archived: { type: Boolean, default: false }
}, { timestamps: true });
CategorySchema.index({ userId: 1, type: 1, name: 1 });

const TransactionSchema = new mongoose.Schema({
  ...base,
  type: { type: String, enum: ["income", "expense"], required: true },
  amountMinor: { type: Number, required: true, min: 1 },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  date: { type: String, required: true },
  description: { type: String, required: true, trim: true },
  paymentMethod: { type: String, default: "Cash" },
  notes: { type: String, default: "" },
  tags: [{ type: String }],
  importFingerprint: { type: String, default: undefined, unique: true, sparse: true }
}, { timestamps: true });
TransactionSchema.index({ userId: 1, date: -1 });

const BudgetSchema = new mongoose.Schema({
  ...base,
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  monthKey: { type: String, required: true },
  amountMinor: { type: Number, required: true, min: 1 },
  alertThreshold: { type: Number, min: 50, max: 100, default: 80 }
}, { timestamps: true });
BudgetSchema.index({ userId: 1, monthKey: 1, categoryId: 1 }, { unique: true });

const ContributionSchema = new mongoose.Schema({
  amountMinor: { type: Number, required: true, min: 1 },
  date: { type: String, required: true },
  note: { type: String, default: "" }
}, { _id: true });

const GoalSchema = new mongoose.Schema({
  ...base,
  name: { type: String, required: true, trim: true },
  targetMinor: { type: Number, required: true, min: 1 },
  targetDate: { type: String, default: null },
  color: { type: String, default: "#2F7658" },
  archived: { type: Boolean, default: false },
  contributions: [ContributionSchema]
}, { timestamps: true });

const RecurringSchema = new mongoose.Schema({
  ...base,
  type: { type: String, enum: ["income", "expense"], required: true },
  amountMinor: { type: Number, required: true, min: 1 },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  description: { type: String, required: true },
  paymentMethod: { type: String, default: "Auto debit" },
  frequency: { type: String, enum: ["weekly", "monthly", "yearly"], required: true },
  startDate: { type: String, required: true },
  nextRunDate: { type: String, required: true },
  endDate: { type: String, default: null },
  active: { type: Boolean, default: true },
  source: { type: String, enum: ["user", "inferred"], default: "user" }
}, { timestamps: true });

export const User = mongoose.model("User", UserSchema);
export const Category = mongoose.model("Category", CategorySchema);
export const Transaction = mongoose.model("Transaction", TransactionSchema);
export const Budget = mongoose.model("Budget", BudgetSchema);
export const Goal = mongoose.model("Goal", GoalSchema);
export const Recurring = mongoose.model("Recurring", RecurringSchema);
