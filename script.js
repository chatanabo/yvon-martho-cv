/* =====================================================================
   CV YVON MARTHO — INTERACTIONS & ANIMATIONS (JavaScript)
   ---------------------------------------------------------------------
   📚 SOMMAIRE
   0. Écran de chargement
   1. Menu burger (mobile)
   2. Ce qui se passe quand on scrolle (header, barre, bouton haut)
   3. Lien du menu "actif" selon la section visible
   4. Apparition des éléments au scroll (.reveal)
   5. Compteurs animés
   6. Ligne de la timeline qui se dessine
   7. Effet "machine à écrire"
   8. Formulaire de contact
   9. Année automatique dans le pied de page

   🧠 NOTIONS UTILISÉES
   • document.getElementById / querySelector / querySelectorAll
       → récupérer des éléments HTML pour agir dessus
   • element.classList.add / remove / toggle
       → ajouter / enlever une classe CSS. C'est LA technique de base :
         le JS change une classe, le CSS s'occupe de l'animation.
   • addEventListener('click' | 'scroll' | 'submit'…, fonction)
       → exécuter une fonction quand un évènement se produit
   • IntersectionObserver
       → être prévenu quand un élément ENTRE dans l'écran (bien plus
         performant que de calculer des positions à chaque scroll)
   ===================================================================== */

// On récupère une seule fois les éléments dont on a besoin souvent.
// "const" = la variable ne sera jamais réassignée.
const header   = document.getElementById('header');
const burger   = document.getElementById('burger');
const navbar   = document.getElementById('navbar');
const progress = document.getElementById('progress-bar');
const toTop    = document.getElementById('to-top');

// L'utilisateur a-t-il demandé "réduire les animations" sur son appareil ?
// matchMedia permet de tester une media query CSS depuis le JS.
const animationsReduites = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ---------------------------------------------------------------------
   0. ÉCRAN DE CHARGEMENT
   "load" se déclenche quand TOUT est chargé (images comprises).
   On attend au minimum 900 ms pour que le logo ait le temps d'être vu,
   puis on ajoute .charge sur <body> → le CSS fait remonter le loader
   et lance les animations de la bannière.
   --------------------------------------------------------------------- */
const debutChargement = performance.now();   // l'heure (en ms) au démarrage du script

function finChargement() {
    const ecoule = performance.now() - debutChargement;
    const attente = Math.max(0, 900 - ecoule);   // reste à attendre pour atteindre 900 ms
    setTimeout(() => document.body.classList.add('charge'), animationsReduites ? 0 : attente);
}

// Si la page est déjà chargée (cas rare), on lance tout de suite ;
// sinon on attend l'évènement "load".
if (document.readyState === 'complete') finChargement();
else window.addEventListener('load', finChargement);

// Sécurité : si une image met trop de temps, on ne bloque pas le visiteur
// plus de 2,5 secondes derrière l'écran de chargement.
setTimeout(() => document.body.classList.add('charge'), 2500);


/* ---------------------------------------------------------------------
   1. MENU BURGER (mobile)
   --------------------------------------------------------------------- */
function fermerMenu() {
    navbar.classList.remove('ouvert');
    burger.classList.remove('actif');
    burger.setAttribute('aria-expanded', 'false');         // pour les lecteurs d'écran
    burger.setAttribute('aria-label', 'Ouvrir le menu');
    document.body.classList.remove('menu-ouvert');         // la page peut de nouveau défiler
}

burger.addEventListener('click', () => {
    // toggle() ajoute la classe si elle est absente, l'enlève sinon,
    // et RENVOIE true si elle est maintenant présente.
    const ouvert = navbar.classList.toggle('ouvert');

    // toggle(classe, condition) : ajoute si condition = true, enlève sinon
    burger.classList.toggle('actif', ouvert);
    document.body.classList.toggle('menu-ouvert', ouvert);

    burger.setAttribute('aria-expanded', ouvert);
    // Opérateur ternaire : condition ? valeurSiVrai : valeurSiFaux
    burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
});

// Quand on clique sur un lien du menu, on referme le menu
navbar.querySelectorAll('a').forEach(lien => lien.addEventListener('click', fermerMenu));

