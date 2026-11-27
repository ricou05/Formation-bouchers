# Formation Bouchers

Application web (mobile et tablette en priorité) pour interroger, noter et former les bouchers sur 4 modules :
Raclette, Fondue savoyarde, Fondue bourguignonne, Pierrade.

- **Employé** : se connecte avec son prénom + un code PIN à 4 chiffres, passe un test de module (10 questions) ou le test
  complet (20 questions, 5 par module), voit sa note sur 20, la réussite par module, ses erreurs avec la fiche de formation,
  suit un parcours de révision et un quiz de rattrapage, gagne un badge par module validé.
- **Gérant** : gère les employés, la banque de questions (import CSV/XLSX, ajout, modification, désactivation, export CSV),
  le seuil de validation (15/20 par défaut) et consulte le tableau de bord (notes, moyennes, évolution, modules validés,
  questions les plus ratées, historique détaillé, export CSV, alerte après 30 jours sans test).
- **Répétition espacée** : une question ratée revient automatiquement dans les tests à J+3 puis J+7, jusqu'à deux bonnes
  réponses consécutives. Le quiz de rattrapage immédiat ne compte pas pour ce suivi.

Les questions viennent **uniquement** du fichier fourni par le gérant. Seules les lignes au statut « Validée » sont importées.

## Mise en place

### 1. Supabase
1. Créez un projet sur https://supabase.com.
2. *SQL Editor > New query* : collez le contenu de `supabase/schema.sql`, puis *Run*.
3. *Authentication > Sign In / Providers* : désactivez « Allow new users to sign up » (les comptes employés sont créés par le gérant).
4. *Authentication > Users > Add user* : créez le compte du gérant (e-mail + mot de passe, cochez « Auto Confirm User »).
5. Dans le SQL Editor : `select public.promouvoir_gerant('email-du-gerant@exemple.fr', 'Prénom');`
6. *Project Settings > API* : notez l'URL du projet et la clé `anon` `public`.

### 2. Vercel
1. Importez ce dépôt GitHub dans Vercel (framework détecté : Vite).
2. Variables d'environnement : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
3. Déployez.

### 3. Premiers pas
1. Connectez-vous dans « Espace gérant ».
2. *Questions* > *Importer un fichier* : choisissez la banque (CSV ou XLSX, colonnes
   `N° | Module | Question | Réponse A | Réponse B | Réponse C | Réponse D | Bonne réponse | Explication (fiche de formation) | Type | Niveau | Source | Statut`).
   Un N° déjà connu met la question à jour ; une question qui n'est plus « Validée » est désactivée.
3. *Employés* : ajoutez chaque boucher avec un prénom et un PIN.

## Développement
```bash
npm install
cp .env.example .env.local   # puis renseignez les deux variables
npm run dev
npm test                     # tests unitaires (tirage, notes, import)
npx vite-node scripts/analyser-banque.ts banque.xlsx   # contrôle d'un fichier avant import
```

## Sécurité
- RLS activé sur toutes les tables : un employé ne lit que ses propres tests, réponses et révisions ; seul le gérant
  modifie les questions, les employés et le seuil.
- Les tests sont enregistrés par la fonction `enregistrer_test()`, qui recalcule la correction côté serveur.
- Le PIN à 4 chiffres est un choix de simplicité pour un usage en magasin ; les tentatives de connexion sont limitées par Supabase.
