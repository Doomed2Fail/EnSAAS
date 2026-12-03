# EnSAAS

**EnSAAS** est une application de vote sur les événements étudiants, réalisée dans le cadre d’un travail pratique de développement Web à l’ENSA Safi. Son interface associe Vue.js, un univers pixel art et des cartes de vote inspirées des jeux de cartes.

**Application en ligne : [ensavotes.web.app](https://ensavotes.web.app)**

## Aperçu

### Connexion et carte étudiante

![Page de connexion et recto de la carte étudiante](captures/connexion.png)

### Inscription

![Formulaire d’inscription et lettre des règles du campus](captures/inscription.png)

### Carte de l’équipe

Sur cette capture, le message affiché sous le bouton Google est normal : le compte sélectionné n’appartenait pas au domaine universitaire `@uca.ac.ma`. L’application vérifie le domaine après la sélection du compte et refuse les adresses non autorisées.

![Verso de la carte présentant l’équipe du projet](captures/carte-equipe.png)

### Cartes de vote

![Carrousel des événements et résultat d’un vote](captures/votes.png)

### Profil étudiant

![Espace de modification du profil étudiant](captures/profil.png)

### Version mobile

![Connexion, profil et cartes de vote sur mobile](captures/mobile.svg)

## Fonctionnalités

- Connexion avec un compte Google universitaire ou avec une adresse et un mot de passe.
- Vérification de l’adresse universitaire par courrier électronique pour l’inscription avec mot de passe.
- Accès destiné aux adresses vérifiées du domaine `@uca.ac.ma`.
- Profil étudiant avec nom, prénom et filière, modifiable après connexion.
- Affichage des événements depuis Cloud Firestore sous forme de cartes interactives.
- Vote « Yes » ou « No » limité à une fois par utilisateur et par événement.
- Mise à jour des compteurs en temps réel.
- Interface adaptée aux ordinateurs et aux téléphones.

Le domaine `@uca.ac.ma` ne permet pas à lui seul de distinguer les étudiants de l’ENSA Safi des autres utilisateurs de ce domaine. Les événements de démonstration ne représentent pas nécessairement des événements réels.

## Technologies

- Vue 3 avec Composition API
- Vite
- Firebase Authentication
- Cloud Firestore et règles de sécurité
- Firebase Hosting
- HTML, CSS et JavaScript

## Organisation du code

- `src/components` : les composants de l’en-tête, de la connexion, du profil et des cartes de vote.
- `src/composables` : la logique partagée de l’application, les votes et l’animation de la carte étudiante.
- `src/firebase.js` : la configuration des services Firebase.
- `src/style.css` et `src/theme-ensa.css` : les styles de l’interface.
- `firestore.rules` : les règles d’accès aux données et aux votes.

## Lancer le projet

Prérequis : Node.js et npm, ainsi qu’un projet Firebase configuré avec Authentication et Cloud Firestore.

```bash
npm install
```

Copier `.env.example` vers `.env.local`, puis renseigner les valeurs de l’application Web Firebase et le domaine universitaire autorisé. Activer les méthodes de connexion Google et e-mail/mot de passe dans Firebase Authentication. Créer une base Firestore et adapter les règles dans `firestore.rules` au domaine choisi.

```bash
npm run dev
```

Ouvrir l’adresse indiquée dans le terminal. Pour créer la version de production :

```bash
npm run build
```

## Données Firestore

Chaque document de la collection `events` contient :

| Champ | Type | Description |
| --- | --- | --- |
| `title` | chaîne | Titre de l’événement |
| `description` | chaîne | Présentation de l’événement |
| `date` | chaîne ISO ou Timestamp | Date et heure |
| `yesVotes` | entier | Nombre de votes « Yes », initialisé à 0 |
| `noVotes` | entier | Nombre de votes « No », initialisé à 0 |
| `img` | chaîne | Adresse d’une image, facultative |

Les profils se trouvent dans `etudiants/{uid}`. Chaque vote est enregistré dans `events/{eventId}/votes/{uid}`. Une transaction lie la création du vote à la mise à jour du compteur ; les règles Firestore doivent être publiées pour empêcher un second vote et protéger l’accès aux données.

## Hébergement

Le site utilise Firebase Hosting. Après connexion à Firebase CLI et vérification du projet ciblé :

```bash
npx firebase login
npm run build
npx firebase deploy --only hosting
```

Pour un nouveau projet Firebase, adapter `.firebaserc` et publier séparément les règles Firestore après les avoir vérifiées. La configuration Firebase Web identifie le projet, mais ne remplace pas les règles de sécurité.

## État du projet

L’application a été compilée et déployée sur Firebase Hosting. La connexion Google avec un compte UCA et un premier vote ont été essayés. Les parcours d’inscription par mot de passe, la gestion du profil, les cas de concurrence et l’affichage sur un vrai téléphone restent à vérifier complètement.

## Équipe

- ER-RAFIY Taha Amine
- SADEDDINE Zineb
