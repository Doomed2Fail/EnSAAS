<script setup>
import { inject } from 'vue'

const { compteGoogle, erreurGoogle, email, nom, prenom, filiere, messageCompte, chargementProfil, profilOuvert, enregistrerProfil } = inject('application')
</script>

<template>
<main class="page-profil">
    <button type="button" class="retour-profil" @click="profilOuvert = false">← RETOUR</button>
    <section class="panel profil-panel" aria-labelledby="profil-titre">
      <p class="panel-label">[ ESPACE ÉTUDIANT ]</p>
      <h1 id="profil-titre">MON PROFIL</h1>
      <p>Vérifie tes informations et complète ton compte.</p>
      <div class="profil-contenu">
        <div class="profil-identite"><div class="profil-photo"><svg viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="Avatar étudiant pixel"><rect width="32" height="32" fill="#b8d3e5"/><path fill="#183456" d="M9 6h14v2h2v11h-2v3h-2v2h-2v2h7v2h2v4H4v-4h2v-2h7v-2h-2v-2H9v-3H7V8h2z"/><path fill="#dcae88" d="M10 10h12v9h-2v3h-8v-3h-2z"/><path fill="#183456" d="M12 13h2v2h-2zm6 0h2v2h-2zm-4 5h4v1h-4z"/><path fill="#fff" d="M11 26h10v2h-2v4h-6v-4h-2z"/><path fill="#638fb2" d="M6 28h7v4H6zm13 0h7v4h-7z"/></svg></div><span class="profil-badge">★ ÉTUDIANT UCA</span><p class="profil-email">{{ compteGoogle.email }}</p></div>
        <div class="profil-informations"><p v-if="chargementProfil" class="etat-compte">Chargement du profil…</p>
          <form v-else @submit.prevent="enregistrerProfil"><div class="profil-champs"><div><label for="profil-nom">Nom</label><input id="profil-nom" v-model="nom" type="text" autocomplete="family-name" required></div><div><label for="profil-prenom">Prénom</label><input id="profil-prenom" v-model="prenom" type="text" autocomplete="given-name" required></div><div class="profil-filiere"><label for="profil-filiere">Filière</label><input id="profil-filiere" v-model="filiere" type="text" required></div></div><button type="submit">ENREGISTRER LE PROFIL</button></form>
          <p v-if="erreurGoogle" class="erreur-connexion" role="alert">{{ erreurGoogle }}</p><p v-if="messageCompte" class="etat-compte" role="status">{{ messageCompte }}</p>
        </div>
      </div>
    </section>
  </main>
</template>
