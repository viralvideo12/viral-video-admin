// ============================================================================
// Vial Video — Firebase Configuration
// নির্দেশনা: নিচের placeholder মানগুলোর জায়গায় আপনার নিজের Firebase Project-এর
// Web App Config বসিয়ে দিন। (Firebase Console > Project Settings > Your Apps)
// নিরাপত্তার জন্য এখানে কখনোই Admin Password বা Cloudinary API Secret রাখবেন না।
// ============================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyDA2sJLfHGgSDPud3J4G7gOV3a_dabmhHw",
  authDomain: "takarjhor-513e6.firebaseapp.com",
  databaseURL: "https://takarjhor-513e6-default-rtdb.firebaseio.com",
  projectId: "takarjhor-513e6",
  storageBucket: "takarjhor-513e6.firebasestorage.app",
  messagingSenderId: "896280156717",
  appId: "1:896280156717:web:6f05e7d3a6d0a50290b6a4",
  measurementId: "G-LZNJJC5C21"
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
