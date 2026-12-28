// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyCIoNSwQDCuYBaN2pDmDsqfhc3dLldk52I',
  authDomain: 'autolog-f590f.firebaseapp.com',
  projectId: 'autolog-f590f',
  storageBucket: 'autolog-f590f.firebasestorage.app',
  messagingSenderId: '98726387903',
  appId: '1:98726387903:web:033289160314f74406660a',
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
