// Base : contenu fourni par Éric (« formation_haccp_pour_claude.txt », 2026-11-28).
// Niveau 1 : les 10 questions photo d'Éric, inchangées. Niveau 2 (questions sans photo) et compléments du cours
// rédigés à la demande d'Éric (2026-11-28/29), à valider par lui avant mise en ligne.
// Le corrigé est dupliqué côté serveur (fonction SQL enregistrer_haccp) : le modifier aux deux endroits.

export interface ModuleCours {
  titre: string
  points: string[]
  aRetenir: string
}

export interface QuestionPhoto {
  module: string
  photo?: string
  alt?: string
  question: string
  choix: { lettre: string; texte: string }[]
  bonne: string
  explication: string
}

export const SEUIL_HACCP = 0.8

export const COURS_HACCP: ModuleCours[] = [
  {
    titre: 'Hygiène personnelle & Tenue',
    points: [
      'Lavage des mains obligatoire : à la prise de poste, après chaque passage aux toilettes, après chaque pause, et après avoir touché des cartons, des déchets, de l’argent ou un téléphone.',
      'Bon geste : au lave-mains à commande non manuelle, savon liquide, frotter au moins 30 secondes (paumes, dos, entre les doigts, ongles, poignets), rincer, sécher avec un essuie-mains à usage unique. Jamais sur le tablier.',
      'Les gants ne remplacent pas le lavage des mains : on se lave les mains avant de les enfiler et on les change dès qu’ils sont souillés ou percés, et à chaque changement de produit (cru → cuit, viande → fromage).',
      'Tenue dédiée : vêtements professionnels propres réservés au travail, chaussures fermées et coiffe (charlotte ou calot) couvrant l’ensemble des cheveux.',
      'Zéro bijou : montres, bagues et bracelets sont strictement interdits ; ongles courts et sans vernis.',
      'En cas de coupure : désinfecter la plaie, poser un pansement bleu détectable et porter impérativement un gant jetable par-dessus.',
      'État de santé : diarrhée, vomissements, fièvre, angine ou plaie infectée doivent être signalés au responsable avant la prise de poste. La personne est écartée de la manipulation des denrées tant que le risque persiste.',
    ],
    aRetenir: 'Les mains sont le premier vecteur de contamination des aliments.',
  },
  {
    titre: 'Maîtrise de la chaîne du froid',
    points: [
      'Viandes hachées : +2 °C maximum.',
      'Abats : +3 °C maximum.',
      'Volailles, préparations de viandes (saucisses, brochettes, viandes marinées), charcuterie et fromages tranchés : +4 °C maximum.',
      'Viandes découpées de bœuf, veau, porc, agneau : +7 °C maximum réglementaire, mais la consigne en vitrine du magasin reste +4 °C.',
      'Produits frais / fromages entiers : respecter la température indiquée par le fabricant (généralement +4 °C à +8 °C).',
      'Surgelés : -18 °C maximum.',
      'Contrôles : vérification systématique des températures à la réception des livraisons et relevés quotidiens des vitrines et chambres froides.',
      'Réception : un produit livré hors température, avec un emballage abîmé ou une DLC trop courte est refusé et noté sur le bon de livraison (fiche de non-conformité).',
      'Décongélation : toujours en chambre froide (0 °C à +4 °C), jamais à température ambiante ni dans l’eau. Un produit décongelé ne se recongèle jamais.',
      'Produits cuits au laboratoire : refroidissement rapide de +63 °C à moins de +10 °C en moins de 2 heures (cellule de refroidissement), puis stockage à +3 °C / +4 °C. Le maintien au chaud se fait à +63 °C minimum.',
      'Thermomètre sonde : nettoyé et désinfecté entre chaque produit ; une température « à cœur » se prend au centre du morceau le plus épais.',
    ],
    aRetenir: 'Entre +10 °C et +63 °C, les bactéries se multiplient très rapidement (zone de danger).',
  },
  {
    titre: 'Stockage & Contamination croisée',
    points: [
      'Séparation stricte : ne jamais mélanger produits crus et produits cuits/prêts à consommer (la viande crue ne doit jamais être stockée au-dessus d’un fromage ou d’une charcuterie).',
      'Règle du « rien au sol » : toutes les caisses et bacs doivent être posés sur des étagères ou des caillebotis, jamais directement sur le carrelage.',
      'Protection des produits entamés : tout produit ouvert doit être filmé au contact ou placé dans un bac alimentaire fermé.',
      'Matériel : utiliser des planches et couteaux dédiés (ou nettoyer et désinfecter entre chaque famille de produit).',
      'Marche en avant : les produits et le personnel vont du sale vers le propre (réception → stockage → préparation → vente), sans retour en arrière, ou avec un nettoyage entre deux étapes.',
      'Les principaux microbes à connaître : Salmonelle (volailles, œufs, porc), E. coli (viande hachée de bœuf mal cuite, dangereuse pour les enfants), Listeria (charcuterie, fromages au lait cru, produits tranchés), Staphylocoque (transmis par les mains, le nez, les plaies).',
      'Listeria : contrairement à la plupart des bactéries, elle continue de se multiplier au réfrigérateur. Elle est très dangereuse pour les femmes enceintes, les nouveau-nés, les personnes âgées et fragiles.',
    ],
    aRetenir: 'Un produit propre ne doit jamais croiser un produit sale ou un emballage externe.',
  },
  {
    titre: 'DLC, DDM & Traçabilité',
    points: [
      'DLC (« À consommer jusqu’au ») : date limite impérative. Retrait immédiat dès le dépassement, vente strictement interdite.',
      'DDM (« À consommer de préférence avant le ») : perte possible de goût ou de texture, mais sans danger sanitaire.',
      'Rotation FIFO (Premier entré, premier sorti) : les produits aux dates les plus courtes doivent toujours être placés devant.',
      'Étiquetage secondaire obligatoire : sur chaque produit entamé (meule de fromage, jambon, barquette), coller une étiquette avec la date d’ouverture et la DLC interne.',
      'La DLC secondaire ne dépasse jamais la DLC d’origine du fabricant : on retient toujours la date la plus courte des deux.',
      'Traçabilité : on doit pouvoir retrouver d’où vient chaque produit (fournisseur, n° de lot, étiquette d’origine). Les étiquettes des produits entamés sont conservées jusqu’à la fin de leur vente.',
      'Viande bovine : l’étiquetage indique l’origine (pays de naissance, d’élevage et d’abattage), la catégorie et le numéro de lot ; il doit être visible en vitrine.',
      'Retrait / rappel : en cas d’alerte fournisseur ou de rappel officiel (site Rappel Conso), les produits du lot concerné sont retirés immédiatement, isolés et identifiés « Ne pas vendre ».',
    ],
    aRetenir: 'Un produit sans étiquette ou sans date d’ouverture est non conforme et doit être jeté.',
  },
  {
    titre: 'Nettoyage, Désinfection & Déchets',
    points: [
      'Nettoyer ≠ Désinfecter : nettoyer enlève les salissures visibles (graisses, résidus) ; désinfecter élimine les microbes invisibles.',
      'Protocole : respecter le dosage et le temps de contact indiqués sur le plan de nettoyage.',
      'Les étapes dans l’ordre : 1) débarrasser et racler les déchets, 2) laver au détergent, 3) rincer, 4) désinfecter en respectant le temps de contact, 5) rincer si le produit l’exige, 6) laisser sécher.',
      'Ne jamais mélanger deux produits (par exemple javel et détergent acide) : dégagement de gaz toxique et perte d’efficacité.',
      'Machines : démontage, lavage et désinfection quotidiens de la trancheuse, du hachoir et des balances.',
      'Le plan de nettoyage précise : quoi, qui, quand, comment et avec quel produit. Chaque nettoyage réalisé est enregistré.',
      'Déchets & Cartons : aucun carton de livraison en zone de préparation propre ; poubelles à commande non manuelle fermées et vidées régulièrement.',
    ],
    aRetenir: 'On ne désinfecte jamais efficacement une surface qui n’a pas été nettoyée avant.',
  },
  {
    titre: 'PMS, HACCP & Allergènes',
    points: [
      'Le Plan de Maîtrise Sanitaire (PMS) est le classeur obligatoire du rayon. Il regroupe les bonnes pratiques d’hygiène, le plan HACCP, la traçabilité et la gestion des non-conformités (retraits, rappels). Il est présenté en cas de contrôle.',
      'HACCP signifie « analyse des dangers et maîtrise des points critiques ». Quatre familles de dangers : biologiques (microbes), chimiques (produits de nettoyage), physiques (os, verre, plastique, bijou) et allergènes.',
      'Un point critique (CCP) est une étape où une erreur rend le produit dangereux (par exemple la température de la vitrine du haché). On le surveille, on enregistre le résultat et on applique une action corrective en cas d’écart.',
      'Les enregistrements (relevés de températures, nettoyage, réceptions) se font au moment du contrôle, jamais « de mémoire » après coup. Un relevé non fait ou inventé est une non-conformité.',
      'Allergènes : 14 allergènes majeurs doivent être signalés (dont lait, gluten, œufs, fruits à coque, moutarde, céleri, soja, sulfites). Pour les produits vendus à la coupe, l’information doit être disponible par écrit pour le client (affichage ou classeur).',
      'Exemples au rayon : le lait dans tous les fromages, la moutarde et le céleri dans certaines saucisses et charcuteries, le gluten dans les produits panés ou certaines farces.',
    ],
    aRetenir: 'Ce qui n’est pas écrit n’est pas fait : en contrôle, seuls les enregistrements font foi.',
  },
]

