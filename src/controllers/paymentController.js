import crypto from "crypto";
import Order from "../models/Order.js";
import Worker from "../models/Worker.js";
import { asyncHandler } from "../middleware/error.js";
import { notify } from "../services/push.js";

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers["x-razorpay-signature"];
  const raw = req.body;

  if (secret) {
    const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
    if (expected !== signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }
  }

  const payload = JSON.parse(raw.toString("utf8"));
  const event = payload.event;

  if (event === "qr_code.credited" || event === "payment.captured") {
    const paymentEntity = payload.payload?.payment?.entity;
    const qrEntity = payload.payload?.qr_code?.entity;

    const qrCodeId = qrEntity?.id;
    const orderId = qrEntity?.notes?.orderId || paymentEntity?.notes?.orderId;
    const paidAmount = paymentEntity ? paymentEntity.amount / 100 : undefined;

    const order = await Order.findOne(
      qrCodeId ? { "payment.qrCodeId": qrCodeId } : { _id: orderId }
    ).populate("worker", "expoPushToken").populate("customer", "expoPushToken");

    if (order && order.paymentStatus !== "paid") {
      order.paymentStatus = "paid";
      order.payment = {
        ...order.payment,
        paymentId: paymentEntity?.id,
        paidAmount: paidAmount ?? order.amount,
        paidAt: new Date(),
      };
      await order.save();

      if (order.worker) {
        await Worker.findByIdAndUpdate(order.worker._id, {
          $inc: { totalEarnings: order.amount },
        });
        if (order.worker.expoPushToken) {
          notify.paymentReceivedWorker(order.worker.expoPushToken, {
            amount: order.amount,
            orderId: order._id,
          });
        }
      }
      if (order.customer?.expoPushToken) {
        notify.paymentReceivedCustomer(order.customer.expoPushToken, {
          amount: order.amount,
          orderId: order._id,
        });
      }
    }
  }

  res.json({ received: true });
});

export const getPaymentStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).select(
    "paymentStatus payment amount customer worker"
  );
  if (!order) return res.status(404).json({ message: "Order not found" });

  const isOwner = req.user && order.customer.equals(req.user._id);
  const isWorker = req.worker && order.worker && order.worker.equals(req.worker._id);
  if (!isOwner && !isWorker) return res.status(403).json({ message: "Not your order" });

  res.json({
    paymentStatus: order.paymentStatus,
    qrImageUrl: order.payment?.qrImageUrl || null,
    amount: order.amount,
  });
});