// La touche Échap ferme aussi le menu (bon réflexe d'accessibilité)
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') fermerMenu();
});


/* ---------------------------------------------------------------------
   2. AU DÉFILEMENT (scroll)
   --------------------------------------------------------------------- */
function auScroll() {
    const y = window.scrollY;   // nombre de pixels défilés depuis le haut

    // Header blanc dès qu'on a défilé de 30px
    header.classList.toggle('sticky', y > 30);

    // Bouton "haut" visible après 600px
    toTop.classList.toggle('visible', y > 600);

    // Barre de progression : 0 en haut de page, 1 tout en bas.
    // max = hauteur totale de la page - hauteur de la fenêtre
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? y / max : 0;
    // On modifie le "transform" (template string avec les backticks ` `)
    progress.style.transform = `scaleX(${ratio})`;
}

// { passive: true } dit au navigateur qu'on ne bloquera pas le scroll
// → le défilement reste fluide sur mobile.
window.addEventListener('scroll', auScroll, { passive: true });
auScroll();   // on l'appelle une 1re fois au cas où la page s'ouvre déjà défilée


/* ---------------------------------------------------------------------
   3. LIEN ACTIF DANS LE MENU ("scrollspy")
   On observe chaque section liée au menu. Quand une section passe au
   milieu de l'écran, on souligne le lien correspondant.
   --------------------------------------------------------------------- */
const liens = document.querySelectorAll('.nav-link');

// [...liens] transforme la NodeList en vrai tableau pour utiliser .map()
// l.getAttribute('href') vaut par ex. "#apropos" → querySelector('#apropos')
const sectionsMenu = [...liens]
    .map(l => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);   // retire les éventuels null (section introuvable)

const espion = new IntersectionObserver(entrees => {
    entrees.forEach(entree => {
        if (entree.isIntersecting) {
            const id = '#' + entree.target.id;
            liens.forEach(l => l.classList.toggle('actif', l.getAttribute('href') === id));
        }
    });
}, {
    // rootMargin réduit la "zone de détection" à une fine bande au milieu
    // de l'écran (-45% en haut, -50% en bas) → une seule section active à la fois.
    rootMargin: '-45% 0px -50% 0px'
});
sectionsMenu.forEach(s => espion.observe(s));


/* ---------------------------------------------------------------------
   4. APPARITION DES ÉLÉMENTS AU SCROLL
   --------------------------------------------------------------------- */

// a) Effet cascade : pour chaque conteneur .stagger, on donne à chaque
//    enfant une variable CSS --delai de plus en plus grande (0s, 0.08s…).
//    Le CSS l'utilise dans "transition-delay: var(--delai)".
document.querySelectorAll('.stagger').forEach(groupe => {
    [...groupe.children].forEach((enfant, i) => {
        enfant.style.setProperty('--delai', `${i * 0.08}s`);
    });
});

// b) L'observateur : quand un .reveal entre dans l'écran, on lui ajoute
//    .visible (le CSS fait la transition), puis on arrête de l'observer
//    (l'animation ne se joue qu'une seule fois).
const revealObs = new IntersectionObserver((entrees, obs) => {
    entrees.forEach(entree => {
        if (entree.isIntersecting) {
            entree.target.classList.add('visible');
            obs.unobserve(entree.target);
        }
    });
}, {
    threshold: 0.15,                     // déclenche quand 15% de l'élément est visible
    rootMargin: '0px 0px -40px 0px'      // …et un peu avant le bas de l'écran
});
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));


/* ---------------------------------------------------------------------
   5. COMPTEURS ANIMÉS (0 → 20, 0 → 5…)
   requestAnimationFrame appelle notre fonction à chaque image affichée
   (≈ 60 fois par seconde) → animation fluide.
   --------------------------------------------------------------------- */
function animerCompteur(el) {
    const cible = Number(el.dataset.target);   // lit l'attribut data-target="20"
    const duree = 1800;                        // durée en millisecondes
    const debut = performance.now();

    function etape(maintenant) {
        // t va de 0 (début) à 1 (fin)
        const t = Math.min((maintenant - debut) / duree, 1);
        // "easing" : 1 - (1-t)³ → rapide au début, ralentit à la fin
        const progression = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(cible * progression);
        if (t < 1) requestAnimationFrame(etape);   // on continue tant que ce n'est pas fini
    }
    requestAnimationFrame(etape);
}