const q = (lettres: [string, string, string]) => lettres.map((texte, i) => ({ lettre: 'ABC'[i], texte }))

// Niveau 1 : questions d'origine d'Éric, ne pas modifier
export const QUIZ_HACCP: QuestionPhoto[] = [
  {
    module: 'Hygiène personnelle', photo: '/haccp/q1-montre-bague.jpg', alt: 'Employé tranchant du jambon avec une montre et une bague',
    question: 'Cette situation au poste de découpe est-elle conforme ?',
    choix: q(['Oui, si la montre a été lavée avec les mains.', 'Non, les bijoux et montres sont strictement interdits.', 'Oui, uniquement si on porte des gants par-dessus.']),
    bonne: 'B',
    explication: 'Les montres et bagues retiennent les bactéries et peuvent tomber dans les aliments. Ils doivent être retirés avant la prise de poste.',
  },
  {
    module: 'Hygiène personnelle', photo: '/haccp/q2-pansement.jpg', alt: 'Main avec un pansement beige classique sans gant manipulant du fromage',
    question: 'Un salarié s’est coupé le doigt et porte ce pansement pour travailler au rayon frais. Quelle est l’erreur ?',
    choix: q(['Il manque un pansement bleu détectable et un gant jetable par-dessus.', 'Il aurait juste dû mettre un deuxième pansement beige.', 'Il n’y a aucune erreur si la plaie ne saigne plus.']),
    bonne: 'A',
    explication: 'En alimentaire, le pansement doit être étanche, de couleur vive (bleu détectable) et impérativement recouvert d’un gant jetable.',
  },
  {
    module: 'Chaîne du froid', photo: '/haccp/q3-vitrine-chaude.jpg', alt: 'Afficheur de vitrine boucherie indiquant +7,4 °C',
    question: 'Vous relevez cette température (+7,4 °C) dans la vitrine de viandes et charcuteries tranchées. Que faites-vous ?',
    choix: q(['Rien, c’est normal en période d’ouverture.', 'Vous alertez immédiatement le responsable et contrôlez la température à cœur des produits.', 'Vous attendez le relevé du soir pour voir si ça redescend.']),
    bonne: 'B',
    explication: 'Les viandes et charcuteries tranchées doivent rester à +4 °C maximum (+2 °C pour le haché). Une dérive à +7,4 °C impose une action corrective immédiate.',
  },
  {
    module: 'Chaîne du froid', photo: '/haccp/q4-reception-palette.jpg', alt: 'Palette de produits frais laissée dans un couloir non réfrigéré',
    question: 'Une livraison de produits frais vient d’arriver. Quelle est la bonne pratique ?',
    choix: q(['La laisser en réserve sèche le temps de finir la mise en rayon.', 'Contrôler la température, l’état des colis et les DLC, puis ranger immédiatement en chambre froide.', 'La ranger en chambre froide sans contrôler la température pour gagner du temps.']),
    bonne: 'B',
    explication: 'Le contrôle à réception (température, intégrité, dates) et la mise au froid rapide évitent toute rupture de la chaîne du froid.',
  },
  {
    module: 'Stockage', photo: '/haccp/q5-caisse-sol.jpg', alt: 'Caisse de viande posée directement sur le sol de la chambre froide',
    question: 'Quel problème d’hygiène apparaît sur cette photo de chambre froide ?',
    choix: q(['La caisse est posée directement au sol.', 'La caisse est trop remplie.', 'Il n’y a aucun problème si le sol a été lavé le matin.']),
    bonne: 'A',
    explication: 'Règle du « rien au sol » : les denrées et caisses doivent toujours être surélevées (étagères ou caillebotis) pour éviter les contaminations et faciliter le nettoyage.',
  },
  {
    module: 'Contamination croisée', photo: '/haccp/q6-cru-dessus-fromage.jpg', alt: 'Viande crue stockée au-dessus d’un plateau de fromage non filmé',
    question: 'Pourquoi ce rangement en chambre froide est-il dangereux ?',
    choix: q(['Le fromage va prendre le froid trop vite.', 'Risque de contamination croisée par écoulement du jus de viande crue sur un produit prêt à consommer.', 'Ce rangement est conforme si la viande est fraîche.']),
    bonne: 'B',
    explication: 'Les produits crus doivent toujours être stockés en bas (ou séparés) et les produits entamés doivent impérativement être filmés ou fermés.',
  },
  {
    module: 'Traçabilité', photo: '/haccp/q7-sans-etiquette.jpg', alt: 'Demi-meule de raclette filmée sans aucune étiquette de date',
    question: 'Cette meule de raclette est bien filmée, mais elle n’a aucune étiquette. Peut-on la vendre ?',
    choix: q(['Oui, si elle a une bonne odeur et un bel aspect.', 'Non, l’étiquetage secondaire (date d’ouverture + DLC interne) est obligatoire.', 'Oui, si un collègue se souvient de la date d’ouverture.']),
    bonne: 'B',
    explication: 'Sans étiquette de traçabilité ni date d’ouverture, la durée de vie du produit ne peut plus être garantie. C’est une non-conformité majeure lors d’un contrôle.',
  },
  {
    module: 'DLC / DDM', photo: '/haccp/q8-dlc-depassee.jpg', alt: 'Barquette de jambon avec une DLC dépassée',
    question: 'Vous trouvez en rayon cette barquette dont la DLC (« À consommer jusqu’au ») est dépassée. Que faites-vous ?',
    choix: q(['Vous la mettez en promotion à -50 % pour la journée.', 'Vous la retirez immédiatement du rayon pour destruction / procédure de casse.', 'Vous la laissez en rayon car un dépassement est toléré.']),
    bonne: 'B',
    explication: 'La vente d’un produit dont la DLC est dépassée est strictement interdite et passible de sanctions immédiates.',
  },
  {
    module: 'Nettoyage & Déchets', photo: '/haccp/q9-cartons-labo.jpg', alt: 'Cartons de livraison empilés à côté du plan de découpe',
    question: 'Pourquoi ces cartons ne doivent-ils pas se trouver dans la zone de découpe ?',
    choix: q(['Ils prennent trop de place pour circuler.', 'Les cartons extérieurs transportent poussières, bactéries et nuisibles : ils sont interdits en zone propre.', 'C’est autorisé tant qu’ils ne touchent pas la viande.']),
    bonne: 'B',
    explication: 'Le décartonnage doit toujours se faire en amont (réserve/zone de réception), jamais dans le laboratoire ou près des denrées nues.',
  },
  {
    module: 'Nettoyage & Déchets', photo: '/haccp/q10-trancheuse.jpg', alt: 'Trancheuse avec résidus de fromage et de gras autour de la lame',
    question: 'En fin de service, comment doit être entretenue cette trancheuse ?',
    choix: q(['Un simple coup de chiffon humide sur la lame suffit.', 'Débranchée, démontée, nettoyée au détergent, rincée, puis désinfectée en respectant le temps de contact.', 'Uniquement pulvérisée avec du désinfectant sans enlever les résidus.']),
    bonne: 'B',
    explication: 'Les résidus de gras protègent les bactéries (notamment la Listeria). Le nettoyage mécanique préalable est indispensable avant toute désinfection.',
  },
]

