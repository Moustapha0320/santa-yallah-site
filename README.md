# Santa Yallah — site vitrine

Site vitrine bilingue (français / anglais) de **Santa Yallah**, entreprise familiale de la famille NDAO qui produit des bananes à Tambacounda, au Sénégal.

Le site est **100 % statique** : HTML, CSS et JavaScript, sans framework ni étape de compilation. Le dossier se dépose tel quel chez n'importe quel hébergeur.

> **État actuel** : les images générées par IA ont été retirées (archivées dans `_images-ia-archive/`). Le site affiche des **emplacements neutres** en attendant les vraies photos décrites dans **[IMAGES-A-FOURNIR.md](IMAGES-A-FOURNIR.md)**.
>
> **À faire avant la mise en ligne** : intégrer les vraies photos et remplacer le **domaine provisoire** `https://www.example.com`. Voir [Ce qui reste provisoire](#ce-qui-reste-provisoire).

---

## Structure du projet

```
/index.html               Page française (lang="fr")
/en/index.html            Page anglaise (lang="en")
/assets/css/style.css     Feuille de styles commune aux deux langues
/assets/js/main.js        Script commun, sans dépendance
/assets/brand/            Fichiers du logo fournis par le client (SVG)
/img/src/                 Vraies photos à déposer ici (voir IMAGES-A-FOURNIR.md)
/img/*.webp               Versions optimisées générées par le script (ne pas modifier à la main)
/tools/optimize_images.py Script de génération des images (Python + Pillow)
/tools/build_brand_assets.py  Script de génération des icônes et de og-image.jpg
/favicon.svg              Icône d'onglet (version claire et version pour onglet sombre)
/favicon.ico              Icône d'onglet de secours (16, 32 et 48 px)
/apple-touch-icon.png     Icône iPhone / iPad (180 px)
/icon-192.png, /icon-512.png, /icon-maskable-512.png  Icônes Android / écran d'accueil
/site.webmanifest         Nom, couleurs et icônes du site pour les mobiles
/og-image.jpg             Image de partage sur les réseaux sociaux (1200 × 630)
/robots.txt               Consignes pour les moteurs de recherche
/sitemap.xml              Plan du site (FR + EN)
/IMAGES-A-FOURNIR.md      Inventaire des emplacements photo, checklist qualité, registre des crédits
/README.md                Ce fichier
/.gitignore               Exclut l'archive des images IA
/_images-ia-archive/      Images générées par IA retirées du site (archive locale, à ne pas publier)
```

Sections de la page, dans l'ordre : Accueil · Présentation · Engagements et valeurs · Production (avec la frise interactive) · Équipements · Offres · Équipe · Galerie (masquée pour l'instant, faute de photos) · Partenaires · Contact · pied de page.

---

## Tester en local

Depuis le dossier du site :

```bash
python3 -m http.server 8000
```

Puis ouvrez <http://localhost:8000/> (français) et <http://localhost:8000/en/> (anglais).

Passez par ce petit serveur plutôt que d'ouvrir `index.html` en double-cliquant : en `file://`, le lien vers la version anglaise (`en/`) ouvre un dossier au lieu de la page.

---

## Remplacer les photos

En attendant les vraies photos, chaque emplacement est un bloc `<div class="ph">`. Il porte le nom du fichier attendu (`data-file`), le texte alternatif prévu (`data-alt-text`) et l'attribut `sizes` d'origine (`data-sizes`). Une fois les photos déposées et le script lancé, ces blocs seront remplacés par de vraies balises `<img>` avec `srcset`, et les textes alternatifs vérifiés d'après les photos réelles.

1. Choisissez les photos à l'aide de **[IMAGES-A-FOURNIR.md](IMAGES-A-FOURNIR.md)** : emplacement, sujet, ratio, taille minimale et checklist de qualité.
2. Déposez chaque photo dans `img/src/` sous **exactement** le nom indiqué (ex. `img/src/06-frise-plantation.jpg`).
3. Installez Pillow (une seule fois), puis lancez le script :
   ```bash
   python3 -m pip install Pillow
   python3 tools/optimize_images.py
   ```
   Pour chaque photo, le script crée `img/<nom>-640.webp`, `-1280.webp` et `-1920.webp`. Il n'agrandit jamais une photo : il crée toujours les trois fichiers, au besoin à la taille d'origine. Il signale les photos trop petites ou mal proportionnées. Les images déjà à jour ne sont pas recalculées ; ajoutez `--force` pour tout refaire, et `--quality 80` pour changer la qualité (76 par défaut).
