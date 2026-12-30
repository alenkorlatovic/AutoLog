<script setup>
import { ref, onMounted } from 'vue'
import { auth, db } from '../firebase'
import { doc, setDoc, collection, getDocs, updateDoc } from 'firebase/firestore'

const marka = ref('')
const model = ref('')
const godina = ref('')
const kilometraza = ref('')
const registracija = ref('')
const vozila = ref([])
const voziloZaUredivanje = ref(null)
onMounted(async () => {
  const korisnik = auth.currentUser

  if (!korisnik) return

  try {
    const rezultat = await getDocs(collection(db, 'korisnici', korisnik.uid, 'vozila'))

    vozila.value = rezultat.docs.map((dokument) => dokument.data())
  } catch (error) {
    console.error(error)
    alert('Učitavanje vozila nije uspjelo.')
  }
})

async function dodajVozilo() {
  if (marka.value.trim() === '' || model.value.trim() === '') {
    alert('Unesite marku i model vozila.')
    return
  }
  if (
    !Number.isInteger(godina.value) ||
    godina.value < 1886 ||
    godina.value > new Date().getFullYear()
  ) {
    alert('Unesite ispravnu godinu proizvodnje.')
    return
  }

  if (!Number.isInteger(kilometraza.value) || kilometraza.value < 0) {
    alert('Unesite ispravnu kilometražu.')
    return
  }
  const novoVozilo = {
    id: crypto.randomUUID(),
    marka: marka.value,
    model: model.value,
    godina: godina.value,
    kilometraza: kilometraza.value,
    registracija: registracija.value,
    arhivirano: false,
  }

  if (voziloZaUredivanje.value !== null) {
    const indeks = vozila.value.findIndex((vozilo) => vozilo.id === voziloZaUredivanje.value)

    if (indeks === -1) return

    if (kilometraza.value < vozila.value[indeks].kilometraza) {
      alert('Kilometraža ne smije biti manja od trenutne.')
      return
    }

    const korisnik = auth.currentUser

    if (!korisnik) return

    const izmjene = {
      marka: marka.value,
      model: model.value,
      godina: godina.value,
      kilometraza: kilometraza.value,
      registracija: registracija.value,
    }

    try {
      await updateDoc(
        doc(db, 'korisnici', korisnik.uid, 'vozila', voziloZaUredivanje.value),
        izmjene,
      )

      vozila.value[indeks] = {
        ...vozila.value[indeks],
        ...izmjene,
      }
    } catch (error) {
      console.error(error)
      alert('Spremanje izmjena nije uspjelo.')
      return
    }

    voziloZaUredivanje.value = null
  } else {
    const korisnik = auth.currentUser

    if (!korisnik) return

    try {
      await setDoc(doc(db, 'korisnici', korisnik.uid, 'vozila', novoVozilo.id), novoVozilo)

      vozila.value.push(novoVozilo)
    } catch (error) {
      console.error(error)
      alert('Spremanje vozila nije uspjelo.')
      return
    }
  }
  marka.value = ''
  model.value = ''
  godina.value = ''
  kilometraza.value = ''
  registracija.value = ''
}
function urediVozilo(vozilo) {
  voziloZaUredivanje.value = vozilo.id
  marka.value = vozilo.marka
  model.value = vozilo.model
  godina.value = vozilo.godina
  kilometraza.value = vozilo.kilometraza
  registracija.value = vozilo.registracija
}
async function arhivirajVozilo(vozilo) {
  const korisnik = auth.currentUser

  if (!korisnik) return

  try {
    await updateDoc(doc(db, 'korisnici', korisnik.uid, 'vozila', vozilo.id), { arhivirano: true })

    vozilo.arhivirano = true
  } catch (error) {
    console.error(error)
    alert('Arhiviranje vozila nije uspjelo.')
  }
}
</script>

<template>
  <div>
    <h2>Moja vozila</h2>

    <h3>{{ voziloZaUredivanje ? 'Uredi vozilo' : 'Dodaj vozilo' }}</h3>

    <form class="vozilo-forma" @submit.prevent="dodajVozilo">
      <div>
        <label for="marka">Marka:</label>
        <input id="marka" v-model="marka" type="text" />
      </div>

      <div>
        <label for="model">Model:</label>
        <input id="model" v-model="model" type="text" />
      </div>

      <div>
        <label for="godina">Godina proizvodnje:</label>
        <input id="godina" v-model.number="godina" type="number" />
      </div>

      <div>
        <label for="kilometraza">Trenutna kilometraža:</label>
        <input id="kilometraza" v-model.number="kilometraza" type="number" />
      </div>

      <div>
        <label for="registracija">Registracijska oznaka:</label>
        <input id="registracija" v-model="registracija" type="text" />
      </div>

      <button type="submit">
        {{ voziloZaUredivanje ? 'Spremi izmjene' : 'Dodaj vozilo' }}
      </button>
    </form>

    <h3>Aktivna vozila</h3>

    <p v-if="!vozila.some((v) => !v.arhivirano)">Nemate aktivnih vozila.</p>

    <ul class="vozila-grid">
      <li
        v-for="vozilo in vozila.filter((v) => !v.arhivirano)"
        :key="vozilo.id"
        class="vozilo-kartica"
      >
        <h4>{{ vozilo.marka }} {{ vozilo.model }}</h4>
        <p>Godina: {{ vozilo.godina }}.</p>
        <p>Kilometraža: {{ vozilo.kilometraza.toLocaleString('hr-HR') }} km</p>
        <span class="registracija">{{ vozilo.registracija }}</span>

        <div class="vozilo-akcije">
          <RouterLink
            class="akcija-servisi"
            :to="{ name: 'servisi', params: { voziloId: vozilo.id } }"
          >
            Servisi
          </RouterLink>

          <button type="button" @click="urediVozilo(vozilo)">Uredi</button>

          <button
            type="button"
            class="akcija-arhiva"
            :disabled="voziloZaUredivanje === vozilo.id"
            @click="arhivirajVozilo(vozilo)"
          >
            Arhiviraj
          </button>
        </div>
      </li>
    </ul>

    <h3>Arhivirana vozila</h3>

    <p v-if="!vozila.some((v) => v.arhivirano)">Nemate arhiviranih vozila.</p>

    <ul class="vozila-grid">
      <li
        v-for="vozilo in vozila.filter((v) => v.arhivirano)"
        :key="vozilo.id"
        class="vozilo-kartica arhivirano-vozilo"
      >
        <h4>{{ vozilo.marka }} {{ vozilo.model }}</h4>
        <p>Godina: {{ vozilo.godina }}.</p>
        <p>Kilometraža: {{ vozilo.kilometraza.toLocaleString('hr-HR') }} km</p>
        <span class="registracija">{{ vozilo.registracija }}</span>

        <div class="vozilo-akcije">
          <RouterLink
            class="akcija-servisi"
            :to="{ name: 'servisi', params: { voziloId: vozilo.id } }"
          >
            Povijest servisa
          </RouterLink>
        </div>
      </li>
    </ul>
  </div>
</template>
