import Razorpay from "razorpay";

let razorpay = null;

export const getRazorpay = () => {
  if (razorpay) return razorpay;
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env."
    );
  }
  razorpay = new Razorpay({ key_id, key_secret });
  return razorpay;
};

export const isRazorpayConfigured = () =>
  !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const createUpiQr = async ({ amount, orderId, customerName }) => {
  const rzp = getRazorpay();
  const qr = await rzp.qrCode.create({
    type: "upi_qr",
    name: "Kaam Wala Service",
    usage: "single_use",
    fixed_amount: true,
    payment_amount: Math.round(amount * 100),
    description: `Payment for order ${orderId}`,
    notes: { orderId: String(orderId), customer: customerName || "" },

    close_by: Math.floor(Date.now() / 1000) + 30 * 60,
  });
  return { id: qr.id, imageUrl: qr.image_url };
};
