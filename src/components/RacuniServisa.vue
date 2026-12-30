<script setup>
import { ref } from 'vue'
import { auth, db } from '../firebase'
import {
  collection,
  getDocs,
  query,
  orderBy,
  doc,
  setDoc,
  Bytes,
  serverTimestamp,
} from 'firebase/firestore'

import { komprimirajSliku } from '../kompresijaSlike'

const props = defineProps({
  voziloId: { type: String, required: true },
  servisId: { type: String, required: true },
  arhivirano: { type: Boolean, required: true },
})

const otvoreno = ref(false)
const racuni = ref([])
const ucitavanje = ref(false)
const greska = ref('')
const odabranaDatoteka = ref(null)
const unosDatoteke = ref(null)
const spremanje = ref(false)
const porukaSpremanja = ref('')

function kolekcijaRacuna() {
  const korisnik = auth.currentUser

  if (!korisnik) {
    throw new Error('Korisnik nije prijavljen.')
  }

  return collection(
    db,
    'korisnici',
    korisnik.uid,
    'vozila',
    props.voziloId,
    'servisi',
    props.servisId,
    'racuni',
  )
}

async function ucitajRacune() {
  ucitavanje.value = true
  greska.value = ''

  try {
    const upit = query(kolekcijaRacuna(), orderBy('datumDodavanja', 'desc'))

    const rezultat = await getDocs(upit)

    racuni.value = rezultat.docs.map((d) => ({
      id: d.id,
      naziv: d.data().naziv,
      url: 'data:image/jpeg;base64,' + d.data().slika.toBase64(),
    }))
  } catch (error) {
    console.error(error)
    greska.value = 'Učitavanje računa nije uspjelo.'
  } finally {
    ucitavanje.value = false
  }
}

async function promijeniPrikaz() {
  otvoreno.value = !otvoreno.value

  if (otvoreno.value) {
    await ucitajRacune()
  } else {
    racuni.value = []
  }
}
function odaberiDatoteku(event) {
  odabranaDatoteka.value = event.target.files?.[0] ?? null
  porukaSpremanja.value = ''
}

async function spremiRacun() {
  if (props.arhivirano || spremanje.value || !odabranaDatoteka.value) return

  spremanje.value = true
  porukaSpremanja.value = ''

  try {
    const datoteka = odabranaDatoteka.value
    const racunRef = doc(kolekcijaRacuna(), crypto.randomUUID())
    const podaci = await komprimirajSliku(datoteka)

    await setDoc(racunRef, {
      id: racunRef.id,
      naziv: datoteka.name.slice(0, 120),
      slika: Bytes.fromUint8Array(podaci),
      tip: 'image/jpeg',
      datumDodavanja: serverTimestamp(),
    })

    odabranaDatoteka.value = null

    if (unosDatoteke.value) {
      unosDatoteke.value.value = ''
    }

    porukaSpremanja.value = 'Račun je uspješno spremljen.'
    await ucitajRacune()
  } catch (error) {
    console.error(error)
    porukaSpremanja.value = error.message || 'Spremanje računa nije uspjelo.'
  } finally {
    spremanje.value = false
  }
}
</script>

<template>
  <div class="racuni-servisa">
    <button type="button" :disabled="ucitavanje" @click="promijeniPrikaz">
      {{ otvoreno ? 'Sakrij račune' : 'Prikaži račune' }}
    </button>

    <div v-if="otvoreno">
      <p v-if="ucitavanje">Učitavanje računa...</p>
      <p v-else-if="greska">{{ greska }}</p>
      <p v-else-if="racuni.length === 0">Nema spremljenih računa.</p>

      <div v-else>
        <figure v-for="racun in racuni" :key="racun.id">
          <figcaption>{{ racun.naziv }}</figcaption>
          <img :src="racun.url" :alt="racun.naziv" style="max-width: 100%; height: auto" />
        </figure>
      </div>
      <div v-if="!arhivirano">
        <label>Odaberi fotografiju računa (JPG, PNG, WEBP):</label>

        <input
          ref="unosDatoteke"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          :disabled="spremanje"
          @change="odaberiDatoteku"
        />

        <button type="button" :disabled="spremanje || !odabranaDatoteka" @click="spremiRacun">
          {{ spremanje ? 'Spremanje...' : 'Spremi račun' }}
        </button>

        <p v-if="porukaSpremanja">
          {{ porukaSpremanja }}
        </p>
      </div>
      <p v-if="arhivirano">Arhivirano vozilo – računi su dostupni samo za pregled.</p>
    </div>
  </div>
</template>
