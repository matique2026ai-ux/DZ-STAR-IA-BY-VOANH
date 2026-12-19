const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const state = {
  prenom: "",
  prenomSauve: "",
  clesArmees: false,
  mission: null,
  missionLivrable: null,
  manifest: [],
  voixActive: true,
  formatFilm: "portrait",
  sceneIdx: 0,
  enLecture: false,
  minuterie: null,
  fileTTS: [],
  enParole: false,
  analyseTimer: null,
  analyseSequence: 0,
  archiveCount: 0,
  archive: [],
  articleLangue: "auto",
  styleImage: "illustration",
  styles: [],
  exportEnCours: null,
  sante: null,
};
const decors = new Map();
let voixH = null;
let voixF = null;
const voixParLangue = { ar: { H: null, F: null }, fr: { H: null, F: null } };


// ————— langue de l'interface : العربية (défaut) / Français, mémorisée —————
const I18N = {
  ar: {
    navAtelier: "🏠 الورشة", navQuestion: "✍️ سؤال جديد",
    navArchive: "📚 مقالاتي (الأرشيف)", navPrenom: "👤 الاسم",
    navKb: "🧠 المعرفة", navMedias: "📰 الوسائط",
    keysLead: "قبل ما تبدا، حط مفاتيح Agnes هنا. يبقاو محفوظين في حاسوبك برك، ما يخرجوش منو.",
    keysBtn: "احفظ المفاتيح وكمل",
    prenomLead: "واش اسمك؟ نكتبوه مرة وحدة ويتحفظ، ما نعاودوش نسقسيوك كل مرة.",
    prenomLabel: "اسمك", prenomBtn: "احفظ اسمي وكمل",
    allerQuestion: "روح للسؤال", questionLabel: "اكتب سؤالك ولا مشروعك هنا",
    goBtn: "✨ اصنع المقال والفيديو", animer: "▶ شغّل الأنيماسيون",
    exportBtn: "⬇ صدّر موشن غرافيك MP4", pExport: "🎬 موشن MP4",
    pdfBtn: "⬇ حمّل PDF", pdfCourt: "PDF",
    pdfPrep: "راني نجهّز في PDF تاع المقال…",
    pdfReady: "✅ PDF واجد، راهو يتحمّل.",
    pdfFailed: (e) => `تحميل PDF فشل: ${e}`,
    formatPortrait: "📱 عمودي للهاتف 9:16", formatPaysage: "🖥 أفقي للشاشة 16:9",
    archiveHelp: "اضغط 📖 قدام أي مقال باش يرجع يظهر هنا، تقراه وتشغّل الأنيماسيون وتصدّرو MP4 ولا تحمّلو PDF.",
    archiveEmpty: "ما كان حتى مقال محفوظ بعد.",
    exportNoArticle: "ما نقدرش نصدّر: ما كان حتى مقال مفتوح. افتح مقال من «مقالاتي» لفوق وعاود.",
    exportNoScene: "ما نقدرش نصدّر: هاد المقال ما عندوش أنيماسيون. عاود شغّلو من «مقالاتي».",
    exportPrep: "راني نجهّز في فيديو MP4… استنى شوية.",
    exportLaunched: (n) => `بدا صنع الفيديو MP4: ${n} مشهد…`,
    exportFailed: (e) => `التصدير فشل: ${e}`,
    exportProgress: (f, t) => `راني نصنع في الفيديو MP4: المشهد ${f} من ${t}…`,
    exportReady: (url) => `✅ الفيديو MP4 واجد — <a href="${url}" download>حمّلو من هنا</a>`,
    prenomSaved: (n) => `الاسم محفوظ: ${n} — ما نعاودوش نسقسيوك.`,
    prenomChange: (n) => `الاسم المحفوظ: ${n}. بدّلو هنا إذا حبيت.`,
    articleReopened: (id) => `المقال رقم ${id} رجع من مقالاتي.`,
    voixOn: "🔊 الصوت: شغّال", voixOff: "🔇 الصوت: ساكت",
    modeClesOk: "المفاتيح مسجلة ✅", modeClesKo: "المفاتيح مطلوبة",
    modeArticle: "المقال واجد", modeServeur: "خادم محلي",
    qEyebrow: "سؤالك · مشروعك", qTitre: "واش هو سؤالك،",
    qLead: "اكتب موضوعك كما تحب، والمقال يتبع لغتك وموضوعك.",
    analyseTitre: "الحوار وانت تكتب",
    analyseVide: "ابدا اكتب: الصوتين يحللو طلبك.",
    paroleVide: "كلام الصوتين يبان هنا.",
    mEyebrow: "ورشة Money Press", mTitre: "مقالك يتحرك ويعيش.",
    mEnCours: "قيد العمل", mFil: "خيط العمل", mPlan: "الخطة",
    mClesActives: "المفاتيح الشغالة",
    mArticleVide: "المقال يبان هنا، مرتب كامل.",
    analyseEcoute: "الصوتان يسمعان سؤالك…", analyseH: "الصوت الرجالي · إعادة صياغة",
    analyseF: "الصوت النسائي · سؤال موازٍ", analysePrenom: "الصوت النسائي · الاسم",
    analyseMethode: "الصوت الرجالي · الطريقة", analyseSecours: "راني نقرا سؤالك ونحضّر لك الأسئلة.",
    vive: (n) => n ? `${n}، تحيا الجزائر!` : "تحيا الجزائر!",
    navReglages: "⚙️ الإعدادات", accueilNouveau: "✍️ سؤال جديد — اصنع مقال وفيديو",
    accueilDerniers: "📚 آخر المقالات", accueilEtat: "🩺 حالة البرنامج",
    accueilBonjour: (n) => n ? `مرحبا ${n} 👋` : "مرحبا 👋",
    accueilSous: "واش تحب تصنع اليوم؟ سؤال واحد، مقال كامل، أنيماسيون وفيديو MP4.",
    statArticles: "مقال محفوظ", statVideos: "فيديو مصنوع", statCles: "مفتاح Agnes",
    santeServeur: "الخادم المحلي", santeFfmpeg: "صنع الفيديو (ffmpeg)", santeCles: "المفاتيح",
    santeOk: "✅ يخدم", santeKo: "❌ ما يخدمش — عاود شغّل STARSHIP",
    santeClesOk: (n) => `✅ ${n} مفتاح محفوظ`, santeClesKo: "❌ ما كان حتى مفتاح",
    dernierVideo: "🎬 آخر فيديو", telecharger: "حمّلو",
    aucunArticle: "ما كان حتى مقال بعد. اضغط «سؤال جديد» واصنع أول مقال.",
    articleLangueLabel: "لغة المقال:", langueAuto: "حسب السؤال",
    styleLabel: "ستايل الصور:", styleChoisi: (n) => `🎨 الستايل المختار: ${n} — الصور تخرج بهاد الستايل.`, styleSearch: "ابحث على ستايل… (أنمي، سينمائي، مائي…)",
    archiveSearch: "ابحث في مقالاتك…",
    formatCarre: "⬛ مربع 1:1", exportCancel: "✖ أوقف صنع الفيديو",
    exportCancelled: "توقف صنع الفيديو.",
    exportProgressPct: (f, t, pct) => `راني نصنع في الفيديو MP4: المشهد ${f} من ${t} (${pct}٪)…`,
    exportFolder: (d) => `الملف محفوظ ثاني في: ${d}`,
    regNom: "اسمك", regSave: "احفظ", regLangue: "لغة الواجهة والصوتين",
    regArticleLangue: "لغة المقال الافتراضية", regStyle: "ستايل الصور الافتراضي",
    regFormat: "شكل الفيديو الافتراضي", regVoix: "الصوتان",
    regCles: "مفاتيح Agnes", regClesBtn: "بدّل المفاتيح",
    regClesOk: "✅ المفاتيح مسجلة ومحفوظة في حاسوبك.",
    regClesKo: "❌ ما كان حتى مفتاح محفوظ بعد.",
    voixOnCourt: "شغّال", voixOffCourt: "ساكت",
    regSaved: "✅ تحفظت الإعدادات.",
    confirmDelete: (titre) => `تمسح المقال «${titre}» نهائيًا مع صورو وفيديوهاتو؟`,
    deleted: "🗑 تمسح المقال.", deleteFailed: "المسح فشل، عاود.",
    ouvrir: "افتح", animerCourt: "أنيماسيون", exporterCourt: "MP4", supprimerCourt: "امسح",
    badgeAr: "العربية", badgeFr: "Français",
    errGenerique: "صرات غلطة، عاود من فضلك.",
    errCles: "المفاتيح ناقصة: حط مفاتيح Agnes أولًا.",
    errServeur: "الخادم المحلي ما جاوبش: تأكد بلي النافذة السوداء مفتوحة.",
    errIntrouvable: "ما لقيناش هاد الشي في الأرشيف.",
    errFfmpeg: "صانع الفيديو ناقص: عاود شغّل STARSHIP وهو يثبتو وحدو.",
    questionVide: "اكتب سؤالك أولًا.",
    intro: (n) => [["F", `شكون هذا ${n}؟`], ["H", "يا ملاكي، راني نخدم. حنا جديين في الجزائر، ما تبدايش."], ["F", "انت ما تبداش. سقسيه واش يحب."], ["H", "صحيت خويا، واش تحب؟"]],
    slogan: "حوّل سؤالك إلى مقال مصور موثق",
    navEcole: "🎒 بحوث مدرسية",
    accueilEcole: "🎒 بحوث مدرسية للتلاميذ — بحث مصور واجد للطباعة PDF",
    ecoleModele: "بحث مدرسي حول: ",
    motionTitre: "🎬 موشن غرافيك",
    motionAide: "فيديو من صور المقال: كاميرا حية مختلفة كل مشهد، انتقالات، موسيقى. يتصنع في حاسوبك، بلا تكلفة.",
    motionReglages: "⚙️ إعدادات الموشن غرافيك",
    regDuree: "مدة كل مشهد (ثوانٍ)", regDureeAuto: "تلقائي حسب النص",
    regTransition: "الانتقالات", transFondu: "ذوبان متنوع",
    transGlissement: "انزلاق", transZoom: "زوم ودائرة", transAucune: "بلا انتقال",
    regMouvement: "حركة الكاميرا", mvtAlterne: "متنوعة كل مشهد (الأحلى)",
    mvtZoomAvant: "زوم دخول", mvtZoomArriere: "زوم خروج",
    mvtPan: "بان يمين ويسار", mvtFixe: "ثابتة",
    regPolice: "خط الترجمة", regTaille: "حجم النص",
    taillePetite: "صغير", tailleMoyenne: "متوسط", tailleGrande: "كبير",
    regPosition: "موضع النص", posBas: "تحت", posCentre: "الوسط", posHaut: "فوق",
    regQualite: "الجودة", qualHaute: "عالية", qualMoyenne: "متوسطة",
    qualLegere: "خفيفة (ملف أصغر)", regWatermark: "العلامة المائية",
    regMusique: "الموسيقى", regVolume: "صوت الموسيقى",
    regIntro: "بطاقة العنوان في البداية", regOutro: "بطاقة Money Press في النهاية",
    regSauves: "الإعدادات تتحفظ وحدها وتتطبق في كل تصدير.",
    videoIaTitre: "🤖 فيديو حقيقي بالذكاء الاصطناعي",
    videoIaAide: "مقطع متحرك صح يولّدو Agnes من موضوع المقال وستايلو. اختياري: يثقّل على الخادم، ياخذ دقائق، وعندو تكلفة تقريبية 0.025 دولار للثانية (720P).",
    videoIaDuree: "مدة المقطع (ثوانٍ)",
    videoIaCout: (s, c) => `التكلفة التقريبية: ${c} دولار لـ ${s} ثوانٍ.`,
    videoIaBtn: "🎥 ولّد فيديو حقيقي",
    videoIaCancel: "✖ أوقف توليد الفيديو الحقيقي",
    videoIaFile: "راني نستنى في الدور عند Agnes…",
    videoIaEncours: (p) => `Agnes يولّد في الفيديو الحقيقي… ${p}%`,
    videoIaTelecharge: "الفيديو كمل عند Agnes، راني نحمّل فيه…",
    videoIaPret: (url) => `✅ الفيديو الحقيقي واجد — <a href="${url}" download>حمّلو من هنا</a>`,
    videoIaEchec: (e) => `توليد الفيديو الحقيقي فشل: ${e}`,
    videoIaAnnule: "توقف توليد الفيديو الحقيقي.",
  },
  fr: {
    navAtelier: "🏠 Atelier", navQuestion: "✍️ Nouvelle question",
    navArchive: "📚 Mes articles (Archive)", navPrenom: "👤 Prénom",
    navKb: "🧠 Connaissances", navMedias: "📰 Médias",
    keysLead: "Avant de commencer, ajoute tes clés API Agnes. Elles resteront sur ta machine.",
    keysBtn: "VALIDER MES CLÉS",
    prenomLead: "Comment l’IA doit-elle t’appeler ? Écrit une fois, il sera mémorisé.",
    prenomLabel: "Ton prénom", prenomBtn: "VALIDER MON PRÉNOM",
    allerQuestion: "ALLER À MA QUESTION", questionLabel: "Ta question ou ton projet",
    goBtn: "✨ CRÉER L’ARTICLE ET LA VIDÉO", animer: "▶ ANIMER L’ÉMISSION",
    exportBtn: "⬇ EXPORTER EN MP4", pExport: "🎬 MP4",
    pdfBtn: "⬇ Télécharger le PDF", pdfCourt: "PDF",
    pdfPrep: "Préparation du PDF de l’article…",
    pdfReady: "✅ PDF prêt, téléchargement lancé.",
    pdfFailed: (e) => `PDF échoué : ${e}`,
    formatPortrait: "📱 Portrait TikTok 9:16", formatPaysage: "🖥 Paysage 16:9",
    archiveHelp: "Clique 📖 devant un article pour le rouvrir ici, le lire, l’animer, l’exporter en MP4 ou le télécharger en PDF.",
    archiveEmpty: "Aucune mission archivée.",
    exportNoArticle: "Export impossible : aucun article livré n’est ouvert. Ouvre un article depuis l’Archive, puis réessaie.",
    exportNoScene: "Export impossible : cet article n’a pas d’animation (aucune scène). Relance la mission depuis l’Archive.",
    exportPrep: "Préparation du rendu MP4…",
    exportLaunched: (n) => `Rendu MP4 lancé : ${n} scène(s)…`,
    exportFailed: (e) => `Export échoué : ${e}`,
    exportProgress: (f, t) => `Rendu MP4 : scène ${f}/${t}…`,
    exportReady: (url) => `✅ Film MP4 prêt — <a href="${url}" download>Télécharger le MP4</a>`,
    prenomSaved: (n) => `Prénom mémorisé : ${n}.`,
    prenomChange: (n) => `Prénom mémorisé : ${n}. Change-le ici si tu veux.`,
    articleReopened: (id) => `Article n°${id} rouvert depuis l’archive.`,
    voixOn: "🔊 Voix : ON", voixOff: "🔇 Voix : OFF",
    modeClesOk: "CLÉS ENREGISTRÉES", modeClesKo: "CLÉS REQUISES",
    modeArticle: "ARTICLE LIVRÉ", modeServeur: "SERVEUR LOCAL",
    qEyebrow: "TON PROJET", qTitre: "Quelle est votre question,",
    qLead: "Écris ton sujet comme tu veux : l’article suit ta langue et ton sujet.",
    analyseTitre: "LA CONVERSATION PENDANT QUE TU ÉCRIS",
    analyseVide: "Commence à écrire : les voix analysent ta demande.",
    paroleVide: "Les voix de l’IA apparaîtront ici.",
    mEyebrow: "ATELIER MONEY PRESS", mTitre: "Ton article prend vie.",
    mEnCours: "EN COURS", mFil: "Le fil de l’IA", mPlan: "Plan",
    mClesActives: "Clés actives",
    mArticleVide: "L’article apparaîtra ici, entièrement mis en page.",
    analyseEcoute: "Les voix écoutent ton brouillon…", analyseH: "IA homme · reformulation",
    analyseF: "IA femme · question parallèle", analysePrenom: "IA femme · prénom",
    analyseMethode: "IA homme · méthode", analyseSecours: "Je lis ta question et je prépare les questions.",
    vive: (n) => n ? `${n}, vive l’Algérie !` : "Vive l’Algérie !",
    navReglages: "⚙️ Réglages", accueilNouveau: "✍️ Nouvelle question — article + vidéo",
    accueilDerniers: "📚 Derniers articles", accueilEtat: "🩺 État du programme",
    accueilBonjour: (n) => n ? `Bonjour ${n} 👋` : "Bonjour 👋",
    accueilSous: "Que veux-tu créer aujourd’hui ? Une question, un article complet, une animation et un MP4.",
    statArticles: "articles archivés", statVideos: "vidéos rendues", statCles: "clés Agnes",
    santeServeur: "Serveur local", santeFfmpeg: "Rendu vidéo (ffmpeg)", santeCles: "Clés",
    santeOk: "✅ fonctionne", santeKo: "❌ en panne — relance STARSHIP",
    santeClesOk: (n) => `✅ ${n} clé(s) enregistrée(s)`, santeClesKo: "❌ aucune clé",
    dernierVideo: "🎬 Dernière vidéo", telecharger: "Télécharger",
    aucunArticle: "Aucun article pour le moment. Clique « Nouvelle question ».",
    articleLangueLabel: "Langue de l’article :", langueAuto: "Selon la question",
    styleLabel: "Style des images :", styleChoisi: (n) => `🎨 Style choisi : ${n} — les images sortiront dans ce style.`, styleSearch: "Chercher un style… (anime, cinéma, aquarelle…)",
    archiveSearch: "Chercher dans tes articles…",
    formatCarre: "⬛ Carré 1:1", exportCancel: "✖ Arrêter le rendu",
    exportCancelled: "Rendu vidéo arrêté.",
    exportProgressPct: (f, t, pct) => `Rendu MP4 : scène ${f}/${t} (${pct} %)…`,
    exportFolder: (d) => `Fichier aussi enregistré dans : ${d}`,
    regNom: "Ton prénom", regSave: "Enregistrer", regLangue: "Langue interface et voix",
    regArticleLangue: "Langue d’article par défaut", regStyle: "Style d’images par défaut",
    regFormat: "Format vidéo par défaut", regVoix: "Les deux voix",
    voixOnCourt: "Activées", voixOffCourt: "Coupées",
    regSaved: "✅ Réglages enregistrés.",
    confirmDelete: (titre) => `Supprimer définitivement « ${titre} » avec ses images et vidéos ?`,
    deleted: "🗑 Article supprimé.", deleteFailed: "Suppression échouée, réessaie.",
    ouvrir: "Ouvrir", animerCourt: "Animer", exporterCourt: "MP4", supprimerCourt: "Supprimer",
    badgeAr: "العربية", badgeFr: "Français",
    errGenerique: "Une erreur est arrivée, réessaie s’il te plaît.",
    errCles: "Clés manquantes : ajoute d’abord tes clés Agnes.",
    errServeur: "Le serveur local ne répond pas : vérifie que la fenêtre noire est ouverte.",
    errIntrouvable: "Introuvable dans l’archive.",
    errFfmpeg: "Rendu vidéo absent : relance STARSHIP, il l’installe tout seul.",
    regCles: "Clés Agnes", regClesBtn: "Changer les clés",
    regClesOk: "✅ Clés enregistrées sur ta machine.",
    regClesKo: "❌ Aucune clé enregistrée pour le moment.",
    questionVide: "Écris d’abord ta question.",
    intro: (n) => [["F", `C’est qui, ce ${n} ?`], ["H", "Mon ange, je travaille. On est sérieux en Algérie, ne commence pas."], ["F", "Toi, ne commence pas. Demande-lui ce qu’il veut."], ["H", "Ok frère, tu veux quoi ?"]],
    slogan: "حوّل سؤالك إلى مقال مصور موثق",
    navEcole: "🎒 Recherches scolaires",
    accueilEcole: "🎒 Recherches scolaires — exposé illustré prêt à imprimer (PDF)",
    ecoleModele: "Recherche scolaire sur : ",
    motionTitre: "🎬 Motion graphics",
    motionAide: "Vidéo depuis les images : caméra vivante différente à chaque scène, transitions, musique. Rendu local, gratuit.",
    motionReglages: "⚙️ Réglages du motion graphics",
    regDuree: "Durée par scène (s)", regDureeAuto: "Automatique selon le texte",
    regTransition: "Transitions", transFondu: "Fondus variés",
    transGlissement: "Glissements", transZoom: "Zoom et cercle", transAucune: "Aucune",
    regMouvement: "Caméra", mvtAlterne: "Variée à chaque scène (le plus beau)",
    mvtZoomAvant: "Zoom avant", mvtZoomArriere: "Zoom arrière",
    mvtPan: "Panoramique gauche/droite", mvtFixe: "Fixe",
    regPolice: "Police des sous-titres", regTaille: "Taille du texte",
    taillePetite: "Petite", tailleMoyenne: "Moyenne", tailleGrande: "Grande",
    regPosition: "Position du texte", posBas: "Bas", posCentre: "Centre", posHaut: "Haut",
    regQualite: "Qualité", qualHaute: "Haute", qualMoyenne: "Moyenne",
    qualLegere: "Légère (fichier plus petit)", regWatermark: "Filigrane",
    regMusique: "Musique", regVolume: "Volume musique",
    regIntro: "Carte de titre au début", regOutro: "Carte Money Press à la fin",
    regSauves: "Réglages enregistrés automatiquement, appliqués à chaque export.",
    videoIaTitre: "🤖 Vidéo réelle par IA",
    videoIaAide: "Clip vraiment animé généré par Agnes depuis le sujet et le style. Optionnel : charge le serveur, prend des minutes, environ 0.025 $/seconde (720P).",
    videoIaDuree: "Durée du clip (secondes)",
    videoIaCout: (s, c) => `Coût estimé : ${c} $ pour ${s} s.`,
    videoIaBtn: "🎥 Générer la vidéo réelle",
    videoIaCancel: "✖ Arrêter la vidéo réelle",
    videoIaFile: "En file chez Agnes…",
    videoIaEncours: (p) => `Agnes génère la vidéo réelle… ${p} %`,
    videoIaTelecharge: "Clip terminé chez Agnes, téléchargement…",
    videoIaPret: (url) => `✅ Vidéo réelle prête — <a href="${url}" download>Télécharger</a>`,
    videoIaEchec: (e) => `Vidéo réelle échouée : ${e}`,
    videoIaAnnule: "Génération de la vidéo réelle arrêtée.",
  },
};
let langue = "ar";
try { langue = localStorage.getItem("dz-lang") || "ar"; } catch (_) {}
if (!I18N[langue]) langue = "ar";
const t = (cle, ...args) => {
  const valeur = I18N[langue][cle] ?? I18N.fr[cle] ?? cle;
  return typeof valeur === "function" ? valeur(...args) : valeur;
};
function appliquerLangue(nouvelle) {
  // Changer de langue coupe immédiatement toute parole en cours/en file :
  // aucune phrase de l'autre langue ne doit finir après le basculement.
  arreterParole();
  langue = I18N[nouvelle] ? nouvelle : "ar";
  try { localStorage.setItem("dz-lang", langue); } catch (_) {}
  document.documentElement.lang = langue;
  document.documentElement.dir = langue === "ar" ? "rtl" : "ltr";
  $$("[data-i18n]").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((element) => { element.placeholder = t(element.dataset.i18nPh); });
  remplirStyles(); majSegmented();
  // Les deux langues visibles, l'active marquée ✓ (le seul nom de l'autre
  // langue prêtait à confusion).
  $("#nav-lang").textContent = langue === "ar" ? "العربية ✓ | Français" : "العربية | Français ✓";
  $("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
  chargerVoix();
  rafraichirHistorique();
  if (typeof majCoutVideoIA === "function" && $("#via-secondes")) majCoutVideoIA();
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[char]));
}

