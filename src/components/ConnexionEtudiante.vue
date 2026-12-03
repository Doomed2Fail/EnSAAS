<script setup>
import { inject } from 'vue'

const { angle, deplacement, inscription, compteGoogle, erreurGoogle, connexionEnCours, email, motDePasse, confirmation, nom, prenom, filiere, messageCompte, profilExistant, chargementProfil, profilOuvert, authentifier, connexionGoogle, deconnexionGoogle, commencer, tourner, terminer, retourner, clavier } = inject('application')
</script>

<template>
<main :class="{ 'mode-inscription': inscription }">
    <section class="hero">
      <p class="eyebrow">▶ PLAYER 01 · LA VIE ÉTUDIANTE</p>
      <h1>TON CAMPUS.<br><span>TON VOTE.</span></h1>
      <p>Découvre les événements et donne ton avis. À toi de jouer !</p>
    </section>

    <div class="connexion-layout">
      <section class="panel" :class="{ 'panel-inscription': inscription }" aria-labelledby="connexion-titre">
        <p class="panel-label">[ {{ compteGoogle ? 'CONNECTÉ' : inscription ? 'INSCRIPTION' : 'CONNEXION' }} ]</p>
        <h2 id="connexion-titre">{{ inscription && !compteGoogle ? 'CRÉER UN COMPTE' : 'BIENVENUE !' }}</h2>
        <p>{{ compteGoogle ? 'Tu es connecté à ton espace étudiant.' : inscription ? 'Utilise ton adresse universitaire pour créer un compte.' : 'Utilise ton adresse universitaire pour te connecter.' }}</p>
        <p v-if="compteGoogle" class="etat-compte">Connecté : {{ compteGoogle.email }}</p>
        <p v-if="compteGoogle && profilExistant" class="etat-compte">{{ prenom }} {{ nom }} · {{ filiere }}</p>
        <button v-if="compteGoogle" type="button" class="google-bouton modifier-profil" @click="profilOuvert = true; messageCompte = ''">MON PROFIL →</button>
        <p v-if="compteGoogle && chargementProfil" class="etat-compte">Chargement du profil…</p>
        <p v-if="compteGoogle && erreurGoogle" class="erreur-connexion" role="alert">{{ erreurGoogle }}</p>
        <button v-if="compteGoogle" type="button" class="google-bouton" @click="deconnexionGoogle">SE DÉCONNECTER</button>
        <form v-if="!compteGoogle" @submit.prevent="authentifier">
          <Transition name="champ">
            <div v-if="inscription" class="champs-inscription">
              <div class="champ-nom"><label for="nom">Nom</label><input id="nom" v-model="nom" type="text" placeholder="Ton nom" autocomplete="family-name" required></div>
              <div class="champ-prenom"><label for="prenom">Prénom</label><input id="prenom" v-model="prenom" type="text" placeholder="Ton prénom" autocomplete="given-name" required></div>
              <div class="champ-filiere"><label for="filiere">Filière</label><input id="filiere" v-model="filiere" type="text" placeholder="Ta filière" required></div>
            </div>
          </Transition>
          <label for="email">Adresse académique</label>
          <input id="email" v-model="email" type="email" placeholder="nom@uca.ac.ma" autocomplete="email" required>
          <label for="password">Mot de passe</label>
          <input id="password" v-model="motDePasse" type="password" placeholder="••••••••" :autocomplete="inscription ? 'new-password' : 'current-password'" required>
          <Transition name="champ">
          <div v-if="inscription" class="confirmation-zone">
            <label for="confirmation">Confirmer le mot de passe</label>
            <input id="confirmation" v-model="confirmation" type="password" placeholder="••••••••" autocomplete="new-password" required>
          </div>
          </Transition>
          <button type="submit" :disabled="connexionEnCours">{{ inscription ? "S'INSCRIRE →" : 'SE CONNECTER →' }}</button>
        </form>
        <template v-if="!compteGoogle"><p class="separateur">OU</p><button type="button" class="google-bouton" :disabled="connexionEnCours" @click="connexionGoogle">G · CONTINUER AVEC GOOGLE</button><p v-if="erreurGoogle" class="erreur-connexion" role="alert">{{ erreurGoogle }}</p><p v-if="messageCompte" class="etat-compte" role="status">{{ messageCompte }}</p><p class="small">{{ inscription ? 'Déjà un compte ? ' : 'Pas encore de compte ? ' }}<a href="#" @click.prevent="inscription = !inscription">{{ inscription ? 'Se connecter' : "S'inscrire" }}</a></p></template>
        <div v-if="inscription" class="chat-tireur" aria-hidden="true"><span class="chat-bulle">HOP !</span><svg class="chat-dessin" viewBox="0 0 32 32" shape-rendering="crispEdges"><path fill="#183456" d="M6 2h5v3h10V2h5v13h-2v2h3v3h-2v2h2v5h-3v3H6v-3H4v-8h2v-2H4V5h2z"/><path fill="#d9a77e" d="M8 5h2v3H8zm14 0h2v3h-2z"/><path fill="#f7ecd2" d="M8 10h4v4H8zm12 0h4v4h-4z"/><path fill="#183456" d="M10 11h2v2h-2zm10 0h2v2h-2z"/><path fill="#f3a593" d="M15 15h3v2h-3z"/><path fill="#f7ecd2" d="M13 17h3v1h-3zm5 0h3v1h-3z"/><path fill="#183456" d="M3 19H1v7h2v2h5v-3H5v-5H3z"/></svg></div>
      </section>

      <div class="ensa-visuel">
        <Transition name="transformation" mode="out-in">
        <div v-if="inscription" key="lettre" class="lettre">
          <div class="lettre-bordure">
            <p class="lettre-entete">✦ EnSAAS · CAMPUS ✦</p>
            <h2>Les règles<br>du campus</h2>
            <p class="lettre-intro">Cher étudiant,</p>
            <p>Bienvenue sur EnSAAS. Pour participer aux événements, quelques règles sont à respecter :</p>
            <ol>
              <li>Utilise ton adresse universitaire pour t’inscrire.</li>
              <li>Consulte les événements proposés sur le campus.</li>
              <li>Vote <strong>Yes</strong> ou <strong>No</strong> une seule fois par événement.</li>
            </ol>
            <p class="lettre-signature">À toi de jouer !<br><span>L’équipe EnSAAS</span></p>
            <span class="lettre-sceau" aria-hidden="true">★</span>
          </div>
        </div>
        <div v-else key="carte" class="carte-interactive">
          <div class="carte-scene" :class="{ glissement: deplacement }" tabindex="0" role="group" aria-label="Carte étudiante recto verso. Faites glisser ou utilisez les flèches gauche et droite pour la tourner." @pointerdown="commencer" @pointermove="tourner" @pointerup="terminer" @pointercancel="terminer" @keydown="clavier">
            <div class="carte-rotation" :style="{ transform: `rotateY(${angle}deg)` }">
              <div class="student-card face recto">
                <div class="student-card-header"><span>★ CAMPUS PASS</span><span>LVL 01</span></div>
                <div class="student-card-content">
                  <div class="logo-frame"><img class="ensa-logo" src="https://ensas.uca.ma/imagesnou/logo3.png" alt="Logo ENSA Safi"></div>
                  <div class="student-card-text"><span class="card-label">PLAYER PROFILE</span><strong>ENSA<br><span>SAFI</span></strong><span class="card-status">● ÉTUDIANTS</span></div>
                </div>
                <div class="student-card-footer"><span>UNIVERSITÉ CADI AYYAD</span><span>✦ ✦ ✦</span></div>
              </div>
              <div class="student-card face verso">
                <div class="student-card-header"><span>★ ÉQUIPE PROJET</span><span>02 PLAYERS</span></div>
                <div class="verso-content"><p class="card-label">[ MEMBRES DE L'ÉQUIPE ]</p><p><span>PLAYER 01</span><strong>ER-RAFIY<br>Taha Amine</strong></p><p><span>PLAYER 02</span><strong>SADEDDINE<br>Zineb</strong></p></div>
                <div class="student-card-footer"><span>ENSA SAFI · EnSAAS</span><span>✦ ✦ ✦</span></div>
              </div>
            </div>
          </div>
          <p class="carte-aide">↔ Fais glisser la carte pour la tourner</p>
          <button class="carte-bouton" type="button" @click="retourner">RETOURNER LA CARTE ↻</button>
        </div>
        </Transition>
      </div>
    </div>

  </main>
</template>
