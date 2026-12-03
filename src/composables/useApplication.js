import { ref, onMounted } from 'vue'
import { GoogleAuthProvider, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification } from 'firebase/auth'
import { auth } from '../firebase'
import { db } from '../firebase'
import { useCarteEtudiante } from './useCarteEtudiante'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { useVotes } from './useVotes'

export function useApplication() {
  const { angle, deplacement, commencer, tourner, terminer, retourner, clavier } = useCarteEtudiante()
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
  const { evenements, votes, erreurVote, voteEnCours, carteActive, changerCarte, debutCarrousel, finCarrousel, positionCarte, voter, dateEvenement, debutGlissement } = useVotes(compteGoogle)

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
      fournisseur.setCustomParameters({ prompt: 'select_account' })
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
  onMounted(async () => {
    await auth.authStateReady()
    const user = auth.currentUser
    const domaine = import.meta.env.VITE_DOMAINE_UCA
    if (user && !connexionEnCours.value && domaine && user.emailVerified && (user.email || '').toLowerCase().endsWith('@' + domaine.toLowerCase())) {
      compteGoogle.value = user
      await chargerProfil(user)
    }
  })

  return { angle, deplacement, inscription, compteGoogle, erreurGoogle, connexionEnCours, email, motDePasse, confirmation, nom, prenom, filiere, messageCompte, profilExistant, chargementProfil, profilOuvert, evenements, votes, erreurVote, voteEnCours, carteActive, changerCarte, debutCarrousel, finCarrousel, positionCarte, voter, dateEvenement, enregistrerProfil, authentifier, connexionGoogle, deconnexionGoogle, commencer, tourner, terminer, retourner, clavier, debutGlissement }
}