function messageErreur(data, statut) {
  const brut = String(data?.erreur || "");
  if (/clé|sk-/i.test(brut) || statut === 503 && /clé/i.test(brut)) return t("errCles");
  if (/ffmpeg/i.test(brut)) return t("errFfmpeg");
  if (/inconnue|introuvable/i.test(brut) || statut === 404) return t("errIntrouvable");
  if (langue === "ar" && !/[\u0600-\u06FF]/.test(brut)) return t("errGenerique");
  return brut || t("errGenerique");
}
function toast(texte, classe = "") {
  const boite = $("#toasts");
  if (!boite) return;
  const element = document.createElement("div");
  element.className = `toast ${classe}`;
  element.textContent = texte;
  boite.appendChild(element);
  setTimeout(() => element.classList.add("visible"), 20);
  setTimeout(() => { element.classList.remove("visible"); setTimeout(() => element.remove(), 400); }, 4200);
}

function delai(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function frame(id) {
  $$(".frame").forEach((element) => element.classList.toggle("active", element.id === id));
  $("#chargement")?.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  const navParFrame = { "frame-accueil": "#nav-atelier", "frame-question": "#nav-question",
    "frame-mission": "#nav-archive", "frame-reglages": "#nav-reglages",
    "frame-connaissances": "#nav-connaissances", "frame-medias": "#nav-medias",
    "frame-prenom": "#nav-prenom" };
  $$(".nav-options button").forEach((b) => b.classList.toggle("actif", ("#" + b.id) === navParFrame[id]));
  if (window.__animerEcran) window.__animerEcran(id);
}

function mode(texte) {
  const element = $("#mode span");
  if (element) element.textContent = texte;
}

function log(texte, classe = "") {
  const ligne = document.createElement("div");
  ligne.className = `tick ${classe}`;
  ligne.textContent = traduireVoix(texte, "البرنامج واجد والمفاتيح مسجلة. ✅");
  $("#flux").prepend(ligne);
  while ($("#flux").children.length > 80) $("#flux").lastChild.remove();
}

// Les phrases fixes des deux voix (serveur) traduites quand la langue
// choisie est l'arabe : les voix parlent la langue de l'utilisatrice.
const PHRASES_VOIX_AR = [
  [/^(.+), je prépare un article algérien pour ta question\.$/, (m) => `${m[1]}، راني نحضّر لك مقال جزائري على سؤالك.`],
  [/^Le plan est prêt : (\d+) sections\. Je lance la recherche des sources\.$/, (m) => `الخطة واجدة: ${m[1]} أقسام. راني نبدا نبحث على المصادر.`],
  [/^Je rassemble des documents algériens et internationaux/, () => "راني نجمع وثائق جزائرية وعالمية باش نتحقق من المراجع."],
  [/^(\d+) documents sont réunis/, (m) => `تجمعت ${m[1]} وثيقة والمصادر ترتبت. راني نتحقق واش نقدرو نوثقو قبل الكتابة.`],
  [/^L’écriture est terminée : (\d+) sections\./, (m) => `الكتابة كملت: ${m[1]} أقسام. درك نعاود نقرا كلش.`],
  [/^La relecture est faite\. (\d+) section/, (m) => `المراجعة كملت. ${m[1]} قسم تعاود للوضوح والمصادر.`],
  [/^Dix illustrations algériennes ont été demandées[^.]*\. (\d+) image/, (m) => `طلبنا عشر صور جزائرية. ${m[1]} صورة واجدة.`],
  [/^J’assemble l’article/, () => "راني نجمع المقال مع التنسيق والصور والمصادر تاعو."],
  [/^L’article « (.+) » est livré\./, (m) => `المقال «${m[1]}» واجد. تحفظ في مقالاتي والأنيماسيون تاعو جاهزة.`],
  [/^Une erreur a interrompu la mission : (.+)$/, () => "غلطة وقفت المهمة. شوف التفاصيل مكتوبة في الورشة."],
];
function traduireVoix(texte, secours) {
  if (langue !== "ar" || !texte) return texte;
  for (const [motif, rendre] of PHRASES_VOIX_AR) {
    const m = String(texte).match(motif);
    if (m) return rendre(m);
  }
  // Texte libre venu du serveur (analyse du brouillon, détail d'erreur…)
  // encore en français : il ne doit JAMAIS être prononcé tel quel quand
  // l'arabe est choisi. On dit une phrase arabe de secours à la place ;
  // le texte d'origine reste visible dans le flux/les cartes.
  if (!/[\u0600-\u06FF]/.test(texte) && /[A-Za-zÀ-ÿ]{3,}/.test(texte)) {
    return secours || "راني نخدم على مقالك، استنى شوية.";
  }
  // Mélange avec de longues phrases latines (anglais du modèle) : idem.
  const motsLatins = (String(texte).match(/[A-Za-zÀ-ÿ]{3,}/g) || []).length;
  const motsArabes = (String(texte).match(/[\u0600-\u06FF]{2,}/g) || []).length;
  if (motsLatins > 4 && motsLatins > motsArabes) {
    return secours || "راني نخدم على مقالك، استنى شوية.";
  }
  return texte;
}
const langueParole = (texte) => /[\u0600-\u06FF]/.test(texte || "") ? "ar-DZ" : "fr-FR";

function chargerVoix() {
  if (!("speechSynthesis" in window)) return;
  const toutes = speechSynthesis.getVoices();
  const nomsH = /paul|thomas|henri|nicolas|daniel|jerome|naayf|shakir|hamed|majed|male|homme/i;
  const nomsF = /virginie|amelie|amélie|audrey|julie|marie|celine|céline|hoda|salma|zariyah|amina|layla|female|femme/i;
  for (const prefixe of ["ar", "fr"]) {
    // Uniquement des voix de CETTE langue : jamais de repli sur une voix
    // française pour lire de l'arabe (ni l'inverse). Sans voix assortie,
    // on laisse utterance.lang guider le navigateur.
    const choisies = toutes.filter((voice) => voice.lang.toLowerCase().startsWith(prefixe));
    const hommes = choisies.filter((voice) => nomsH.test(voice.name));
    const femmes = choisies.filter((voice) => nomsF.test(voice.name));
    voixParLangue[prefixe].H = hommes[0] || choisies.find((v) => !nomsF.test(v.name)) || null;
    voixParLangue[prefixe].F = femmes[0] || choisies.find((v) => v !== voixParLangue[prefixe].H) || voixParLangue[prefixe].H;
  }
  voixH = voixParLangue[langue].H;
  voixF = voixParLangue[langue].F;
}
function voixPour(texte, voix) {
  const prefixe = langueParole(texte).slice(0, 2);
  return voixParLangue[prefixe]?.[voix === "F" ? "F" : "H"] || null;
}

if ("speechSynthesis" in window) {
  chargerVoix();
  speechSynthesis.onvoiceschanged = chargerVoix;
}

function parler(texte, voix = "H", secours) {
  if (!state.voixActive || !("speechSynthesis" in window) || !texte || state.enLecture) return;
  state.fileTTS.push({ texte: String(traduireVoix(texte, secours)).slice(0, 500), voix });
  if (state.fileTTS.length > 4) state.fileTTS = state.fileTTS.slice(-3);
  viderFileTTS();
}

function viderFileTTS() {
  if (state.enParole || !state.fileTTS.length || state.enLecture) return;
  const { texte, voix } = state.fileTTS.shift();
  state.enParole = true;
  const utterance = new SpeechSynthesisUtterance(texte);
  utterance.lang = langueParole(texte);
  utterance.rate = 1.04;
  const voice = voixPour(texte, voix);
  if (voice) utterance.voice = voice;
  utterance.onend = utterance.onerror = () => {
    state.enParole = false;
    viderFileTTS();
  };
  speechSynthesis.speak(utterance);
}

function arreterParole() {
  state.fileTTS = [];
  state.enParole = false;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

function paroleAffichee(voix, texte) {
  const qui = langue === "ar" ? (voix === "F" ? "الصوت النسائي" : "الصوت الرجالي") : (voix === "F" ? "IA femme" : "IA homme");
  $("#parole-texte").textContent = `${qui} : ${traduireVoix(texte)}`;
}

function dialogue(voix, texte, cible = "#dialogue-intro") {
  const ligne = document.createElement("div");
  ligne.className = `dialogue-line ${voix === "F" ? "f" : "h"}`;
  const avatar = document.createElement("span");
  avatar.className = `avatar ${voix === "F" ? "f" : "h"}`;
  avatar.textContent = voix === "F" ? "F" : "H";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const speaker = document.createElement("span");
  speaker.className = "speaker";
  speaker.textContent = langue === "ar" ? (voix === "F" ? "الصوت النسائي" : "الصوت الرجالي") : (voix === "F" ? "IA femme" : "IA homme");
  const content = document.createElement("span");
  content.textContent = traduireVoix(texte);
  bubble.append(speaker, content);
  ligne.append(avatar, bubble);
  $(cible).appendChild(ligne);
  paroleAffichee(voix, texte);
}

function reinitialiserMission() {
  state.mission = null;
  state.missionLivrable = null;
  state.manifest = [];
  state.sceneIdx = 0;
  $("#flux").innerHTML = "";
  $("#plan").innerHTML = "";
  $("#flotte").innerHTML = "";
  $("#livrable").innerHTML = `<p class="muted">${t("mArticleVide")}</p>`;
  $("#charts").innerHTML = "";
  $("#data-note").textContent = "";
  $("#actions-livrable").classList.add("hidden");
  $("#memoire-bloc").classList.add("hidden");
  $("#reecriture").classList.add("hidden");
  $("#export-etat").textContent = "";
  $("#reecriture-consignes").value = "";
  $("#observation").value = "";
  $("#memoire-etat").textContent = "";
  pauseScene();
}

function afficherFlotte(cles) {
  state.clesArmees = Boolean(cles && cles.length);
  $("#flotte").innerHTML = (cles || []).map((cle) => `
    <div class="cle ${cle.quarantaine ? "malade" : ""}">
      <strong>${esc(cle.label)}</strong><br>${esc(cle.rpm_utilise)}/${esc(cle.rpm)} rpm · ${esc(cle.en_vol)} en vol · ${esc(cle.appels)} appels
    </div>`).join("") || '<p class="muted">Aucune clé active.</p>';
  if (state.clesArmees) {
    mode(t("modeClesOk"));
    $("#cles-etat").textContent = `${cles.length} clé(s) Agnes enregistrée(s) sur cette machine.`;
    $("#cles-etat").className = "form-note success";
    $("#armer").textContent = "CONTINUER";
  }
}

function inlineMarkdown(texte) {
  return texte
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function rendreMarkdown(markdown) {
  const lignes = esc(markdown || "").split("\n");
  const html = [];
  let liste = false;
  const fermerListe = () => {
    if (liste) { html.push("</ul>"); liste = false; }
  };
  for (const ligne of lignes) {
    const image = ligne.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image && /^(?:\/media\/|https:\/\/)/.test(image[2])) {
      fermerListe();
      html.push(`<img class="illus" src="${image[2]}" alt="${image[1]}" loading="lazy">`);
      continue;
    }
    if (ligne.startsWith("# ")) {
      fermerListe(); html.push(`<h1>${inlineMarkdown(ligne.slice(2))}</h1>`); continue;
    }
    if (ligne.startsWith("## ")) {
      fermerListe(); html.push(`<h2>${inlineMarkdown(ligne.slice(3))}</h2>`); continue;
    }
    if (ligne.startsWith("- ")) {
      if (!liste) { html.push("<ul>"); liste = true; }
      html.push(`<li>${inlineMarkdown(ligne.slice(2))}</li>`);
      continue;
    }
    fermerListe();
    if (ligne.trim()) html.push(`<p>${inlineMarkdown(ligne)}</p>`);
  }
  fermerListe();
  return html.join("");
}

function pousserChart(chart) {
  const bloc = document.createElement("div");
  bloc.className = "chart";
  const titre = document.createElement("h3");
  titre.textContent = chart.titre || "Donnée sourcée";
  const canvas = document.createElement("canvas");
  bloc.append(titre, canvas);
  $("#charts").appendChild(bloc);
  if (window.Chart) {
    new Chart(canvas, {
      type: chart.type === "line" ? "line" : "bar",
      data: { labels: chart.labels || [], datasets: [{
        label: chart.titre || "Valeur", data: chart.data || [],
        borderColor: "#5B5BD6", backgroundColor: "rgba(91, 91, 214, .16)", borderWidth: 2,
      }] },
      options: { responsive: true, plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: "#707a68", maxRotation: 45 } }, y: { ticks: { color: "#707a68" }, beginAtZero: true } } },
    });
  }
  const note = document.createElement("p");
  note.textContent = chart.note || "";
  bloc.appendChild(note);
  (chart.sources || []).filter((source) => /^https?:\/\//.test(source)).forEach((source) => {
    const lien = document.createElement("a");
    lien.href = source;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = "Source";
    bloc.appendChild(lien);
    bloc.appendChild(document.createTextNode(" · "));
  });
}

