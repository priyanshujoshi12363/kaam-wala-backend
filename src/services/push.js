import { Expo } from "expo-server-sdk";

const expo = new Expo(
  process.env.EXPO_ACCESS_TOKEN ? { accessToken: process.env.EXPO_ACCESS_TOKEN } : undefined
);

export const sendPush = async (tokens, { title, body, data = {} }) => {
  try {
    const list = (Array.isArray(tokens) ? tokens : [tokens]).filter((t) =>
      Expo.isExpoPushToken(t)
    );
    if (!list.length) return;

    const messages = list.map((to) => ({
      to,
      sound: "default",
      title,
      body,
      data,
      priority: "high",
      channelId: "default",
    }));

    const chunks = expo.chunkPushNotifications(messages);
    for (const chunk of chunks) {
      try {
        await expo.sendPushNotificationsAsync(chunk);
      } catch (err) {
        console.error("push chunk error:", err.message);
      }
    }
  } catch (err) {
    console.error("sendPush error:", err.message);
  }
};

export const notify = {
  welcome: (token, name) =>
    sendPush(token, {
      title: `Welcome to Kaam Wala 👋`,
      body: `Hi ${name || "there"}, you're signed in successfully.`,
      data: { type: "login" },
    }),

  newJob: (tokens, { service, amount, orderId }) =>
    sendPush(tokens, {
      title: "New job available 🛠️",
      body: `${service} · ₹${amount}. Tap to view and accept.`,
      data: { type: "new_job", orderId },
    }),

  jobAccepted: (token, { workerName, orderId }) =>
    sendPush(token, {
      title: "Your service is accepted ✅",
      body: `${workerName} has accepted your request and is on the way.`,
      data: { type: "job_accepted", orderId },
    }),

  jobStatus: (token, { status, orderId }) =>
    sendPush(token, {
      title: status === "arrived" ? "Your partner has arrived 📍" : "Partner is on the way 🛵",
      body: status === "arrived" ? "They're at your location." : "Your partner is heading to you.",
      data: { type: "job_status", status, orderId },
    }),

  jobCompleted: (token, { orderId, amount }) =>
    sendPush(token, {
      title: "Service completed 🎉",
      body: `Please pay ₹${amount} by scanning the QR shown by your partner.`,
      data: { type: "job_completed", orderId },
    }),

  paymentReceivedWorker: (token, { amount, orderId }) =>
    sendPush(token, {
      title: "Payment received 💰",
      body: `₹${amount} has been collected for your completed job.`,
      data: { type: "payment", orderId },
    }),

  paymentReceivedCustomer: (token, { amount, orderId }) =>
    sendPush(token, {
      title: "Payment successful ✅",
      body: `Your payment of ₹${amount} was received. Thank you!`,
      data: { type: "payment", orderId },
    }),
};
