import { initializeApp } from 'firebase/app'
import { getAnalytics } from 'firebase/analytics'
import { getMessaging, getToken, onMessage } from 'firebase/messaging'

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyC8Bc9FZcBX52bEhXyNSh_wKmYVNddEZXs",
  authDomain: "quickbites-a3a31.firebaseapp.com",
  projectId: "quickbites-a3a31",
  storageBucket: "quickbites-a3a31.firebasestorage.app",
  messagingSenderId: "310752300559",
  appId: "1:310752300559:web:1be0d915a43e59da05dd7a",
  measurementId: "G-9V0MPBQR0H"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Analytics (only in browser environment)
let analytics = null
if (typeof window !== 'undefined') {
  try {
    analytics = getAnalytics(app)
  } catch (e) {
    console.warn('Firebase Analytics not available:', e)
  }
}

// Initialize Firebase Cloud Messaging safely
let messaging = null
try {
  messaging = getMessaging(app)
} catch (e) {
  console.warn('Firebase Messaging not available:', e)
}

// Request FCM permission and get token
export const requestForToken = async (userId = null) => {
  try {
    // Request notification permission
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      console.warn('Notification permission denied')
      return null
    }

    // Get FCM token (add your VAPID key from Firebase Console)
    const currentToken = await getToken(messaging, {
      vapidKey: 'YOUR_PUBLIC_VAPID_KEY_HERE' // Replace with your actual VAPID key
    })

    if (currentToken) {
      console.log('FCM Registration Token:', currentToken)

      // Send token to your backend to associate with user
      if (userId) {
        try {
          // Uncomment and modify this when your backend is ready
          // await axiosInstance.post('/notifications/register-token', {
          //   token: currentToken,
          //   userId: userId
          // })
        } catch (error) {
          console.error('Failed to register FCM token with backend:', error)
        }
      }

      return currentToken
    } else {
      console.warn('No FCM registration token available')
      return null
    }
  } catch (error) {
    console.error('Error getting FCM token:', error)
    return null
  }
}

// Listen for foreground messages
export const onMessageListener = () => {
  return new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      console.log('Received foreground message:', payload)
      resolve(payload)
    })
  })
}

export { app, analytics, messaging }
