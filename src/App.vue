<script setup>
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { ref, onUnmounted } from 'vue'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth } from './firebase'

const korisnik = ref(null)
const router = useRouter()

const unsubscribe = onAuthStateChanged(auth, (user) => {
  korisnik.value = user
})

onUnmounted(unsubscribe)
async function odjaviKorisnika() {
  try {
    await signOut(auth)
    await router.push('/prijava')
  } catch (error) {
    console.error(error.code)
    alert('Odjava nije uspjela.')
  }
}
</script>

<template>
  <header>
    <h1>AutoLog</h1>
    <p>Digitalna servisna knjižica vozila</p>

    <nav>
      <RouterLink to="/">Početna</RouterLink>
      <RouterLink v-if="korisnik" to="/vozila">Moja vozila</RouterLink>
      <RouterLink v-if="korisnik" to="/troskovi">Troškovi</RouterLink>
      <RouterLink to="/about">O aplikaciji</RouterLink>
      <RouterLink v-if="!korisnik" to="/registracija">Registracija</RouterLink>
      <RouterLink v-if="!korisnik" to="/prijava">Prijava</RouterLink>
    </nav>
    <p v-if="korisnik">Prijavljeni korisnik: {{ korisnik.email }}</p>
    <button v-if="korisnik" @click="odjaviKorisnika">Odjava</button>
  </header>

  <main>
    <RouterView />
  </main>
</template>