function afficherArticle(mission) {
  const langueArticle = mission.langue || (/[\u0600-\u06FF]/.test(mission.article || "") ? "ar" : "fr");
  $("#livrable").dir = langueArticle === "ar" ? "rtl" : "ltr";
  $("#livrable").lang = langueArticle;
  $("#livrable").innerHTML = rendreMarkdown(mission.article || "");
  $("#charts").innerHTML = "";
  (mission.charts || []).forEach(pousserChart);
  $("#data-note").textContent = mission.data_note || "";
  state.manifest = mission.manifest || [];
  // L'événement « livre » porte l'id dans `mission` (et `id`) ; une entrée
  // d'archive le porte dans `id`. Sans cet id, l'export MP4 ne sait pas
  // quelle mission rendre.
  state.missionLivrable = mission.id ?? mission.mission ?? state.missionLivrable;
  state.mission = state.missionLivrable;
  $("#actions-livrable").classList.remove("hidden");
  $("#memoire-bloc").classList.remove("hidden");
  $("#reecriture").classList.remove("hidden");
  $("#animer").style.display = state.manifest.length ? "block" : "none";
  mode(t("modeArticle"));
  $("#mission-status span").textContent = "LIVRÉ";
}

function dateCourte(iso) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleDateString(langue === "ar" ? "ar-DZ" : "fr-FR"); }
  catch (_) { return String(iso).slice(0, 10); }
}
function styleLabel(cle) {
  const st = state.styles.find((x) => x.cle === cle);
  return st ? (langue === "ar" ? st.ar : st.fr) : cle;
}
function rendreHistorique() {
  const q = ($("#archive-search")?.value || "").trim().toLowerCase();
  const liste = state.archive.filter((e) => !q
    || (e.titre || "").toLowerCase().includes(q)
    || (e.question || "").toLowerCase().includes(q));
  $("#historique").innerHTML = liste.map((entry) => `
    <div class="histo" data-id="${entry.id}">
      <span class="histo-q">#${entry.id} — ${esc(entry.titre || entry.question)}</span>
      <span class="histo-meta">
        <span class="badge">${entry.langue === "ar" ? t("badgeAr") : t("badgeFr")}</span>
        <span class="badge style">${esc(styleLabel(entry.style_image))}</span>
        <span>${esc(dateCourte(entry.date))}</span>
        ${(entry.exports || []).length ? `<span>🎬 ${entry.exports.length}</span>` : ""}
      </span>
      <span class="histo-actions">
        <button data-a="voir" type="button">📖 ${t("ouvrir")}</button>
        <button data-a="animer" type="button">▶ ${t("animerCourt")}</button>
        <button data-a="exporter" type="button">⬇ ${t("exporterCourt")}</button>
        <button data-a="pdf" type="button">⬇ ${t("pdfCourt")}</button>
        <button data-a="relancer" type="button" title="↻">↻</button>
        <button data-a="supprimer" type="button">🗑 ${t("supprimerCourt")}</button>
      </span>
    </div>`).join("") || `<p class="muted">${esc(t("archiveEmpty"))}</p>`;
}
async function rafraichirHistorique() {
  try {
    const response = await fetch("/api/historique");
    const liste = await response.json();
    state.archive = liste;
    state.archiveCount = liste.length;
    $("#archive-count").textContent = liste.length;
    rendreHistorique();
    rendreAccueil();
    return liste;
  } catch (_) {
    $("#historique").innerHTML = `<p class="muted">${esc(t("errServeur"))}</p>`;
    return [];
  }
}

