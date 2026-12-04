import type { Oeuvre } from '../interieur/types';

/**
 * Les œuvres du Louvre : réussites futures imaginées (feuille 4 du tableur « Brainstorming contenus musées »).
 * Les notes éditoriales de l'équipe (« à préciser », « devra être défini ») ont été retirées des textes publiés.
 */
export const OEUVRES_LOUVRE: readonly Oeuvre[] = [
  {
    slug: 'premiere-colonie-lunaire',
    annee: 2038,
    domaine: 'physique',
    titre: 'Installation de la première colonie lunaire',
    resume: 'Les premiers habitants s’installent durablement sur la Lune.',
    description:
      'Une équipe internationale établit une première colonie habitée sur la Lune, avec des installations permettant d’y vivre et d’y travailler sur la durée.',
  },
  {
    slug: 'premiere-femme-sur-la-lune',
    annee: 2029,
    domaine: 'physique',
    titre: 'Retour de l’humain sur la Lune et premier pas d’une femme',
    resume: 'Une femme marche pour la première fois sur la Lune, lors du retour des équipages humains.',
    description:
      'Une mission habitée ramène des astronautes sur la Lune. Parmi eux, une femme devient la première à marcher sur sa surface.',
  },
  {
    slug: 'nouvelle-forme-energie',
    annee: 2043,
    domaine: 'physique',
    titre: 'Découverte d’une nouvelle forme d’énergie',
    resume: 'Une nouvelle source d’énergie ouvre une voie inédite pour produire de l’électricité.',
    description:
      'Des scientifiques découvrent et démontrent une forme d’énergie jusqu’alors inconnue. Des recherches établissent comment la mesurer et l’utiliser.',
  },
  {
    slug: 'jeux-olympiques-multicontinentaux',
    annee: 2030,
    domaine: 'sport',
    titre: 'Premiers Jeux olympiques organisés sur plusieurs continents',
    resume: 'Des villes de plusieurs continents accueillent simultanément les épreuves olympiques.',
    description:
      'Pour la première fois, les Jeux olympiques se déroulent en même temps dans plusieurs pays et sur plusieurs continents, grâce à une organisation commune.',
  },
  {
    slug: 'competition-sportive-lunaire',
    annee: 2046,
    domaine: 'sport',
    titre: 'Première compétition sportive officielle sur la Lune',
    resume: 'Des athlètes disputent une compétition officielle sur la Lune.',
    description:
      'Une fédération organise la première compétition sportive officielle sur la Lune, avec des épreuves adaptées à la gravité lunaire.',
  },
  {
    slug: 'plus-grand-concert-histoire',
    annee: 2040,
    domaine: 'musique',
    titre: 'Plus grand concert de l’histoire humaine',
    resume: 'Un concert rassemble le plus vaste public jamais réuni autour d’un même événement musical.',
    description:
      'Un événement musical, retransmis à l’échelle mondiale, établit un record d’audience. Le record est défini selon un critère vérifiable, comme le nombre de spectateurs simultanés.',
  },
  {
    slug: 'roman-le-plus-vendu',
    annee: 2035,
    domaine: 'littérature et BD',
    titre: 'Roman le plus vendu de l’histoire',
    resume: 'Un roman dépasse tous les records historiques de ventes.',
    description:
      'Un roman atteint le plus grand nombre de ventes jamais enregistré. Le chiffre et la méthode de comptage sont documentés à l’échelle internationale.',
  },
  {
    slug: 'nouveau-genre-litteraire',
    annee: 2036,
    domaine: 'littérature et BD',
    titre: 'Nouveau genre littéraire mondialement populaire',
    resume: 'Un nouveau genre littéraire se diffuse auprès de lecteurs du monde entier.',
    description:
      'Des auteurs créent une forme littéraire nouvelle, reprise par de nombreux écrivains et adoptée par un large public dans plusieurs pays.',
  },
  {
    slug: 'iter-etape-fusion',
    annee: 2028,
    domaine: 'technologie',
    titre: 'ITER franchit une étape décisive dans la maîtrise de la fusion',
    resume: 'ITER réalise une avancée majeure dans les expériences de fusion nucléaire.',
    description:
      'Le projet ITER atteint une étape expérimentale importante qui améliore la compréhension et le contrôle de la fusion.',
  },
  {
    slug: 'memorial-civilisations-humaines',
    annee: 2032,
    domaine: 'art',
    titre: 'Plus grand mémorial dédié aux civilisations humaines',
    resume: 'Un mémorial célèbre la diversité des civilisations humaines à grande échelle.',
    description: 'Un mémorial permanent rend hommage aux civilisations humaines et à leurs héritages.',
  },
];
