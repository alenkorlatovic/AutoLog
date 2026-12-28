<script setup>
import { ref } from 'vue'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'

const email = ref('')
const lozinka = ref('')
async function registrirajKorisnika() {
  if (lozinka.value.length < 8) {
    alert('Lozinka mora imati najmanje 8 znakova.')
    return
  }

  try {
    await createUserWithEmailAndPassword(auth, email.value.trim(), lozinka.value)

    alert('Registracija je uspješna!')

    email.value = ''
    lozinka.value = ''
  } catch (error) {
    console.error(error.code)
    alert('Registracija nije uspjela. Provjerite podatke.')
  }
}
</script>

<template>
  <div>
    <h2>Registracija korisnika</h2>

    <form @submit.prevent="registrirajKorisnika">
      <label>E-mail:</label>
      <input v-model="email" type="email" required />
      <br />

      <label>Lozinka:</label>
      <input v-model="lozinka" type="password" required />
      <br />

      <button type="submit">Registriraj se</button>
    </form>
  </div>
</template>