$("#historique").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const id = Number(button.closest(".histo").dataset.id);
  const action = button.dataset.a;
  if (action === "voir" || action === "animer" || action === "exporter") {
    frame("frame-mission");
    try {
      const response = await fetch(`/api/historique/${id}`);
      const mission = await response.json();
      if (!response.ok) throw new Error(messageErreur(mission, response.status));
      if (!mission.article) throw new Error(t("errIntrouvable"));
      afficherArticle(mission);
      log(t("articleReopened", id), "sys");
      if (action === "animer") $("#animer").click();
      if (action === "exporter") exporterFilm();
    } catch (error) {
      $("#livrable").innerHTML = `<p class="muted">${esc(error.message)}</p>`;
      toast(error.message, "error");
    }
    return;
  }
  if (action === "pdf") { telechargerPdf(id); return; }
  if (action === "relancer") {
    reinitialiserMission(); frame("frame-mission");
    await fetch(`/api/historique/${id}/relancer`, { method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ style: state.styleImage }) });
    return;
  }
  if (action === "reecrire") {
    const consignes = window.prompt("Consignes de réécriture :", "");
    if (consignes?.trim()) reecrire(id, consignes);
    return;
  }
  if (action === "supprimer") {
    const entry = state.archive.find((e) => e.id === id);
    if (!window.confirm(t("confirmDelete", entry?.titre || entry?.question || id))) return;
    const response = await fetch(`/api/historique/${id}`, { method: "DELETE" });
    if (response.ok) { toast(t("deleted"), "success"); rafraichirHistorique(); }
    else toast(t("deleteFailed"), "error");
  }
});

async function armer() {
  const texte = $("#cles").value.trim();
  if (!texte && state.clesArmees) { frame(state.prenom ? "frame-accueil" : "frame-prenom"); return; }
  if (!texte) {
    $("#cles-etat").textContent = langue === "ar" ? "الصق مفتاح Agnes أولًا، من بعد اضغط الحفظ." : "Colle d’abord ta clé Agnes, puis enregistre."; toast($("#cles-etat").textContent, "error");
    $("#cles-etat").className = "form-note error";
    return;
  }
  $("#armer").disabled = true;
  try {
    const response = await fetch("/api/cles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texte }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erreur || "Clés refusées");
    $("#cles").value = "";
    afficherFlotte(data.stats);
    $("#cles-etat").textContent = langue === "ar"
      ? `✅ تحفظت ${data.cles} مفتاح في: ${(data.sauvegardees_dans || []).join(" + ")} — ما تعاوديهاش كل مرة.`
      : `✅ ${data.cles} clé(s) enregistrée(s) dans : ${(data.sauvegardees_dans || []).join(" + ")}`;
    $("#cles-etat").className = "form-note success";
    toast($("#cles-etat").textContent, "success");
    await delai(900);
    frame(state.prenom ? "frame-accueil" : "frame-prenom"); chargerSante();
  } catch (error) {
    $("#cles-etat").textContent = (langue === "ar" ? "❌ ما تحفظش المفتاح: " : "❌ Clé non enregistrée : ") + messageErreur({ erreur: error.message });
    $("#cles-etat").className = "form-note error";
    toast($("#cles-etat").textContent, "error");
  } finally {
    $("#armer").disabled = false;
  }
}

async function validerPrenom() {
  const prenom = $("#prenom").value.trim();
  if (!prenom) {
    $("#prenom-etat").textContent = langue === "ar" ? "اكتب اسمك أولًا." : "Écris ton prénom pour continuer."; toast($("#prenom-etat").textContent, "error");
    $("#prenom-etat").className = "form-note error";
    return;
  }
  $("#valider-prenom").disabled = true;
  try {
    const response = await fetch("/api/profil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prenom }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erreur || "Prénom refusé");
    const premiereFois = !state.prenomSauve;
    state.prenom = data.prenom;
    state.prenomSauve = data.prenom;
    try { localStorage.setItem("dz-prenom", data.prenom); } catch (_) {}
    $("#prenom").value = data.prenom;
    $("#prenom-affiche").textContent = state.prenom;
    $("#prenom-etat").textContent = t("prenomSaved", state.prenom); toast($("#prenom-etat").textContent, "success");
    $("#prenom-etat").className = "form-note success";
    if (!premiereFois) { frame("frame-accueil"); rendreAccueil(); return; }
    $("#dialogue-intro").innerHTML = "";
    frame("frame-dialogue");
    await jouerIntroduction();
  } catch (error) {
    $("#prenom-etat").textContent = (langue === "ar" ? "❌ ما تحفظش الاسم: " : "❌ Prénom non enregistré : ") + messageErreur({ erreur: error.message });
    toast($("#prenom-etat").textContent, "error");
    $("#prenom-etat").className = "form-note error";
  } finally {
    $("#valider-prenom").disabled = false;
  }
}

async function jouerIntroduction() {
  const prenom = state.prenom || (langue === "ar" ? "خويا" : "ami");
  const répliques = t("intro", prenom);
  for (const [voix, texte] of répliques) {
    dialogue(voix, texte);
    parler(texte, voix);
    await delai(1100);
  }
}

function analyseItem(voix, titre, texte) {
  if (!texte) return;
  const item = document.createElement("div");
  item.className = `analyse-item ${voix}`;
  const strong = document.createElement("strong");
  strong.textContent = titre;
  const span = document.createElement("span");
  span.textContent = texte;
  item.append(strong, span);
  $("#analyse").appendChild(item);
}

async function analyserBrouillon() {
  const brouillon = $("#question").value.trim();
  if (brouillon.length < 12 || !state.clesArmees || !state.prenom) return;
  const sequence = ++state.analyseSequence;
  $("#analyse").innerHTML = `<p class="muted">${esc(t("analyseEcoute"))}</p>`;
  try {
    const response = await fetch("/api/brouillon/analyser", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prenom: state.prenom, brouillon, langue }),
    });
    const data = await response.json();
    if (sequence !== state.analyseSequence) return;
    if (!response.ok) throw new Error(messageErreur(data, response.status));
    $("#analyse").innerHTML = "";
    analyseItem("h", t("analyseH"), traduireVoix(data.question_reformulee || "", t("analyseSecours")));
    (data.questions_femmes || []).forEach((question) => analyseItem("f", t("analyseF"), traduireVoix(question, t("analyseSecours"))));
    analyseItem("f", t("analysePrenom"), traduireVoix(data.analyse_prenom || "", ""));
    analyseItem("h", t("analyseMethode"), traduireVoix(data.remarques_homme || "", ""));
    if (data.question_reformulee) parler(data.question_reformulee, "H", t("analyseSecours"));
    if (data.questions_femmes?.[0]) parler(data.questions_femmes[0], "F", t("analyseSecours"));
  } catch (error) {
    if (sequence === state.analyseSequence) $("#analyse").innerHTML = `<p class="muted">${esc(error.message)}</p>`;
  }
}

