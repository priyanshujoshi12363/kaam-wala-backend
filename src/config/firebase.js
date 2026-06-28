import admin from "firebase-admin";

let initialized = false;

export const initFirebase = () => {
  if (initialized || admin.apps.length) {
    initialized = true;
    return;
  }

  try {
    let credential;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      credential = admin.credential.cert(parsed);
    } else if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      credential = admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,

        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      });
    } else {
      console.warn(
        "⚠️  Firebase Admin not configured. Phone-token verification will fail. " +
          "Fill the FIREBASE_* values in .env."
      );
      return;
    }

    admin.initializeApp({ credential });
    initialized = true;
    console.log("✅ Firebase Admin initialised");
  } catch (err) {
    console.error("❌ Firebase Admin init error:", err.message);
  }
};

export const verifyFirebaseToken = async (idToken) => {
  if (!admin.apps.length) {
    throw new Error("Firebase Admin is not configured on the server");
  }
  return admin.auth().verifyIdToken(idToken);
};

export default admin;
