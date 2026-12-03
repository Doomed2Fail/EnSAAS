import { ref, onMounted, onUnmounted } from 'vue'

export function useCarteEtudiante() {
  const angle = ref(0)
  const deplacement = ref(false)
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
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !deplacement.value && temps > reprise) angle.value += ecoule * 0.012
    animation = requestAnimationFrame(animer)
  }

  onMounted(() => { animation = requestAnimationFrame(animer) })
  onUnmounted(() => { cancelAnimationFrame(animation) })

  return { angle, deplacement, commencer, tourner, terminer, retourner, clavier }
}
