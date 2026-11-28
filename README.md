# FUL MULTI SERVICES — Application PWA

*Rêvons grand et ensemble.* — React + TypeScript + Tailwind (Vite) · Supabase (PostgreSQL, Auth, Storage, RLS) · n8n (automatisations).

## 1. Architecture
- `src/` : application (pages client dans `pages/`, espace admin/employé dans `admin/`).
- `supabase/migrations/` : `0001_schema.sql` (tables, RLS), `0002_automation_security.sql` (automatisations, audit, stockage), puis `0003_car_requests.sql` (demandes publiques de location de voitures). **À exécuter dans cet ordre.**
- `supabase/functions/` : `admin-create-user` (création de comptes par l'admin) et `assistant` (IA configurable). Les secrets restent côté serveur.
- `tests/rls.test.ts` : 20 tests de sécurité exécutés sur un vrai PostgreSQL. `npm test` pour les relancer.

## 2. Mise en route (une seule fois)
1. Créez un compte sur supabase.com et un projet (région proche de vous). **Ne partagez aucune clé secrète dans un chat.**
2. *SQL Editor* → collez et exécutez `0001_schema.sql`, `0002_automation_security.sql`, puis `0003_car_requests.sql`.
3. *Authentication → URL Configuration* : mettez l'adresse de votre site (ex. `https://app.votredomaine.com`) dans Site URL et Redirect URLs (ajoutez `/reset`).
4. Copiez `.env.example` en `.env` et renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Project Settings → API → clé **anon**, jamais `service_role`).
5. `npm install` puis `npm run dev` (test local) ou `npm run build` (production, dossier `dist/`).
6. **Premier administrateur** : créez votre compte dans l'application, puis dans le SQL Editor :
   `update profiles set role = 'admin' where email = 'votre@email.com';`
7. Connectez-vous → *Profil* → *Espace administrateur* → *Paramètres* : ajoutez les clés `whatsapp` (chiffres avec indicatif, ex. `229XXXXXXXX`), `phone`, `email`, `address`, `hours`. Rien n'est inventé : les blocs s'affichent seulement une fois remplis.
8. Ajoutez vos services (avec la liste de pièces), logements, véhicules, FAQ, témoignages, actualités.

## 3. Déploiement (HTTPS + domaine)
Vercel ou Netlify : importez le dépôt, commande `npm run build`, dossier `dist`, ajoutez les 2 variables `VITE_...`, règle de réécriture « toutes les routes → `/index.html` » (Netlify : fichier `_redirects` avec `/* /index.html 200`). Reliez votre domaine (HTTPS automatique).
Fonctions : `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase functions deploy admin-create-user assistant`.
IA (optionnel) : `npx supabase secrets set AI_API_KEY=... AI_MODEL=<modèle>` (clé du fournisseur choisi). Sans cela l'assistant affiche la FAQ et oriente vers un conseiller.

## 4. Installer sur Android (Chrome)
1. Ouvrez l'adresse de l'application dans **Chrome**.
2. Menu ⋮ (en haut à droite) → **Installer l'application** (ou *Ajouter à l'écran d'accueil*) → **Installer**.
3. L'icône « FUL » apparaît sur l'écran d'accueil ; elle s'ouvre en plein écran. Sur iPhone : Safari → Partager → *Sur l'écran d'accueil*.

## 5. Ce qui marche hors ligne / en ligne
Hors ligne : l'enveloppe de l'application et les images s'ouvrent ; une bannière l'indique. **Nécessite internet** : connexion, envoi de demandes et documents, suivi, notifications. Ce n'est pas une application native.

## 6. n8n (automatisations)
Dans Supabase → *Database → Webhooks*, créez un webhook sur `notifications` (INSERT) vers votre URL n8n. Chaque notification a une `dedupe_key` unique : pas de doublon. Rappels : appelez `select send_appointment_reminders();` toutes les heures (nœud Postgres n8n avec rôle serveur, ou `pg_cron`). L'envoi WhatsApp/e-mail réel doit être configuré dans n8n avec un fournisseur officiel ; mettez ensuite à jour `send_status` (service_role côté n8n). **Tant que ce n'est pas branché, seules les notifications dans l'application fonctionnent.**

## 7. Sauvegardes
Supabase → *Database → Backups* (sauvegardes quotidiennes selon le plan ; PITR en option). Faites un test de restauration avant l'ouverture au public.