function questionSaisie() {
  $("#compteur-texte").textContent = `${$("#question").value.length} caractère(s)`;
  clearTimeout(state.analyseTimer);
  state.analyseTimer = setTimeout(analyserBrouillon, 1800);
}

async function lancer() {
  const question = $("#question").value.trim();
  if (!question) { toast(t("questionVide"), "error"); return; }
  if (!state.clesArmees) { frame("frame-cles"); return; }
  if (!state.prenom) {
    frame("frame-prenom");
    $("#prenom-etat").textContent = "Valide ton prénom pour lancer la mission.";
    $("#prenom-etat").className = "form-note error";
    return;
  }
  const styleVisible = $("#style-image")?.value;
  if (styleVisible) {
    state.styleImage = styleVisible;
    try { localStorage.setItem("dz-style", state.styleImage); } catch (_) {}
  }
  clearTimeout(state.analyseTimer);
  arreterParole();
  reinitialiserMission();
  frame("frame-mission");
  log(`Mission pour ${state.prenom || "ami"} : ${question}`, "sys");
  $("#go").disabled = true;
  try {
    const response = await fetch("/api/mission", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, prenom: state.prenom,
        langue: state.articleLangue, style: state.styleImage }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(messageErreur(data, response.status));
    state.mission = data.mission;
    $("#mission-status span").textContent = t("mEnCours");
  } catch (error) {
    log(error.message, "err");
    $("#mission-status span").textContent = "ERREUR";
  } finally {
    $("#go").disabled = false;
  }
}

async function reecrire(id, consignes) {
  reinitialiserMission(); frame("frame-mission");
  const response = await fetch(`/api/mission/${id}/reecrire`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consignes, style: state.styleImage }),
  });
  const data = await response.json();
  if (!response.ok) log(data.erreur || "Réécriture refusée", "err");
}

$("#reecriture-go").addEventListener("click", () => {
  if (state.missionLivrable) reecrire(state.missionLivrable, $("#reecriture-consignes").value);
});

