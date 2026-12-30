<script setup>
import { ref, computed, onMounted } from 'vue'
import { auth, db } from '../firebase'
import { collection, getDocs } from 'firebase/firestore'

const vozila = ref([])
const servisi = ref([])
const filterVozilo = ref('')
const filterVrsta = ref('')
const filterDatumOd = ref('')
const filterDatumDo = ref('')
function ponistiFiltere() {
  filterVozilo.value = ''
  filterVrsta.value = ''
  filterDatumOd.value = ''
  filterDatumDo.value = ''
}
const neispravanRaspon = computed(() =>
  Boolean(filterDatumOd.value && filterDatumDo.value && filterDatumOd.value > filterDatumDo.value),
)

const filtriraniServisi = computed(() => {
  if (neispravanRaspon.value) return []

  const od = filterDatumOd.value ? new Date(filterDatumOd.value + 'T00:00:00') : null

  const doDatuma = filterDatumDo.value ? new Date(filterDatumDo.value + 'T00:00:00') : null

  if (doDatuma) {
    doDatuma.setDate(doDatuma.getDate() + 1)
  }

  return servisi.value
    .filter((servis) => {
      const datum = servis.datum.toDate()

      if (filterVozilo.value && servis.voziloId !== filterVozilo.value) return false
      if (filterVrsta.value && servis.vrsta !== filterVrsta.value) return false
      if (od && datum < od) return false
      if (doDatuma && datum >= doDatuma) return false

      return true
    })
    .sort((a, b) => b.datum.toMillis() - a.datum.toMillis())
})
const filtriraniTrosakCenti = computed(() =>
  filtriraniServisi.value.reduce((zbroj, servis) => zbroj + servis.trosakCenti, 0),
)
const poruka = ref('Učitavanje troškova...')

const ukupniTrosakCenti = computed(() =>
  servisi.value.reduce((zbroj, servis) => zbroj + servis.trosakCenti, 0),
)

onMounted(async () => {
  const korisnik = auth.currentUser

  if (!korisnik) {
    poruka.value = 'Korisnik nije prijavljen.'
    return
  }

  try {
    const rezultat = await getDocs(collection(db, 'korisnici', korisnik.uid, 'vozila'))

    vozila.value = rezultat.docs.map((d) => ({
      ...d.data(),
      id: d.id,
    }))

    const popisi = await Promise.all(
      rezultat.docs.map(async (vozilo) => {
        const rezultatServisa = await getDocs(collection(vozilo.ref, 'servisi'))

        return rezultatServisa.docs.map((s) => ({
          ...s.data(),
          id: s.id,
          voziloId: vozilo.id,
          nazivVozila: `${vozilo.data().marka} ${vozilo.data().model}`,
        }))
      }),
    )

    servisi.value = popisi.flat()
    poruka.value = ''
  } catch (error) {
    console.error(error)
    poruka.value = 'Učitavanje troškova nije uspjelo.'
  }
})
</script>

<template>
  <div>
    <h2>Pregled troškova</h2>

    <p v-if="poruka">{{ poruka }}</p>

    <div v-else>
      <div class="sazetak-troskova">
        <div>
          <span>Broj vozila</span>
          <strong>{{ vozila.length }}</strong>
        </div>

        <div>
          <span>Broj servisa</span>
          <strong>{{ servisi.length }}</strong>
        </div>

        <div>
          <span>Ukupni troškovi</span>
          <strong>{{ (ukupniTrosakCenti / 100).toFixed(2) }} €</strong>
        </div>
      </div>

      <h3>Filtriraj troškove</h3>

      <div class="filteri-grid">
        <div>
          <label for="troskovi-vozilo">Vozilo:</label>
          <select id="troskovi-vozilo" v-model="filterVozilo">
            <option value="">Sva vozila</option>
            <option v-for="vozilo in vozila" :key="vozilo.id" :value="vozilo.id">
              {{ vozilo.marka }} {{ vozilo.model }}
              {{ vozilo.arhivirano ? '(arhivirano)' : '' }}
            </option>
          </select>
        </div>

        <div>
          <label for="troskovi-vrsta">Vrsta servisa:</label>
          <select id="troskovi-vrsta" v-model="filterVrsta">
            <option value="">Sve vrste</option>
            <option value="Servis">Servis</option>
            <option value="Popravak">Popravak</option>
            <option value="Gume">Gume</option>
            <option value="Ostalo">Ostalo</option>
          </select>
        </div>

        <div>
          <label for="troskovi-od">Datum od:</label>
          <input id="troskovi-od" v-model="filterDatumOd" type="date" />
        </div>

        <div>
          <label for="troskovi-do">Datum do:</label>
          <input id="troskovi-do" v-model="filterDatumDo" type="date" />
        </div>

        <button type="button" @click="ponistiFiltere">Poništi filtere</button>
      </div>

      <p v-if="neispravanRaspon">Neispravan raspon datuma.</p>

      <div v-else>
        <div class="sazetak-troskova">
          <div>
            <span>Prikazani servisi</span>
            <strong>{{ filtriraniServisi.length }}</strong>
          </div>

          <div>
            <span>Filtrirani troškovi</span>
            <strong>{{ (filtriraniTrosakCenti / 100).toFixed(2) }} €</strong>
          </div>
        </div>

        <p v-if="filtriraniServisi.length === 0">Nema rezultata.</p>

        <table v-else>
          <thead>
            <tr>
              <th scope="col">Datum</th>
              <th scope="col">Vozilo</th>
              <th scope="col">Vrsta</th>
              <th scope="col">Opis</th>
              <th scope="col">Trošak</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="servis in filtriraniServisi" :key="servis.voziloId + '-' + servis.id">
              <td>{{ servis.datum.toDate().toLocaleDateString('hr-HR') }}</td>
              <td>{{ servis.nazivVozila }}</td>
              <td>{{ servis.vrsta }}</td>
              <td>{{ servis.opis }}</td>
              <td class="servis-cijena">
                <strong>{{ (servis.trosakCenti / 100).toFixed(2) }} €</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
