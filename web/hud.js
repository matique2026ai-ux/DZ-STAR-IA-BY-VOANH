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
    goBtn: "اصنع مقالي الجزائري", animer: "▶ شغّل الأنيماسيون",
    exportBtn: "⬇ صدّر MP4", pExport: "🎬 صدّر MP4",
    formatPortrait: "📱 عمودي للهاتف 9:16", formatPaysage: "🖥 أفقي للشاشة 16:9",
    archiveHelp: "اضغط 📖 قدام أي مقال باش يرجع يظهر هنا، تقراه وتشغّل الأنيماسيون وتصدّرو MP4.",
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
    analyseEcoute: "الصوتان يسمعان سؤالك…", analyseH: "الصوت الرجالي · إعادة صياغة",
    analyseF: "الصوت النسائي · سؤال موازٍ", analysePrenom: "الصوت النسائي · الاسم",
    analyseMethode: "الصوت الرجالي · الطريقة", analyseSecours: "راني نقرا سؤالك ونحضّر لك الأسئلة.",
    vive: (n) => n ? `${n}، تحيا الجزائر!` : "تحيا الجزائر!",
    intro: (n) => [["F", `شكون هذا ${n}؟`], ["H", "يا ملاكي، راني نخدم. حنا جديين في الجزائر، ما تبدايش."], ["F", "انت ما تبداش. سقسيه واش يحب."], ["H", "صحيت خويا، واش تحب؟"]],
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
    goBtn: "CRÉER MON ARTICLE ALGÉRIEN", animer: "▶ ANIMER L’ÉMISSION",
    exportBtn: "⬇ EXPORTER EN MP4", pExport: "🎬 MP4",
    formatPortrait: "📱 Portrait TikTok 9:16", formatPaysage: "🖥 Paysage 16:9",
    archiveHelp: "Clique 📖 devant un article pour le rouvrir ici, le lire, l’animer et l’exporter en MP4.",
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
    analyseEcoute: "Les voix écoutent ton brouillon…", analyseH: "IA homme · reformulation",
    analyseF: "IA femme · question parallèle", analysePrenom: "IA femme · prénom",
    analyseMethode: "IA homme · méthode", analyseSecours: "Je lis ta question et je prépare les questions.",
    vive: (n) => n ? `${n}, vive l’Algérie !` : "Vive l’Algérie !",
    intro: (n) => [["F", `C’est qui, ce ${n} ?`], ["H", "Mon ange, je travaille. On est sérieux en Algérie, ne commence pas."], ["F", "Toi, ne commence pas. Demande-lui ce qu’il veut."], ["H", "Ok frère, tu veux quoi ?"]],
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
  // Les deux langues visibles, l'active marquée ✓ (le seul nom de l'autre
  // langue prêtait à confusion).
  $("#nav-lang").textContent = langue === "ar" ? "العربية ✓ | Français" : "العربية | Français ✓";
  $("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
  chargerVoix();
  rafraichirHistorique();
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[char]));
}

function delai(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function frame(id) {
  $$(".frame").forEach((element) => element.classList.toggle("active", element.id === id));
  $("#chargement")?.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function mode(texte) {
  const element = $("#mode span");
  if (element) element.textContent = texte;
}

function log(texte, classe = "") {
  const ligne = document.createElement("div");
  ligne.className = `tick ${classe}`;
  ligne.textContent = texte;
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
  $("#livrable").innerHTML = '<p class="muted">L’article apparaîtra ici, entièrement mis en page.</p>';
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
    mode("CLÉS ENREGISTRÉES");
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
        borderColor: "#006233", backgroundColor: "rgba(0, 98, 51, .18)", borderWidth: 2,
      }] },
      options: { responsive: true, plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: "#68776e", maxRotation: 45 } }, y: { ticks: { color: "#68776e" }, beginAtZero: true } } },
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
  mode("ARTICLE LIVRÉ");
  $("#mission-status span").textContent = "LIVRÉ";
}