$("#enrichir-memoire").addEventListener("click", async () => {
  const observation = $("#observation").value.trim();
  if (!observation) return;
  const response = await fetch("/api/memoire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ observation }) });
  const data = await response.json();
  $("#memoire-etat").textContent = response.ok ? `Mémoire enrichie (${data.total} observation(s)).` : data.erreur;
  $("#memoire-etat").className = response.ok ? "form-note success" : "form-note error";
  if (response.ok) $("#observation").value = "";
});

async function decorSvg(scene) {
  const decor = scene.decor || { type: "abstrait", palette: "algerie" };
  const key = `${decor.type}/${decor.palette}`;
  if (!decors.has(key)) decors.set(key, await (await fetch(`/api/decor/${key}`)).text());
  return decors.get(key);
}

function appliquerFormat() {
  $("#stage").classList.toggle("portrait", state.formatFilm === "portrait");
  $("#stage").classList.toggle("paysage", state.formatFilm === "paysage");
  $("#p-portrait").classList.toggle("active", state.formatFilm === "portrait");
  $("#p-paysage").classList.toggle("active", state.formatFilm === "paysage");
  $("#format-portrait").classList.toggle("active", state.formatFilm === "portrait");
  $("#format-paysage").classList.toggle("active", state.formatFilm === "paysage");
  $("#format-carre")?.classList.toggle("active", state.formatFilm === "carre");
  $("#p-carre")?.classList.toggle("active", state.formatFilm === "carre");
  $("#stage").classList.toggle("carre", state.formatFilm === "carre");
}

async function montrerScene(index) {
  if (!state.manifest.length) return;
  state.sceneIdx = Math.max(0, Math.min(state.manifest.length - 1, index));
  const scene = state.manifest[state.sceneIdx];
  const stage = $("#stage");
  stage.classList.add("transition");
  await delai(300);
  $("#scene-decor").innerHTML = await decorSvg(scene);
  const image = $("#scene-img");
  if (scene.image) {
    image.src = scene.image.startsWith("/") ? scene.image : `/media/${scene.image}`;
    image.style.display = "block";
    image.classList.remove("kb-a", "kb-b");
    void image.offsetWidth;
    image.classList.add("kb-a");
  } else image.style.display = "none";
  $("#scene-texte").dir = /[\u0600-\u06FF]/.test(scene.texte || "") ? "rtl" : "ltr";
  $("#scene-texte").textContent = `${scene.speaker || "IA"} — ${scene.texte || ""}`;
  $("#p-compteur").textContent = `${state.sceneIdx + 1} / ${state.manifest.length}`;
  $("#player-progression").style.width = `${(100 * state.sceneIdx) / Math.max(1, state.manifest.length - 1)}%`;
  stage.classList.remove("transition");
}

function delaiScene(texte) {
  return Math.max(4000, Math.min(16000, (texte.length / 15) * 1000));
}

function lireScene() {
  if (!state.manifest.length || state.enLecture) return;
  state.enLecture = true;
  $("#p-play").textContent = "⏸";
  arreterParole();
  const scene = state.manifest[state.sceneIdx];
  let avance = false;
  const suivante = () => {
    if (avance || !state.enLecture) return;
    avance = true;
    sceneSuivante();
  };
  if (state.voixActive && "speechSynthesis" in window) {
    const utterance = new SpeechSynthesisUtterance(scene.texte || "");
    utterance.lang = langueParole(scene.texte || "");
    utterance.rate = 1.04;
    const voice = voixPour(scene.texte || "", scene.voix);
    if (voice) utterance.voice = voice;
    utterance.onend = suivante;
    utterance.onerror = suivante;
    speechSynthesis.speak(utterance);
  } else state.minuterie = setTimeout(suivante, delaiScene(scene.texte || ""));
}

async function sceneSuivante() {
  if (!state.enLecture) return;
  if (state.sceneIdx + 1 >= state.manifest.length) { pauseScene(); return; }
  await montrerScene(state.sceneIdx + 1);
  if (state.enLecture) {
    state.enLecture = false;
    lireScene();
  }
}

function pauseScene() {
  state.enLecture = false;
  $("#p-play").textContent = "▶";
  if (state.minuterie) { clearTimeout(state.minuterie); state.minuterie = null; }
  arreterParole();
}

$("#animer").addEventListener("click", async () => {
  if (!state.manifest.length) return;
  $("#player").classList.remove("hidden");
  appliquerFormat();
  arreterParole();
  await montrerScene(0);
  state.enLecture = false;
  lireScene();
});
$("#p-play").addEventListener("click", () => state.enLecture ? pauseScene() : lireScene());
$("#p-suivant").addEventListener("click", async () => { pauseScene(); await montrerScene(state.sceneIdx + 1); });
$("#p-avant").addEventListener("click", async () => { pauseScene(); await montrerScene(state.sceneIdx - 1); });
$("#p-fermer").addEventListener("click", () => { pauseScene(); $("#player").classList.add("hidden"); });
$("#p-portrait").addEventListener("click", async () => { state.formatFilm = "portrait"; appliquerFormat(); await montrerScene(state.sceneIdx); });
$("#p-paysage").addEventListener("click", async () => { state.formatFilm = "paysage"; appliquerFormat(); await montrerScene(state.sceneIdx); });
$("#format-portrait").addEventListener("click", () => { state.formatFilm = "portrait"; appliquerFormat(); });
$("#format-paysage").addEventListener("click", () => { state.formatFilm = "paysage"; appliquerFormat(); });
$("#format-carre").addEventListener("click", () => { state.formatFilm = "carre"; appliquerFormat(); });
$("#p-carre").addEventListener("click", async () => { state.formatFilm = "carre"; appliquerFormat(); await montrerScene(state.sceneIdx); });

function ecrireExport(html, classe = "") {
  // Le statut doit se voir dans l'article ET dans le lecteur ouvert.
  for (const cible of ["#export-etat", "#p-export-etat"]) {
    const element = $(cible);
    if (element) { element.innerHTML = html; element.className = `form-note ${classe}`; }
  }
}

// ————— إعدادات الموشن: محفوظة في المتصفح وتتبعث مع كل تصدير —————
const MOTION_DEFAUT = { duree_scene: 0, transition: "fondu", mouvement: "alterne",
  police: "tahoma", taille_texte: "moyenne", position_texte: "bas",
  musique: true, volume: 35, qualite: "haute", intro: true, outro: true,
  watermark: "Money Press" };
function lireMotion() {
  try { return { ...MOTION_DEFAUT,
    ...JSON.parse(localStorage.getItem("mp-motion") || "{}") }; }
  catch (_) { return { ...MOTION_DEFAUT }; }
}
function appliquerMotionUI() {
  const r = lireMotion();
  $("#mr-duree").value = String(r.duree_scene);
  $("#mr-transition").value = r.transition;
  $("#mr-mouvement").value = r.mouvement;
  $("#mr-police").value = r.police;
  $("#mr-taille").value = r.taille_texte;
  $("#mr-position").value = r.position_texte;
  $("#mr-qualite").value = r.qualite;
  $("#mr-watermark").value = r.watermark;
  $("#mr-musique").checked = !!r.musique;
  $("#mr-volume").value = r.volume;
  $("#mr-volume-val").textContent = r.volume;
  $("#mr-intro").checked = !!r.intro;
  $("#mr-outro").checked = !!r.outro;
}
function sauverMotion() {
  const r = { duree_scene: Number($("#mr-duree").value),
    transition: $("#mr-transition").value, mouvement: $("#mr-mouvement").value,
    police: $("#mr-police").value, taille_texte: $("#mr-taille").value,
    position_texte: $("#mr-position").value, qualite: $("#mr-qualite").value,
    watermark: $("#mr-watermark").value, musique: $("#mr-musique").checked,
    volume: Number($("#mr-volume").value), intro: $("#mr-intro").checked,
    outro: $("#mr-outro").checked };
  $("#mr-volume-val").textContent = r.volume;
  try { localStorage.setItem("mp-motion", JSON.stringify(r)); } catch (_) {}
  return r;
}
for (const id of ["#mr-duree", "#mr-transition", "#mr-mouvement", "#mr-police",
  "#mr-taille", "#mr-position", "#mr-qualite", "#mr-watermark", "#mr-musique",
  "#mr-volume", "#mr-intro", "#mr-outro"]) {
  $(id)?.addEventListener("change", sauverMotion);
  $(id)?.addEventListener("input", sauverMotion);
}
appliquerMotionUI();

// ————— فيديو حقيقي Agnes: قسم وحدو، حالة واضحة، إلغاء —————
function ecrireVideoIA(html, classe = "") {
  const el = $("#via-etat");
  if (el) { el.innerHTML = html; el.className = `form-note ${classe}`; }
}
function majCoutVideoIA() {
  const s = Number($("#via-secondes").value || 5);
  $("#via-cout").textContent = t("videoIaCout", s, (s * 0.025).toFixed(3));
}
$("#via-secondes")?.addEventListener("change", majCoutVideoIA);
majCoutVideoIA();
$("#video-ia-go")?.addEventListener("click", async () => {
  if (!state.missionLivrable) { ecrireVideoIA(t("exportNoArticle"), "error"); return; }
  ecrireVideoIA(t("videoIaFile"));
  $("#via-barre").classList.remove("hidden");
  $("#via-barre-fill").style.width = "3%";
  $("#via-annuler").classList.remove("hidden");
  $("#video-ia-go").disabled = true;
  try {
    const response = await fetch(`/api/mission/${state.missionLivrable}/video-ia`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format: state.formatFilm,
        secondes: Number($("#via-secondes").value || 5) }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(messageErreur(data, response.status));
  } catch (error) {
    finVideoIA();
    ecrireVideoIA(t("videoIaEchec", esc(error.message)), "error");
  }
});
$("#via-annuler")?.addEventListener("click", async () => {
  if (state.missionLivrable)
    await fetch(`/api/mission/${state.missionLivrable}/video-ia`, { method: "DELETE" });
});
function finVideoIA() {
  $("#via-barre").classList.add("hidden");
  $("#via-annuler").classList.add("hidden");
  $("#video-ia-go").disabled = false;
}

async function exporterFilm() {
  if (!state.missionLivrable) {
    ecrireExport(t("exportNoArticle"), "error");
    return;
  }
  if (!state.manifest.length) {
    ecrireExport(t("exportNoScene"), "error");
    return;
  }
  ecrireExport(t("exportPrep"));
  try {
    const response = await fetch(`/api/mission/${state.missionLivrable}/export`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format: state.formatFilm, reglages: sauverMotion() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(messageErreur(data, response.status));
    state.exportEnCours = { mission: state.missionLivrable, format: state.formatFilm };
    $("#export-barre").classList.remove("hidden");
    $("#export-barre-fill").style.width = "2%";
    $("#export-annuler").classList.remove("hidden");
    ecrireExport(t("exportLaunched", esc(data.scenes ?? state.manifest.length)));
  } catch (error) {
    ecrireExport(t("exportFailed", esc(error.message)), "error");
  }
}
$("#export-annuler").addEventListener("click", async () => {
  if (!state.exportEnCours) return;
  await fetch(`/api/mission/${state.exportEnCours.mission}/export?format=${state.exportEnCours.format}`, { method: "DELETE" });
});
function finExport() {
  state.exportEnCours = null;
  $("#export-barre").classList.add("hidden");
  $("#export-annuler").classList.add("hidden");
}
$("#export-mp4").addEventListener("click", exporterFilm);
$("#p-export").addEventListener("click", exporterFilm);

async function telechargerPdf(id) {
  const mid = id ?? state.missionLivrable;
  if (!mid) { ecrireExport(t("exportNoArticle"), "error"); return; }
  ecrireExport(t("pdfPrep"));
  toast(t("pdfPrep"));
  try {
    const response = await fetch(`/api/mission/${mid}/pdf`);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(messageErreur(data, response.status));
    }
    const disposition = response.headers.get("Content-Disposition") || "";
    const encode = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const nom = encode ? decodeURIComponent(encode[1]) : `article-${mid}.pdf`;
    const url = URL.createObjectURL(await response.blob());
    const lien = document.createElement("a");
    lien.href = url; lien.download = nom;
    document.body.appendChild(lien); lien.click(); lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    ecrireExport(t("pdfReady"));
    toast(t("pdfReady"), "success");
  } catch (error) {
    ecrireExport(t("pdfFailed", esc(error.message)), "error");
    toast(t("pdfFailed", error.message), "error");
  }
}
$("#export-pdf").addEventListener("click", () => telechargerPdf());

function cartesStats(cible, stats) {
  const cartes = [
    ["Articles", stats.articles || 0],
    ["Catégories", (stats.categories || []).length],
    ["Flux disponibles", `${stats.medias_disponibles || 0}/${stats.medias_total || 0}`],
  ];
  $(cible).innerHTML = cartes.map(([label, value]) => `<div class="stat-card"><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`).join("");
}

async function rafraichirStats() {
  try {
    const data = await (await fetch("/api/connaissances")).json();
    $("#kb-count").textContent = data.stats?.articles || 0;
    if ($("#frame-connaissances").classList.contains("active")) cartesStats("#kb-stats", data.stats || {});
  } catch (_) {}
}

function urlSure(url) {
  return /^https?:\/\//.test(url || "") ? url : "#";
}

function rendreConnaissances(items) {
  $("#connaissances").innerHTML = items.map((item) => {
    let tags = [];
    try { tags = JSON.parse(item.tags || "[]"); } catch (_) {}
    const categorie = item.categorie || "À classer";
    return `<article class="kb-card">
      <div class="kb-card-top"><span class="category">${esc(categorie)}</span><span class="source-score">${esc(item.score_source || 0)}/100</span></div>
      <h3>${esc(item.titre)}</h3>
      <p class="kb-media">${esc(item.media)} · ${esc(item.pays)}</p>
      <p>${esc((item.texte || "").slice(0, 420))}${(item.texte || "").length > 420 ? "…" : ""}</p>
      <div class="tags">${tags.map((tag) => `<span>${esc(tag)}</span>`).join("")}</div>
      <a href="${esc(urlSure(item.url))}" target="_blank" rel="noopener">Lire la source ↗</a>
    </article>`;
  }).join("") || '<p class="muted empty-state">Aucun article pour le moment. Lance une mission pour alimenter la base.</p>';
}

async function chargerConnaissances() {
  const q = $("#kb-search").value.trim();
  const categorie = $("#kb-category").value;
  const response = await fetch(`/api/connaissances?q=${encodeURIComponent(q)}&categorie=${encodeURIComponent(categorie)}`);
  const data = await response.json();
  const select = $("#kb-category");
  const actuelle = select.value;
  select.innerHTML = '<option value="">Toutes les catégories</option>' + (data.categories || []).map((cat) => `<option value="${esc(cat)}">${esc(cat)}</option>`).join("");
  select.value = actuelle;
  cartesStats("#kb-stats", data.stats || {});
  $("#kb-count").textContent = data.stats?.articles || 0;
  rendreConnaissances(data.items || []);
}

function rendreMedias(items) {
  $("#media-list").innerHTML = items.map((media) => {
    const disponible = media.disponible === 1 ? "ok" : media.disponible === 0 ? "off" : "wait";
    const score = Math.max(0, Math.min(100, Number(media.score) || 0));
    return `<article class="media-card ${disponible}">
      <div class="media-head"><div><h3>${esc(media.nom)}</h3><span>${esc(media.pays)} · ${esc(media.langue)}</span></div><span class="availability ${disponible}">${esc(media.disponible_label)}</span></div>
      <p>${esc(media.description)}</p>
      <div class="score-line"><span>Priorité globale</span><div class="score-track"><i style="width:${score}%"></i></div><strong>${score}</strong></div>
      <div class="media-meta"><span>Fiabilité ${"★".repeat(media.fiabilite || 0)}${"☆".repeat(5 - (media.fiabilite || 0))}</span><span>${media.delai_ms ? `${esc(media.delai_ms)} ms` : "non mesuré"}</span></div>
      <div class="media-links"><a href="${esc(urlSure(media.flux))}" target="_blank" rel="noopener">Flux RSS/Atom ↗</a><a href="${esc(urlSure(media.site))}" target="_blank" rel="noopener">Site ↗</a></div>
      ${media.erreur ? `<p class="media-error">${esc(media.erreur)}</p>` : ""}
    </article>`;
  }).join("");
}

async function chargerMedias() {
  const response = await fetch("/api/medias");
  const data = await response.json();
  cartesStats("#media-stats", data.stats || {});
  rendreMedias(data.medias || []);
  $("#media-list").dataset.moteursSansCle = (data.moteurs_sans_cle || []).join(",");
}

async function testerMedias() {
  const button = $("#tester-medias");
  button.disabled = true;
  button.textContent = "TEST EN COURS…";
  try {
    const response = await fetch("/api/medias/tester", { method: "POST" });
    const data = await response.json();
    cartesStats("#media-stats", data.stats || {});
    rendreMedias(data.medias || []);
  } finally {
    button.disabled = false;
    button.textContent = "TESTER LES FLUX";
  }
}

async function classerConnaissances() {
  const button = $("#kb-classifier");
  button.disabled = true;
  $("#kb-etat").textContent = "L’IA range les articles…";
  try {
    const response = await fetch("/api/connaissances/classer", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erreur || "Classement refusé");
    $("#kb-etat").textContent = `${data.classes} article(s) classé(s).`;
    await chargerConnaissances();
  } catch (error) {
    $("#kb-etat").textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function appliquerTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("dz-theme-v2", theme); } catch (_) {}
  $("#theme").textContent = theme === "nuit" ? "☀️" : "🌙";
}

$("#nav-atelier").addEventListener("click", async () => {
  if (!state.clesArmees) { frame("frame-cles"); return; }
  if (!state.prenom) { frame("frame-prenom"); return; }
  frame("frame-accueil");
  await Promise.all([rafraichirHistorique(), chargerSante()]);
});
const allerQuestion = () => frame(state.prenom ? "frame-question" : state.clesArmees ? "frame-prenom" : "frame-cles");
$("#accueil-nouveau").addEventListener("click", allerQuestion);
const allerEcole = () => {
  allerQuestion();
  const q = $("#question");
  if (q && !q.value.trim()) { q.value = t("ecoleModele"); q.focus(); }
};
$("#nav-ecole")?.addEventListener("click", allerEcole);
$("#accueil-ecole")?.addEventListener("click", allerEcole);
$("#service-ecole")?.addEventListener("click", allerEcole);
$("#service-presse")?.addEventListener("click", allerQuestion);
$("#service-public")?.addEventListener("click", allerQuestion);
$("#nav-reglages").addEventListener("click", () => { majReglages(); majRegCles(); frame("frame-reglages"); });
$("#archive-search").addEventListener("input", rendreHistorique);
$("#nav-archive").addEventListener("click", async () => { frame("frame-mission"); await rafraichirHistorique(); });
$("#nav-prenom").addEventListener("click", () => {
  $("#prenom").value = state.prenomSauve || state.prenom || "";
  $("#prenom-etat").textContent = state.prenomSauve ? t("prenomChange", state.prenomSauve) : "";
  $("#prenom-etat").className = "form-note success";
  frame("frame-prenom");
});
$("#nouvelle-question").addEventListener("click", allerQuestion);
$("#nav-question").addEventListener("click", allerQuestion);
$("#nav-connaissances").addEventListener("click", async () => { frame("frame-connaissances"); await chargerConnaissances(); });
$("#nav-medias").addEventListener("click", async () => { frame("frame-medias"); await chargerMedias(); });
$("#kb-actualiser").addEventListener("click", chargerConnaissances);
$("#kb-classifier").addEventListener("click", classerConnaissances);
$("#kb-category").addEventListener("change", chargerConnaissances);
$("#kb-search").addEventListener("keydown", (event) => { if (event.key === "Enter") chargerConnaissances(); });
$("#tester-medias").addEventListener("click", testerMedias);
$("#nav-lang").addEventListener("click", () => appliquerLangue(langue === "ar" ? "fr" : "ar"));
$("#theme").addEventListener("click", () => appliquerTheme(document.documentElement.dataset.theme === "nuit" ? "lumiere" : "nuit"));

const sources = new EventSource("/api/events");
sources.onmessage = (event) => {
  const ev = JSON.parse(event.data);
  switch (ev.type) {
    case "systeme":
      log(ev.texte, "sys"); mode(t("modeClesOk")); break;
    case "alerte":
      log(ev.texte, "err"); mode(t("modeClesKo")); break;
    case "profil":
      state.prenomSauve = ev.prenom || state.prenomSauve;
      if (state.prenom) $("#prenom-affiche").textContent = state.prenom;
      break;
    case "mission":
      state.mission = ev.mission;
      log(`Mission n°${ev.mission} — ${ev.question}`, "sys"); break;
    case "plan":
      $("#plan").innerHTML = (ev.plan.plan || []).map((part) => `<div class="etape"><span class="num">§${part.n}</span> ${esc(part.titre)} <em>— ${esc(part.agent)}</em></div>`).join("");
      break;
    case "recherche": log(`⌕ ${ev.moteur} : ${ev.trouves} résultat(s)`); break;
    case "recherche_finie": log(`⌕ Recherche terminée : ${ev.total} documents · ${ev.medias || 0} via les médias`, "sys"); rafraichirStats(); break;
    case "media_flux": log(`RSS ${ev.media} : ${ev.selection} article(s) sélectionné(s)`); break;
    case "media_erreur": log(`RSS ${ev.media} : ${ev.texte}`, "err"); break;
    case "classification": log(`Base de connaissances : ${ev.total} article(s) classé(s)`, "sys"); rafraichirStats(); break;
    case "agent_debut": log(`${ev.agent} écrit §${ev.section} — ${ev.titre}`); break;
    case "agent_fin": log(`✔ ${ev.agent} — §${ev.section} (${ev.mots} mots)`); break;
    case "note": log(`✎ Relecture §${ev.section} : ${ev.score}/10`); break;
    case "flotte": if (ev.cles) afficherFlotte(ev.cles); break;
    case "image": log(`🖼 ${ev.nom} générée par Agnes`); break;
    case "dialogue": log(`${ev.agent} : ${traduireVoix(ev.texte)}`); break;
    case "tts": parler(ev.texte, ev.voix || "H"); paroleAffichee(ev.voix, ev.texte); break;
    case "livre":
      log(`★ Article terminé en ${ev.duree} s`, "sys"); afficherArticle(ev); rafraichirHistorique(); chargerSante(); break;
    case "memoire": log(`Mémoire enrichie : ${ev.total} observation(s)`, "sys"); break;
    case "export":
      if (ev.statut === "encours") {
        const pct = ev.total ? Math.round((100 * ev.fait) / ev.total) : 0;
        $("#export-barre").classList.remove("hidden");
        $("#export-barre-fill").style.width = `${pct}%`;
        ecrireExport(t("exportProgressPct", esc(ev.fait), esc(ev.total), pct));
      } else if (ev.statut === "pret") {
        finExport();
        ecrireExport(t("exportReady", esc(ev.film))
          + (ev.dossier ? `<br><span class="muted">${esc(t("exportFolder", ev.dossier))}</span>` : ""), "success");
        toast(t("exportReady", esc(ev.film)).replace(/<[^>]+>/g, ""), "success");
        rafraichirHistorique(); chargerSante();
      } else if (ev.statut === "annule") {
        finExport(); ecrireExport(t("exportCancelled")); toast(t("exportCancelled"));
      } else if (ev.statut === "echec") {
        finExport();
        ecrireExport(t("exportFailed", esc(messageErreur({ erreur: ev.erreur }))), "error");
        toast(t("exportFailed", ""), "error");
      }
      break;
    case "video_ia":
      if (ev.statut === "file") ecrireVideoIA(t("videoIaFile"));
      else if (ev.statut === "encours") {
        $("#via-barre").classList.remove("hidden");
        $("#via-barre-fill").style.width = `${Math.max(3, ev.progres || 0)}%`;
        ecrireVideoIA(t("videoIaEncours", esc(ev.progres || 0)));
      } else if (ev.statut === "telechargement") ecrireVideoIA(t("videoIaTelecharge"));
      else if (ev.statut === "pret") {
        finVideoIA();
        ecrireVideoIA(t("videoIaPret", esc(ev.film)), "success");
        const lecteur = $("#via-lecteur");
        lecteur.src = ev.film; lecteur.classList.remove("hidden");
        toast(t("videoIaPret", "").replace(/<[^>]+>/g, ""), "success");
        rafraichirHistorique(); chargerSante();
      } else if (ev.statut === "annule") {
        finVideoIA(); ecrireVideoIA(t("videoIaAnnule")); toast(t("videoIaAnnule"));
      } else if (ev.statut === "echec") {
        finVideoIA();
        ecrireVideoIA(t("videoIaEchec", esc(messageErreur({ erreur: ev.erreur }))), "error");
        toast(t("videoIaEchec", ""), "error");
      }
      break;
    case "erreur": log(messageErreur({ erreur: ev.texte }), "err"); toast(messageErreur({ erreur: ev.texte }), "error"); $("#mission-status span").textContent = "ERREUR"; break;
  }
};

$("#armer").addEventListener("click", armer);
$("#valider-prenom").addEventListener("click", validerPrenom);
$("#prenom").addEventListener("keydown", (event) => { if (event.key === "Enter") validerPrenom(); });
$("#aller-question").addEventListener("click", () => { frame("frame-accueil"); rendreAccueil(); chargerSante(); });
$("#go").addEventListener("click", lancer);
$("#question").addEventListener("input", questionSaisie);
$("#analyser-maintenant").addEventListener("click", analyserBrouillon);
$("#voix").addEventListener("click", () => {
  state.voixActive = !state.voixActive;
  try { localStorage.setItem("dz-voix", state.voixActive ? "on" : "off"); } catch (_) {}
  majSegmented();
  $("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
  if (!state.voixActive) arreterParole();
});

// ————— tableau de bord, styles, réglages —————
async function chargerSante() {
  try {
    state.sante = await (await fetch("/api/sante")).json();
  } catch (_) { state.sante = null; }
  rendreAccueil();
}
function rendreAccueil() {
  const titre = $("#titre-accueil");
  if (!titre) return;
  titre.textContent = t("accueilBonjour", state.prenom);
  $("#accueil-sous").textContent = t("accueilSous");
  const sante = state.sante || {};
  $("#accueil-stats").innerHTML = [
    [state.archiveCount, t("statArticles")],
    [sante.videos ?? 0, t("statVideos")],
    [sante.cles ?? 0, t("statCles")],
  ].map(([v, l]) => `<div class="stat-card shadow-doux hover:shadow-carte"><strong data-compteur="${esc(v)}">${esc(v)}</strong><span>${esc(l)}</span></div>`).join("");
  const derniers = state.archive.slice(0, 5);
  $("#accueil-articles").innerHTML = derniers.length ? derniers.map((e) => `
    <button class="accueil-article shadow-doux hover:shadow-carte" type="button" data-id="${e.id}">
      <span class="accueil-vignette" aria-hidden="true">✦</span>
      <span class="accueil-article-corps"><span class="accueil-article-titre">#${e.id} — ${esc(e.titre || e.question)}</span>
      <span class="histo-meta"><span class="badge">${e.langue === "ar" ? t("badgeAr") : t("badgeFr")}</span>
      <span class="badge style">${esc(styleLabel(e.style_image))}</span>
      <span>${esc(dateCourte(e.date))}</span></span></span>
    </button>`).join("") : `<p class="muted">${esc(t("aucunArticle"))}</p>`;
  $$("#accueil-articles .accueil-article").forEach((b) => b.addEventListener("click", () => {
    frame("frame-mission");
    document.querySelector(`#historique .histo[data-id="${b.dataset.id}"] button[data-a="voir"]`)?.click();
  }));
  const ligne = (label, valeur) => `<div class="sante-ligne"><span>${esc(label)}</span><strong>${valeur}</strong></div>`;
  $("#accueil-sante").innerHTML =
    ligne(t("santeServeur"), state.sante ? t("santeOk") : t("santeKo"))
    + ligne(t("santeFfmpeg"), sante.ffmpeg ? t("santeOk") : t("santeKo"))
    + ligne(t("santeCles"), sante.cles ? t("santeClesOk", sante.cles) : t("santeClesKo"))
    + (sante.dernier_video
      ? `<div class="sante-ligne"><span>${esc(t("dernierVideo"))}</span>
         <a href="${esc(sante.dernier_video.film)}" download>${esc(t("telecharger"))} 🎬</a></div>`
      : "");
}
async function chargerStyles() {
  try {
    const data = await (await fetch("/api/styles")).json();
    state.styles = data.styles || [];
  } catch (_) { state.styles = []; }
  remplirStyles();
}
function remplirStyles() {
  for (const [selectId, searchId] of [["#style-image", "#style-search"], ["#reg-style", "#reg-style-search"]]) {
    const select = $(selectId);
    if (!select || !state.styles.length) continue;
    const q = ($(searchId)?.value || "").trim().toLowerCase();
    const groupes = new Map();
    for (const st of state.styles) {
      const label = langue === "ar" ? st.ar : st.fr;
      if (q && !label.toLowerCase().includes(q) && !st.ar.includes(q)
          && !st.fr.toLowerCase().includes(q) && !st.cle.includes(q)) continue;
      const g = langue === "ar" ? st.groupe_ar : st.groupe_fr;
      if (!groupes.has(g)) groupes.set(g, []);
      groupes.get(g).push(`<option value="${st.cle}"${st.cle === state.styleImage ? " selected" : ""}>${esc(label)}</option>`);
    }
    select.innerHTML = [...groupes.entries()]
      .map(([g, opts]) => `<optgroup label="${esc(g)}">${opts.join("")}</optgroup>`).join("");
    select.value = state.styleImage;
  }
  const choisi = $("#style-choisi");
  if (choisi) choisi.textContent = t("styleChoisi", styleLabel(state.styleImage));
}
function majSegmented() {
  const marquer = (id, valeur) => $$(`${id} button`).forEach((b) =>
    b.classList.toggle("active", b.dataset.v === valeur));
  marquer("#article-langue", state.articleLangue);
  marquer("#reg-article-langue", state.articleLangue);
  marquer("#reg-langue", langue);
  marquer("#reg-format", state.formatFilm);
  marquer("#reg-voix", state.voixActive ? "on" : "off");
}
function majReglages() {
  $("#reg-prenom").value = state.prenomSauve || state.prenom || "";
  remplirStyles();
  majSegmented();
}
function brancherSegmented(id, appliquer) {
  $$(`${id} button`).forEach((b) => b.addEventListener("click", () => appliquer(b.dataset.v)));
}
brancherSegmented("#article-langue", (v) => {
  state.articleLangue = v;
  try { localStorage.setItem("dz-article-lang", v); } catch (_) {}
  majSegmented();
});
brancherSegmented("#reg-article-langue", (v) => {
  state.articleLangue = v;
  try { localStorage.setItem("dz-article-lang", v); } catch (_) {}
  majSegmented(); toast(t("regSaved"), "success");
});
brancherSegmented("#reg-langue", (v) => { appliquerLangue(v); toast(t("regSaved"), "success"); });
brancherSegmented("#reg-format", (v) => {
  state.formatFilm = v;
  try { localStorage.setItem("dz-format", v); } catch (_) {}
  appliquerFormat(); majSegmented(); toast(t("regSaved"), "success");
});
brancherSegmented("#reg-voix", (v) => {
  state.voixActive = v === "on";
  try { localStorage.setItem("dz-voix", v); } catch (_) {}
  $("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
  if (!state.voixActive) arreterParole();
  majSegmented();
});
for (const [selectId, searchId] of [["#style-image", "#style-search"], ["#reg-style", "#reg-style-search"]]) {
  $(searchId)?.addEventListener("input", remplirStyles);
  $(selectId)?.addEventListener("change", (event) => {
    if (!event.target.value) return;
    state.styleImage = event.target.value;
    try { localStorage.setItem("dz-style", state.styleImage); } catch (_) {}
    remplirStyles();
    toast(t("styleChoisi", styleLabel(state.styleImage)), "success");
  });
}
$("#reg-cles-btn")?.addEventListener("click", () => frame("frame-cles"));
function majRegCles() {
  const el = $("#reg-cles-etat");
  if (el) el.textContent = t(state.clesArmees ? "regClesOk" : "regClesKo");
}
$("#reg-prenom-btn").addEventListener("click", async () => {
  const prenom = $("#reg-prenom").value.trim();
  if (!prenom) return;
  const response = await fetch("/api/profil", { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prenom }) });
  const data = await response.json().catch(() => ({}));
  if (response.ok) {
    state.prenom = state.prenomSauve = data.prenom;
    try { localStorage.setItem("dz-prenom", data.prenom); } catch (_) {}
    $("#prenom-affiche").textContent = data.prenom;
    $("#reg-etat").textContent = t("regSaved");
    toast(t("regSaved"), "success");
  } else {
    $("#reg-etat").textContent = messageErreur(data, response.status);
    $("#reg-etat").className = "form-note error";
  }
});
// préférences mémorisées
try {
  state.articleLangue = localStorage.getItem("dz-article-lang") || "auto";
  state.styleImage = localStorage.getItem("dz-style") || "illustration";
  state.formatFilm = localStorage.getItem("dz-format") || "portrait";
  state.voixActive = localStorage.getItem("dz-voix") !== "off";
} catch (_) {}
$("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
appliquerFormat();
chargerStyles();

let themeInitial = "lumiere";
try { themeInitial = localStorage.getItem("dz-theme-v2") || "lumiere"; } catch (_) {}
appliquerTheme(themeInitial);
appliquerLangue(langue);
rafraichirStats();

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || !state.voixActive || !("speechSynthesis" in window)) return;
  if (button.id === "voix" && !state.voixActive) return;
  const texte = t("vive", state.prenom);
  state.fileTTS.unshift({ texte, voix: "F" });
  if (state.fileTTS.length > 5) state.fileTTS = state.fileTTS.slice(0, 5);
  viderFileTTS();
});

