<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header>
    <h1>AutoLog</h1>
    <p>Digitalna servisna knjižica vozila</p>

    <nav>
      <RouterLink to="/">Početna</RouterLink>
      <RouterLink to="/vozila">Moja vozila</RouterLink>
      <RouterLink to="/about">O aplikaciji</RouterLink>
    </nav>
  </header>

  <main>
    <RouterView />
  </main>
</template>
