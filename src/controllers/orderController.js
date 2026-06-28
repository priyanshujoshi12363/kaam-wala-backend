import Order from "../models/Order.js";
import Service from "../models/Service.js";
import Worker from "../models/Worker.js";
import User from "../models/User.js";
import { asyncHandler } from "../middleware/error.js";
import { generateOtp } from "../utils/otp.js";
import { notify } from "../services/push.js";
import { createUpiQr, isRazorpayConfigured } from "../config/razorpay.js";

export const createOrder = asyncHandler(async (req, res) => {
  const { serviceId, durationHours, address, notes, paymentMode } = req.body;

  if (!serviceId || !durationHours || !address?.line || !address?.location?.coordinates) {
    return res.status(400).json({
      message: "serviceId, durationHours and a full address (line + location.coordinates) are required",
    });
  }

  const service = await Service.findById(serviceId);
  if (!service || !service.isActive) {
    return res.status(404).json({ message: "Service not available" });
  }

  const amount = Math.round(service.pricePerHour * Number(durationHours));

  const order = await Order.create({
    customer: req.user._id,
    service: service._id,
    category: service.category,
    durationHours: Number(durationHours),
    pricePerHour: service.pricePerHour,
    amount,
    address,
    notes,
    paymentMode: paymentMode || "online",
    status: "pending",
  });

  const matchingWorkers = await Worker.find({
    categories: service.category,
    isAvailable: true,
    expoPushToken: { $ne: null },
  }).select("expoPushToken");
  if (matchingWorkers.length) {
    notify.newJob(
      matchingWorkers.map((w) => w.expoPushToken),
      { service: service.name, amount, orderId: order._id }
    );
  }

  res.status(201).json({ message: "Order placed", order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id })
    .populate("service", "name image")
    .populate("worker", "name phone profilePhoto rating currentLocation")
    .sort({ createdAt: -1 });
  res.json({ count: orders.length, orders });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("service", "name image category")
    .populate("worker", "name phone profilePhoto rating currentLocation")
    .populate("customer", "name phone");
  if (!order) return res.status(404).json({ message: "Order not found" });

  const isOwner = req.user && order.customer._id.equals(req.user._id);
  const isAssigned = req.worker && order.worker && order.worker._id.equals(req.worker._id);
  if (!isOwner && !isAssigned) {
    return res.status(403).json({ message: "Not your order" });
  }
  res.json({ order });
});

export const getCompletionOtp = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select("+completionOtp customer status");
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!order.customer.equals(req.user._id)) {
    return res.status(403).json({ message: "Not your order" });
  }
  if (!["accepted", "on_the_way", "arrived"].includes(order.status)) {
    return res.status(400).json({ message: "OTP is available only after a worker accepts" });
  }
  res.json({ otp: order.completionOtp });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!order.customer.equals(req.user._id)) {
    return res.status(403).json({ message: "Not your order" });
  }
  if (["completed", "cancelled"].includes(order.status)) {
    return res.status(400).json({ message: `Cannot cancel a ${order.status} order` });
  }
  order.status = "cancelled";
  order.cancelledAt = new Date();
  order.cancelReason = req.body.reason || "Cancelled by customer";
  await order.save();
  res.json({ message: "Order cancelled", order });
});

export const getAvailableJobs = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    status: "pending",
    worker: null,
    category: { $in: req.worker.categories },
  })
    .populate("service", "name image")
    .populate("customer", "name")
    .sort({ createdAt: -1 });
  res.json({ count: orders.length, orders });
});

export const getWorkerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ worker: req.worker._id })
    .populate("service", "name image")
    .populate("customer", "name phone")
    .sort({ createdAt: -1 });
  res.json({ count: orders.length, orders });
});

export const acceptOrder = asyncHandler(async (req, res) => {

  const otp = generateOtp(4);
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: "pending", worker: null },
    {
      worker: req.worker._id,
      status: "accepted",
      acceptedAt: new Date(),
      completionOtp: otp,
    },
    { new: true }
  )
    .populate("service", "name image")
    .populate("customer", "name phone");

  if (!order) {
    return res.status(409).json({ message: "Job already taken or no longer available" });
  }

  const customer = await User.findById(order.customer).select("expoPushToken");
  if (customer?.expoPushToken) {
    notify.jobAccepted(customer.expoPushToken, {
      workerName: req.worker.name,
      orderId: order._id,
    });
  }

  res.json({
    message: "Job accepted. Head to the customer; ask for the OTP on completion.",
    order,
  });
});

export const updateJobStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["on_the_way", "arrived"].includes(status)) {
    return res.status(400).json({ message: "status must be on_the_way or arrived" });
  }
  const order = await Order.findOne({ _id: req.params.id, worker: req.worker._id });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!["accepted", "on_the_way", "arrived"].includes(order.status)) {
    return res.status(400).json({ message: `Cannot update a ${order.status} order` });
  }
  order.status = status;
  await order.save();

  const customer = await User.findById(order.customer).select("expoPushToken");
  if (customer?.expoPushToken) {
    notify.jobStatus(customer.expoPushToken, { status, orderId: order._id });
  }

  res.json({ message: "Status updated", order });
});

export const completeOrder = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  if (!otp) return res.status(400).json({ message: "otp is required" });

  const order = await Order.findOne({ _id: req.params.id, worker: req.worker._id }).select(
    "+completionOtp"
  );
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status === "completed") {
    return res.status(400).json({ message: "Order already completed" });
  }
  if (String(order.completionOtp) !== String(otp)) {
    return res.status(400).json({ message: "Incorrect OTP" });
  }

  order.status = "completed";
  order.completedAt = new Date();
  order.completionOtp = undefined;

  await Worker.findByIdAndUpdate(req.worker._id, { $inc: { totalJobs: 1 } });

  const customer = await User.findById(order.customer).select("expoPushToken");

  if (isRazorpayConfigured()) {

    try {
      const qr = await createUpiQr({
        amount: order.amount,
        orderId: order._id,
        customerName: customer?.name,
      });
      order.payment = { ...order.payment, qrCodeId: qr.id, qrImageUrl: qr.imageUrl };
      order.paymentStatus = "pending";
      await order.save();

      if (customer?.expoPushToken) {
        notify.jobCompleted(customer.expoPushToken, { orderId: order._id, amount: order.amount });
      }

      return res.json({
        message: "OTP verified. Show this QR to the customer to collect payment.",
        order,
        qrImageUrl: qr.imageUrl,
        amount: order.amount,
        awaitingPayment: true,
      });
    } catch (err) {
      console.error("QR creation failed:", err.message);

    }
  }

  order.paymentStatus = "paid";
  order.payment = { ...order.payment, paidAmount: order.amount, paidAt: new Date() };
  await order.save();
  await Worker.findByIdAndUpdate(req.worker._id, { $inc: { totalEarnings: order.amount } });

  if (customer?.expoPushToken) {
    notify.jobCompleted(customer.expoPushToken, { orderId: order._id, amount: order.amount });
  }

  res.json({ message: "Job completed and payment settled", order, awaitingPayment: false });
});
