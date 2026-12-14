import { useSyncExternalStore } from 'react'

export type Lang = 'fr' | 'en'

const fr = {
  // Common
  loading: 'Chargement…',
  back: 'Retour',
  retry: 'Réessayer',
  cancel: 'Annuler',
  noNetwork: 'Pas de réseau, réessayez.',
  noNetworkLater: 'Pas de réseau. Réessayez une fois connecté.',
  langLabel: 'Langue',
  // Nav / home
  navJoin: 'Rejoindre',
  navFaq: 'Questions',
  navOrganize: 'Organiser',
  myParties: 'Mes soirées',
  heroTitleA: "L'appareil photo jetable de votre",
  heroTitleHand: 'soirée',
  heroSub:
    'Chaque invité photographie avec son téléphone, sans application ni compte. Vous retrouvez toute la soirée au même endroit.',
  createParty: 'Créer une soirée',
  haveCode: "J'ai un code",
  guestTitle: 'Vous êtes invité ?',
  guestHint: 'Entrez le code écrit sous le QR code de la soirée.',
  partyCode: 'Code de la soirée',
  codePlaceholder: 'ex. 21f4e99897',
  join: 'Rejoindre',
  organizeTitle: 'Vous organisez ?',
  noDate: 'Sans date',
  newParty: 'Nouvelle soirée',
  partyName: 'Nom de la soirée',
  partyNamePlaceholder: 'Les 30 ans de Léa',
  date: 'Date',
  creating: 'Création…',
  createThisParty: 'Créer la soirée',
  createFailed: 'La soirée n’a pas pu être créée. Réessayez.',
  signOut: 'Se déconnecter',
  faqTitle: 'Questions fréquentes',
  footerTagline: 'la soirée, en photos',
  // Login
  loginIntro: 'Connectez-vous pour créer une soirée et gérer ses photos.',
  signupIntro: 'Créez votre compte organisateur. Vos invités, eux, n’ont besoin d’aucun compte.',
  email: 'E-mail',
  password: 'Mot de passe',
  signIn: 'Se connecter',
  signUp: 'Créer mon compte',
  toSignup: 'Pas encore de compte ? Créer un compte',
  toLogin: 'Déjà un compte ? Se connecter',
  confirmEmail: 'Compte créé : confirmez votre e-mail puis connectez-vous.',
  badLogin: 'E-mail ou mot de passe incorrect.',
  alreadyRegistered: 'Ce compte existe déjà : connectez-vous.',
  shortPassword: 'Mot de passe trop court (6 caractères minimum).',
  genericError: 'Une erreur est survenue, réessayez.',
  // Guest
  partyNotFound: 'Soirée introuvable',
  partyNotFoundHint: 'Le lien est peut-être incomplet. Scannez à nouveau le QR code de la soirée.',
  enterCode: 'Entrer un code',
  openingParty: 'Ouverture de la soirée…',
  openFailed: 'Impossible d’ouvrir la soirée, réessayez.',
  loadFailed: 'Impossible de charger les photos, réessayez.',
  preparing: 'Préparation de la photo…',
  sendingLong: 'Envoi en cours…',
  sending: 'Envoi…',
  sent: 'Envoyée ! Elle est dans la pellicule.',
  sendFailed: "L'envoi a échoué, réessayez.",
  takePhoto: 'Prendre une photo',
  noPhotoYet: "Aucune photo pour l'instant.",
  beFirst: "La première, c'est vous ?",
  memories: (n: number) => `${n} souvenir${n > 1 ? 's' : ''} de la soirée`,
  // Download
  download: 'Télécharger',
  downloadAll: (n: number) => `Tout télécharger (${n})`,
  zipping: (i: number, n: number) => `Préparation ${i}/${n}…`,
  downloadFailed: 'Le téléchargement a échoué, réessayez.',
  close: 'Fermer',
  previous: 'Photo précédente',
  next: 'Photo suivante',
  // Admin
  organizerSpaceA: 'Espace',
  organizerSpaceHand: 'organisateur',
  restricted: 'Accès réservé',
  restrictedHint: "Seul l'organisateur de cette soirée peut la gérer.",
  seeMyParties: 'Voir mes soirées',
  theWall: 'Le mur',
  printQr: 'Imprimer le QR code',
  openWall: 'Ouvrir le mur',
  viewAsGuest: 'Voir comme un invité',
  deleteParty: 'Supprimer la soirée',
  noPhotoAdmin: 'Pas encore de photo',
  memoriesShort: (n: number) => `${n} souvenir${n > 1 ? 's' : ''}`,
  emptyAdmin: 'Imprimez le QR code et posez-le sur les tables.',
  emptyAdminHand: 'Les photos arriveront ici.',
  delete: 'Supprimer',
  deletePhotoConfirm: 'Supprimer cette photo pour tout le monde ?',
  deleteFailed: 'Suppression impossible, réessayez.',
  warning: 'Attention',
  deleteForever: 'Supprimer définitivement',
  deleting: 'Suppression…',
  deletePartyFailed: 'La soirée n’a pas pu être supprimée. Réessayez.',
  deleteWarnA: 'Vous allez supprimer',
  deleteWarnAnd: 'et ses',
  photos: (n: number) => `${n} photo${n > 1 ? 's' : ''}`,
  deleteWarnEnd: ', pour tout le monde.',
  deleteWarn2: 'Le QR code et le lien ne fonctionneront plus. Cette action est définitive.',
  // QR card
  qrHint: "Scannez avec l'appareil photo de votre téléphone pour partager vos photos de la soirée.",
  orTypeCode: 'Ou tapez le code',
  copyLink: 'Copier le lien à envoyer',
  linkCopied: 'Lien copié',
  copyPrompt: 'Copiez le lien :',
  qrAlt: 'QR code de la soirée',
  // Wall
  wallEmpty: 'La pellicule est vide. Scannez ce QR code et envoyez la première photo.',
  wallScan: 'Scannez pour envoyer vos photos',
  fullscreen: 'Plein écran',
  // FAQ
  faq: [
    {
      q: 'Mes invités doivent-ils installer une application ?',
      a: 'Non. Ils scannent le QR code avec l’appareil photo de leur téléphone, la page s’ouvre, ils prennent une photo. Aucun compte, aucun téléchargement.',
    },
    {
      q: 'Qui peut voir les photos ?',
      a: 'Seulement les personnes qui ont le lien ou le code de la soirée. Les photos d’une soirée sont invisibles depuis une autre, et le lien d’une photo seul ne suffit pas pour l’ouvrir.',
    },
    {
      q: 'Peut-on récupérer les photos ?',
      a: 'Oui, tout le monde : touchez une photo puis « Télécharger », ou « Tout télécharger » pour recevoir toute la soirée dans un fichier .zip.',
    },
    {
      q: 'Puis-je retirer une photo ?',
      a: 'Oui. Depuis votre espace organisateur, chaque photo a un bouton « Supprimer ». Les invités, eux, ne peuvent rien supprimer.',
    },
    {
      q: 'Comment afficher les photos sur un écran ?',
      a: 'Ouvrez « Le mur » depuis votre espace sur l’ordinateur relié à l’écran, puis passez en plein écran. Les nouvelles photos apparaissent toutes seules.',
    },
  ],
}