4. Si la nouvelle photo ne montre pas exactement ce que décrit son texte alternatif (`alt`), corrigez cet `alt` dans `index.html` **et** `en/index.html`.
5. Notez l'auteur, le lien et la licence de chaque photo dans le registre de IMAGES-A-FOURNIR.md. Si une licence exige un crédit, activez la ligne « Crédits photos » du pied de page : elle est déjà prête en commentaire dans les deux pages.

Une fois les vraies photos intégrées, en remplacer une plus tard ne demandera plus de modifier le HTML : il suffira de changer le fichier dans `img/src/` et de relancer le script.

---

## Logo, icônes et image de partage

Le logo vient des fichiers du client, dans `assets/brand/` :

- **Menu et pied de page** : `logo-horizontal-fond-sombre.svg`, intégré en SVG dans la page. Ses tracés sont définis une seule fois (`<symbol id="logo-santa-yallah">` dans le bloc SVG en haut de `<body>`), puis affichés dans le menu et le pied de page avec `<use>`, accompagnés de `aria-label="Santa Yallah"`.
- **Icônes, manifeste et image de partage** : générés par un script à partir de `symbole-petit.svg`, `icone-app.svg` et du logo horizontal.

Si le logo change, remplacez les fichiers dans `assets/brand/` **en gardant les mêmes noms**, puis :

```bash
python3 -m pip install cairosvg Pillow   # une seule fois
python3 tools/build_brand_assets.py
```

Le script régénère `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `site.webmanifest` et `og-image.jpg`. L'image de partage est dessinée par Google Chrome (installé sur l'ordinateur), avec la police des titres du site. Sans Chrome, ajoutez `--skip-og`.

Le logo du menu et du pied de page est copié dans les deux pages HTML : en cas de nouveau logo horizontal, remplacez aussi les tracés du `<symbol id="logo-santa-yallah">` dans `index.html` et `en/index.html`.

L'image de partage `og-image.jpg` porte le slogan en français. Elle sert aussi à la page anglaise, comme demandé.

---

## Modifier les textes

Les textes sont directement dans le HTML :

- **Français** : `index.html`
- **Anglais** : `en/index.html`

Toute modification doit être faite **dans les deux fichiers**. Les deux pages ont exactement la même structure : cherchez le même bloc dans l'autre langue.

Points d'attention :

- **Titres et descriptions pour Google et les réseaux sociaux** : en haut de chaque page (`<title>`, `meta name="description"`, balises `og:` et `twitter:`).
- **Textes des photos** : attributs `alt` et légendes `<figcaption>`.
- **Frise** : chaque étape a un libellé court dans la barre d'étapes (`tl-label`) et un titre et un texte complets dans son panneau (`tl-panel`).
- **Messages du JavaScript** : messages d'erreur du formulaire, « Photo 3 sur 7 », « Ouvrir le menu »… Ils sont dans l'objet `STRINGS` en haut de `assets/js/main.js`, avec une partie `fr` et une partie `en`. Le script choisit la langue d'après `<html lang="…">`.
- **Identifiants de section** : chaque section a un `id` (`#presentation` en français, `#about` en anglais…) et un attribut `data-alt` qui donne l'`id` correspondant dans l'autre langue. Le bouton FR | EN s'en sert pour conserver la section en cours. Si vous renommez un `id`, mettez à jour le menu, le pied de page et le `data-alt` de l'autre page.

---

## Adresse email du formulaire

Le site n'a pas de serveur. Quand on valide le formulaire, il vérifie les champs, puis **ouvre la messagerie du visiteur** avec un email prêt à envoyer :

- objet du type « [Site web] Partenariat – Nom » (« [Website] … » sur la page anglaise) ;
- corps reprenant le nom, l'email, le téléphone, le type de demande et le message.

Le site affiche ensuite « Votre messagerie va s'ouvrir avec le message prêt à envoyer », avec un bouton **Copier le message** et l'adresse écrite en clair. C'est utile pour les visiteurs qui n'ont pas de logiciel de messagerie, par exemple ceux qui utilisent Gmail dans leur navigateur. Le site n'affiche jamais « Message envoyé », puisqu'il ne peut pas le savoir.