const compteurObs = new IntersectionObserver((entrees, obs) => {
    entrees.forEach(entree => {
        if (entree.isIntersecting) {
            animerCompteur(entree.target);
            obs.unobserve(entree.target);
        }
    });
}, { threshold: 0.6 });
document.querySelectorAll('.counter').forEach(c => compteurObs.observe(c));


/* ---------------------------------------------------------------------
   6. LIGNE DE LA TIMELINE QUI SE DESSINE
   --------------------------------------------------------------------- */
const timeline = document.getElementById('timeline');
new IntersectionObserver((entrees, obs) => {
    if (entrees[0].isIntersecting) {
        timeline.classList.add('dessinee');   // le CSS déplie la ligne (scaleY / scaleX)
        obs.disconnect();                     // plus besoin d'observer
    }
}, { threshold: 0.3 }).observe(timeline);


/* ---------------------------------------------------------------------
   7. EFFET "MACHINE À ÉCRIRE"
   On écrit un mot lettre par lettre, on attend, on l'efface, on passe
   au suivant… en boucle. setTimeout rappelle la fonction après "pause" ms.
   --------------------------------------------------------------------- */
const metiers = [
    'Référent Digital',
    'Chef de projet digital',
    'Growth Manager',
    'Graphique designer',
    'Digital Brand Manager',
    'Vibe Développeur IA'
];
const zone = document.getElementById('typewriter');
let iMot = 0;        // index du mot en cours dans le tableau
let iLettre = 0;     // nombre de lettres affichées
let efface = false;  // est-on en train d'effacer ?

function taper() {
    const mot = metiers[iMot];

    iLettre += efface ? -1 : 1;                // +1 lettre en écriture, -1 en effacement
    zone.textContent = mot.slice(0, iLettre);  // slice(0, n) = les n premières lettres

    let pause = efface ? 45 : 90;              // on efface plus vite qu'on écrit

    if (!efface && iLettre === mot.length) {
        // Mot entièrement écrit → on le laisse lisible 1,8 s puis on efface
        pause = 1800;
        efface = true;
    } else if (efface && iLettre === 0) {
        // Mot entièrement effacé → mot suivant (% = modulo, revient à 0 à la fin)
        efface = false;
        iMot = (iMot + 1) % metiers.length;
        pause = 400;
    }

    setTimeout(taper, pause);
}

if (animationsReduites) {
    zone.textContent = metiers[0];   // pas d'animation : on affiche juste le 1er métier
} else {
    setTimeout(taper, 1800);         // démarre après le loader + l'apparition du titre
}


/* ---------------------------------------------------------------------
   8. FORMULAIRE DE CONTACT (envoi direct avec Web3Forms)
   GitHub Pages n'héberge que des fichiers "statiques" : il n'y a pas de
   serveur pour envoyer un email. On confie donc l'envoi à Web3Forms,
   un service gratuit : notre page lui envoie les champs du formulaire
   (requête "fetch"), et LUI t'envoie le mail dans ta boîte.
   Le visiteur reste sur ton site et voit "Message envoyé !".
   --------------------------------------------------------------------- */

// 👉 Ta clé Web3Forms (reçue par mail sur web3forms.com).
//    Cette clé peut être publique sans risque : elle permet seulement
//    d'ENVOYER des messages vers ton adresse, pas de lire ta boîte.
const WEB3FORMS_CLE = '524f27cf-adff-42e5-be2a-313a9da64ebd';

// Adresse de secours : si la clé n'est pas encore mise ou si Web3Forms
// ne répond pas, on retombe sur l'ancienne méthode (ouvrir la messagerie).
const EMAIL_CONTACT = 'blacksonyvon@gmail.com';

const form   = document.getElementById('contactform');
const msg    = document.getElementById('form-msg');
const bouton = form.querySelector('button[type="submit"]');

// Petite fonction pour afficher un message sous le formulaire.
// type = 'ok' (vert) ou 'ko' (rouge), comme les classes du CSS.
function afficher(texte, type) {
    msg.textContent = texte;
    msg.className = `form-msg ${type}`;
}

