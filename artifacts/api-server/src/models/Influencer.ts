import mongoose, { type Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface IInfluencer extends Document {
  name: string;
  email: string;
  password: string;
  handle: string;
  tier: "Bronze" | "Silver" | "Gold";
  promoCode: string;
  commissionRate: number;
  totalSales: number;
  totalRevenue: number;
  totalClicks: number;
  isActive: boolean;
  createdAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const influencerSchema = new Schema<IInfluencer>(
  {
    name:           { type: String, required: true, trim: true },
    email:          { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:       { type: String, required: true, minlength: 6 },
    handle:         { type: String, required: true, trim: true },
    tier:           { type: String, enum: ["Bronze", "Silver", "Gold"], default: "Bronze" },
    promoCode:      { type: String, required: true, unique: true, uppercase: true, trim: true },
    commissionRate: { type: Number, default: 10 },
    totalSales:     { type: Number, default: 0 },
    totalRevenue:   { type: Number, default: 0 },
    totalClicks:    { type: Number, default: 0 },
    isActive:       { type: Boolean, default: true },
  },
  { timestamps: true },
);

influencerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

influencerSchema.methods["comparePassword"] = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

influencerSchema.set("toJSON", {
  transform(_doc, ret) {
    ret["id"] = ret["_id"];
    delete ret["_id"];
    delete ret["__v"];
    delete ret["password"];
    return ret;
  },
});

export default mongoose.model<IInfluencer>("Influencer", influencerSchema);
