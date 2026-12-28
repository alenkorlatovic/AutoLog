<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'

const email = ref('')
const lozinka = ref('')
const router = useRouter()

async function prijaviKorisnika() {
  try {
    await signInWithEmailAndPassword(auth, email.value.trim(), lozinka.value)

    alert('Prijava je uspješna!')
    lozinka.value = ''
    await router.push('/vozila')
  } catch (error) {
    console.error(error.code)
    alert('Neispravan e-mail ili lozinka.')
  }
}
</script>

<template>
  <div>
    <h2>Prijava korisnika</h2>

    <form @submit.prevent="prijaviKorisnika">
      <label>E-mail:</label>
      <input v-model="email" type="email" required />
      <br />

      <label>Lozinka:</label>
      <input v-model="lozinka" type="password" required />
      <br />

      <button type="submit">Prijavi se</button>
    </form>
  </div>
</template>
