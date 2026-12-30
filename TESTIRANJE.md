# Testiranje aplikacije AutoLog

Datum testiranja: 29.12.2026.

## Funkcionalno testiranje

- [x] Registracija, prijava i odjava korisnika
- [x] Dodavanje i uređivanje vozila
- [x] Arhiviranje vozila
- [x] Evidentiranje servisa i izračun troškova
- [x] Automatsko ažuriranje kilometraže
- [x] Očuvanje kilometraže kod unosa starijih servisa
- [x] Planiranje servisa prema datumu ili kilometraži
- [x] Evidentiranje obavljenog planiranog servisa
- [x] Sprječavanje dvostrukog evidentiranja troškova
- [x] Očuvanje povijesti nakon arhiviranja vozila

## Testiranje Firestore sigurnosnih pravila

- [x] Zabrana smanjivanja kilometraže
- [x] Zabrana čitanja tuđih vozila
- [x] Zabrana čitanja tuđih servisa
- [x] Zabrana čitanja tuđih planiranih servisa
- [x] Zabrana promjene statusa plana bez stvarnog servisa
- [x] Zabrana spremanja povezanog servisa bez promjene statusa plana
- [x] Zabrana dodavanja servisa arhiviranom vozilu

## Završno testiranje – 30.12.2026.

- [x] Filtriranje i pregled troškova
- [x] Spremanje fotografije računa
- [x] Dohvaćanje računa nakon osvježavanja stranice
- [x] Očuvanje troškova nakon dodavanja računa
- [x] Očuvanje računa nakon arhiviranja vozila
- [x] Zabrana dodavanja računa arhiviranom vozilu
- [x] Zabrana čitanja tuđeg računa
- [x] Zabrana čitanja popisa tuđih računa
- [x] Zabrana upisivanja u tuđe vozilo
- [x] Zabrana dodavanja računa tuđem servisu

Sve navedene funkcionalne i sigurnosne provjere uspješno su provedene.

## Završna tehnička provjera

- [x] Uspješna izgradnja aplikacije (npm run build)
- [x] Provjera kvalitete koda (npm run lint)
- [x] Uspješno izvršavanje sva tri automatizirana testa
- [x] Odbijanje nedopuštenog formata fotografije
- [x] Odbijanje fotografije veće od 15 MB

Izgradnja aplikacije završena je uz upozorenje o veličini paketa,
bez grešaka koje sprječavaju izgradnju.