async function rafraichirHistorique() {
  try {
    const response = await fetch("/api/historique");
    const liste = await response.json();
    state.archiveCount = liste.length;
    $("#archive-count").textContent = liste.length;
    $("#historique").innerHTML = liste.map((entry) => `
      <div class="histo" data-id="${entry.id}">
        <span class="histo-q" title="${esc(entry.question)}">#${entry.id} — ${esc((entry.titre || entry.question).slice(0, 42))}</span>
        <span class="histo-actions">
          <button data-a="voir" type="button" title="Voir">📖</button>
          <button data-a="relancer" type="button" title="Relancer">↻</button>
          <button data-a="reecrire" type="button" title="Réécrire">♻</button>
          <button data-a="supprimer" type="button" title="Supprimer">🗑</button>
        </span>
      </div>`).join("") || `<p class="muted">${esc(t("archiveEmpty"))}</p>`;
    return liste;
  } catch (_) {
    $("#historique").innerHTML = '<p class="muted">Archive indisponible.</p>';
    return [];
  }
}

$("#historique").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const id = Number(button.closest(".histo").dataset.id);
  const action = button.dataset.a;
  if (action === "voir") {
    frame("frame-mission");
    try {
      const response = await fetch(`/api/historique/${id}`);
      const mission = await response.json();
      if (!response.ok) throw new Error(mission.erreur || "Article introuvable dans l’archive.");
      if (!mission.article) throw new Error("Cet article archivé n’a pas de texte livré.");
      afficherArticle(mission);
      log(t("articleReopened", id), "sys");
    } catch (error) {
      $("#livrable").innerHTML = `<p class="muted">${esc(error.message)}</p>`;
      log(error.message, "err");
    }
    return;
  }
  if (action === "relancer") {
    reinitialiserMission(); frame("frame-mission");
    await fetch(`/api/historique/${id}/relancer`, { method: "POST" });
    return;
  }
  if (action === "reecrire") {
    const consignes = window.prompt("Consignes de réécriture :", "");
    if (consignes?.trim()) reecrire(id, consignes);
    return;
  }
  if (action === "supprimer") {
    await fetch(`/api/historique/${id}`, { method: "DELETE" });
    rafraichirHistorique();
  }
});

async function armer() {
  const texte = $("#cles").value.trim();
  if (!texte && state.clesArmees) { frame(state.prenom ? "frame-question" : "frame-prenom"); return; }
  if (!texte) {
    $("#cles-etat").textContent = "Colle au moins une clé commençant par sk-.";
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
    $("#cles-etat").textContent = `${data.cles} clé(s) enregistrée(s) localement. La production réelle commencera avec la mission.`;
    $("#cles-etat").className = "form-note success";
    await delai(450);
    frame(state.prenom ? "frame-question" : "frame-prenom");
  } catch (error) {
    $("#cles-etat").textContent = error.message;
    $("#cles-etat").className = "form-note error";
  } finally {
    $("#armer").disabled = false;
  }
}

async function validerPrenom() {
  const prenom = $("#prenom").value.trim();
  if (!prenom) {
    $("#prenom-etat").textContent = "Écris ton prénom pour continuer.";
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
    $("#prenom-etat").textContent = "Prénom enregistré localement.";
    $("#prenom-etat").className = "form-note success";
    if (!premiereFois) { frame("frame-question"); return; }
    $("#dialogue-intro").innerHTML = "";
    frame("frame-dialogue");
    await jouerIntroduction();
  } catch (error) {
    $("#prenom-etat").textContent = error.message;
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
    if (!response.ok) throw new Error(data.erreur || "Analyse indisponible");
    $("#analyse").innerHTML = "";
    analyseItem("h", t("analyseH"), data.question_reformulee || "Encore un peu de matière.");
    (data.questions_femmes || []).forEach((question) => analyseItem("f", t("analyseF"), question));
    analyseItem("f", t("analysePrenom"), data.analyse_prenom);
    analyseItem("h", t("analyseMethode"), data.remarques_homme);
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
  if (!question) return;
  if (!state.clesArmees) { frame("frame-cles"); return; }
  if (!state.prenom) {
    frame("frame-prenom");
    $("#prenom-etat").textContent = "Valide ton prénom pour lancer la mission.";
    $("#prenom-etat").className = "form-note error";
    return;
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
      body: JSON.stringify({ question, prenom: state.prenom }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erreur || "Mission refusée");
    state.mission = data.mission;
    $("#mission-status span").textContent = "EN COURS";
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
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consignes }),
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

function ecrireExport(html, classe = "") {
  // Le statut doit se voir dans l'article ET dans le lecteur ouvert.
  for (const cible of ["#export-etat", "#p-export-etat"]) {
    const element = $(cible);
    if (element) { element.innerHTML = html; element.className = `form-note ${classe}`; }
  }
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
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ format: state.formatFilm }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.erreur || `le serveur a répondu ${response.status}`);
    ecrireExport(t("exportLaunched", esc(data.scenes ?? state.manifest.length)));
  } catch (error) {
    ecrireExport(t("exportFailed", esc(error.message)), "error");
  }
}
$("#export-mp4").addEventListener("click", exporterFilm);
$("#p-export").addEventListener("click", exporterFilm);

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
  try { localStorage.setItem("dz-theme", theme); } catch (_) {}
  $("#theme").textContent = theme === "nuit" ? "☀️" : "🌙";
}