// Ancienne méthode, gardée en secours : ouvre l'application mail du visiteur.
function envoyerParMessagerie(nom, email, message) {
    // encodeURIComponent transforme les espaces, accents, retours à la ligne…
    // en caractères autorisés dans une URL.
    const sujet = encodeURIComponent(`Contact depuis le site – ${nom}`);
    const corps = encodeURIComponent(`${message}\n\n${nom}\n${email}`);
    window.location.href = `mailto:${EMAIL_CONTACT}?subject=${sujet}&body=${corps}`;
    afficher("Votre messagerie va s'ouvrir avec le message prêt à envoyer. Merci !", 'ok');
}

// "async" permet d'utiliser "await" dedans : on ATTEND la réponse de
// Web3Forms avant de continuer, sans bloquer le reste de la page.
form.addEventListener('submit', async e => {
    // Par défaut, un formulaire recharge la page à l'envoi : on l'en empêche.
    e.preventDefault();

    let valide = true;

    // On vérifie chaque champ OBLIGATOIRE ([required]).
    // (Le piège à robots "botcheck" n'est pas obligatoire : il est ignoré ici.)
    form.querySelectorAll('[required]').forEach(champ => {
        const boite = champ.closest('.inputboite');   // le parent le plus proche avec cette classe
        // checkValidity() utilise les règles HTML : required, type="email"…
        const ok = champ.checkValidity() && champ.value.trim() !== '';
        boite.classList.toggle('erreur', !ok);        // ajoute .erreur si le champ n'est pas OK
        if (!ok) valide = false;
    });

    if (!valide) {
        afficher('Merci de remplir correctement tous les champs.', 'ko');
        return;   // on s'arrête là
    }

    const nom     = form.nom.value.trim();
    const email   = form.email.value.trim();
    const message = form.message.value.trim();

    // Pas encore de clé ? On utilise la méthode de secours.
    if (WEB3FORMS_CLE === 'COLLE_TA_CLE_ICI') {
        envoyerParMessagerie(nom, email, message);
        form.reset();
        return;
    }

    // Pendant l'envoi : on désactive le bouton pour éviter les doubles clics.
    bouton.disabled = true;
    bouton.textContent = 'Envoi en cours…';
    afficher('', '');

    try {
        // fetch() envoie une requête HTTP à Web3Forms.
        // method POST = on ENVOIE des données ; body = les données en JSON.
        const reponse = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                access_key: WEB3FORMS_CLE,
                subject: `Nouveau message depuis ton site – ${nom}`,   // objet du mail que tu recevras
                from_name: 'Site Yvon Martho',
                name: nom,
                email: email,          // Web3Forms le met en "Répondre à" : tu réponds directement au visiteur
                message: message,
                botcheck: form.botcheck.checked   // case invisible : cochée = robot → rejeté
            })
        });
        const resultat = await reponse.json();   // Web3Forms répond { success: true/false, message: "…" }

        if (resultat.success) {
            afficher('Merci ! Votre message a bien été envoyé, je vous réponds très vite.', 'ok');
            form.reset();   // vide le formulaire
        } else {
            // Web3Forms a refusé (clé invalide, spam…) : on propose la messagerie.
            afficher("L'envoi a échoué. Réessayez, ou écrivez-moi à " + EMAIL_CONTACT, 'ko');
        }
    } catch (erreur) {
        // On arrive ici si le réseau est coupé ou si Web3Forms ne répond pas.
        afficher("Problème de connexion. Réessayez, ou écrivez-moi à " + EMAIL_CONTACT, 'ko');
    } finally {
        // "finally" s'exécute dans tous les cas : on réactive le bouton.
        bouton.disabled = false;
        bouton.textContent = 'Envoyer';
    }
});

// Dès qu'on retape dans un champ en erreur, on enlève le rouge
form.querySelectorAll('[required]').forEach(champ =>
    champ.addEventListener('input', () => champ.closest('.inputboite').classList.remove('erreur'))
);


/* ---------------------------------------------------------------------
   9. ANNÉE AUTOMATIQUE
   Plus besoin de modifier "© 2026" chaque année à la main.
   --------------------------------------------------------------------- */
document.getElementById('annee').textContent = new Date().getFullYear();