// Démarrage robuste : le navigateur s'ouvre parfois avant que le serveur
// réponde — on réessaie, et un échec réseau ne renvoie JAMAIS aux clés
// quand un prénom est déjà mémorisé.
async function demarrage(essais = 25) {
  for (let i = 0; i < essais; i++) {
    try {
      const [flotte, profil] = await Promise.all([
        fetch("/api/flotte").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
        fetch("/api/profil").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      ]);
      return [flotte, profil];
    } catch (_) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return null;
}
demarrage()
  .then((resultat) => {
    if (!resultat) {
      let prenomLocal = "";
      try { prenomLocal = localStorage.getItem("dz-prenom") || ""; } catch (_) {}
      state.prenomSauve = prenomLocal; state.prenom = prenomLocal;
      $("#prenom-affiche").textContent = state.prenom || "ami";
      mode(t("modeServeur"));
      frame(state.prenom ? "frame-accueil" : "frame-prenom");
      if (state.prenom) { rendreAccueil(); }
      return;
    }
    const [flotte, profil] = resultat;
    let prenomLocal = "";
    try { prenomLocal = localStorage.getItem("dz-prenom") || ""; } catch (_) {}
    state.prenomSauve = profil.prenom || prenomLocal;
    state.prenom = state.prenomSauve;
    $("#prenom").value = state.prenom;
    $("#prenom").placeholder = "Ex. : Amine";
    $("#prenom-affiche").textContent = state.prenom || "ami";
    if (flotte.armee) {
      state.clesArmees = true;
      try { localStorage.setItem("dz-cles-armees", "1"); } catch (_) {}
      afficherFlotte(flotte.cles);
      if (state.prenom) {
        // Prénom déjà mémorisé : on ne le redemande pas à chaque lancement.
        $("#prenom-etat").textContent = t("prenomSaved", state.prenom);
        $("#prenom-etat").className = "form-note success";
        frame("frame-accueil");
        rendreAccueil(); chargerSante();
      } else {
        frame("frame-prenom");
      }
    } else {
      mode(t("modeClesKo"));
      frame("frame-cles");
    }
  });
rafraichirHistorique();

// ————— طبقة الحركة: ripple، عدّادات، دخول متدرّج، ميلان البطاقات —————
(function coucheMotion() {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("pointerdown", (event) => {
    const bouton = event.target.closest("button");
    if (!bouton || reduit) return;
    const r = bouton.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2.2;
    const onde = document.createElement("span");
    onde.className = "ripple";
    onde.style.width = onde.style.height = d + "px";
    onde.style.left = (event.clientX - r.left) + "px";
    onde.style.top = (event.clientY - r.top) + "px";
    bouton.appendChild(onde);
    setTimeout(() => onde.remove(), 600);
  });
  function compter(element) {
    const cible = parseFloat(element.dataset.compteur);
    if (!Number.isFinite(cible) || reduit) { element.textContent = element.dataset.compteur; return; }
    const debut = performance.now(), duree = 900;
    (function pas(maintenant) {
      const p = Math.min(1, (maintenant - debut) / duree);
      const doux = 1 - Math.pow(1 - p, 3);
      element.textContent = Math.round(cible * doux);
      if (p < 1) requestAnimationFrame(pas);
    })(debut);
  }
  function inclinaison(element) {
    if (reduit || element.dataset.tilt) return;
    element.dataset.tilt = "1";
    element.addEventListener("pointermove", (event) => {
      const r = element.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - .5;
      const y = (event.clientY - r.top) / r.height - .5;
      element.style.transform = `perspective(700px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
    });
    element.addEventListener("pointerleave", () => { element.style.transform = ""; });
  }
  window.__animerEcran = (id) => {
    const ecran = document.getElementById(id);
    if (!ecran) return;
    const blocs = ecran.querySelectorAll(
      ".accueil-tete, .stat-card, .accueil-card, .question-heading, .question-card, " +
      ".analyse-card, .mission-top, .article-card, .mission-side, .form-card, .welcome, " +
      ".section-heading, .kb-toolbar, .dialogue-card");
    blocs.forEach((bloc, i) => {
      bloc.classList.add("reveal");
      bloc.classList.remove("visible");
      setTimeout(() => bloc.classList.add("visible"), reduit ? 0 : 60 + i * 85);
    });
    ecran.querySelectorAll("[data-compteur]").forEach(compter);
    ecran.querySelectorAll(".stat-card, .accueil-article").forEach(inclinaison);
  };
  // البطاقات اللي تتولّد بعد التحميل (أرشيف/معرفة/وسائط) تدخل متدرّجة ثاني
  new MutationObserver((mutations) => {
    for (const m of mutations) for (const noeud of m.addedNodes) {
      if (!(noeud instanceof HTMLElement)) continue;
      const cibles = noeud.matches?.(".histo, .kb-card, .media-card, .accueil-article, .stat-card")
        ? [noeud] : [...(noeud.querySelectorAll?.(".histo, .kb-card, .media-card, .accueil-article, .stat-card") || [])];
      cibles.forEach((c, i) => {
        if (c.classList.contains("reveal")) return;
        c.classList.add("reveal");
        setTimeout(() => c.classList.add("visible"), reduit ? 0 : 40 + i * 60);
        if (c.matches(".stat-card, .accueil-article")) inclinaison(c);
        c.querySelectorAll?.("[data-compteur]").forEach(compter);
      });
    }
  }).observe(document.getElementById("app"), { childList: true, subtree: true });
})();

// ————— Money Press: سؤال يتكتب ويتحول لمقال + بارالاكس + زر مغناطيسي —————
(function heroVivant() {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const demo = document.querySelector(".hero-demo");
  const tape = document.getElementById("hero-typing");
  const questions = ["كيف بُنيت قصبة الجزائر؟", "بحث مدرسي حول دورة الماء",
                     "Comment fonctionne un astrolabe ?", "ما سر أرز الأطلس؟"];
  if (demo && tape) {
    if (reduit) { tape.textContent = questions[0]; demo.classList.add("article-visible"); }
    else {
      let qi = 0, ci = 0, efface = false;
      (function pas() {
        const q = questions[qi];
        ci += efface ? -2 : 1;
        tape.textContent = q.slice(0, Math.max(0, ci));
        let delai = efface ? 26 : 62;
        if (!efface && ci >= q.length) {
          document.getElementById("hero-demo-titre").textContent = q;
          demo.classList.add("article-visible"); efface = true; delai = 2600;
        } else if (efface && ci <= 0) {
          demo.classList.remove("article-visible"); efface = false;
          qi = (qi + 1) % questions.length; delai = 450;
        }
        setTimeout(pas, delai);
      })();
    }
  }
  if (reduit || !window.matchMedia("(pointer: fine)").matches) return;
  const hero = document.querySelector(".accueil-tete");
  hero?.addEventListener("pointermove", (event) => {
    const r = hero.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width - .5;
    const y = (event.clientY - r.top) / r.height - .5;
    hero.querySelectorAll("[data-parallax]").forEach((el) => {
      const f = parseFloat(el.dataset.parallax) || 0;
      el.style.translate = `${x * f}px ${y * f}px`;
    });
  });
  hero?.addEventListener("pointerleave", () =>
    hero.querySelectorAll("[data-parallax]").forEach((el) => { el.style.translate = ""; }));
  const magnetique = document.getElementById("accueil-nouveau");
  magnetique?.addEventListener("pointermove", (event) => {
    const r = magnetique.getBoundingClientRect();
    const x = event.clientX - r.left - r.width / 2, y = event.clientY - r.top - r.height / 2;
    magnetique.style.transform = `translate(${x * .14}px, ${y * .3}px)`;
  });
  magnetique?.addEventListener("pointerleave", () => { magnetique.style.transform = ""; });
})();