$("#nav-atelier").addEventListener("click", async () => {
  await rafraichirHistorique();
  frame(state.mission || state.archiveCount ? "frame-mission" : state.prenom ? "frame-question" : state.clesArmees ? "frame-prenom" : "frame-cles");
});
$("#nav-archive").addEventListener("click", async () => { frame("frame-mission"); await rafraichirHistorique(); });
$("#nav-prenom").addEventListener("click", () => {
  $("#prenom").value = state.prenomSauve || state.prenom || "";
  $("#prenom-etat").textContent = state.prenomSauve ? t("prenomChange", state.prenomSauve) : "";
  $("#prenom-etat").className = "form-note success";
  frame("frame-prenom");
});
const allerQuestion = () => frame(state.prenom ? "frame-question" : state.clesArmees ? "frame-prenom" : "frame-cles");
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
      log(ev.texte, "sys"); mode("CLÉS ENREGISTRÉES"); break;
    case "alerte":
      log(ev.texte, "err"); mode("CLÉS REQUISES"); break;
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
    case "dialogue": log(`${ev.agent} : ${ev.texte}`); break;
    case "tts": parler(ev.texte, ev.voix || "H"); paroleAffichee(ev.voix, ev.texte); break;
    case "livre":
      log(`★ Article terminé en ${ev.duree} s`, "sys"); afficherArticle(ev); rafraichirHistorique(); break;
    case "memoire": log(`Mémoire enrichie : ${ev.total} observation(s)`, "sys"); break;
    case "export":
      if (ev.statut === "encours") ecrireExport(t("exportProgress", esc(ev.fait), esc(ev.total)));
      else if (ev.statut === "pret") ecrireExport(t("exportReady", esc(ev.film)), "success");
      else if (ev.statut === "echec") ecrireExport(t("exportFailed", esc(ev.erreur)), "error");
      break;
    case "erreur": log(ev.texte, "err"); $("#mission-status span").textContent = "ERREUR"; break;
  }
};

$("#armer").addEventListener("click", armer);
$("#valider-prenom").addEventListener("click", validerPrenom);
$("#prenom").addEventListener("keydown", (event) => { if (event.key === "Enter") validerPrenom(); });
$("#aller-question").addEventListener("click", () => frame("frame-question"));
$("#go").addEventListener("click", lancer);
$("#question").addEventListener("input", questionSaisie);
$("#analyser-maintenant").addEventListener("click", analyserBrouillon);
$("#voix").addEventListener("click", () => {
  state.voixActive = !state.voixActive;
  $("#voix").textContent = t(state.voixActive ? "voixOn" : "voixOff");
  if (!state.voixActive) arreterParole();
});

let themeInitial = "nuit";
try { themeInitial = localStorage.getItem("dz-theme") || "nuit"; } catch (_) {}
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

Promise.all([fetch("/api/flotte").then((response) => response.json()), fetch("/api/profil").then((response) => response.json())])
  .then(([flotte, profil]) => {
    let prenomLocal = "";
    try { prenomLocal = localStorage.getItem("dz-prenom") || ""; } catch (_) {}
    state.prenomSauve = profil.prenom || prenomLocal;
    state.prenom = state.prenomSauve;
    $("#prenom").value = state.prenom;
    $("#prenom").placeholder = "Ex. : Amine";
    $("#prenom-affiche").textContent = state.prenom || "ami";
    if (flotte.armee) {
      afficherFlotte(flotte.cles);
      if (state.prenom) {
        // Prénom déjà mémorisé : on ne le redemande pas à chaque lancement.
        $("#prenom-etat").textContent = t("prenomSaved", state.prenom);
        $("#prenom-etat").className = "form-note success";
        frame("frame-question");
      } else {
        frame("frame-prenom");
      }
    } else {
      mode("CLÉS REQUISES");
      frame("frame-cles");
    }
  })
  .catch(() => { mode("SERVEUR LOCAL"); frame("frame-cles"); });
rafraichirHistorique();
