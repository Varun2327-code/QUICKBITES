import { getMessaging, getToken, onMessage } from 'firebase/messaging'
import { app } from './firebase'
import axiosInstance from './api/axiosInstance'

// Get messaging instance from our initialized Firebase app
const messaging = getMessaging(app)

// Request notification permission and get FCM token
export const requestForToken = async (userId) => {
  try {
    // Request notification permission first
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      console.warn('Notification permission denied by user')
      return null
    }

    // Get FCM registration token
    const token = await getToken(messaging, { 
      vapidKey: 'BPZhhcRYSA5Rr4rGXPdwBnRnzNKrQ1b7q8iKLnSPoLSLE8bmU3VxwzHW9AL7aVtPGrRCNi1E_Ri6XgA1ldu7VyA' 
    })
    
    if (token) {
      console.log('FCM Token generated:', token)
      
      // Send token to backend for storage
      try {
        await axiosInstance.post('/notifications/save-token', {
          token: token,
          userId: userId || null
        })
        console.log('✅ FCM token successfully registered with backend')
        return token
      } catch (backendError) {
        console.error('❌ Failed to register FCM token with backend:', backendError)
        return token // Return token anyway in case frontend needs it
      }
    } else {
      console.warn('No FCM registration token available')
      return null
    }
  } catch (error) {
    console.error('Error getting FCM token:', error)
    return null
  }
}

// Listen for foreground messages when app is open
export const onMessageListener = () =>
  new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      console.log('📱 Received foreground message:', payload)
      resolve(payload)
    })
  })