type Dict = typeof fr

const en: Dict = {
  loading: 'Loading…',
  back: 'Back',
  retry: 'Try again',
  cancel: 'Cancel',
  noNetwork: 'No connection, try again.',
  noNetworkLater: 'No connection. Try again once you’re online.',
  langLabel: 'Language',
  navJoin: 'Join',
  navFaq: 'Questions',
  navOrganize: 'Organize',
  myParties: 'My parties',
  heroTitleA: 'The disposable camera for your',
  heroTitleHand: 'party',
  heroSub:
    'Every guest takes photos with their phone, no app, no account. You get the whole party back in one place.',
  createParty: 'Create a party',
  haveCode: 'I have a code',
  guestTitle: 'Are you a guest?',
  guestHint: 'Enter the code written under the party’s QR code.',
  partyCode: 'Party code',
  codePlaceholder: 'e.g. 21f4e99897',
  join: 'Join',
  organizeTitle: 'Organizing?',
  noDate: 'No date',
  newParty: 'New party',
  partyName: 'Party name',
  partyNamePlaceholder: 'Lea’s 30th birthday',
  date: 'Date',
  creating: 'Creating…',
  createThisParty: 'Create the party',
  createFailed: 'The party couldn’t be created. Try again.',
  signOut: 'Sign out',
  faqTitle: 'Frequently asked questions',
  footerTagline: 'the party, in photos',
  loginIntro: 'Sign in to create a party and manage its photos.',
  signupIntro: 'Create your organizer account. Your guests don’t need one.',
  email: 'Email',
  password: 'Password',
  signIn: 'Sign in',
  signUp: 'Create my account',
  toSignup: 'No account yet? Create one',
  toLogin: 'Already have an account? Sign in',
  confirmEmail: 'Account created: confirm your email, then sign in.',
  badLogin: 'Wrong email or password.',
  alreadyRegistered: 'This account already exists: sign in.',
  shortPassword: 'Password too short (6 characters minimum).',
  genericError: 'Something went wrong, try again.',
  partyNotFound: 'Party not found',
  partyNotFoundHint: 'The link may be incomplete. Scan the party’s QR code again.',
  enterCode: 'Enter a code',
  openingParty: 'Opening the party…',
  openFailed: 'Couldn’t open the party, try again.',
  loadFailed: 'Couldn’t load the photos, try again.',
  preparing: 'Preparing the photo…',
  sendingLong: 'Sending…',
  sending: 'Sending…',
  sent: 'Sent! It’s on the roll.',
  sendFailed: 'Sending failed, try again.',
  takePhoto: 'Take a photo',
  noPhotoYet: 'No photos yet.',
  beFirst: 'Will you take the first one?',
  memories: (n: number) => `${n} ${n > 1 ? 'memories' : 'memory'} from the party`,
  download: 'Download',
  downloadAll: (n: number) => `Download all (${n})`,
  zipping: (i: number, n: number) => `Preparing ${i}/${n}…`,
  downloadFailed: 'Download failed, try again.',
  close: 'Close',
  previous: 'Previous photo',
  next: 'Next photo',
  organizerSpaceA: 'Organizer',
  organizerSpaceHand: 'space',
  restricted: 'Restricted',
  restrictedHint: 'Only this party’s organizer can manage it.',
  seeMyParties: 'See my parties',
  theWall: 'The wall',
  printQr: 'Print the QR code',
  openWall: 'Open the wall',
  viewAsGuest: 'View as a guest',
  deleteParty: 'Delete the party',
  noPhotoAdmin: 'No photos yet',
  memoriesShort: (n: number) => `${n} ${n > 1 ? 'memories' : 'memory'}`,
  emptyAdmin: 'Print the QR code and put it on the tables.',
  emptyAdminHand: 'Photos will land here.',
  delete: 'Delete',
  deletePhotoConfirm: 'Delete this photo for everyone?',
  deleteFailed: 'Couldn’t delete, try again.',
  warning: 'Warning',
  deleteForever: 'Delete forever',
  deleting: 'Deleting…',
  deletePartyFailed: 'The party couldn’t be deleted. Try again.',
  deleteWarnA: 'You are about to delete',
  deleteWarnAnd: 'and its',
  photos: (n: number) => `${n} photo${n > 1 ? 's' : ''}`,
  deleteWarnEnd: ', for everyone.',
  deleteWarn2: 'The QR code and the link will stop working. This cannot be undone.',
  qrHint: 'Scan with your phone’s camera to share your photos from the party.',
  orTypeCode: 'Or type the code',
  copyLink: 'Copy the link to share',
  linkCopied: 'Link copied',
  copyPrompt: 'Copy the link:',
  qrAlt: 'Party QR code',
  wallEmpty: 'The roll is empty. Scan this QR code and send the first photo.',
  wallScan: 'Scan to send your photos',
  fullscreen: 'Full screen',
  faq: [
    {
      q: 'Do my guests need to install an app?',
      a: 'No. They scan the QR code with their phone’s camera, the page opens, they take a photo. No account, no download.',
    },
    {
      q: 'Who can see the photos?',
      a: 'Only people with the party’s link or code. One party’s photos are invisible from another, and a photo’s link alone isn’t enough to open it.',
    },
    {
      q: 'Can we get the photos?',
      a: 'Yes, everyone can: tap a photo then “Download”, or “Download all” to get the whole party as a .zip file.',
    },
    {
      q: 'Can I remove a photo?',
      a: 'Yes. In your organizer space, every photo has a “Delete” button. Guests can’t delete anything.',
    },
    {
      q: 'How do I show the photos on a screen?',
      a: 'Open “The wall” from your space on the computer connected to the screen, then go full screen. New photos show up on their own.',
    },
  ],
}

const DICTS: Record<Lang, Dict> = { fr, en }
const KEY = 'tiwlafin-lang'

// Language preference: a UI setting only (no app data), so localStorage is fine here.
function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'fr' || saved === 'en') return saved
  } catch {
    /* storage blocked: fall through */
  }
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

let current: Lang = initial()
document.documentElement.lang = current
const listeners = new Set<() => void>()

export function getLang(): Lang {
  return current
}

export function setLang(lang: Lang) {
  current = lang
  document.documentElement.lang = lang
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Current dictionary + language; re-renders on switch. */
export function useI18n() {
  const lang = useSyncExternalStore(subscribe, getLang)
  return { t: DICTS[lang], lang, setLang, locale: lang === 'fr' ? 'fr-FR' : 'en-GB' }
}

export function dict(lang: Lang = current): Dict {
  return DICTS[lang]
}
