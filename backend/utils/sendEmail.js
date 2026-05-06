import nodemailer from "nodemailer";

/**
 * Creates and returns a Nodemailer transporter using Gmail SMTP.
 * Configured via environment variables.
 */
function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST ?? "smtp.gmail.com",
    port:   Number(process.env.EMAIL_PORT ?? 587),
    secure: false, // TLS via STARTTLS on port 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password — NOT your Gmail login password
    },
  });
}

/**
 * sendEmail({ to, subject, html, text? })
 * Generic email sender. All specific email types call this.
 */
export async function sendEmail({ to, subject, html, text }) {
  const from = process.env.EMAIL_FROM ?? `"Prince Rainwear" <${process.env.EMAIL_USER}>`;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("Email credentials not configured — skipping email to:", to);
    return null;
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({ from, to, subject, html, text });
  console.log("Email sent:", info.messageId, "→", to);
  return info;
}

// ---------------------------------------------------------------------------
// Order Confirmation Email
// ---------------------------------------------------------------------------
/**
 * sendOrderConfirmationEmail(order, customerEmail)
 * Sends a styled HTML confirmation email after an order is placed.
 */
export async function sendOrderConfirmationEmail(order, customerEmail) {
  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;">
          ${item.name}${item.size ? ` <span style="color:#888;font-size:13px;">(${item.size})</span>` : ""}
        </td>
        <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:center;">${item.quantity}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">₹${(item.unitPrice * item.quantity).toLocaleString("en-IN")}</td>
      </tr>`,
    )
    .join("");

  const discountRow =
    order.discountAmount > 0
      ? `<tr>
           <td colspan="2" style="padding:6px 12px;color:#16a34a;">Promo Discount</td>
           <td style="padding:6px 12px;text-align:right;color:#16a34a;">−₹${order.discountAmount.toLocaleString("en-IN")}</td>
         </tr>`
      : "";

  const shippingRow =
    order.shippingCharge > 0
      ? `<tr>
           <td colspan="2" style="padding:6px 12px;">Shipping</td>
           <td style="padding:6px 12px;text-align:right;">₹${order.shippingCharge.toLocaleString("en-IN")}</td>
         </tr>`
      : `<tr>
           <td colspan="2" style="padding:6px 12px;color:#16a34a;">Shipping</td>
           <td style="padding:6px 12px;text-align:right;color:#16a34a;">FREE</td>
         </tr>`;

  const addr = order.shippingAddress;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:Arial,sans-serif;color:#1f2937;">

  <div style="max-width:580px;margin:32px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

    <!-- Header -->
    <div style="background:#1e3a5f;padding:28px 32px;text-align:center;">
      <h1 style="margin:0;color:#fff;font-size:22px;letter-spacing:1px;">PRINCE RAINWEAR</h1>
      <p style="margin:6px 0 0;color:#94a3b8;font-size:13px;">Stay dry, stay stylish</p>
    </div>

    <!-- Body -->
    <div style="padding:32px;">
      <h2 style="margin:0 0 4px;font-size:20px;color:#1e3a5f;">Order Confirmed! 🎉</h2>
      <p style="margin:0 0 24px;color:#6b7280;">
        Thank you for your order. We'll notify you once it ships.
      </p>

      <!-- Order Meta -->
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;background:#f8fafc;border-radius:6px;padding:16px;">
        <tr>
          <td style="color:#6b7280;font-size:13px;">Order ID</td>
          <td style="text-align:right;font-weight:700;color:#1e3a5f;">${order.orderId}</td>
        </tr>
        <tr>
          <td style="color:#6b7280;font-size:13px;padding-top:8px;">Payment</td>
          <td style="text-align:right;padding-top:8px;text-transform:uppercase;font-size:13px;">
            ${order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay · Paid"}
          </td>
        </tr>
        <tr>
          <td style="color:#6b7280;font-size:13px;padding-top:8px;">Date</td>
          <td style="text-align:right;padding-top:8px;font-size:13px;">
            ${new Date(order.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"long", year:"numeric" })}
          </td>
        </tr>
      </table>

      <!-- Items Table -->
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:10px 12px;text-align:left;font-size:13px;color:#374151;">Item</th>
            <th style="padding:10px 12px;text-align:center;font-size:13px;color:#374151;">Qty</th>
            <th style="padding:10px 12px;text-align:right;font-size:13px;color:#374151;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <!-- Totals -->
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        ${discountRow}
        ${shippingRow}
        <tr style="background:#1e3a5f;">
          <td colspan="2" style="padding:10px 12px;color:#fff;font-weight:700;">Total</td>
          <td style="padding:10px 12px;text-align:right;color:#fff;font-weight:700;">
            ₹${order.totalAmount.toLocaleString("en-IN")}
          </td>
        </tr>
      </table>

      <!-- Shipping Address -->
      <div style="background:#f8fafc;border-radius:6px;padding:16px;margin-bottom:24px;">
        <p style="margin:0 0 8px;font-weight:700;color:#1e3a5f;font-size:14px;">Shipping To</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">
          ${addr.fullName}<br>
          ${addr.addressLine1}${addr.addressLine2 ? ", " + addr.addressLine2 : ""}<br>
          ${addr.city}, ${addr.state} − ${addr.pincode}<br>
          📞 ${addr.phone}
        </p>
      </div>

      <p style="color:#6b7280;font-size:13px;text-align:center;">
        Questions? Reply to this email or WhatsApp us.<br>
        We usually respond within a few hours.
      </p>
    </div>

    <!-- Footer -->
    <div style="background:#f1f5f9;padding:16px 32px;text-align:center;border-top:1px solid #e5e7eb;">
      <p style="margin:0;font-size:12px;color:#9ca3af;">
        © ${new Date().getFullYear()} Prince Rainwear · Made with ☔ in India
      </p>
    </div>

  </div>
</body>
</html>`;

  return sendEmail({
    to:      customerEmail,
    subject: `Order Confirmed — ${order.orderId} | Prince Rainwear`,
    html,
    text: `Your order ${order.orderId} has been confirmed. Total: ₹${order.totalAmount.toLocaleString("en-IN")}. Payment: ${order.paymentMethod.toUpperCase()}. Thank you for shopping with Prince Rainwear!`,
  });
}
