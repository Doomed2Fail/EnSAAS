<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { GoogleAuthProvider, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'
import { auth } from './firebase'
import { db } from './firebase'
import { collection, doc, getDoc, setDoc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'

const angle = ref(0)
const deplacement = ref(false)
const inscription = ref(false)
const compteGoogle = ref(null)
const erreurGoogle = ref('')
const connexionEnCours = ref(false)
const email = ref('')
const motDePasse = ref('')
const confirmation = ref('')
const nom = ref('')
const prenom = ref('')
const filiere = ref('')
const messageCompte = ref('')
const profilExistant = ref(false)
const chargementProfil = ref(false)
const profilOuvert = ref(false)
const evenements = ref([])
const votes = ref({})
const erreurVote = ref('')
const voteEnCours = ref('')
const carteActive = ref(0)
let debutGlissement = null

function changerCarte(direction) {
  if (!evenements.value.length) return
  carteActive.value = (carteActive.value + direction + evenements.value.length) % evenements.value.length
}

function debutCarrousel(evenement) {
  if (evenement.target.closest('button')) return
  debutGlissement = evenement.clientX
  evenement.currentTarget.setPointerCapture(evenement.pointerId)
}

function finCarrousel(evenement) {
  if (debutGlissement === null) return
  const distance = evenement.clientX - debutGlissement
  if (Math.abs(distance) > 35) changerCarte(distance < 0 ? 1 : -1)
  debutGlissement = null
}

function positionCarte(index) {
  const nombre = evenements.value.length
  let distance = index - carteActive.value
  if (distance > nombre / 2) distance -= nombre
  if (distance < -nombre / 2) distance += nombre
  if (nombre === 2 && distance === -1) distance = 1
  return { '--decalage': `${distance * 230}px`, '--decalage-mobile': `${distance * 120}px`, '--profondeur': `${-150 * distance * distance}px`, '--angle': `${distance * -30}deg`, '--echelle': Math.max(0.4, 1 - 0.12 * distance * distance), zIndex: 10 - Math.abs(distance), opacity: Math.abs(distance) > 1 ? 0 : 1, pointerEvents: distance === 0 ? 'auto' : 'none' }
}
let arreterEvenements
let arreterVotes = []

watch(compteGoogle, user => {
  if (arreterEvenements) arreterEvenements()
  arreterVotes.forEach(arret => arret())
  arreterVotes = []
  evenements.value = []
  votes.value = {}
  if (!user) return
  arreterEvenements = onSnapshot(collection(db, 'events'), resultat => {
    arreterVotes.forEach(arret => arret())
    arreterVotes = []
    evenements.value = resultat.docs.map(element => ({ id: element.id, ...element.data() }))
    evenements.value.forEach(evenement => {
      arreterVotes.push(onSnapshot(doc(db, 'events', evenement.id, 'votes', user.uid), vote => {
        votes.value = { ...votes.value, [evenement.id]: vote.exists() ? vote.data().choice : null }
      }, () => { erreurVote.value = 'Impossible de vérifier ton vote. Vérifie les règles Firestore.' }))
    })
  }, () => { erreurVote.value = 'Impossible de charger les événements. Vérifie les règles Firestore.' })
})

async function voter(evenement, choix) {
  if (!compteGoogle.value || voteEnCours.value || votes.value[evenement.id]) return
  erreurVote.value = ''
  voteEnCours.value = evenement.id
  try {
    const reference = doc(db, 'events', evenement.id)
    const referenceVote = doc(db, 'events', evenement.id, 'votes', compteGoogle.value.uid)
    await runTransaction(db, async transaction => {
      const vote = await transaction.get(referenceVote)
      const event = await transaction.get(reference)
      if (vote.exists()) throw new Error('deja-vote')
      if (!event.exists()) throw new Error('evenement-inexistant')
      const champ = choix === 'yes' ? 'yesVotes' : 'noVotes'
      transaction.set(referenceVote, { userId: compteGoogle.value.uid, choice: choix, createdAt: serverTimestamp() })
      transaction.update(reference, { [champ]: event.data()[champ] + 1 })
    })
    votes.value = { ...votes.value, [evenement.id]: choix }
  } catch (erreur) {
    erreurVote.value = erreur.message === 'deja-vote' ? 'Tu as déjà voté pour cet événement.' : 'Impossible d’enregistrer ton vote. Vérifie les règles Firestore.'
  } finally { voteEnCours.value = '' }
}

function dateEvenement(date) {
  if (!date) return 'DATE À PRÉCISER'
  const valeur = date.toDate ? date.toDate() : new Date(date)
  return isNaN(valeur.getTime()) ? 'DATE À PRÉCISER' : valeur.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
}

async function chargerProfil(user) {
  chargementProfil.value = true
  try {
    const profil = await getDoc(doc(db, 'etudiants', user.uid))
    profilExistant.value = profil.exists()
    if (profil.exists()) {
      nom.value = profil.data().nom || ''
      prenom.value = profil.data().prenom || ''
      filiere.value = profil.data().filiere || ''
      profilExistant.value = !!(nom.value && prenom.value && filiere.value)
    } else if (user.providerData.some(fournisseur => fournisseur.providerId === 'google.com')) {
      const parties = (user.displayName || '').trim().split(/\s+/).filter(Boolean)
      prenom.value = parties.shift() || ''
      nom.value = parties.join(' ')
      filiere.value = ''
    }
  } catch (erreur) {
    erreurGoogle.value = 'Impossible de charger le profil. Vérifie les règles Firestore.'
  } finally {
    chargementProfil.value = false
  }
}

async function enregistrerProfil() {
  erreurGoogle.value = ''
  if (!compteGoogle.value || !nom.value.trim() || !prenom.value.trim() || !filiere.value.trim()) {
    erreurGoogle.value = 'Renseigne ton nom, ton prénom et ta filière.'
    return
  }
  chargementProfil.value = true
  try {
    await setDoc(doc(db, 'etudiants', compteGoogle.value.uid), {
      nom: nom.value.trim(),
      prenom: prenom.value.trim(),
      filiere: filiere.value.trim(),
      email: compteGoogle.value.email
    })
    profilExistant.value = true
    messageCompte.value = 'Profil enregistré.'
  } catch (erreur) {
    erreurGoogle.value = 'Impossible d’enregistrer le profil. Vérifie les règles Firestore.'
  } finally {
    chargementProfil.value = false
  }
}

async function authentifier() {
  erreurGoogle.value = ''
  messageCompte.value = ''
  const adresse = email.value.trim().toLowerCase()
  const domaine = import.meta.env.VITE_DOMAINE_UCA
  if (!domaine || !adresse.endsWith('@' + domaine.toLowerCase())) {
    erreurGoogle.value = 'Utilise une adresse universitaire @uca.ac.ma.'
    return
  }
  if (inscription.value && (!nom.value.trim() || !prenom.value.trim() || !filiere.value.trim())) {
    erreurGoogle.value = 'Renseigne ton nom, ton prénom et ta filière.'
    return
  }
  if (inscription.value && motDePasse.value !== confirmation.value) {
    erreurGoogle.value = 'Les mots de passe ne correspondent pas.'
    return
  }
  connexionEnCours.value = true
  try {
    if (inscription.value) {
      const resultat = await createUserWithEmailAndPassword(auth, adresse, motDePasse.value)
      await sendEmailVerification(resultat.user)
      await signOut(auth)
      inscription.value = false
      motDePasse.value = ''
      confirmation.value = ''
      messageCompte.value = 'Un message de vérification a été envoyé. Vérifie ton adresse avant de te connecter.'
    } else {
      const resultat = await signInWithEmailAndPassword(auth, adresse, motDePasse.value)
      await resultat.user.reload()
      if (!resultat.user.emailVerified) {
        await signOut(auth)
        erreurGoogle.value = 'Vérifie ton adresse avec le lien reçu par courrier avant de te connecter.'
        return
      }
      compteGoogle.value = resultat.user
      await chargerProfil(resultat.user)
      motDePasse.value = ''
    }
  } catch (erreur) {
    if (erreur.code === 'auth/weak-password') erreurGoogle.value = 'Le mot de passe est trop court ou ne respecte pas les règles Firebase.'
    else if (erreur.code === 'auth/email-already-in-use') erreurGoogle.value = 'Cette adresse possède déjà un compte.'
    else erreurGoogle.value = 'Impossible de continuer. Vérifie tes informations et la configuration Firebase.'
  } finally {
    connexionEnCours.value = false
  }
}

async function connexionGoogle() {
  erreurGoogle.value = ''
  const domaine = import.meta.env.VITE_DOMAINE_UCA
  if (!domaine) {
    erreurGoogle.value = 'Le domaine des adresses UCA doit encore être configuré.'
    return
  }
  connexionEnCours.value = true
  try {
    const fournisseur = new GoogleAuthProvider()
    fournisseur.setCustomParameters({ hd: domaine, prompt: 'select_account' })
    const resultat = await signInWithPopup(auth, fournisseur)
    const adresse = resultat.user.email || ''
    if (!resultat.user.emailVerified || !adresse.toLowerCase().endsWith('@' + domaine.toLowerCase())) {
      await signOut(auth)
      erreurGoogle.value = 'Utilise un compte universitaire UCA vérifié.'
      return
    }
    compteGoogle.value = resultat.user
    await chargerProfil(resultat.user)
  } catch (erreur) {
    if (erreur.code !== 'auth/popup-closed-by-user') erreurGoogle.value = 'Connexion impossible. Vérifie la configuration Google dans Firebase.'
  } finally {
    connexionEnCours.value = false
  }
}

async function deconnexionGoogle() {
  await signOut(auth)
  compteGoogle.value = null
  profilOuvert.value = false
  profilExistant.value = false
  nom.value = ''
  prenom.value = ''
  filiere.value = ''
}
let positionX = 0
let reprise = 0
let tempsPrecedent = 0
let animation

function commencer(evenement) {
  deplacement.value = true
  positionX = evenement.clientX
  evenement.currentTarget.setPointerCapture(evenement.pointerId)
}

function tourner(evenement) {
  if (!deplacement.value) return
  angle.value += (evenement.clientX - positionX) * 0.8
  positionX = evenement.clientX
}

function terminer() {
  deplacement.value = false
  reprise = performance.now() + 3000
}

function retourner() {
  angle.value += 180
  reprise = performance.now() + 3000
}

function clavier(evenement) {
  if (evenement.key === 'ArrowRight') angle.value += 30
  else if (evenement.key === 'ArrowLeft') angle.value -= 30
  else return
  evenement.preventDefault()
  reprise = performance.now() + 3000
}

function animer(temps) {
  const ecoule = tempsPrecedent ? Math.min(temps - tempsPrecedent, 50) : 0
  tempsPrecedent = temps
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !deplacement.value && temps > reprise) {
    angle.value += ecoule * 0.012
  }
  animation = requestAnimationFrame(animer)
}

onMounted(async () => {
  animation = requestAnimationFrame(animer)
  await auth.authStateReady()
  const user = auth.currentUser
  const domaine = import.meta.env.VITE_DOMAINE_UCA
  if (user && !connexionEnCours.value && domaine && user.emailVerified && (user.email || '').toLowerCase().endsWith('@' + domaine.toLowerCase())) {
    compteGoogle.value = user
    await chargerProfil(user)
  }
})
onUnmounted(() => { cancelAnimationFrame(animation); if (arreterEvenements) arreterEvenements(); arreterVotes.forEach(arret => arret()) })
</script>

<template>
  <header class="header">
    <div class="brand"><a class="logo" href="#">En<span>SAAS</span><span class="cursor">_</span></a></div>
    <nav v-if="compteGoogle" class="navigation"><button type="button" :class="{ actif: !profilOuvert }" @click="profilOuvert = false">VOTES</button><button type="button" :class="{ actif: profilOuvert }" @click="profilOuvert = true; messageCompte = ''">PROFIL</button></nav>
    <div v-if="compteGoogle" class="compte-entete"><span>{{ prenom || compteGoogle.displayName || compteGoogle.email }} {{ nom }}</span><button type="button" @click="deconnexionGoogle">DÉCONNEXION</button></div><span v-else class="badge">★ ESPACE ÉTUDIANT</span>
  </header>

  <main v-if="profilOuvert && compteGoogle" class="page-profil">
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
  <main v-else-if="compteGoogle" class="page-votes">
    <p class="eyebrow">★ ESPACE ÉTUDIANT</p><h1>LES CARTES DE VOTE</h1><p>Choisis ton camp : un seul vote par événement.</p>
    <p v-if="erreurVote" class="erreur-connexion" role="alert">{{ erreurVote }}</p>
    <p v-if="!evenements.length && !erreurVote">Aucun événement disponible pour le moment.</p>
    <div v-if="evenements.length" class="carrousel-zone"><button v-if="evenements.length > 1" class="fleche-carrousel precedente" type="button" aria-label="Carte précédente" @click="changerCarte(-1)">‹</button><div class="carrousel" tabindex="0" aria-label="Cartes de vote. Utilise les flèches du clavier ou fais glisser pour changer de carte." @pointerdown="debutCarrousel" @pointerup="finCarrousel" @pointercancel="debutGlissement = null" @keydown.left.prevent="changerCarte(-1)" @keydown.right.prevent="changerCarte(1)"><article v-for="(evenement, index) in evenements" :key="evenement.id" class="carte-vote" :style="positionCarte(index)" :aria-hidden="index !== carteActive"><div class="carte-vote-interieur"><div class="carte-vote-titre"><h2>{{ evenement.title }}</h2><span>✦</span></div><div class="carte-vote-illustration"><img v-if="evenement.img" :src="evenement.img" :alt="evenement.title"><span v-else>★<br>ENSA<br>EVENT</span></div><p class="carte-vote-date">{{ dateEvenement(evenement.date) }}</p><div class="carte-vote-description">{{ evenement.description }}</div><div class="carte-vote-actions"><button type="button" :tabindex="index === carteActive ? 0 : -1" :disabled="!!votes[evenement.id] || !!voteEnCours" @click="voter(evenement, 'yes')">YES · {{ evenement.yesVotes }}</button><button type="button" :tabindex="index === carteActive ? 0 : -1" :disabled="!!votes[evenement.id] || !!voteEnCours" @click="voter(evenement, 'no')">NO · {{ evenement.noVotes }}</button></div><p class="carte-vote-statut">{{ votes[evenement.id] ? 'VOTE ENREGISTRÉ : ' + votes[evenement.id].toUpperCase() : 'UN SEUL VOTE PAR ÉTUDIANT' }}</p></div></article></div><button v-if="evenements.length > 1" class="fleche-carrousel suivante" type="button" aria-label="Carte suivante" @click="changerCarte(1)">›</button><p v-if="evenements.length > 1" class="carrousel-aide">← FAIS GLISSER POUR CHANGER DE CARTE →<br>{{ carteActive + 1 }} / {{ evenements.length }}</p></div>
  </main>
  <main v-else :class="{ 'mode-inscription': inscription }">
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
  <footer>EnSAAS © · ENSEMBLE SUR LE CAMPUS <span>♥</span></footer>
</template>
