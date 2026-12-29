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

## Preostale provjere

- [ ] Pokušaj neovlaštenog upisivanja u tuđa vozila
- [ ] Testiranje filtriranja i pregleda troškova
- [ ] Testiranje fotografija računa i njihovih ovlasti