L'adresse de destination est **`baawa2021@gmail.com`**. Pour la changer, remplacez-la partout dans `index.html` **et** `en/index.html` (rechercher / remplacer) : formulaire (`action` et `data-email`), cartes de contact, message de confirmation, pied de page et données structurées.

Pour recevoir les messages **sans passer par la messagerie du visiteur**, il faudra un service de formulaires (Netlify Forms, Formspree…). Cette évolution n'est pas incluse ici.

---

## Mettre en ligne

### Netlify (le plus simple)

1. Créez un compte sur <https://app.netlify.com>.
2. **Add new site → Deploy manually**, puis glissez-déposez **le dossier du site entier**.
3. Aucune commande de build, aucun dossier de publication particulier : c'est la racine.
4. Branchez le nom de domaine du client (Domain settings), puis remplacez le domaine provisoire (voir plus bas).

Vercel fonctionne de la même façon : « Other » comme framework, sans commande de build.

### Hébergement de test actuel (GitHub + Vercel)

Pendant la suite des modifications, le site est publié depuis un **dépôt GitHub privé**, importé dans Vercel. Chaque envoi (`git push`) sur la branche `main` redéploie le site automatiquement.

Le fichier `vercel.json` est réglé **pour cette phase de test** :

- `X-Robots-Tag: noindex, nofollow` : les moteurs de recherche n'indexent pas le site de test. **À retirer au lancement**, sinon le vrai site ne sera jamais référencé.
- Redirections vers l'accueil pour les fichiers internes (`*.md`, `tools/`, `img/src/`) : ils sont dans le dépôt mais ne doivent pas être consultables en ligne.
- `trailingSlash` : `/en` redirige vers `/en/`, pour que les liens relatifs de la page anglaise fonctionnent.

Les dossiers `_images-ia-archive/` et `_a-verifier/` sont exclus du dépôt par `.gitignore` : ils restent seulement sur votre ordinateur.

### Hébergement classique (mutualisé, FTP)

Envoyez **tout le contenu du dossier** dans le dossier public de l'hébergement (souvent `www/` ou `public_html/`), en conservant l'arborescence. Les dossiers `img/src/` (photos originales), `assets/brand/` (fichiers source du logo) et `tools/` ne sont pas nécessaires en ligne ; vous pouvez ne pas les envoyer. **N'envoyez jamais `_images-ia-archive/`** : c'est une archive locale, et elle est aussi exclue de Git par `.gitignore`. Pour un dépôt Netlify par glisser-déposer, retirez-la du dossier envoyé.

Si l'hébergeur le permet, activez la **compression gzip/brotli** et un **cache navigateur** pour `img/` et `assets/`. Cela améliore nettement le score Lighthouse.

### Remplacer le domaine provisoire

Le domaine `https://www.example.com` est utilisé dans :

- `index.html` et `en/index.html` : lien canonique, `hreflang`, `og:url`, `og:image`, `twitter:image`, données structurées JSON-LD ;
- `robots.txt` et `sitemap.xml`.

Sur macOS ou Linux, depuis le dossier du site (remplacez `www.mon-domaine.sn` par le vrai domaine) :

```bash
grep -rl "www.example.com" --include="*.html" --include="*.xml" --include="*.txt" . \
  | xargs sed -i.bak "s#https://www.example.com#https://www.mon-domaine.sn#g"
find . -name "*.bak" -delete
```

---

## Ce qui reste provisoire

