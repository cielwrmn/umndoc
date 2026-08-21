import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  // apiKey: "AIzaSyDr1_APq0hsN5_nMXyOOiFrqV4KUvxWNt0",
  // authDomain: "bph-umndoc.firebaseapp.com",
  // projectId: "bph-umndoc",
  // storageBucket: "bph-umndoc.firebasestorage.app",
  // messagingSenderId: "650026543962",
  // appId: "1:650026543962:web:8934970ebfb47ffc3ee163"
  apiKey: 'AIzaSyDSZOrN2qADKcWtGGfJT24dkCQuLoJx1rw',
  authDomain: 'bph-area-umndoc.firebaseapp.com',
  projectId: 'bph-area-umndoc',
  storageBucket: 'bph-area-umndoc.firebasestorage.app',
  messagingSenderId: '816685825807',
  appId: '1:816685825807:web:f448617214189c23ea487a',
  measurementId: 'G-0FM4GD212F',
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)
