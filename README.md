# Portfolio XIAMALI

Portfolio personnel réalisé avec Angular, TypeScript, Sass et GSAP.

La photo de profil est chargée depuis `public/images/head.jpeg`. Les cartes de projets sont des
emplacements à remplacer par des projets réels et leurs dépôts publics. Les icônes de compétences
utilisent des SVG Devicon locaux (licence MIT fournie dans `public/images/skills/LICENSE.devicon`) ;
la scène 3D est réalisée en CSS et animée avec GSAP.

## Démarrage

```bash
npm install
npm start
```

Ouvrir ensuite `http://localhost:4200/`.

## Formulaire de contact

L’application est frontend-only et ne contient pas de backend. Pour activer l’envoi réel vers
`xiamalixl@gmail.com`, créer un service et un modèle EmailJS, puis copier `.env.example` vers `.env`
et renseigner :

- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID`
- `EMAILJS_PUBLIC_KEY`

`npm start` et `npm run build` génèrent la configuration publique utilisée par l’application.
La clé EmailJS publique est destinée au navigateur ; ne placez jamais de clé privée ou
d’identifiants SMTP dans ces variables. Configurez le modèle EmailJS pour envoyer à
`{{to_email}}` (la valeur transmise est `xiamalixl@gmail.com`) et utiliser `{{from_name}}`,
`{{reply_to}}`, `{{subject}}` et `{{message}}`. Limitez les domaines autorisés dans EmailJS pour
réduire les abus. Le formulaire indique qu’il est indisponible tant que ces paramètres ne sont pas
configurés.

## Vérification

```bash
npm run build
npm test -- --watch=false
```
