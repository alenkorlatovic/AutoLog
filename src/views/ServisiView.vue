<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { auth, db } from '../firebase'
import {
  doc,
  getDoc,
  runTransaction,
  Timestamp,
  collection,
  getDocs,
  query,
  orderBy,
} from 'firebase/firestore'

const route = useRoute()
const vozilo = ref(null)
const datum = ref('')
const vrsta = ref('')
const kilometraza = ref('')
const opis = ref('')
const trosak = ref('')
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
      await ucitajServise()
    } else {
      poruka.value = 'Vozilo nije pronađeno.'
    }
  } catch (error) {
    console.error(error)
    poruka.value = 'Učitavanje vozila nije uspjelo.'
  }
})
const spremanje = ref(false)

async function dodajServis() {
  const korisnik = auth.currentUser

  if (!korisnik || !vozilo.value || vozilo.value.arhivirano || spremanje.value) return

  const datumServisa = new Date(datum.value + 'T00:00:00')

  if (isNaN(datumServisa.getTime()) || datumServisa > new Date()) {
    alert('Unesite ispravan datum servisa.')
    return
  }

  if (!Number.isInteger(kilometraza.value) || kilometraza.value < 0) {
    alert('Unesite ispravnu kilometražu.')
    return
  }

  if (!vrsta.value || !opis.value.trim() || opis.value.trim().length > 2000) {
    alert('Unesite ispravnu vrstu i opis servisa.')
    return
  }

  if (!Number.isFinite(trosak.value) || trosak.value < 0) {
    alert('Unesite ispravan trošak.')
    return
  }

  const trosakCenti = Math.round(trosak.value * 100)

  if (!Number.isSafeInteger(trosakCenti)) {
    alert('Unesite ispravan iznos troška.')
    return
  }
  const voziloRef = doc(db, 'korisnici', korisnik.uid, 'vozila', route.params.voziloId)
  const servisRef = doc(voziloRef, 'servisi', crypto.randomUUID())

  const noviServis = {
    id: servisRef.id,
    datum: Timestamp.fromDate(datumServisa),
    vrsta: vrsta.value,
    kilometraza: kilometraza.value,
    opis: opis.value.trim(),
    trosakCenti: trosakCenti,
  }

  spremanje.value = true

  try {
    const novaKilometraza = await runTransaction(db, async (transakcija) => {
      const snimka = await transakcija.get(voziloRef)

      if (!snimka.exists() || snimka.data().arhivirano) {
        throw new Error('Vozilo nije dostupno.')
      }

      const trenutna = snimka.data().kilometraza
      const nova = Math.max(trenutna, noviServis.kilometraza)

      transakcija.set(servisRef, noviServis)

      if (nova > trenutna) {
        transakcija.update(voziloRef, { kilometraza: nova })
      }

      return nova
    })

    vozilo.value.kilometraza = novaKilometraza
    await ucitajServise()

    datum.value = ''
    vrsta.value = ''
    kilometraza.value = ''
    opis.value = ''
    trosak.value = ''

    alert('Servis je uspješno spremljen!')
  } catch (error) {
    console.error(error)
    alert('Spremanje servisa nije uspjelo.')
  } finally {
    spremanje.value = false
  }
}
const servisi = ref([])
const ukupniTrosakCenti = computed(() =>
  servisi.value.reduce((zbroj, servis) => zbroj + servis.trosakCenti, 0),
)
const porukaServisa = ref('Učitavanje servisa...')

async function ucitajServise() {
  const korisnik = auth.currentUser

  if (!korisnik) return

  try {
    const kolekcija = collection(
      db,
      'korisnici',
      korisnik.uid,
      'vozila',
      route.params.voziloId,
      'servisi',
    )

    const upit = query(kolekcija, orderBy('datum', 'desc'))
    const rezultat = await getDocs(upit)

    servisi.value = rezultat.docs.map((dokument) => dokument.data())
    porukaServisa.value = ''
  } catch (error) {
    console.error(error)
    porukaServisa.value = 'Učitavanje servisa nije uspjelo.'
  }
}
</script>

<template>
  <div>
    <h2>Servisi i popravci</h2>

    <div v-if="vozilo">
      <h3>{{ vozilo.marka }} {{ vozilo.model }}</h3>
      <p>Trenutna kilometraža: {{ vozilo.kilometraza }} km</p>
      <form v-if="!vozilo.arhivirano" @submit.prevent="dodajServis">
        <h3>Dodaj servis</h3>

        <label>Datum servisa:</label>
        <input v-model="datum" type="date" required />
        <br />

        <label>Vrsta servisa:</label>
        <select v-model="vrsta" required>
          <option value="" disabled>Odaberi vrstu</option>
          <option value="Servis">Servis</option>
          <option value="Popravak">Popravak</option>
          <option value="Gume">Gume</option>
          <option value="Ostalo">Ostalo</option>
        </select>
        <br />

        <label>Kilometraža:</label>
        <input v-model.number="kilometraza" type="number" min="0" required />
        <br />

        <label>Opis radova:</label>
        <textarea v-model="opis" required></textarea>
        <br />

        <label>Trošak (€):</label>
        <input v-model.number="trosak" type="number" min="0" step="0.01" required />
        <br />

        <button type="submit" :disabled="spremanje">Dodaj servis</button>
      </form>
      <h3>Povijest servisa</h3>

      <p v-if="porukaServisa">{{ porukaServisa }}</p>

      <p v-else-if="servisi.length === 0">Nema evidentiranih servisa.</p>

      <ul v-else>
        <li v-for="servis in servisi" :key="servis.id">
          {{ servis.datum.toDate().toLocaleDateString('hr-HR') }}
          - {{ servis.vrsta }} - {{ servis.kilometraza }} km - {{ servis.opis }} -
          {{ (servis.trosakCenti / 100).toFixed(2) }} €
        </li>
      </ul>
      <p v-if="!porukaServisa">
        <strong> Ukupni troškovi: {{ (ukupniTrosakCenti / 100).toFixed(2) }} € </strong>
      </p>
    </div>

    <p v-else>{{ poruka }}</p>

    <RouterLink to="/vozila">Povratak na vozila</RouterLink>
  </div>
</template>
