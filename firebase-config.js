// ============================================================================
// Vial Video — Firebase Configuration
// নির্দেশনা: নিচের placeholder মানগুলোর জায়গায় আপনার নিজের Firebase Project-এর
// Web App Config বসিয়ে দিন। (Firebase Console > Project Settings > Your Apps)
// নিরাপত্তার জন্য এখানে কখনোই Admin Password বা Cloudinary API Secret রাখবেন না।
// ============================================================================

export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};

// Firebase কনফিগার করা হয়েছে কি না তা যাচাই করার হেল্পার
export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes("YOUR_FIREBASE_API_KEY") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.includes("YOUR_PROJECT_ID")
  );
}
