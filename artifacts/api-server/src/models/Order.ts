import mongoose, { type Document, Schema } from "mongoose";

export interface IOrderItem {
  productId: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
}

export interface IShippingAddress {
  name?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  addressLine1?: string;
  addressLine2?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export type PaymentMethod = "razorpay" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface IOrder extends Document {
  orderId: string;
  userId?: mongoose.Types.ObjectId;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  subtotal: number;
  shippingCharge: number;
  discountAmount?: number;
  total: number;
  promoCode?: string;
  affiliateCode?: string;
  notes?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    size: { type: String },
    color: { type: String },
  },
  { _id: false },
);

const shippingAddressSchema = new Schema<IShippingAddress>(
  {
    name:         { type: String },
    fullName:     { type: String },
    phone:        { type: String },
    address:      { type: String },
    addressLine1: { type: String },
    addressLine2: { type: String },
    line1:        { type: String },
    line2:        { type: String },
    city:         { type: String },
    state:        { type: String },
    pincode:      { type: String },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder>(
  {
    orderId:        { type: String, unique: true },
    userId:         { type: Schema.Types.ObjectId, ref: "User" },
    customerName:   { type: String },
    customerEmail:  { type: String },
    customerPhone:  { type: String },
    items:          [orderItemSchema],
    shippingAddress: { type: shippingAddressSchema },
    paymentMethod:  { type: String, enum: ["razorpay", "cod"], required: true },
    paymentStatus:  { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
    orderStatus: {
      type: String,
      enum: ["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
    subtotal:       { type: Number, required: true },
    shippingCharge: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    total:          { type: Number, required: true },
    promoCode:      { type: String },
    affiliateCode:  { type: String },
    notes:          { type: String },
    razorpayOrderId:  { type: String },
    razorpayPaymentId: { type: String },
  },
  { timestamps: true },
);

orderSchema.pre("save", function (next) {
  if (!this.orderId) {
    const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.orderId = `PRW${suffix}`;
  }
  next();
});

orderSchema.index({ userId: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ createdAt: -1 });

orderSchema.set("toJSON", {
  transform(_doc, ret) {
    ret["_id"]         = ret["_id"];
    ret["id"]          = ret["_id"];
    ret["status"]      = ret["orderStatus"];
    ret["totalAmount"] = ret["total"];
    const addr = ret["shippingAddress"];
    if (addr) {
      ret["shippingAddress"] = {
        name:    addr.name    || addr.fullName,
        phone:   addr.phone,
        line1:   addr.line1   || addr.address || addr.addressLine1,
        line2:   addr.line2   || addr.addressLine2,
        city:    addr.city,
        state:   addr.state,
        pincode: addr.pincode,
      };
    }
    delete ret["__v"];
    return ret;
  },
});

export default mongoose.model<IOrder>("Order", orderSchema);
