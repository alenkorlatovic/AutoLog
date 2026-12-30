<template>
  <div>
    <section class="pocetna-hero">
      <h2>Održavanje vozila na jednom mjestu</h2>

      <p>
        Vodite digitalnu servisnu knjižicu svojih vozila, planirajte održavanje i pratite troškove
        bez izgubljenih računa.
      </p>

      <div class="pocetna-akcije">
        <RouterLink class="pocetna-primarna" to="/vozila"> Moja vozila </RouterLink>

        <RouterLink class="pocetna-sekundarna" to="/troskovi"> Pregled troškova </RouterLink>
      </div>
    </section>

    <div class="pocetna-grid">
      <section class="pocetna-kartica">
        <h3>Servisna povijest</h3>
        <p>Evidentirajte servise, popravke, kilometražu i fotografije računa.</p>
      </section>

      <section class="pocetna-kartica">
        <h3>Planiranje održavanja</h3>
        <p>Planirajte buduće servise prema datumu ili kilometraži i pratite njihov status.</p>
      </section>

      <section class="pocetna-kartica">
        <h3>Kontrola troškova</h3>
        <p>
          Pregledajte i filtrirajte troškove održavanja prema vozilu, vrsti servisa i razdoblju.
        </p>
      </section>
    </div>
  </div>
</template>
