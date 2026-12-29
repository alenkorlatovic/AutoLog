<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, db } from '../firebase'
import { doc, getDoc } from 'firebase/firestore'

const route = useRoute()
const vozilo = ref(null)
const poruka = ref('Učitavanje vozila...')

onMounted(async () => {
  const korisnik = auth.currentUser

  if (!korisnik) return

  try {
    const rezultat = await getDoc(
      doc(db, 'korisnici', korisnik.uid, 'vozila', route.params.voziloId),
    )

    if (rezultat.exists()) {
      vozilo.value = rezultat.data()
    } else {
      poruka.value = 'Vozilo nije pronađeno.'
    }
  } catch (error) {
    console.error(error)
    poruka.value = 'Učitavanje vozila nije uspjelo.'
  }
})
</script>

<template>
  <div>
    <h2>Servisi i popravci</h2>

    <div v-if="vozilo">
      <h3>{{ vozilo.marka }} {{ vozilo.model }}</h3>
      <p>Trenutna kilometraža: {{ vozilo.kilometraza }} km</p>
    </div>

    <p v-else>{{ poruka }}</p>

    <RouterLink to="/vozila">Povratak na vozila</RouterLink>
  </div>
</template>
