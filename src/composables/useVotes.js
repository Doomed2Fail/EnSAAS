import { ref, watch, onUnmounted } from 'vue'
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'

export function useVotes(compteGoogle) {
  const evenements = ref([])
  const votes = ref({})
  const erreurVote = ref('')
  const voteEnCours = ref('')
  const carteActive = ref(0)
  const debutGlissement = ref(null)

  function changerCarte(direction) {
    if (!evenements.value.length) return
    carteActive.value = (carteActive.value + direction + evenements.value.length) % evenements.value.length
  }

  function debutCarrousel(evenement) {
    if (evenement.target.closest('button')) return
    debutGlissement.value = evenement.clientX
    evenement.currentTarget.setPointerCapture(evenement.pointerId)
  }

  function finCarrousel(evenement) {
    if (debutGlissement.value === null) return
    const distance = evenement.clientX - debutGlissement.value
    if (Math.abs(distance) > 35) changerCarte(distance < 0 ? 1 : -1)
    debutGlissement.value = null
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

  onUnmounted(() => { if (arreterEvenements) arreterEvenements(); arreterVotes.forEach(arret => arret()) })
  return { evenements, votes, erreurVote, voteEnCours, carteActive, changerCarte, debutCarrousel, finCarrousel, positionCarte, voter, dateEvenement, debutGlissement }
}