| Élément | État | Où le changer |
|---|---|---|
| **Photos** | **18 images sur 25 en place** : cinq images générées par IA (hero, présentation, irrigation de l'étape 4, mûrissement — utilisée à la fois dans la frise et dans Équipements —, case 19 de la galerie), la photo du Zimbabwe reprise pour la production (n° 03), plus 10 photos d'illustration libres de droits venant de Wikimedia Commons, dans la frise et les blocs irrigation solaire et chaîne du froid (la photo des camions frigorifiques sert deux fois : étape 10 de la frise et bloc Équipements). Les 7 autres emplacements (l'équipe et 6 cases de la galerie) sont masqués en attendant de vraies photos : plus aucun bloc vide n'est visible. Les images IA d'avant sont dans `_images-ia-archive/`. | Voir IMAGES-A-FOURNIR.md (état d'avancement), puis `img/src/` et `python3 tools/optimize_images.py` |
| **Image du hero** | Image **générée par IA**, fournie par le propriétaire du site (exception assumée à la règle « pas d'IA »). Elle fait 1672 px de large, sous les 2400 px conseillés. À remplacer de préférence par une vraie photo de la bananeraie. Son cadrage se règle avec `object-position` (règle `.hero-media img`). | `img/src/01-hero-bananeraie.jpg` puis le script |
| **Photo de l'équipe** | **Cadre masqué** (attribut `hidden` sur le bloc `.framed` de la section Équipe) en attendant une vraie photo de l'équipe : pas de photo d'inconnus présentés comme l'équipe. Le texte passe en pleine largeur grâce à une règle CSS `.team:has(> .framed[hidden])`, qui se désactive seule quand `hidden` est retiré. | `img/src/18-equipe.jpg`, puis retirer `hidden` dans `index.html` et `en/index.html` |
| **Galerie** | **Masquée** faute de photos : attribut `hidden` sur la section, liens « Galerie » du menu et du pied de page mis en commentaire. Pour la réafficher, retirer `hidden` et décommenter ces liens dans les deux pages. | `index.html` et `en/index.html` |
| **Domaine** | `https://www.example.com` | Voir « Remplacer le domaine provisoire » |
| **Crédits photos** | **Actifs** dans le pied de page : ils sont obligatoires pour les licences CC BY et CC BY-SA. Mettez-les à jour à chaque photo ajoutée ou retirée. | Bloc `photo-credits` de `index.html` et `en/index.html`, registre dans IMAGES-A-FOURNIR.md |

---

## Notes techniques

- **Polices** : Bricolage Grotesque (titres) et Figtree (texte), chargées depuis Google Fonts avec `display=swap` et `preconnect`, sans bloquer l'affichage.
- **CSS et JS** : un seul fichier de chaque, commun aux deux langues. Le JavaScript est chargé avec `defer`. La feuille de styles est volontairement chargée normalement : elle est légère (≈ 9 Ko compressée) et la charger en différé ferait apparaître la page sans mise en forme pendant un instant.
- **Images** : toutes en WebP avec `srcset`, `sizes`, `width` et `height` (pas de décalage à l'affichage), `loading="lazy"` et `decoding="async"`. Seule exception, la photo de l'accueil : préchargée, `fetchpriority="high"`, sans chargement différé.
- **Sans JavaScript**, tout reste lisible : la frise s'affiche en liste, le menu reste visible et le formulaire s'ouvre dans la messagerie via son attribut `action`.
- **Animations** : apparitions douces au défilement. Elles sont désactivées si le visiteur a demandé à réduire les animations (`prefers-reduced-motion`).
- **Accessibilité** : lien d'évitement « Aller au contenu », focus visible partout, menu mobile utilisable au clavier (Échap pour fermer). La frise suit le modèle d'onglets (`tablist`/`tab`/`tabpanel`, flèches du clavier). La lightbox utilise `<dialog>` (focus piégé puis rendu à la vignette). Les erreurs du formulaire sont reliées à leur champ. Cibles tactiles de 44 px minimum, champs de saisie en 16 px.
- **Référencement** : titre et description par langue, `hreflang` réciproques, Open Graph et Twitter (image `og-image.jpg`), données structurées `Organization` / `LocalBusiness` limitées au nom, à la ville, au pays, à l'email et au logo.

### Résultats Lighthouse (mobile)

Mesurés en local le 29/11/2026 avec Lighthouse 12, **avec les anciennes images IA**, sur un serveur de test qui imite un hébergeur (compression gzip et cache). Médiane de 3 passages. À refaire une fois les vraies photos intégrées :

| Page | Performance | Accessibilité | Bonnes pratiques | SEO |
|---|---|---|---|---|
| Français | 93 | 100 | 100 | 100 |
| Anglais | 90 | 100 | 100 | 100 |

Le score de performance varie d'un passage à l'autre (de 86 à 98). Avec le serveur Python de base, sans compression, il est plus bas (environ 77 à 86). Une fois le site en ligne, refaites la mesure sur <https://pagespeed.web.dev/>.
