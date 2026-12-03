<script setup>
import { inject } from 'vue'

const { evenements, votes, erreurVote, voteEnCours, carteActive, changerCarte, debutCarrousel, finCarrousel, positionCarte, voter, dateEvenement, clavier, debutGlissement } = inject('application')
</script>

<template>
<main class="page-votes">
    <p class="eyebrow">★ ESPACE ÉTUDIANT</p><h1>LES CARTES DE VOTE</h1><p>Choisis ton camp : un seul vote par événement.</p>
    <p v-if="erreurVote" class="erreur-connexion" role="alert">{{ erreurVote }}</p>
    <p v-if="!evenements.length && !erreurVote">Aucun événement disponible pour le moment.</p>
    <div v-if="evenements.length" class="carrousel-zone"><button v-if="evenements.length > 1" class="fleche-carrousel precedente" type="button" aria-label="Carte précédente" @click="changerCarte(-1)">‹</button><div class="carrousel" tabindex="0" aria-label="Cartes de vote. Utilise les flèches du clavier ou fais glisser pour changer de carte." @pointerdown="debutCarrousel" @pointerup="finCarrousel" @pointercancel="debutGlissement = null" @keydown.left.prevent="changerCarte(-1)" @keydown.right.prevent="changerCarte(1)"><article v-for="(evenement, index) in evenements" :key="evenement.id" class="carte-vote" :style="positionCarte(index)" :aria-hidden="index !== carteActive"><div class="carte-vote-interieur"><div class="carte-vote-titre"><h2>{{ evenement.title }}</h2><span>✦</span></div><div class="carte-vote-illustration"><img v-if="evenement.img" :src="evenement.img" :alt="evenement.title"><span v-else>★<br>ENSA<br>EVENT</span></div><p class="carte-vote-date">{{ dateEvenement(evenement.date) }}</p><div class="carte-vote-description">{{ evenement.description }}</div><div class="carte-vote-actions"><button type="button" :tabindex="index === carteActive ? 0 : -1" :disabled="!!votes[evenement.id] || !!voteEnCours" @click="voter(evenement, 'yes')">YES · {{ evenement.yesVotes }}</button><button type="button" :tabindex="index === carteActive ? 0 : -1" :disabled="!!votes[evenement.id] || !!voteEnCours" @click="voter(evenement, 'no')">NO · {{ evenement.noVotes }}</button></div><p class="carte-vote-statut">{{ votes[evenement.id] ? 'VOTE ENREGISTRÉ : ' + votes[evenement.id].toUpperCase() : 'UN SEUL VOTE PAR ÉTUDIANT' }}</p></div></article></div><button v-if="evenements.length > 1" class="fleche-carrousel suivante" type="button" aria-label="Carte suivante" @click="changerCarte(1)">›</button><p v-if="evenements.length > 1" class="carrousel-aide">← FAIS GLISSER POUR CHANGER DE CARTE →<br>{{ carteActive + 1 }} / {{ evenements.length }}</p></div>
  </main>
</template>
