// Contenu fourni par Éric (« formation_haccp_pour_claude.txt », 2026-11-28). Ne pas inventer de contenu.

export interface ModuleCours {
  titre: string
  points: string[]
  aRetenir: string
}

export interface QuestionPhoto {
  module: string
  photo: string
  alt: string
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
      'Tenue dédiée : vêtements professionnels propres réservés au travail, chaussures fermées et coiffe (charlotte ou calot) couvrant l’ensemble des cheveux.',
      'Zéro bijou : montres, bagues et bracelets sont strictement interdits ; ongles courts et sans vernis.',
      'En cas de coupure : désinfecter la plaie, poser un pansement bleu détectable et porter impérativement un gant jetable par-dessus.',
    ],
    aRetenir: 'Les mains sont le premier vecteur de contamination des aliments.',
  },
  {
    titre: 'Maîtrise de la chaîne du froid',
    points: [
      'Viandes hachées : +2 °C maximum.',
      'Volailles, abats, préparations de viandes, charcuterie et fromages tranchés : +4 °C maximum.',
      'Produits frais / fromages entiers : respecter la température indiquée par le fabricant (généralement +4 °C à +8 °C).',
      'Surgelés : -18 °C maximum.',
      'Contrôles : vérification systématique des températures à la réception des livraisons et relevés quotidiens des vitrines et chambres froides.',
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
    ],
    aRetenir: 'Un produit sans étiquette ou sans date d’ouverture est non conforme et doit être jeté.',
  },
  {
    titre: 'Nettoyage, Désinfection & Déchets',
    points: [
      'Nettoyer ≠ Désinfecter : nettoyer enlève les salissures visibles (graisses, résidus) ; désinfecter élimine les microbes invisibles.',
      'Protocole : respecter le dosage et le temps de contact indiqués sur le plan de nettoyage.',
      'Machines : démontage, lavage et désinfection quotidiens de la trancheuse, du hachoir et des balances.',
      'Déchets & Cartons : aucun carton de livraison en zone de préparation propre ; poubelles à commande non manuelle fermées et vidées régulièrement.',
    ],
    aRetenir: 'On ne désinfecte jamais efficacement une surface qui n’a pas été nettoyée avant.',
  },
]

const q = (lettres: [string, string, string]) => lettres.map((texte, i) => ({ lettre: 'ABC'[i], texte }))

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
