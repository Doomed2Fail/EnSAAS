<script setup>
import { provide } from 'vue'
import { useApplication } from './composables/useApplication'
import EnTete from './components/EnTete.vue'
import ProfilEtudiant from './components/ProfilEtudiant.vue'
import CartesVotes from './components/CartesVotes.vue'
import ConnexionEtudiante from './components/ConnexionEtudiante.vue'

const application = useApplication()
const { compteGoogle, profilOuvert } = application
provide('application', application)
</script>

<template>
  <EnTete />
  <ProfilEtudiant v-if="compteGoogle && profilOuvert" />
  <CartesVotes v-else-if="compteGoogle" />
  <ConnexionEtudiante v-else />
  <footer>EnSAAS © · ENSEMBLE SUR LE CAMPUS <span>♥</span></footer>
</template>
