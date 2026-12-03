<script setup>
import { inject } from 'vue'

const { compteGoogle, email, nom, prenom, messageCompte, profilOuvert, deconnexionGoogle } = inject('application')
</script>

<template>
<header class="header">
    <div class="brand"><a class="logo" href="#">En<span>SAAS</span><span class="cursor">_</span></a></div>
    <nav v-if="compteGoogle" class="navigation"><button type="button" :class="{ actif: !profilOuvert }" @click="profilOuvert = false">VOTES</button><button type="button" :class="{ actif: profilOuvert }" @click="profilOuvert = true; messageCompte = ''">PROFIL</button></nav>
    <div v-if="compteGoogle" class="compte-entete"><span>{{ prenom || compteGoogle.displayName || compteGoogle.email }} {{ nom }}</span><button type="button" @click="deconnexionGoogle">DÉCONNEXION</button></div><span v-else class="badge">★ ESPACE ÉTUDIANT</span>
  </header>
</template>
