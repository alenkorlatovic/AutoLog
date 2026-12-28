<script setup>
import { ref } from 'vue'

const marka = ref('')
const model = ref('')
const godina = ref('')
const kilometraza = ref('')
const registracija = ref('')
const vozila = ref([])
const voziloZaUredivanje = ref(null)

function dodajVozilo() {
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

    vozila.value[indeks] = {
      ...novoVozilo,
      id: voziloZaUredivanje.value,
    }

    voziloZaUredivanje.value = null
  } else {
    vozila.value.push(novoVozilo)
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
function arhivirajVozilo(vozilo) {
  vozilo.arhivirano = true
}
</script>

<template>
  <div>
    <h2>Moja vozila</h2>
    <h3>Dodaj vozilo</h3>

    <form @submit.prevent="dodajVozilo">
      <label>Marka:</label>
      <input v-model="marka" type="text" />
      <br />

      <label>Model:</label>
      <input v-model="model" type="text" />
      <br />

      <label>Godina proizvodnje:</label>
      <input v-model.number="godina" type="number" />
      <br />

      <label>Trenutna kilometraža:</label>
      <input v-model.number="kilometraza" type="number" />
      <br />

      <label>Registracijska oznaka:</label>
      <input v-model="registracija" type="text" />
      <br />

      <button type="submit">
        {{ voziloZaUredivanje ? 'Spremi izmjene' : 'Dodaj vozilo' }}
      </button>
    </form>
    <h3>Popis vozila</h3>

    <ul>
      <li v-for="vozilo in vozila.filter((v) => !v.arhivirano)" :key="vozilo.id">
        < {{ vozilo.marka }} {{ vozilo.model }} - {{ vozilo.godina }}. - {{ vozilo.kilometraza }} km
        -
        {{ vozilo.registracija }}
        <button @click="urediVozilo(vozilo)">Uredi</button>
        <button :disabled="voziloZaUredivanje === vozilo.id" @click="arhivirajVozilo(vozilo)">
          Arhiviraj
        </button>
      </li>
    </ul>
    <h3>Arhivirana vozila</h3>

    <ul>
      <li v-for="vozilo in vozila.filter((v) => v.arhivirano)" :key="vozilo.id">
        {{ vozilo.marka }} {{ vozilo.model }} - {{ vozilo.godina }}. - {{ vozilo.kilometraza }} km -
        {{ vozilo.registracija }}
      </li>
    </ul>
  </div>
</template>