// Niveau 2 : cas pratiques approfondis
export const QUIZ_HACCP_N2: QuestionPhoto[] = [
  {
    module: 'Hygiène personnelle',
    question: 'Un collègue a eu des vomissements et de la diarrhée cette nuit. Il se sent mieux et veut tenir le rayon à la coupe. Que doit-il faire ?',
    choix: q(['Travailler normalement, mais avec des gants jetables.', 'Prévenir son responsable avant la prise de poste : il doit être écarté de la manipulation des denrées.', 'Se laver les mains deux fois plus souvent que d’habitude.']),
    bonne: 'B',
    explication: 'Les troubles digestifs peuvent venir de microbes transmissibles aux aliments (norovirus, salmonelle). Le salarié doit le signaler et être écarté des denrées ; les gants ou un lavage plus fréquent ne suffisent pas.',
  },
  {
    module: 'Chaîne du froid',
    question: 'Quelle est la température maximale de conservation des abats (foie, rognons, cœur) ?',
    choix: q(['+2 °C', '+3 °C', '+4 °C']),
    bonne: 'B',
    explication: 'Les abats se conservent à +3 °C maximum. À retenir : haché +2 °C, abats +3 °C, volailles et préparations de viandes +4 °C, surgelés -18 °C.',
  },
  {
    module: 'Chaîne du froid',
    question: 'Un rôti de porc vient d’être cuit au laboratoire pour être vendu froid en tranches. Comment le refroidir ?',
    choix: q(['Le laisser tiédir sur le plan de travail jusqu’au soir avant de le mettre au froid.', 'Le mettre directement dans la vitrine réfrigérée à côté des autres produits.', 'En cellule de refroidissement : passer de +63 °C à moins de +10 °C en moins de 2 heures.']),
    bonne: 'C',
    explication: 'Un refroidissement lent fait traverser au produit la zone de danger (+10 °C / +63 °C), où les bactéries se multiplient. Le mettre chaud en vitrine réchaufferait aussi les autres produits.',
  },
  {
    module: 'Chaîne du froid',
    question: 'Vous devez décongeler des pièces de viande pour la vente du lendemain. Quelle est la bonne méthode ?',
    choix: q(['En chambre froide entre 0 °C et +4 °C, sans jamais recongeler ce qui n’est pas vendu.', 'À température ambiante au laboratoire, cela va plus vite.', 'Dans un bac d’eau tiède, puis recongeler ce qui reste en fin de journée.']),
    bonne: 'A',
    explication: 'La décongélation se fait au froid pour que la surface ne passe jamais en zone de danger. Un produit décongelé ne se recongèle jamais.',
  },
  {
    module: 'Microbiologie',
    question: 'Pourquoi la Listeria est-elle particulièrement redoutée au rayon charcuterie-fromage à la coupe ?',
    choix: q(['Parce que le froid la détruit, il suffit donc de bien réfrigérer.', 'Parce qu’elle continue de se multiplier au réfrigérateur et qu’elle est très dangereuse pour les femmes enceintes et les personnes fragiles.', 'Parce qu’elle ne concerne que les plats cuisinés servis chauds.']),
    bonne: 'B',
    explication: 'La Listeria résiste au froid et se développe lentement même à +4 °C. Le nettoyage de la trancheuse, le respect des DLC et la protection des produits entamés sont les vraies barrières.',
  },
  {
    module: 'Microbiologie',
    question: 'Un client achète de la viande hachée de bœuf pour son jeune enfant. Quel conseil lui donnez-vous ?',
    choix: q(['La servir saignante, c’est plus tendre pour un enfant.', 'Aucune précaution : la viande hachée minute est sans risque.', 'La faire bien cuire à cœur, à cause du risque de bactérie E. coli dangereuse pour les enfants.']),
    bonne: 'C',
    explication: 'Le hachage répartit dans toute la viande les bactéries présentes en surface. Pour les enfants et les personnes fragiles, la viande hachée doit être cuite à cœur.',
  },
  {
    module: 'DLC / DDM',
    question: 'Vous entamez un jambon dont la DLC du fabricant est dans 2 jours. La règle interne donne 5 jours après ouverture. Quelle DLC écrivez-vous sur l’étiquette ?',
    choix: q(['La date d’ouverture + 5 jours, comme le prévoit la règle interne.', 'Aucune date, car le jambon est filmé.', 'La DLC du fabricant (dans 2 jours), car on garde toujours la date la plus courte.']),
    bonne: 'C',
    explication: 'La DLC secondaire ne peut jamais dépasser la DLC d’origine. On inscrit toujours la date la plus courte des deux.',
  },
  {
    module: 'Traçabilité',
    question: 'Le fournisseur annonce un rappel sur un lot de saucisson que vous avez en rayon. Que faites-vous ?',
    choix: q(['Retirer immédiatement tous les produits du lot, les isoler avec la mention « Ne pas vendre » et prévenir le responsable.', 'Finir de vendre le stock en vitrine et retirer seulement les cartons en réserve.', 'Retirer uniquement les produits qui ont un aspect douteux.']),
    bonne: 'A',
    explication: 'Un rappel concerne tout le lot, quel que soit l’aspect des produits. Le numéro de lot sur l’étiquette conservée permet d’identifier exactement ce qui doit être retiré.',
  },
  {
    module: 'PMS & HACCP',
    question: 'Le relevé de température de la vitrine n’a pas été fait mardi. Jeudi, un collègue propose de le remplir « de mémoire ». Que faites-vous ?',
    choix: q(['On ne remplit jamais un relevé après coup : on signale l’oubli au responsable et on fait les prochains relevés à l’heure.', 'On le remplit avec la température habituelle, l’inspecteur ne verra pas la différence.', 'On recopie le relevé du lundi, la vitrine n’a pas changé.']),
    bonne: 'A',
    explication: 'Un enregistrement du PMS doit refléter un contrôle réellement fait au moment indiqué. Un relevé inventé est une faute grave en cas de contrôle ; un oubli signalé se corrige.',
  },
  {
    module: 'Allergènes',
    question: 'Une cliente demande si une saucisse vendue à la coupe contient de la moutarde, car elle y est allergique. Que faites-vous ?',
    choix: q(['Vous lui dites que non, la moutarde est rare dans les saucisses.', 'Vous lui conseillez de demander au fabricant par téléphone.', 'Vous consultez la fiche produit ou le classeur allergènes du rayon avant de répondre, sans jamais deviner.']),
    bonne: 'C',
    explication: 'La moutarde fait partie des 14 allergènes majeurs. Pour les produits à la coupe, l’information doit être disponible par écrit au rayon. Une réponse au hasard peut provoquer une réaction grave.',
  },
]

export interface NiveauHaccp { niveau: number; titre: string; description: string; questions: QuestionPhoto[] }

export const NIVEAUX_HACCP: NiveauHaccp[] = [
  { niveau: 1, titre: 'Niveau 1 · Les fondamentaux', description: 'Quiz photo : les bons réflexes au rayon.', questions: QUIZ_HACCP },
  { niveau: 2, titre: 'Niveau 2 · Expert', description: 'Cas pratiques : températures, microbes, traçabilité, PMS et allergènes. Débloqué après le niveau 1.', questions: QUIZ_HACCP_N2 },
]
