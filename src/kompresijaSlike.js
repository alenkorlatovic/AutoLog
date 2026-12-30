export async function komprimirajSliku(datoteka) {
  const dozvoljeniTipovi = ['image/jpeg', 'image/png', 'image/webp']

  if (!dozvoljeniTipovi.includes(datoteka.type)) {
    throw new Error('Odaberite JPG, PNG ili WEBP fotografiju.')
  }

  if (datoteka.size > 15 * 1024 * 1024) {
    throw new Error('Izvorna fotografija ne smije biti veća od 15 MB.')
  }

  const slika = await createImageBitmap(datoteka)

  try {
    const platno = document.createElement('canvas')
    const kontekst = platno.getContext('2d')

    if (!kontekst) {
      throw new Error('Obrada fotografije nije moguća.')
    }

    let omjer = Math.min(1, 1800 / Math.max(slika.width, slika.height))

    for (let pokusaj = 0; pokusaj < 8; pokusaj++) {
      platno.width = Math.max(1, Math.round(slika.width * omjer))
      platno.height = Math.max(1, Math.round(slika.height * omjer))

      kontekst.fillStyle = '#ffffff'
      kontekst.fillRect(0, 0, platno.width, platno.height)
      kontekst.drawImage(slika, 0, 0, platno.width, platno.height)

      const blob = await new Promise((resolve) => {
        platno.toBlob(resolve, 'image/jpeg', 0.82)
      })

      if (blob && blob.type === 'image/jpeg' && blob.size <= 307200) {
        return new Uint8Array(await blob.arrayBuffer())
      }

      omjer *= 0.8
    }

    throw new Error('Fotografiju nije moguće dovoljno smanjiti.')
  } finally {
    slika.close()
  }
}
