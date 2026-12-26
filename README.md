# VIFLIX — Ta bibliothèque personnelle de K-Dramas

**VIFLIX** est une application web dédiée aux passionnés de K-Dramas. Elle permet de découvrir des séries coréennes, de constituer sa propre bibliothèque et de suivre son expérience de visionnage dans un espace personnel.

Avec VIFLIX, chaque utilisateur peut organiser ses dramas, suivre sa progression épisode par épisode, enregistrer ses favoris et conserver ses appréciations.

---

## Fonctionnalités

### Découverte

- **Catalogue Top 250 :** explore une sélection de K-Dramas.
- **Recherche TMDB :** retrouve facilement des dramas grâce à la recherche.
- **Ajout personnalisé :** ajoute des séries à ta bibliothèque depuis le catalogue TMDB.
- **Fiches détaillées :** consulte les informations et synopsis des dramas.

### Bibliothèque personnelle

- **Authentification Google :** crée et retrouve ton espace personnel.
- **Gestion des statuts :** organise tes dramas selon leur état de visionnage.
- **Suivi des épisodes :** enregistre ta progression épisode par épisode.
- **Favoris :** retrouve rapidement les dramas que tu apprécies.
- **Notes personnelles :** attribue une note à tes séries.
- **Synchronisation cloud :** retrouve les données de ta bibliothèque grâce à Firebase.

### Expérience utilisateur

- **Interface responsive :** expérience adaptée aux mobiles, tablettes et ordinateurs.
- **Mode sombre :** interface cinématographique et confortable.
- **Navigation fluide :** accès rapide au catalogue, aux fiches et à ta bibliothèque.
- **Optimisation des données :** mise en cache du catalogue et chargement différé des images.

---

## Technologies utilisées

| Technologie                                                      | Utilisation                             |
| ---------------------------------------------------------------- | --------------------------------------- |
| [React](https://react.dev/)                                      | Interface utilisateur                   |
| [Vite](https://vite.dev/)                                        | Environnement de développement et build |
| [Tailwind CSS](https://tailwindcss.com/)                         | Stylisation                             |
| [Firebase Authentication](https://firebase.google.com/docs/auth) | Authentification Google                 |
| [Cloud Firestore](https://firebase.google.com/docs/firestore)    | Stockage et synchronisation des données |
| [React Router](https://reactrouter.com/)                         | Navigation                              |
| [Lucide React](https://lucide.dev/)                              | Icônes                                  |
| [TMDB](https://www.themoviedb.org/)                              | Catalogue et informations des dramas    |

---

## Installation en local

### 1. Cloner le projet

```bash
git clone https://github.com/princejr-dev/viflix.git
cd viflix
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer Firebase

Crée un fichier `.env` à la racine du projet et ajoute les informations de configuration de ton application Firebase :

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_SEOJUN_API_URL=
```

Active également le fournisseur **Google** dans Firebase Authentication.

Configure la clé API TMDB selon la variable utilisée dans le projet.
`VITE_SEOJUN_API_URL` correspond à l'URL de base du backend Seojun (sans
chemin d'endpoint). L'origine de VIFLIX doit également être autorisée dans la
configuration CORS du backend. Aucun secret backend ou Firebase Admin ne doit
être configuré dans le frontend.

### 4. Lancer le serveur de développement

```bash
npm run dev
```

### 5. Générer le build de production

```bash
npm run build
```

---

## Déploiement

VIFLIX est déployé sur **Vercel**.

Les variables d'environnement Firebase et TMDB nécessaires doivent être configurées dans les paramètres du projet Vercel.

---

## API et crédits

Les données relatives aux films et séries proviennent de [The Movie Database (TMDB)](https://www.themoviedb.org/).

VIFLIX utilise l'API TMDB, mais n'est ni approuvé ni certifié par TMDB.

---

## Auteur

Développé par **Prince Jr.**

GitHub : [@princejr-dev](https://github.com/princejr-dev)

---

_VIFLIX — Tes séries, tes règles, ton univers._
