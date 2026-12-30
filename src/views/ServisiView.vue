<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { auth, db } from '../firebase'
import RacuniServisa from '../components/RacuniServisa.vue'
import {
  doc,
  getDoc,
  runTransaction,
  Timestamp,
  collection,
  getDocs,
  query,
  orderBy,
  setDoc,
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
      await ucitajPlaniraneServise()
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
  const planId = planZaObaviti.value

  const servisRef = doc(voziloRef, 'servisi', planId ?? crypto.randomUUID())

  const planRef = planId ? doc(voziloRef, 'planiraniServisi', planId) : null

  const noviServis = {
    id: servisRef.id,
    datum: Timestamp.fromDate(datumServisa),
    vrsta: vrsta.value,
    kilometraza: kilometraza.value,
    opis: opis.value.trim(),
    trosakCenti: trosakCenti,
    ...(planId ? { planId } : {}),
  }

  spremanje.value = true

  try {
    const novaKilometraza = await runTransaction(db, async (transakcija) => {
      const snimka = await transakcija.get(voziloRef)

      if (!snimka.exists() || snimka.data().arhivirano) {
        throw new Error('Vozilo nije dostupno.')
      }

      if (planRef) {
        const snimkaPlana = await transakcija.get(planRef)
        const snimkaServisa = await transakcija.get(servisRef)

        if (
          !snimkaPlana.exists() ||
          snimkaPlana.data().status !== 'planiran' ||
          snimkaServisa.exists()
        ) {
          throw new Error('Plan nije dostupan ili je već obavljen.')
        }
      }

      const trenutna = snimka.data().kilometraza
      const nova = Math.max(trenutna, noviServis.kilometraza)

      transakcija.set(servisRef, noviServis)

      if (planRef) {
        transakcija.update(planRef, { status: 'obavljen' })
      }

      if (nova > trenutna) {
        transakcija.update(voziloRef, { kilometraza: nova })
      }

      return nova
    })

    vozilo.value.kilometraza = novaKilometraza
    planZaObaviti.value = null

    await ucitajServise()

    if (planRef) {
      await ucitajPlaniraneServise()
    }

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
const planDatum = ref('')
const planKilometraza = ref('')
const planVrsta = ref('')
const planOpis = ref('')
const planiraniServisi = ref([])
const spremanjePlana = ref(false)
const servisi = ref([])
const filterVrsta = ref('')
const filterDatumOd = ref('')
const filterDatumDo = ref('')
const filterPretraga = ref('')
function ponistiFiltere() {
  filterVrsta.value = ''
  filterDatumOd.value = ''
  filterDatumDo.value = ''
  filterPretraga.value = ''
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

  return servisi.value.filter((servis) => {
    const datumServisa = servis.datum.toDate()

    if (filterVrsta.value && servis.vrsta !== filterVrsta.value) return false
    if (od && datumServisa < od) return false
    if (doDatuma && datumServisa >= doDatuma) return false

    if (!servis.opis.toLowerCase().includes(filterPretraga.value.trim().toLowerCase())) return false

    return true
  })
})
const filtriraniTrosakCenti = computed(() =>
  filtriraniServisi.value.reduce((zbroj, servis) => zbroj + servis.trosakCenti, 0),
)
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
async function dodajPlaniraniServis() {
  const korisnik = auth.currentUser

  if (!korisnik || !vozilo.value || vozilo.value.arhivirano || spremanjePlana.value) return

  if (!planDatum.value && planKilometraza.value === '') {
    alert('Unesite datum ili kilometražu planiranog servisa.')
    return
  }

  const datumPlana = planDatum.value ? new Date(planDatum.value + 'T00:00:00') : null

  if (datumPlana && isNaN(datumPlana.getTime())) {
    alert('Unesite ispravan datum.')
    return
  }

  const kmPlana = planKilometraza.value === '' ? null : planKilometraza.value

  if (kmPlana !== null && (!Number.isSafeInteger(kmPlana) || kmPlana < 0)) {
    alert('Unesite ispravnu kilometražu.')
    return
  }

  if (!planVrsta.value || !planOpis.value.trim() || planOpis.value.trim().length > 2000) {
    alert('Unesite ispravnu vrstu i opis servisa.')
    return
  }

  const planRef = doc(
    db,
    'korisnici',
    korisnik.uid,
    'vozila',
    route.params.voziloId,
    'planiraniServisi',
    crypto.randomUUID(),
  )

  const noviPlan = {
    id: planRef.id,
    datum: datumPlana ? Timestamp.fromDate(datumPlana) : null,
    kilometraza: kmPlana,
    vrsta: planVrsta.value,
    opis: planOpis.value.trim(),
    status: 'planiran',
  }

  spremanjePlana.value = true

  try {
    await setDoc(planRef, noviPlan)

    planiraniServisi.value.push(noviPlan)

    planDatum.value = ''
    planKilometraza.value = ''
    planVrsta.value = ''
    planOpis.value = ''

    alert('Servis je uspješno planiran!')
  } catch (error) {
    console.error(error)
    alert('Planiranje servisa nije uspjelo.')
  } finally {
    spremanjePlana.value = false
  }
}
const porukaPlanova = ref('Učitavanje planiranih servisa...')

async function ucitajPlaniraneServise() {
  const korisnik = auth.currentUser

  if (!korisnik) return

  try {
    const kolekcija = collection(
      db,
      'korisnici',
      korisnik.uid,
      'vozila',
      route.params.voziloId,
      'planiraniServisi',
    )

    const rezultat = await getDocs(kolekcija)

    planiraniServisi.value = rezultat.docs.map((dokument) => dokument.data())
    porukaPlanova.value = ''
  } catch (error) {
    console.error(error)
    porukaPlanova.value = 'Učitavanje planiranih servisa nije uspjelo.'
  }
}
function statusPlana(plan) {
  if (plan.status === 'obavljen') {
    return 'Obavljen'
  }

  const datumDosegnut = plan.datum !== null && plan.datum.toMillis() <= Date.now()

  const kilometrazaDosegnuta =
    plan.kilometraza !== null && vozilo.value.kilometraza >= plan.kilometraza

  if (datumDosegnut || kilometrazaDosegnuta) {
    return 'Dospio'
  }

  return 'Planiran'
}
const planZaObaviti = ref(null)

function pripremiObavljanje(plan) {
  if (vozilo.value.arhivirano || plan.status !== 'planiran' || spremanje.value) return

  planZaObaviti.value = plan.id

  datum.value = ''
  vrsta.value = plan.vrsta
  kilometraza.value = vozilo.value.kilometraza
  opis.value = plan.opis
  trosak.value = ''
}
function odustaniOdObavljanja() {
  if (spremanje.value) return

  planZaObaviti.value = null
  datum.value = ''
  vrsta.value = ''
  kilometraza.value = ''
  opis.value = ''
  trosak.value = ''
}
</script>

<template>
  <div>
    <h2>Servisi i popravci</h2>

    <div v-if="vozilo">
      <div class="servis-zaglavlje">
        <h3>{{ vozilo.marka }} {{ vozilo.model }}</h3>
        <p>Trenutna kilometraža: {{ vozilo.kilometraza.toLocaleString('hr-HR') }} km</p>
        <span v-if="vozilo.arhivirano" class="status status-planiran"> Arhivirano vozilo </span>
      </div>

      <div v-if="!vozilo.arhivirano" class="servis-obrasci">
        <form @submit.prevent="dodajServis">
          <h3>{{ planZaObaviti ? 'Evidentiraj obavljeni servis' : 'Dodaj servis' }}</h3>

          <div class="servis-polja">
            <div>
              <label for="datum-servisa">Datum servisa:</label>
              <input id="datum-servisa" v-model="datum" type="date" required />
            </div>

            <div>
              <label for="vrsta-servisa">Vrsta servisa:</label>
              <select id="vrsta-servisa" v-model="vrsta" required>
                <option value="" disabled>Odaberi vrstu</option>
                <option value="Servis">Servis</option>
                <option value="Popravak">Popravak</option>
                <option value="Gume">Gume</option>
                <option value="Ostalo">Ostalo</option>
              </select>
            </div>

            <div>
              <label for="km-servisa">Kilometraža:</label>
              <input id="km-servisa" v-model.number="kilometraza" type="number" min="0" required />
            </div>

            <div>
              <label for="trosak-servisa">Trošak (€):</label>
              <input
                id="trosak-servisa"
                v-model.number="trosak"
                type="number"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div class="siroko-polje">
              <label for="opis-servisa">Opis radova:</label>
              <textarea id="opis-servisa" v-model="opis" required></textarea>
            </div>
          </div>

          <button type="submit" :disabled="spremanje">Dodaj servis</button>

          <button
            v-if="planZaObaviti"
            type="button"
            :disabled="spremanje"
            @click="odustaniOdObavljanja"
          >
            Odustani
          </button>
        </form>

        <form @submit.prevent="dodajPlaniraniServis">
          <h3>Planiraj servis</h3>

          <div class="servis-polja">
            <div>
              <label for="plan-vrsta">Vrsta servisa:</label>
              <select id="plan-vrsta" v-model="planVrsta" required>
                <option value="" disabled>Odaberi vrstu</option>
                <option value="Servis">Servis</option>
                <option value="Popravak">Popravak</option>
                <option value="Gume">Gume</option>
                <option value="Ostalo">Ostalo</option>
              </select>
            </div>

            <div>
              <label for="plan-datum">Planirani datum:</label>
              <input id="plan-datum" v-model="planDatum" type="date" />
            </div>

            <div class="siroko-polje">
              <label for="plan-km">Planirana kilometraža:</label>
              <input id="plan-km" v-model.number="planKilometraza" type="number" min="0" />
            </div>

            <div class="siroko-polje">
              <label for="plan-opis">Opis radova:</label>
              <textarea id="plan-opis" v-model="planOpis" required></textarea>
            </div>
          </div>

          <button type="submit" :disabled="spremanjePlana">Planiraj servis</button>
        </form>
      </div>

      <h3>Planirani servisi</h3>

      <p v-if="porukaPlanova">{{ porukaPlanova }}</p>
      <p v-else-if="planiraniServisi.length === 0">Nema planiranih servisa.</p>

      <ul v-else class="planovi-grid">
        <li v-for="plan in planiraniServisi" :key="plan.id" class="plan-kartica">
          <div class="servis-red">
            <span class="servis-vrsta">{{ plan.vrsta }}</span>
            <span class="status" :class="'status-' + statusPlana(plan).toLowerCase()">
              {{ statusPlana(plan) }}
            </span>
          </div>

          <h4>{{ plan.opis }}</h4>

          <p v-if="plan.datum">Datum: {{ plan.datum.toDate().toLocaleDateString('hr-HR') }}</p>

          <p v-if="plan.kilometraza !== null">
            Kilometraža: {{ plan.kilometraza.toLocaleString('hr-HR') }} km
          </p>

          <button
            v-if="!vozilo.arhivirano && plan.status === 'planiran'"
            type="button"
            :disabled="spremanje || planZaObaviti !== null"
            @click="pripremiObavljanje(plan)"
          >
            Označi kao obavljeno
          </button>
        </li>
      </ul>

      <h3>Povijest servisa</h3>

      <div class="filteri-grid">
        <div>
          <label for="filter-vrsta">Vrsta servisa:</label>
          <select id="filter-vrsta" v-model="filterVrsta">
            <option value="">Sve vrste</option>
            <option value="Servis">Servis</option>
            <option value="Popravak">Popravak</option>
            <option value="Gume">Gume</option>
            <option value="Ostalo">Ostalo</option>
          </select>
        </div>

        <div>
          <label for="filter-od">Datum od:</label>
          <input id="filter-od" v-model="filterDatumOd" type="date" />
        </div>

        <div>
          <label for="filter-do">Datum do:</label>
          <input id="filter-do" v-model="filterDatumDo" type="date" />
        </div>

        <div>
          <label for="filter-opis">Pretraži opis:</label>
          <input id="filter-opis" v-model="filterPretraga" type="search" />
        </div>

        <button type="button" @click="ponistiFiltere">Poništi filtere</button>
      </div>

      <div v-if="!porukaServisa" class="sazetak-troskova">
        <div>
          <span>Ukupni troškovi</span>
          <strong>{{ (ukupniTrosakCenti / 100).toFixed(2) }} €</strong>
        </div>

        <div v-if="!neispravanRaspon">
          <span>Prikazani servisi</span>
          <strong>{{ filtriraniServisi.length }}</strong>
        </div>

        <div v-if="!neispravanRaspon">
          <span>Filtrirani troškovi</span>
          <strong>{{ (filtriraniTrosakCenti / 100).toFixed(2) }} €</strong>
        </div>
      </div>

      <p v-if="porukaServisa">{{ porukaServisa }}</p>
      <p v-else-if="neispravanRaspon">Datum od mora biti prije ili jednak datumu do.</p>
      <p v-else-if="servisi.length === 0">Nema evidentiranih servisa.</p>
      <p v-else-if="filtriraniServisi.length === 0">Nema servisa koji odgovaraju filterima.</p>

      <ul v-else class="servisi-lista">
        <li v-for="servis in filtriraniServisi" :key="servis.id" class="servis-kartica">
          <div class="servis-red">
            <h4>{{ servis.opis }}</h4>
            <strong class="servis-cijena"> {{ (servis.trosakCenti / 100).toFixed(2) }} € </strong>
          </div>

          <p class="servis-meta">
            {{ servis.datum.toDate().toLocaleDateString('hr-HR') }}
            · {{ servis.vrsta }} · {{ servis.kilometraza.toLocaleString('hr-HR') }} km
          </p>

          <RacuniServisa
            :vozilo-id="vozilo.id"
            :servis-id="servis.id"
            :arhivirano="vozilo.arhivirano"
          />
        </li>
      </ul>
    </div>

    <p v-else>{{ poruka }}</p>

    <RouterLink to="/vozila">Povratak na vozila</RouterLink>
  </div>
</template>
