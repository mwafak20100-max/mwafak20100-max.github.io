# -*- coding: utf-8 -*-
# Games part A: GTA family
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    from platforms import PLATS
except Exception:
    PLATS = {}
GAMES_A = [
{
 "slug": "gta-san-andreas",
 "ar": "GTA: San Andreas — سان أندرياس",
 "en": "Grand Theft Auto: San Andreas",
 "mono": "SA",
 "c1": "#1b3a2f", "c2": "#8fd6b4",
 "tag": "عالم مفتوح",
 "plat": "PC · PS2 · Xbox · أندرويد (نسخة ٢٠١٣)",
 "how": [
  "افتح اللعبة واقف في أي مكان (مش لازم تكون في مهمة).",
  "دوس على الحروف واحد ورا التاني على الكيبورد. مش هتلاقي خانة تكتب فيها: بتكتب واللعبة شغالة.",
  "لو الكود اتقبل، هتظهر رسالة فوق الشاشة زي «Cheat activated» أو هتلاقي التأثير حصل فورًا.",
  "الأكواد دي بتتقفل لوحدها لو حاولت تستخدمها في مهمة معيّنة، وبعضها بيمنع إتمام المهمة. خزّن قبل أي كود وأنت في مهمة.",
 ],
 "hownote": "الجدول ده نسخة الكمبيوتر. البلايستيشن والإكس بوكس ليهم أزرار، وأندرويد ٢٠١٣ ليه أكواد حروف زي الكمبيوتر بس محتاج كيبورد: كل منصة في تاب لوحده فوق.",
 "groups": [
  {"t": "صحة وفلوس ومستوى الشرطة", "c": [
   ["HESOYAM", "صحة كاملة + درع + ٢٥٠ ألف دولار + إصلاح العربية اللي راكبها", "أشهر كود في اللعبة. بيمدّي كمان عربية الشرطة اللي جنبك."],
   ["BAGUVIX", "صحة لا نهائية", "الانفجارات والغرق والرصاص من هليكوبتر الشرطة لسه بيأثروا."],
   ["AEDUWNV", "CJ مش بيجوع خلاص", ""],
   ["KVGYZQK", "أقل دهون وأقل عضل", "بيرجّع شكل CJ للوزن الطبيعي."],
   ["BTCDBCB", "أقصى نسبة دهون", ""],
   ["BUFFMEUP", "أقصى عضل", ""],
   ["VKYPQCF", "أقصى ستامينا (جري أطول)", ""],
   ["CVWKXAM", "نفس لا نهائي تحت المية", ""],
   ["AEZAKMI", "تثبيت الشرطة: مفيش نجوم خالص", "بيرجع لوحده لو دخلت مهمة أو عملت جريمة داخل مهمة."],
   ["ASNAEB", "إزالة النجوم اللي عليك دلوقتي", ""],
   ["TURNUPTHEHEAT", "زيادة نجمتين مطاردة", ""],
   ["BRINGITON", "ست نجوم (أقصى مطاردة)", ""],
   ["PROFESSIONALKILLER", "كل الأسلحة توصل لمستوى Hitman", ""],
  ]},
  {"t": "أسلحة وذخيرة", "c": [
   ["LXGIWYL", "طقم أسلحة ١ (بيسبول، مسدس، شوزن، AK، آر بي جي، مولوتوف)", "كل مرة تدخّله بتاخد ذخيرة، ولو كررته كتير بتوصل لذخيرة لا نهائية."],
   ["KJKSZPJ", "طقم أسلحة ٢ (سكينة، ديزرت إيجل، TEC 9، M4، قناصة، قاذف لهب)", ""],
   ["UZUMYMW", "طقم أسلحة ٣ (منشار، SPAS 12، SMG، قاذف صواريخ موجه)", ""],
   ["FULLCLIP", "ذخيرة لا نهائية بدون إعادة تعبئة", "بيأثر على الماشيين كمان، وممكن يعمل مشكلة في الأصوات."],
   ["IAVENJQ", "لكمات قوية: ضربة واحدة بتموّت", "الماشيين كمان بقى عندهم اللكمة دي، فأي حد يضربك هيموّتك."],
   ["YECGAA", "جيت باك (Jetpack)", ""],
   ["AIYPWZQP", "باراشوت", ""],
  ]},
  {"t": "مركبات وطيران", "c": [
   ["AIWPRTON", "دبابة Rhino", ""],
   ["JUMPJET", "طيّارة Hydra", ""],
   ["OHDUDE", "هليكوبتر Hunter المسلحة", ""],
   ["MONSTERMASH", "مونستر تراك", ""],
   ["RIPAZHA", "العربيات تطير (تتحكم فيها زي طيّارة)", ""],
   ["FLYINGFISH", "المراكب تطير", ""],
   ["SPEEDFREAK", "نيترو لكل العربيات", ""],
   ["CPKTNWT", "تفجير كل العربيات اللي في الشارع", "أي حد يموت بسبب الكود بيتحسب في عدّاد قتلاك."],
   ["JCNRUAD", "عربية CJ مش بتتكسر وبتدمر أي عربية تخبطها", "ممكن تفقد الحماية بعد مشهد أو مهمة، اطلع وانزل من العربية تاني."],
   ["WHEELSONLYPLEASE", "العربيات تبقى عجل بس (شفافة)", ""],
  ]},
  {"t": "الشارع والجو", "c": [
   ["YLTEICZ", "سواقين عدوانيين", ""],
   ["GHOSTTOWN", "مفيش ماشيين في الشارع", ""],
   ["IOJUFZN", "الناس بتهيج وتضرب بعض (riot)", ""],
   ["AJLOJYQY", "هياج بالعصي الجولف", ""],
   ["BGLUAWML", "الماشيين بيهجموا عليك وبيمسكوا مسدسات", ""],
   ["FOOOXFT", "كل الماشيين مسلحين", ""],
   ["STATEOFEMERGENCY", "حالة طوارئ في كل الولاية", ""],
   ["LIFESABEACH", "جو الشاطئ: لبس CJ وماشيين الشاطئ", ""],
   ["PRIEBJ", "جو الكرنفال: مهرجين وعربيات ملاهي", ""],
   ["BEKKNQV", "بيمب مود (بدلة Gimp وماشيين بيمبس)", ""],
   ["BLUESUEDESHOES", "كل الماشيين بقوا إلفيس", ""],
   ["ZEIIVG", "إشارات المرور خضرا دايمًا", ""],
  ]},
 ],
 "src": [["GTA Wiki — Cheats in GTA San Andreas (جدول أكواد PC)", "https://gta.fandom.com/wiki/Cheats_in_GTA_San_Andreas"]],
 "faq": [
  ["ليه أكواد سان أندرياس بتتقفل وأنا في مهمة؟", "اللعبة بتوقف الأكواد أثناء المهام عشان متكسرش سكربت المهمة. لو الكود مردش، اطلع من المهمة أو أعد تحميل آخر تخزين."],
  ["أكواد الأندرويد مختلفة؟", "أيوه. نسخة الأندرويد اللي نزلت ٢٠١٣ ليها أكوادها الخاصة، والأكواد المكتوبة هنا للكمبيوتر. فيه أكواد كتير شغالة على الاتنين، بس مش كلها."],
  ["الكود مش بيتكتب، إيه المشكلة؟", "بتكتبه واللعبة شغالة، مش في قايمة. لو الكيبورد عربي، حوّله إنجليزي الأول، وبطّل أي برنامج بياخد الحروف (زي Discord overlay)."],
 ],
},
{
 "slug": "gta-vice-city",
 "ar": "GTA: Vice City — فايس سيتي",
 "en": "Grand Theft Auto: Vice City",
 "mono": "VC",
 "c1": "#3b1f4d", "c2": "#ff9ecb",
 "tag": "عالم مفتوح",
 "plat": "PC · PS2 · Xbox · أندرويد",
 "how": [
  "ادخل اللعبة، واقف في أي مكان في المدينة (مش في مهمة).",
  "اكتب الكود بالحروف على الكيبورد واللعبة شغالة، من غير أي خانة كتابة.",
  "لو اتقبل، هتلاقي رسالة تأكيد فوق الشاشة أو التأثير حصل على طول.",
  "خزّن قبل ما تجرب أكواد بتغيّر الشارع (زي الهياج أو تفجير العربيات).",
 ],
 "hownote": "كل الأكواد هنا نسخة الكمبيوتر. على أندرويد معظمها شغال بنفس الكتابة، ما عدا اللي مكتوب جنبه حاجة تانية.",
 "groups": [
  {"t": "صحة ودرع وأسلحة", "c": [
   ["ASPIRINE", "صحة كاملة، ولو راكب عربية بتتصلح كمان", ""],
   ["PRECIOUSPROTECTION", "درع كامل", ""],
   ["THUGSTOOLS", "طقم أسلحة أساسي (بيسبول، مسدس، مولوتوف، شوزن، TEC 9، Ruger، قناصة، قاذف لهب)", "لو كررته بتوصل لذخيرة لا نهائية."],
   ["PROFESSIONALTOOLS", "طقم أسلحة متوسط (كاتانا، قنابل، .357، شوزن قصير، Mac 10، M4، قناصة، آر بي جي)", ""],
   ["NUTTERTOOLS", "طقم أسلحة متقدم (منشار، قنابل، SPAS 12، SMG، M4، ميني جن، قناصة)", ""],
   ["ICANTTAKEITANYMORE", "انتحار فوري (أو خسارة صحة كبيرة)", ""],
  ]},
  {"t": "عربيات", "c": [
   ["GETTHEREFAST", "عربية Sabre Turbo", ""],
   ["BETTERTHANWALKING", "عربية Caddy (عربة جولف)", ""],
   ["THELASTRIDE", "عربية Romero اللي بتشيل الموتى", ""],
   ["RUBBISHCAR", "عربية Trashmaster (زبالة)", ""],
   ["ROCKANDROLLCAR", "ليموزين Love Fist", ""],
   ["PANZER", "دبابة Rhino", ""],
   ["GETTHEREAMAZINGLYFAST", "Hotring Racer", ""],
   ["GETTHEREVERYFASTINDEED", "Hotring Racer (نسخة تانية)", ""],
   ["GETTHEREQUICKLY", "Bloodring Banger", ""],
   ["TRAVELINSTYLE", "Bloodring Banger (نسخة تانية)", ""],
   ["COMEFLYWITHME", "جاذبية منخفضة للعربيات (تطير)", ""],
   ["SEAWAYS", "العربيات بتمشي على المية", ""],
   ["AIRSHIP", "المراكب تطير", ""],
   ["WHEELSAREALLINEED", "العربيات تبقى عجل بس", ""],
   ["LOADSOFLITTLETHINGS", "تعديل عشوائي في حجم العجل والسرعة والتحكم", ""],
   ["GRIPISEVERYTHING", "تماسك أعلى وطيران أعلى للعربيات", ""],
   ["BIGBANG", "تفجير كل العربيات في الشارع", "هليكوبتر الشرطة وطيّارة Dodo مش بيتأثروا."],
  ]},
  {"t": "الشرطة والشارع والجو", "c": [
   ["LEAVEMEALONE", "إزالة كل النجوم", "على أندرويد بينزّل نجمتين بس."],
   ["YOUWONTTAKEMEALIVE", "زيادة نجمتين مطاردة", ""],
   ["MIAMITRAFFIC", "سواقين عدوانيين", ""],
   ["IWANTITPAINTEDBLACK", "كل عربيات الشارع سودا", ""],
   ["AHAIRDRESSERSCAR", "كل عربيات الشارع بمبي", ""],
   ["GREENLIGHT", "إشارات المرور خضرا دايمًا", ""],
   ["ALOVELYDAY", "جو مشمس صافي", ""],
   ["APLEASANTDAY", "سحاب خفيف", ""],
   ["CATSANDDOGS", "مطر وعاصفة", ""],
   ["CANTSEEATHING", "شبورة", ""],
   ["ABITDRIEG", "جو غايم", ""],
   ["CHICKSWITHGUNS", "بنات البيكيني بيمسكوا M4", ""],
   ["FANNYMAGNET", "البنات بتتبعك في الشارع", ""],
   ["PROGRAMMER", "جسم تومي يبقى رفيع", ""],
   ["DEEPFRIEDMARSBARS", "جسم تومي يبقى تخين", ""],
  ]},
 ],
 "src": [["GTA Wiki — Cheats in GTA Vice City (جدول PC/Android)", "https://gta.fandom.com/wiki/Cheats_in_GTA_Vice_City"]],
 "faq": [
  ["أكتب الكود فين في فايس سيتي؟", "في أي مكان واللعبة شغالة، بالحروف على الكيبورد. مفيش قايمة أكواد في اللعبة."],
  ["أكواد الهياج أو تفجير العربيات بتبوّظ المهام؟", "ممكن. أي كود بيغيّر حالة الشارع أو الماشيين الأفضل تشيله (بإدخال كود مضاد أو إعادة تحميل) قبل ما تبدأ مهمة."],
  ["نسخة Definitive Edition؟", "النسخة المعاد إصدارها بتقبل نفس الأكواد الأساسية، بس بعض أكواد الجو واللبس بتتصرف بشكل مختلف شوية."],
 ],
},
{
 "slug": "gta-5",
 "ar": "GTA V — جراند ثفت أوتو ٥",
 "en": "Grand Theft Auto V",
 "mono": "V",
 "c1": "#0b3d2e", "c2": "#f5d76e",
 "tag": "عالم مفتوح",
 "plat": "PC · PS4/PS5 · Xbox",
 "how": [
  "على الكمبيوتر: دوس على زر ~ (أو `) عشان تفتح الكونسول، اكتب الكود، وبعدين Enter.",
  "على البلايستيشن والإكس بوكس: نفس التأثير ليه رقم تليفون بتدوّره في موبايل اللعبة (مثال: 1-999-887-853 لصحة ودرع كاملين).",
  "أكواد GTA V بتشتغل في القصة بس (Story Mode)، مش في GTA Online.",
  "أي كود بتستخدمه بيقفل الإنجازات (Achievements) على الحساب ده.",
 ],
 "hownote": "التاب الأول أوامر الكمبيوتر. التابات التانية فيها أزرار البلايستيشن والإكس بوكس وأرقام الموبايل اللي بتتصل منها.",
 "groups": [
  {"t": "صحة وقدرات", "c": [
   ["TURTLE", "صحة ودرع كاملين", "أشهر كود في اللعبة."],
   ["PAINKILLER", "مناعة كاملة لمدة ٥ دقايق", "بعد الخمس دقايق بترجع عادي."],
   ["POWERUP", "إعادة شحن القدرة الخاصة على طول", ""],
   ["CATCHME", "جري سريع", ""],
   ["GOTGILLS", "سباحة سريعة ونفس أطول", ""],
   ["HOPTOIT", "قفزة عالية", ""],
   ["FLOATER", "جاذبية القمر (تنط وتطفو)", ""],
  ]},
  {"t": "أسلحة وقتال", "c": [
   ["TOOLUP", "كل الأسلحة والذخيرة (شوزن، آر بي جي، قنابل، SMG، بندقية)", ""],
   ["HOTHANDS", "لكمات متفجرة", ""],
   ["INCENDIARY", "رصاص ولّهب", ""],
   ["HIGHEX", "رصاص متفجر", ""],
  ]},
  {"t": "الشرطة والجو", "c": [
   ["LAWYERUP", "إنزال مستوى المطاردة نجمة", ""],
   ["FUGITIVE", "رفع مستوى المطاردة نجمة", ""],
   ["MAKEITRAIN", "تغيير الجو (مطر، شمس، عاصفة)", ""],
   ["LIQUOR", "وضع السكران", ""],
  ]},
  {"t": "مركبات", "c": [
   ["BANDIT", "عجلة BMX", ""],
   ["BUZZOFF", "هليكوبتر Buzzard المسلحة", ""],
   ["HOLEIN1", "عربة جولف Caddy", ""],
   ["COMET", "عربية Comet", ""],
   ["EXTINCT", "طيّارة Dodo", ""],
   ["DEATHCAR", "عربية Duke O'Death", ""],
   ["FLYSPRAY", "طيّارة رش Duster", ""],
   ["BUBBLES", "غواصة Kraken", ""],
   ["BARNSTORM", "طيّارة Mallard", ""],
   ["VINEWOOD", "ليموزين Stretch", ""],
   ["ROCKET", "موتوسيكل PCJ-600", ""],
   ["RAPIDGT", "عربية Rapid GT", ""],
   ["OFFROAD", "موتوسيكل Sanchez", ""],
   ["TRASHED", "عربية Trashmaster", ""],
  ]},
 ],
 "src": [["GTA Wiki — Cheats in GTA V (أوامر PC وأرقام التليفون)", "https://gta.fandom.com/wiki/Cheats_in_GTA_V"]],
 "faq": [
  ["أكواد GTA V بتشتغل أونلاين؟", "لأ. كل الأكواد للقصة بس، وGTA Online مفيهاش أكواد خالص."],
  ["الكود بيقفل الإنجازات؟", "أيوه، بمجرد ما تدخل كود على الحساب بتقفل الإنجازات. خزّن في خانة تانية لو بتلعب للإنجازات."],
  ["اكتب الكود فين على الكمبيوتر؟", "دوس ~ لفتح الكونسول، اكتب الكود بحروف كابيتال، Enter. لو الكونسول مش بيفتح، فعّل الـConsole من الإعدادات."],
 ],
},
{
 "slug": "gta-4",
 "ar": "GTA IV — جراند ثفت أوتو ٤",
 "en": "Grand Theft Auto IV",
 "mono": "IV",
 "c1": "#26272b", "c2": "#9fb3c8",
 "tag": "عالم مفتوح",
 "plat": "PC · PS3 · Xbox 360",
 "how": [
  "افتح موبايل نيكو في اللعبة (سهم لفوق).",
  "اختار Contacts ثم Dial واكتب رقم الكود بالشكل اللي في الجدول، وبعدين اتصل.",
  "بعد الاتصال بيظهر تأكيد على الشاشة والتأثير بيحصل على طول.",
  "الأكواد بتقفل إنجازات معيّنة، وكل رقم مكتوب جنبه الإنجاز اللي بيتقفل.",
 ],
 "hownote": "GTA IV مفيهاش أوامر كونسول: كل الأكواد أرقام تليفون بتتدوّر في موبايل اللعبة.",
 "groups": [
  {"t": "صحة وأسلحة", "c": [
   ["482-555-0100", "صحة كامل + ذخيرة + إصلاح العربية + طقم أسلحة متقدم", "بيقفل إنجازات Cleaned the Mean Streets و Finish Him و One Man Army."],
   ["362-555-0100", "صحة ودرع كاملين + إصلاح العربية", "بيقفل نفس الإنجازات."],
   ["486-555-0100", "طقم أسلحة متقدم + ذخيرة كاملة", "بيقفل إنجاز Cleaned the Mean Streets."],
   ["486-555-0150", "طقم أسلحة ضعيف + ذخيرة كاملة", ""],
  ]},
  {"t": "الشرطة والجو", "c": [
   ["267-555-0100", "إزالة المطاردة (صفر نجوم)", "بيقفل إنجازي Walk Free و One Man Army."],
   ["267-555-0150", "زيادة نجمة مطاردة", ""],
   ["468-555-0100", "تغيير الجو (٨ حالات بالترتيب)", ""],
  ]},
  {"t": "مركبات", "c": [
   ["227-555-0100", "عربية FIB Buffalo المدرعة", ""],
   ["227-555-0142", "عربية Cognoscenti", ""],
   ["227-555-0175", "عربية Comet", ""],
   ["227-555-0168", "عربية Super GT", ""],
   ["227-555-0147", "عربية Turismo", ""],
   ["625-555-0100", "موتوسيكل NRG 900", ""],
   ["625-555-0150", "موتوسيكل Sanchez", ""],
   ["938-555-0100", "قارب Jetmax السريع", ""],
   ["359-555-0100", "هليكوبتر Annihilator المسلحة", "بيقفل إنجازي Walk Free و One Man Army."],
  ]},
 ],
 "src": [["GTA Wiki — Cheats in GTA IV (أرقام التليفون والإنجازات اللي بتتقفل)", "https://gta.fandom.com/wiki/Cheats_in_GTA_IV"]],
 "faq": [
  ["أكتب رقم الكود فين؟", "موبايل نيكو: سهم لفوق، Contacts، Dial، اكتب الرقم واتصل."],
  ["الأكواد بتنفع في Episodes from Liberty City؟", "الإضافتين (The Lost and Damned و The Ballad of Gay Tony) ليهم أرقامهم الخاصة، والأرقام الأساسية دي للعبة الأصلية."],
  ["ليه الأكواد بتقفل الإنجازات؟", "ده تصميم روكستار: أي كود بيستخدم على الحساب بيمنع إنجازات معيّنة. لو بتجمع إنجازات، العب من غير أكواد."],
 ],
},
]
# -*- coding: utf-8 -*-
# Games part B: Minecraft, The Sims 4, Age of Empires II, Doom
GAMES_B = [
{
 "slug": "minecraft",
 "ar": "ماينكرافت — أوامر الشات",
 "en": "Minecraft (Java & Bedrock)",
 "mono": "MC",
 "c1": "#2b2118", "c2": "#8bc34a",
 "tag": "بناء واستكشاف",
 "plat": "PC (Java) · Bedrock · موبايل",
 "how": [
  "الأوامر بتشتغل لما الأوامر (Cheats) تكون مفعّلة في العالم. لو العالم قديم ومفيهاش أوامر، مفيش طريقة تفعّلها عليه.",
  "دوس T أو / عشان تفتح الشات، واكتب الأمر، وبعدين Enter.",
  "لو الأمر محتاج مستوى صلاحيات، اكتب /op <اسمك> وانت في سيرفر، أو فعّل الأوامر من إعدادات العالم في اللعب الفردي.",
  "@p معناها «أقرب لاعب ليك». بدّلها باسم اللاعب لو بتلعب مع حد.",
  "في نسخة Bedrock الأوامر زيها تقريبًا، والاختلاف في أسماء قليلة (زي /effect و /enchant بتاخد صيغة مختلفة شوية).",
 ],
 "hownote": "دي أوامر رسمية جوّه اللعبة، مش أكواد غش مخفية: مكتوبة في ويكي ماينكرافت الرسمي ومفيهاش أي برنامج خارجي. الفروق بين جافا وبيدروك في تاب لوحده.",
 "groups": [
  {"t": "وضع اللعب والقدرات", "c": [
   ["/gamemode creative", "وضع الإبداع: طيران، وكل البلوكات متاحة", "بدّلها بـ survival أو adventure أو spectator."],
   ["/effect give @p speed 999 4", "سرعة قصوى لمدة طويلة", "الرقم الأخير هو قوة التأثير (٤ = سرعة عالية جدًا)."],
   ["/effect give @p night_vision 999", "رؤية ليلية دائمة", ""],
   ["/effect give @p water_breathing 999", "نفس تحت المية", ""],
   ["/effect clear @p", "إزالة كل التأثيرات", ""],
  ]},
  {"t": "فلوس وموارد وأدوات", "c": [
   ["/give @p diamond 64", "٦٤ ألماسة", "غيّر diamond لأي عنصر: netherite_ingot أو golden_apple."],
   ["/give @p elytra 1", "أجنحة Elytra للطيران", ""],
   ["/give @p netherite_pickaxe 1", "فأس نتيرايت", ""],
   ["/xp add @p 30 levels", "٣٠ مستوى خبرة", ""],
   ["/enchant sharpness 5", "حدّة ٥ على الأداة اللي في إيدك", "لازم تكون ماسك الأداة."],
   ["/clear @p", "تفريغ الحقيبة", ""],
  ]},
  {"t": "عالم وزمن وجو", "c": [
   ["/time set day", "تخلي الوقت نهار", "كمان: night أو noon أو midnight."],
   ["/weather clear", "الجو صافي", "كمان: rain أو thunder."],
   ["/difficulty peaceful", "صعوبة هادية (مفيش وحوش)", "كمان: easy أو normal أو hard."],
   ["/gamerule keepInventory true", "مش بتخسر حاجتك لما تموت", ""],
   ["/gamerule doDaylightCycle false", "توقف تغيّر الوقت", ""],
   ["/seed", "يعرض سيد العالم", "بيفيدك لو عايز تعيد نفس العالم."],
  ]},
  {"t": "تنقّل وتحكّم في العالم", "c": [
   ["/tp @p 0 100 0", "تنقّل لإحداثيات محددة", "الترتيب: X ثم Y (الارتفاع) ثم Z."],
   ["/spawnpoint @p", "تحديد نقطة الرجوع مكانك", ""],
   ["/locate structure village", "يدلّك على أقرب قرية", "كمان: fortress أو stronghold أو ancient_city."],
   ["/summon lightning_bolt", "تنزيل صاعقة مكانك", ""],
   ["/fill ~ ~ ~ ~10 ~5 ~10 stone", "بناء مكعّب حجر ١٠×٥×١٠", "أقصى حجم ٣٢٧٦٨ بلوك في المرة."],
   ["/setblock ~ ~-1 ~ gold_block", "تحويل البلوك اللي تحتك لبلوك دهب", ""],
   ["/kill @e[type=zombie]", "قتل كل الزومبي اللي حواليك", "/kill @p بيموّتك انت."],
  ]},
 ],
 "src": [["Minecraft Wiki — قائمة الأوامر الرسمية", "https://minecraft.wiki/w/Commands"]],
 "faq": [
  ["الأوامر مش شغالة عندي، ليه؟", "يا إما الأوامر مقفولة في العالم (Cheats)، يا إما مش عندك صلاحية في السيرفر. في اللعب الفردي: فعّل الأوامر وانت بتعمل العالم، أو من قايمة اللعب ← Open to LAN مع Allow Cheats."],
  ["الأوامر دي بتمنع الإنجازات؟", "في نسخة Java مفيش إنجازات في اللعب الفردي، بس في Bedrock تفعيل الأوامر بيمنع إنجازات العالم ده."],
  ["إيه الفرق بين /tp و /teleport؟", "نفس الأمر، /teleport اسمه الطويل. اللي بيفرق إن /tp بياخد صيغة أقصر."],
 ],
},
{
 "slug": "the-sims-4",
 "ar": "The Sims 4 — سيمز ٤",
 "en": "The Sims 4",
 "mono": "S4",
 "c1": "#123c69", "c2": "#7ec8e3",
 "tag": "محاكاة حياة",
 "plat": "PC · Mac · PS4/PS5 · Xbox",
 "how": [
  "دوس Ctrl + Shift + C عشان تفتح خانة الأكواد فوق الشاشة (على البلايستيشن والإكس بوكس: كل أزرار الكتفين مرة واحدة).",
  "اكتب الكود واضغط Enter. الأكواد اللي محتاجة تفعيل بيبدأ اسمها بـ testingcheats on وبتتكتب الأول.",
  "الأكواد بتشتغل في وضع اللعب (Live Mode)، وبعض أكواد البناء بتشتغل في وضع البناء بس.",
  "عشان تلغي الكود: اكتب نفس الأمر مع off، أو اكتب testingcheats off لإقفال كل حاجة.",
 ],
 "hownote": "كل الأكواد دي رسمية من EA ومكتوبة في خانة الأكواد نفسها، مفيش أي مود مطلوب. طريقة الكونسول في التاب التاني.",
 "groups": [
  {"t": "تفعيل الأكواد", "c": [
   ["testingcheats on", "يفتح الأكواد المتقدمة (لازم قبل معظم اللي تحت)", "من غيره أكواد المهارات والوظايف مش هتشتغل."],
   ["testingcheats off", "يقفل الأكواد المتقدمة", ""],
  ]},
  {"t": "فلوس", "c": [
   ["motherlode", "٥٠٬٠٠٠ سيموليون مرة واحدة", "أشهر كود في السيمز."],
   ["kaching", "١٬٠٠٠ سيموليون", ""],
   ["money 100000", "تحديد فلوس الأسرة برقم معيّن", "بينزّل الفلوس كمان لو الرقم أقل من اللي معاك."],
   ["freerealestate on", "بيوت مجانية وانت بتشتري", "لازم تكتبه وانت في شاشة اختيار البيت."],
  ]},
  {"t": "سيمز والعلاقات", "c": [
   ["cas.fulleditmode", "تعديل كامل للسيم (الشكل والصفات والجنس)", "بعدها روح لمرآة أو خزانة واختار Change Sim."],
   ["death.toggle false", "إيقاف الموت", "true ترجّع الموت تاني."],
   ["resetSim First Last", "إعادة تحميل سيم عالق", "اكتب الاسم الأول والأخير مكان First Last."],
   ["traits.equip_trait Genius", "إضافة صفة للسيم", "بدّل Genius بأي صفة من صفات اللعبة."],
   ["careers.promote Astronaut", "ترقية في الوظيفة", "اسم الوظيفة من غير مسافات."],
  ]},
  {"t": "مهارات وبناء", "c": [
   ["stats.set_skill_level Major_Handiness 10", "المهارة توصل ١٠ على طول", "بدّل Major_Handiness بأي مهارة، واكتب اسمها بالشكل اللي في اللعبة."],
   ["bb.moveobjects", "تحريك أي حاجة في أي مكان في البناء", "بعدها استخدم ٩ و ٠ لرفع وتنزيل القطعة."],
   ["bb.showhiddenobjects", "إظهار عناصر مخفية في وضع الشراء", "بعد التفعيل اكتب في البحث debug عشان تلاقيها."],
   ["bb.ignoregameplayunlocksentitlement", "فتح عناصر مقفولة بالوظايف", ""],
   ["headlineeffects off", "إخفاء الفقاعات والأشكال فوق راس السيم", "مفيد للتصوير."],
  ]},
 ],
 "src": [
  ["دليل أكواد Sims 4 (قائمة محدّثة بأكواد EA الرسمية)", "https://www.carls-sims-4-guide.com/cheats.php"],
  ["The Sims Wiki — Cheats (طريقة فتح خانة الأكواد)", "https://sims.fandom.com/wiki/Cheats"],
 ],
 "faq": [
  ["خانة الأكواد مش بتفتح، ليه؟", "Ctrl + Shift + C لازم يكونوا مضغوطين مع بعض بالترتيب ده. لو الكيبورد بيعمل حاجة تانية، جرّب Ctrl + Shift + Windows + C."],
  ["كود motherlode مش بيشتغل؟", "اتأكد إنك في وضع اللعب مش في وضع البناء، وإنك مش واقف على شاشة الخريطة."],
  ["الأكواد بتقفل الإنجازات؟", "في سيمز ٤ مفيش إنجازات بتتقفل زي الألعاب التانية، بس تفعيل الأكواد بيمنع بعض تحديات اللعب الرسمية."],
 ],
},
{
 "slug": "age-of-empires-2",
 "ar": "Age of Empires II — إيج أوف إمبايرز ٢",
 "en": "Age of Empires II: Definitive Edition",
 "mono": "A2",
 "c1": "#3d2b1f", "c2": "#d9a05b",
 "tag": "استراتيجية",
 "plat": "PC · Xbox",
 "how": [
  "قبل ما تبدأ المباراة، فعّل خيار Allow Cheats في إعدادات المباراة. من غيره الأكواد مش هتشتغل.",
  "جوّه اللعبة دوس Enter عشان تفتح الشات، اكتب الكود، وبعدين Enter تاني.",
  "الأكواد بتشتغل في المباريات العادية وفي كامبين مخصص، ومش بتشتغل في المباريات المصنّفة أو الأونلاين.",
  "الكود اللي فيه # بياخد رقم اللاعب اللي عايزه، مثال: torpedo2.",
 ],
 "hownote": "القائمة دي من دعم اللعبة الرسمي (support.ageofempires.com)، مش من مواقع أكواد.",
 "groups": [
  {"t": "موارد", "c": [
   ["robin hood", "١٠٬٠٠٠ دهب", ""],
   ["cheese steak jimmy's", "١٠٬٠٠٠ أكل", "بالفاصلة اللي في النص: cheese steak jimmy's"],
   ["lumberjack", "١٠٬٠٠٠ خشب", ""],
   ["rock on", "١٠٬٠٠٠ حجر", ""],
   ["rowshep", "١٠٠٬٠٠٠ من كل الموارد", "أقوى كود موارد في اللعبة."],
   ["ninjalui", "١٠٠٬٠٠٠ من كل الموارد", "نسخة تانية من نفس الكود."],
   ["ninjaconnor", "١٠٠٬٠٠٠ من كل الموارد", "نسخة تالتة."],
  ]},
  {"t": "وحدات خاصة", "c": [
   ["how do you turn this on", "عربية Cobra (رشاش خارق)", "أشهر كود في اللعبة."],
   ["to smithereens", "وحدة Saboteur اللي بتفجّر المباني", ""],
   ["furious the monkey boy", "وحدة Furious the Monkey Boy", "بتموّت أي حاجة بضربة."],
   ["i love the monkey head", "وحدة VMDL", ""],
   ["i don't exist", "بطريق مسلّح", ""],
   ["alpaca simulator", "Alfred the Alpaca", ""],
   ["catzor", "وحدة Sharkatzor", ""],
   ["photon man", "وحدة Photon Man", ""],
   ["flemish reformation", "كل الفلاحين يبقوا رهبان", ""],
   ["grab your pitchforks", "كل الفلاحين يبقوا Flemish Militia", ""],
   ["put on your capes", "كل المشاة يبقوا Elite Teutonic Knights", ""],
   ["yes we khan", "كل الـMangudai يبقوا Genghis Khan في كامبين المغول", ""],
  ]},
  {"t": "تحكّم في المباراة", "c": [
   ["aegis", "بناء وجمع موارد فوري", ""],
   ["marco", "كشف الخريطة", ""],
   ["polo", "إزالة الضباب (Fog of War)", ""],
   ["i r winner", "كسب المباراة فورًا", ""],
   ["torpedo#", "تدمير لاعب معيّن (مثال: torpedo2)", ""],
   ["black death", "تدمير كل الخصوم", ""],
   ["wimpywimpywimpy", "تدمير نفسك", ""],
   ["natural wonders", "التحكم في الطبيعة (شجر وحيوانات)", ""],
   ["woof woof", "كل الطيور تبقى كلاب Stormy", ""],
  ]},
  {"t": "تقنيات وبوبوليشن", "c": [
   ["tech tech one two free", "كل التقنيات مجانية", ""],
   ["going above and beyond", "كل تقنية تتطور ٢٥٦ مرة", ""],
   ["my cpu can handle it", "زيادة سقف البوبوليشن ١٠٠٠ لكل لاعب", ""],
   ["sharing is caring", "موارد الفريق كلها بتتوزّع على كل الفريق", ""],
  ]},
 ],
 "src": [["دعم Age of Empires — قائمة الأكواد الرسمية", "https://support.ageofempires.com/hc/en-us/articles/24726304415892-Cheat-codes-for-Age-of-Empires-II-Definitive-Edition"]],
 "faq": [
  ["الكود مش شغال وانا في اللعبة، ليه؟", "أغلب الحالات إن Allow Cheats مش مفعّل من إعدادات المباراة قبل ما تبدأ. لازم تفعّله قبل بداية المباراة مش بعدها."],
  ["الأكواد بتنفع في الأونلاين؟", "لأ. المباريات المصنّفة والأونلاين مقفولة على الأكواد، ولو حاولت بتتحسب غش."],
  ["إيه أفضل كود للموارد؟", "rowshep بيدّي ١٠٠٬٠٠٠ من كل مورد مرة واحدة، وninjalui وninjaconnor نفس الحاجة."],
 ],
},
{
 "slug": "doom",
 "ar": "Doom — دوم",
 "en": "Doom / Doom II (النسخ الكلاسيكية)",
 "mono": "DOOM",
 "c1": "#4a0d0d", "c2": "#ff6b35",
 "tag": "تصويب من المنظور الأول",
 "plat": "PC · Doom + Doom II · موبايل (Doom Classic)",
 "how": [
  "وانت بتلعب (أو وانت في خريطة الخريطة Automap)، اكتب الكود بالحروف على الكيبورد. مفيش خانة كتابة.",
  "بمجرد ما تكتب آخر حرف، هتظهر رسالة فوق الشاشة تأكد إن الكود اتقبل.",
  "الأكواد بتتوقف على مستوى Nightmare، ما عدا iddt و idclev.",
  "على الموبايل (Doom Classic) المس الشاشة بأربع صوابع عشان تفتح كيبورد على الشاشة وتكتب الكود.",
 ],
 "hownote": "الأكواد دي مكتوبة جوّه محرك اللعبة نفسه من ١٩٩٣، وبتشتغل في كل النسخ الكلاسيكية وفي معظم Source Ports.",
 "groups": [
  {"t": "صحة وأسلحة", "c": [
   ["iddqd", "God mode: صحة كاملة ومناعة من أي ضرر", "التلفزيون (telefrag) لسه بيموّتك."],
   ["idkfa", "كل الأسلحة + ذخيرة كاملة + كل المفاتيح", "أشهر كود في تاريخ الألعاب."],
   ["idfa", "كل الأسلحة + ذخيرة كاملة بدون مفاتيح", ""],
   ["idchoppers", "منشار كهربائي", ""],
   ["idbeholdv", "حماية كاملة (Invulnerability) لمدة قصيرة", "بدّل الحرف: R بدلة إشعاع، I اختفاء، A خريطة، L رؤية ليلية، S قوة."],
  ]},
  {"t": "تنقّل وخريطة", "c": [
   ["idclip", "المشي عبر الحيطان (Doom II)", ""],
   ["idspispopd", "المشي عبر الحيطان (Doom 1)", "نفس فكرة idclip بس في الجزء الأول."],
   ["iddt", "كشف الخريطة كاملة (٣ مرات: خريطة، ثم كل الحاجات، ثم رجوع)", ""],
   ["idclev11", "الانتقال لمستوى معيّن", "الرقمين: رقم الفصل والمستوى (idclev32 لمستوى ٣٢)."],
   ["idmypos", "عرض إحداثياتك واتجاهك", ""],
   ["idmus07", "تشغيل موسيقى مستوى معيّن", ""],
  ]},
  {"t": "أكواد Doom95", "c": [
   ["fhhall", "قتل كل الوحوش في المستوى", "شغال في نسخة Doom95 بس."],
   ["fhshh", "الوحوش مش بتحس بيك", "شغال في نسخة Doom95 بس."],
  ]},
 ],
 "src": [["DoomWiki — Cheat codes (كل كود ورسالة التأكيد)", "https://doomwiki.org/wiki/Doom_cheat_codes"]],
 "faq": [
  ["الكود مش بيتقبل، ليه؟", "إما بتكتبه في قايمة أو شاشة تانية، أو انت على مستوى Nightmare (الأكواد مقفولة عليه). ارجع للعب واكتبه تاني."],
  ["الكيبورد مش إنجليزي؟", "اللعبة بتقرا مكان الحرف على الكيبورد مش الحرف نفسه، فممكن idkfa تبقى idkfq على كيبورد فرنسي (AZERTY). حوّل الكيبورد لإنجليزي."],
  ["iddqd في Doom Eternal؟", "لأ. دي أكواد النسخ الكلاسيكية. Doom Eternal فيه أكواد بتتجمع في اللعبة نفسها."],
 ],
},
]
# -*- coding: utf-8 -*-
# Games part C: Warcraft III, Counter-Strike 2, Heroes III, Skyrim
GAMES_C = [
{
 "slug": "warcraft-3",
 "ar": "Warcraft III — ووركرافت ٣",
 "en": "Warcraft III: Reign of Chaos / The Frozen Throne",
 "mono": "W3",
 "c1": "#1b2a41", "c2": "#e0b04a",
 "tag": "استراتيجية لحظية",
 "plat": "PC · Reforged",
 "how": [
  "جوّه المهمة، دوس Enter عشان يفتح الشات.",
  "اكتب الكود (حروف كابيتال أو سمول، مش بيفرق) وبعدين Enter.",
  "لو الكود صح، هتظهر رسالة Cheat Code Enabled.",
  "الأكواد بتشتغل في المهام الفردية والخرايط المخصصة بس، مش في اللعب الجماعي.",
 ],
 "hownote": "كل الأكواد دي من ويكي ووركرافت الرسمي، وبتشتغل زي ما هي في Reforged.",
 "groups": [
  {"t": "قوة وموارد", "c": [
   ["WhosYourDaddy", "God mode: وحداتك ومبانيك مش بتتأثر بأي حاجة، وبتقتل أي وحدة بضربة", "أشهر كود في اللعبة."],
   ["GreedIsGood 100000", "دهب وخشب بالكمية اللي تكتبها", "من غير رقم بيدّي ٥٠٠٬٠٠٠."],
   ["KeyserSoze 10000", "دهب بالكمية اللي تكتبها", ""],
   ["LeafitToMe 10000", "خشب بالكمية اللي تكتبها", ""],
   ["PointBreak", "إلغاء حد الأكل (Food limit)", ""],
   ["ThereIsNoSpoon", "مانا لا نهائي", ""],
   ["TheDudeAbides", "تصفير وقت التهدئة (Cooldown) لكل القدرات", ""],
  ]},
  {"t": "تطوير وتقنيات", "c": [
   ["SharpAndShiny", "كل الترقيات على طول", ""],
   ["WarpTen", "بناء وتدريب أسرع بكتير", ""],
   ["WhoIsJohnGalt", "أبحاث أسرع بكتير", ""],
   ["Synergy", "إلغاء شروط شجرة التقنيات", ""],
   ["Motherland human 3", "الانتقال لمهمة معيّنة", "الترتيب: human أو undead أو orc أو nightelf، وبعدها رقم المهمة."],
  ]},
  {"t": "تحكّم في المهمة", "c": [
   ["AllYourBaseAreBelongToUs", "كسب المهمة فورًا", ""],
   ["SomebodySetUpUsTheBomb", "خسارة المهمة فورًا", ""],
   ["ISeeDeadPeople", "كشف الخريطة كلها وإلغاء الضباب", ""],
   ["ItVexesMe", "إلغاء شروط الفوز", ""],
   ["StrengthAndHonor", "إلغاء شاشة الخسارة لو خسرت هدف من أهداف المهمة", ""],
   ["RiseAndShine", "تخلي الوقت صباح", ""],
   ["LightsOut", "تخلي الوقت ليل", ""],
   ["DayLightSavings 12", "تحديد وقت اليوم بنفسك", "من غير رقم بيوقف أو يكمّل مرور الوقت."],
   ["IocainePowder", "الجثث تتحلل بسرعة", ""],
   ["TenthLevelTaurenChieftain", "تشغيل أغنية Power of the Horde", "كود تسلية، مش تأثير في اللعب."],
  ]},
 ],
 "src": [["Warcraft Wiki — Warcraft III cheat codes", "https://warcraft.wiki.gg/wiki/Warcraft_III_cheat_codes"]],
 "faq": [
  ["الأكواد شغالة في Reforged؟", "أيوه، نفس الأكواد زي النسخة القديمة، وبتتكتب في الشات جوّه المهمة."],
  ["ليه الكود مش بيعمل حاجة؟", "اتأكد إنك في مهمة فردية أو خريطة مخصصة. في اللعب الجماعي والأونلاين الأكواد مقفولة."],
  ["كود الدهب بياخد رقم؟", "أيوه، GreedIsGood 100000 بيدّي ١٠٠ ألف دهب وخشب. لو كتبته من غير رقم بيدّي الكمية الافتراضية."],
 ],
},
{
 "slug": "counter-strike-2",
 "ar": "Counter-Strike 2 — أوامر الكونسول",
 "en": "Counter-Strike 2",
 "mono": "CS2",
 "c1": "#1a1a1a", "c2": "#f0a500",
 "tag": "تصويب تكتيكي",
 "plat": "PC (Steam)",
 "how": [
  "من الإعدادات ← Game ← Enable Developer Console = Yes.",
  "دوس ~ أو ` عشان تفتح الكونسول، اكتب الأمر، وبعدين Enter.",
  "أوامر الغش (noclip و god و give) محتاجة sv_cheats 1، ودي بتشتغل في سيرفر محلي مع نفسك بس (Bot Match / Offline).",
  "أوامر العرض زي الكروس هير وFPS بتشتغل في أي وقت، ومن غير sv_cheats.",
 ],
 "hownote": "CS2 مش فيها «أكواد» بالمعنى القديم: كلها أوامر كونسول رسمية من Valve. الأوامر اللي بتغيّر اللعب ممنوعة في الماتشات المصنّفة.",
 "groups": [
  {"t": "أوامر التدريب والغش", "c": [
   ["sv_cheats 1", "تفعيل أوامر الغش في السيرفر المحلي", "لازم تكون أنت صاحب السيرفر (Bot Match)."],
   ["noclip", "الطيران والمشي عبر الحيطان", "محتاج sv_cheats 1."],
   ["god", "مناعة من كل ضرر", "محتاج sv_cheats 1."],
   ["give weapon_ak47", "إعطاء سلاح معيّن", "بدّل الاسم: weapon_awp أو weapon_deagle."],
   ["sv_infinite_ammo 1", "ذخيرة لا نهائية من غير إعادة تعبئة", "القيمة 2 معناها ذخيرة لا نهائية في المخزن بس."],
   ["sv_grenade_trajectory 1", "رسم مسار القنبلة وانت بترميها", "محتاج sv_cheats 1."],
   ["sv_showimpacts 1", "إظهار مكان إصابة الرصاص", "مفيد لتدريب التصويب."],
  ]},
  {"t": "إعدادات الماتش", "c": [
   ["mp_roundtime 60", "مدة الجولة ٦٠ دقيقة", "الأقصى في الماتشات الرسمية ١.٩٢ دقيقة، ده للسيرفر المحلي."],
   ["mp_freezetime 0", "إلغاء وقت التجميد في أول الجولة", ""],
   ["mp_buytime 30", "وقت الشراء ٣٠ ثانية", ""],
   ["mp_startmoney 16000", "فلوس البداية ١٦٠٠٠", ""],
   ["mp_limitteams 0", "إلغاء حد الفريقين", ""],
   ["mp_autoteambalance 0", "إلغاء الموازنة التلقائية للفرق", ""],
   ["mp_ignore_round_win_conditions 1", "إلغاء شروط نهاية الجولة (الجولة مش بتخلص)", ""],
   ["mp_restartgame 1", "إعادة تشغيل الماتش بعد ثانية", ""],
   ["bot_add", "إضافة بوت", "bot_add_ct أو bot_add_t لتحديد الفريق."],
   ["bot_kick", "طرد كل البوتات", ""],
   ["bot_stop 1", "تجميد البوتات مكانها", ""],
  ]},
  {"t": "عرض وكروس هير", "c": [
   ["cl_crosshairsize 2", "حجم الكروس هير", ""],
   ["cl_crosshairgap -2", "المسافة في نص الكروس هير", ""],
   ["cl_crosshairthickness 0.5", "تخانة خطوط الكروس هير", ""],
   ["cl_crosshaircolor 5", "لون الكروس هير (٥ = لون مخصص)", ""],
   ["viewmodel_fov 68", "زاوية رؤية السلاح", "القيمة الافتراضية ٦٠."],
   ["cl_showfps 1", "عرض عدد الفريمات في التانية", ""],
   ["sensitivity 2", "حساسية الماوس", ""],
   ["cl_radar_scale 0.3", "تصغير الرادار عشان تشوف الخريطة كلها", ""],
  ]},
 ],
 "src": [["Total CS — قائمة أوامر CS2 (بشرح كل أمر وقيمته)", "https://totalcsgo.com/commands"]],
 "faq": [
  ["sv_cheats مش بيشتغل، ليه؟", "الأمر ده محتاج سيرفر محلي انت صاحبه. في سيرفرات الناس أو الماتشات المصنّفة بيترفض."],
  ["الأوامر دي بتعمل بان؟", "أوامر العرض (كروس هير، FPS، رادار) آمنة. أوامر الغش ممنوعة في الماتشات الرسمية وبتتحسب غش."],
  ["إعداداتي بتتحفظ فين؟", "أوامر العرض بتتحفظ في ملف الكونفيج بتاعك وبتفضل بعد ما تقفل اللعبة. أوامر الماتش بترجع لطبيعتها."],
 ],
},
{
 "slug": "heroes-3",
 "ar": "Heroes of Might and Magic III — هيروز ٣",
 "en": "Heroes of Might and Magic III",
 "mono": "H3",
 "c1": "#2d1b3d", "c2": "#c8a2f0",
 "tag": "استراتيجية تكتيكية",
 "plat": "PC · Complete · Horn of the Abyss",
 "how": [
  "جوّه اللعبة، دوس Tab عشان يفتح الشات.",
  "اكتب الكود (كله حروف سمول) وبعدين Enter.",
  "أغلب الأكواد بتأثر على البطل المختار دلوقتي، فاختار البطل الأول قبل ما تكتب.",
  "في نسخة Horn of the Abyss فيه أكواد إضافية، والأكواد القديمة لسه شغالة.",
 ],
 "hownote": "الأكواد دي من ويكي هيروز ٣ الرسمي، والقائمة اللي تحت هي نسخة The Shadow of Death / Complete اللي كل الناس بتلعبها.",
 "groups": [
  {"t": "موارد ومدن", "c": [
   ["nwctheconstruct", "١٠٠٬٠٠٠ دهب + ١٠٠ من كل مورد", "أقوى كود في اللعبة."],
   ["nwczion", "كل المدن مبنية بالكامل (بما فيها الجريل)", ""],
   ["nwcoracle", "كشف خريطة الأحجية (Puzzle Map) نهائي", ""],
  ]},
  {"t": "قوة البطل", "c": [
   ["nwctrinity", "٥ أرش أنجل في كل خانة من جيش البطل", ""],
   ["nwcagents", "١٠ فرسان سود (Black Knights) في كل خانة", ""],
   ["nwclotsofguns", "كل آلات الحرب (عرابة، باليستا، خيمة إسعاف، عربية ذخيرة)", ""],
   ["nwcnebuchadnezzar", "حركة لا نهائية على الخريطة", ""],
   ["nwcneo", "البطل يطلع مستوى واحد", "كرّره عشان تطلع مستويات أكتر."],
   ["nwcmorpheus", "أقصى Moral للبطل", ""],
   ["nwcfollowthewhiterabbit", "أقصى Luck للبطل", ""],
   ["nwcthereisnospoon", "كتاب تعاويذ + ٩٩٩ مانا + كل التعاويذ", ""],
  ]},
  {"t": "الخريطة والفوز", "c": [
   ["nwcredpill", "كسب فوري (في القتال: كسب المعركة)", "النسخة القديمة في Restoration of Erathia اسمها nwctrojanrabbit."],
   ["nwcbluepill", "خسارة فورية (في القتال: خسارة المعركة)", ""],
   ["nwcwhatisthematrix", "كشف كل خريطة المغامرة", ""],
   ["nwcignoranceisbliss", "تغطية الأماكن غير المرئية تاني", ""],
   ["nwcphisherprice", "تغيير ألوان اللعبة لألوان هيروز ٢", ""],
   ["gosolo", "الكمبيوتر يلعب بدالك", "يتلغي بالضغط على Esc في نهاية اليوم."],
  ]},
 ],
 "src": [["Heroes 3 Wiki — Cheats (جدول كامل لكل نسخة)", "http://heroes.thelazy.net/index.php/Cheats"]],
 "faq": [
  ["الأكواد بتتكتب فين؟", "دوس Tab في اللعبة، اكتب الكود، Enter. مفيش خانة أكواد في القوايم."],
  ["الكود مش بيعمل حاجة؟", "أغلب الأكواد بتأثر على البطل المختار، فاختار البطل الأول. وبعضها بيشتغل على خريطة المغامرة مش في القتال."],
  ["شغالة في Horn of the Abyss؟", "الأكواد القديمة شغالة، وفيه أكواد زيادة خاصة بـHotA زي nwcarchitect اللي بيدّي الجريل."],
 ],
},
{
 "slug": "skyrim",
 "ar": "Skyrim — أوامر الكونسول",
 "en": "The Elder Scrolls V: Skyrim",
 "mono": "SK",
 "c1": "#1c2b2d", "c2": "#a8d5ba",
 "tag": "لعبة أدوار وعالم مفتوح",
 "plat": "PC (Steam / GOG)",
 "how": [
  "دوس زر ~ (تحت Esc) عشان تفتح الكونسول.",
  "اكتب الأمر، وبعدين Enter. الكونسول بيتقفل بـ~ تاني.",
  "أوامر كتير بتحتاج إنك تختار حاجة الأول: اضغط على الشخص أو الشيء وانت في الكونسول عشان يظهر معرّفه (Ref ID).",
  "player. معناها إن الأمر على شخصيتك انت. لو عايز تأثر على حد تاني، اكتب معرّفه بدل player.",
 ],
 "hownote": "الأوامر دي رسمية جوّه محرك اللعبة، ومكتوبة في UESP (أكبر مرجع للعبة). الأرقام اللي تحت (زي 0000000F للدهب) هي معرّفات اللعبة نفسها.",
 "groups": [
  {"t": "صحة وقدرات", "c": [
   ["tgm", "God mode: صحة ومانا وستامينا لا نهائية + وزن لا نهائي", "أشهر أمر في اللعبة."],
   ["tcl", "الطيران والمشي عبر الحيطان", ""],
   ["tim", "مناعة من الضرر (Immortal mode)", ""],
   ["player.setav health 1000", "تحديد الصحة برقم", "كمان: magicka و stamina."],
   ["player.setlevel 50", "تحديد المستوى", ""],
   ["advskill destruction 100", "زيادة الخبرة في مهارة", "بدّل destruction بأي مهارة: sneak أو smithing."],
   ["player.addperk <perk ID>", "إضافة بيرك معيّنة", "لازم معرّف البيرك من قايمة UESP."],
  ]},
  {"t": "فلوس وأغراض", "c": [
   ["player.additem 0000000F 10000", "١٠٬٠٠٠ دهب", "0000000F هو معرّف الدهب في اللعبة."],
   ["player.additem 0000000A 100", "١٠٠ لوك بيك", "0000000A معرّف اللوك بيك."],
   ["player.additem <item ID> 10", "أي غرض بالمعرّف بتاعه", "المعرّفات في صفحة Items على UESP."],
   ["player.removeitem 0000000F 500", "سحب دهب منك", ""],
   ["player.placeatme <ID> 1", "إنزال نسخة من أي شخص أو مخلوق قدامك", "مثال: نينيا دراغون بالمعرّف بتاعه."],
  ]},
  {"t": "عالم ومهام", "c": [
   ["tmm 1", "كشف كل علامات الخريطة", ""],
   ["coc qasmoke", "الانتقال لغرفة فيها كل صناديق اللعبة", "للخروج: coc riverwood."],
   ["coc riverwood", "الانتقال لقرية Riverwood", "أي مكان تاني بنفس الطريقة."],
   ["setstage <quest ID> <stage>", "تقديم مهمة لمرحلة معيّنة", "معرّف المهمة والمرحلة من UESP."],
   ["movetoqt", "الانتقال لمكان هدف المهمة الحالية", ""],
   ["resurrect", "إحياء الشخص اللي مختاره", "اختار الجثة الأول."],
   ["killall", "قتل كل المخلوقات القريبة", "بيموّت الشخصيات المهمة كمان، خد بالك."],
   ["unlock", "فتح أي قفل على الباب أو الصندوق المختار", ""],
   ["tdetect", "الوحوش والناس مش بيشوفوك", ""],
   ["set timescale to 10", "تسريع مرور الوقت", "الافتراضي ٢٠، و1 = وقت حقيقي."],
  ]},
 ],
 "src": [["UESP — Skyrim:Console (مرجع كل الأوامر والمعرّفات)", "https://en.uesp.net/wiki/Skyrim:Console"]],
 "faq": [
  ["الكونسول مش بيفتح، ليه؟", "اتأكد إنك على الكمبيوتر بنسخة كيبورد إنجليزي، وإن ~ هو الزر الصح. في نسخ كيبورد بعض البلاد الزر بيبقى مكان تاني."],
  ["الأوامر دي بتقفل الإنجازات؟", "في نسخة الكمبيوتر لأ، الأوامر مش بتقفل الإنجازات. على البلايستيشن والإكس بوكس مفيش كونسول أصلاً."],
  ["أوامر بتخرب اللعبة؟", "أيوه، killall أو placeatme بمعرّفات غلط ممكن تكسر مهمة. خزّن في سلوت منفصل قبل ما تجرب."],
 ],
},
]
# -*- coding: utf-8 -*-
"""Build the game-cheat-codes section on mwafak-tools.pages.dev.

Usage: python3 game-codes/gen.py <repo-root>
Writes the section pages, TXT downloads and cover images, then patches
sitemap.xml, _redirects, _headers, index.html and functions/_middleware.js.
Idempotent: safe to run again after editing the data above.
"""
import json, os, re, sys, unicodedata

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
SITE = "https://mwafak-tools.pages.dev"
SECTION = "/ar/game-codes/"
TODAY_AR = "١٨ ديسمبر ٢٠٢٦"
TODAY_ISO = "2026-12-18"
AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")

try:
    from games_new import GAMES_NEW, SHORT_NEW, AR_SHORT_NEW, RELATED_NEW
except Exception:
    GAMES_NEW, SHORT_NEW, AR_SHORT_NEW, RELATED_NEW = [], {}, {}, {}

GAMES = GAMES_A + GAMES_B + GAMES_C + GAMES_NEW

# short, search-friendly name used in titles and headings
SHORT = {
    "gta-san-andreas": "GTA San Andreas",
    "gta-vice-city": "GTA Vice City",
    "gta-5": "GTA V",
    "gta-4": "GTA IV",
    "minecraft": "ماينكرافت",
    "the-sims-4": "The Sims 4",
    "age-of-empires-2": "Age of Empires II",
    "doom": "Doom",
    "warcraft-3": "Warcraft III",
    "counter-strike-2": "Counter-Strike 2",
    "heroes-3": "Heroes of Might and Magic III",
    "skyrim": "Skyrim",
}

AR_SHORT = {
    "gta-san-andreas": "سان أندرياس",
    "gta-vice-city": "فايس سيتي",
    "gta-5": "جراند ثفت أوتو ٥",
    "gta-4": "جراند ثفت أوتو ٤",
    "minecraft": "ماينكرافت",
    "the-sims-4": "سيمز ٤",
    "age-of-empires-2": "إيج أوف إمبايرز ٢",
    "doom": "دوم",
    "warcraft-3": "ووركرافت ٣",
    "counter-strike-2": "كاونتر سترايك ٢",
    "heroes-3": "هيروز ٣",
    "skyrim": "سكايرم",
}

EN_SHORT = SHORT

# three related games per page, for the internal links block
RELATED = {
    "gta-san-andreas": ["gta-vice-city", "gta-5", "gta-4"],
    "gta-vice-city": ["gta-san-andreas", "gta-5", "gta-4"],
    "gta-5": ["gta-4", "gta-san-andreas", "gta-vice-city"],
    "gta-4": ["gta-5", "gta-san-andreas", "gta-vice-city"],
    "minecraft": ["the-sims-4", "skyrim", "age-of-empires-2"],
    "the-sims-4": ["minecraft", "skyrim", "gta-5"],
    "age-of-empires-2": ["warcraft-3", "heroes-3", "counter-strike-2"],
    "doom": ["counter-strike-2", "skyrim", "minecraft"],
    "warcraft-3": ["age-of-empires-2", "heroes-3", "doom"],
    "counter-strike-2": ["doom", "gta-5", "minecraft"],
    "heroes-3": ["age-of-empires-2", "warcraft-3", "skyrim"],
    "skyrim": ["minecraft", "the-sims-4", "doom"],
}

SHORT.update(SHORT_NEW)
AR_SHORT.update(AR_SHORT_NEW)
RELATED.update(RELATED_NEW)


def arnum(n):
    return str(n).translate(AR_DIGITS)


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;"))


def count_codes(g):
    return sum(len(gr["c"]) for gr in g["groups"])


STYLE = """
<style>
.gchero{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:6px 0 4px}
.gchero img{width:230px;max-width:100%;height:auto;border-radius:14px;border:1px solid #e5e7eb;display:block}
.gchero .hx{flex:1;min-width:230px}
.gchero h1{margin:0 0 6px}
.gmeta{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0;font-size:13.5px}
.gmeta span{background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:6px 12px;color:#374151}
.gmeta b{color:#111827}
.gnote{background:#fff8e6;border:1px solid #f4d58d;border-radius:14px;padding:14px 16px;margin:16px 0;font-size:15px;line-height:1.85;color:#6b4e00}
.gnote b{display:block;margin-bottom:4px;color:#5a3f00}
.dlbtn{display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;font-weight:700;
 padding:14px 26px;border-radius:12px;font-size:17px}
.dlbtn:hover{background:#1a44bd}
.dlwrap{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:18px;margin:18px 0;text-align:center}
.dlwrap p{margin:10px 0 0;font-size:13.5px;color:#6b7280}
.ptabs{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 6px}
.ptab{background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:9px 15px;font-size:14.5px;
 font-family:inherit;color:#1f2328;cursor:pointer}
.ptab.on{background:#1d4ed8;border-color:#1d4ed8;color:#fff;font-weight:700}
.ptab:hover{border-color:#c7d2fe}
.platset[hidden]{display:none}
.plnote{background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:12px 14px;margin:10px 0 14px;font-size:14.5px;color:#374151}
.gtoc{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}
.gtoc a{background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:7px 13px;font-size:14px;
 color:#1f2328;text-decoration:none}
.gtoc a:hover{border-color:#c7d2fe;color:#1d4ed8}
table.gc{width:100%;border-collapse:collapse;font-size:15px}
table.gc th{text-align:right;font-size:13.5px;color:#6b7280;font-weight:700;padding:8px 6px;border-bottom:1px solid #e5e7eb}
table.gc td{padding:10px 6px;border-bottom:1px solid #f1f3f6;vertical-align:top;line-height:1.7}
table.gc tr:last-child td{border-bottom:0}
table.gc td.cd{white-space:nowrap;width:1%}
table.gc td.cd code{font-size:14.5px;font-weight:700;background:#eef4ff;color:#1d4ed8;padding:4px 8px;border-radius:7px}
table.gc td.ef{min-width:180px}
table.gc td.nt{color:#6b7280;font-size:13.5px}
.steps{margin:0;padding-inline-start:22px}
.steps li{margin:0 0 8px;line-height:1.9}
.ggrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:14px 0 0}
.ggrid a{display:block;background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:10px;text-decoration:none;color:#1f2328}
.ggrid a:hover{border-color:#c7d2fe;box-shadow:0 2px 10px rgba(37,99,235,.09)}
.ggrid img{width:100%;height:auto;border-radius:9px;display:block;margin-bottom:8px}
.ggrid b{display:block;font-size:15px;line-height:1.4}
.ggrid span{display:block;font-size:13px;color:#6b7280;margin-top:2px}
@media(max-width:640px){
 .gchero img{width:100%}
 /* phones: each code becomes its own small card instead of a 3-column table */
 table.gc{display:block;overflow:visible;font-size:15px}
 table.gc thead{display:none}
 table.gc tbody,table.gc tr,table.gc td{display:block;width:auto}
 table.gc tr{border:1px solid #e9edf3;border-radius:12px;padding:11px 13px;margin:0 0 10px;background:#fff}
 table.gc td{border:0;padding:0 0 5px;min-width:0}
 table.gc td.cd{white-space:normal}
 table.gc td.cd code{font-size:15px;font-weight:700;padding:5px 9px}
 table.gc td.ef{font-weight:600;color:#1f2328}
 table.gc td.nt{color:#6b7280;font-size:13px}
 table.gc td.nt:empty{display:none}
}
</style>
"""

NAV = """<div class="sitebar"><nav class="sitenav" aria-label="أقسام الموقع">
<a href="/books/">الكتب</a>
<a href="/learn/">التعلّم</a>
<a href="/research/">الأبحاث</a>
<a href="/templates/">القوالب</a>
<a href="/ar/codes/">أكواد المشغلين</a>
<a href="/ar/game-codes/" aria-current="page">أكواد الألعاب</a>
<a href="/#tools">الأدوات</a>
<a href="/#programs">البرامج</a>
</nav></div>
"""


def head(title, desc, url, ld, ogimg, ogalt="أكواد ألعاب ثابتة — Browser Tools", ogw=1200, ogh=630):
    return f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="icon" href="/assets/img/icon-64.png">
<link rel="stylesheet" href="/assets/style.css">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="ar" href="{url}">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Browser Tools">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{ogimg}">
<meta property="og:image:width" content="{ogw}">
<meta property="og:image:height" content="{ogh}">
<meta property="og:image:alt" content="{esc(ogalt)}">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{SITE}{ogimg}">
<meta name="twitter:image:alt" content="{esc(ogalt)}">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1)}
</script>
<link rel="stylesheet" href="/assets/nav.css">
{STYLE}</head>
<body class="reading">
<div class="wrap">
  <header>
    <a class="brand" href="/ar" style="text-decoration:none;color:inherit"><img src="/assets/img/icon-64.png" alt="Browser Tools">Browser Tools</a>
    <a class="langbtn" href="/ar/game-codes/">كل الألعاب</a>
  </header>
{NAV}"""


FOOT = """
  <footer>
    <span class="ar">أكواد الألعاب — كل كود مكتوب بمصدره وتاريخ التحقق. <a href="/ar">كل الأدوات</a> · <a href="/privacy-ar">الخصوصية</a></span>
  </footer>
</div>
<script src="/assets/adslot.js?v=3"></script>
<script src="/assets/common.js"></script>
</body>
</html>
"""


def cover_svg(g):
    c1, c2 = g["c1"], g["c2"]
    mono = g["mono"]
    en = g["en"]
    if len(en) > 34:
        en = en[:31] + "…"
    size = 200 if len(mono) <= 2 else 120
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" role="img" aria-label="{esc(g['en'])} cheat codes">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/>
</linearGradient>
<pattern id="p" width="28" height="28" patternUnits="userSpaceOnUse">
<path d="M28 0H0V28" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1"/>
</pattern>
</defs>
<rect width="640" height="400" fill="url(#g)"/>
<rect width="640" height="400" fill="url(#p)"/>
<text x="600" y="330" text-anchor="end" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="{size}" font-weight="800" fill="#ffffff" fill-opacity="0.16">{esc(mono)}</text>
<text x="44" y="70" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="20" font-weight="700" fill="#ffffff" fill-opacity="0.72" letter-spacing="3">CHEAT CODES</text>
<text x="44" y="316" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="34" font-weight="800" fill="#ffffff">{esc(en)}</text>
<text x="44" y="352" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="17" fill="#ffffff" fill-opacity="0.8">{esc(g['tag'])} · mwafak-tools.pages.dev</text>
</svg>
"""


def game_page(g, idx):
    slug = g["slug"]
    url = f"{SITE}{SECTION}{slug}/"
    n = count_codes(g)
    short = SHORT.get(slug, g["ar"])
    ar_short = AR_SHORT.get(slug, g["ar"])
    en_short = EN_SHORT.get(slug, g["en"])
    title = f"أكواد {en_short} — كل أكواد {ar_short} الثابتة ({arnum(n)} كود)"
    desc = (f"كل أكواد {en_short} ({ar_short}) في مكان واحد: {arnum(n)} كود ثابت بشرح كل كود وطريقة إدخاله "
            f"في اللعبة، مقسّمين على {arnum(len(g['groups']))} أقسام، ومصدر كل كود مكتوب في آخر الصفحة. "
            f"آخر تحديث: {TODAY_AR}.")
    ogimg = f"{SECTION}img/og/{slug}.png"
    ogalt = f"أكواد {ar_short} ({en_short}) — {arnum(n)} كود ثابت"
    platforms = [p.strip() for p in g["plat"].split("·") if p.strip()]
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "@id": url + "#article",
                "headline": f"أكواد {ar_short} ({en_short}) — كل الأكواد الثابتة بشرح كل كود",
                "description": desc,
                "inLanguage": "ar",
                "datePublished": TODAY_ISO,
                "dateModified": TODAY_ISO,
                "isPartOf": {"@id": SITE + "/#website"},
                "mainEntityOfPage": url,
                "about": {"@id": url + "#videogame"},
                "author": {"@type": "Organization", "name": "Browser Tools"},
                "publisher": {"@type": "Organization", "name": "Browser Tools"},
                "image": SITE + ogimg,
            },
            {
                "@type": "VideoGame",
                "@id": url + "#videogame",
                "name": g["en"],
                "alternateName": ar_short,
                "url": url,
                "gamePlatform": platforms,
                "genre": g["tag"],
                "inLanguage": "ar",
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": SITE + "/ar"},
                    {"@type": "ListItem", "position": 2, "name": "أكواد الألعاب", "item": SITE + SECTION},
                    {"@type": "ListItem", "position": 3, "name": g["ar"], "item": url},
                ],
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                    for q, a in g["faq"]
                ],
            },
        ],
    }
    _plats = PLATS.get(slug) or []
    tabbar = ""
    open_pc = ""
    if _plats:
        _tabs = ['<button class="ptab on" type="button" data-plat="pc">الكمبيوتر (PC)</button>']
        _tabs += ['<button class="ptab" type="button" data-plat="%s">%s</button>' % (esc(x["key"]), esc(x["label"])) for x in _plats]
        tabbar = '<div class="ptabs" role="tablist" aria-label="المنصات">' + "".join(_tabs) + "</div>"
        open_pc = '<section class="platset" data-plat="pc">'
    parts = [head(title, desc, url, ld, ogimg, ogalt)]
    parts.append(f"""
  <main class="ar">
    <p class="crumbs"><a href="/ar">الرئيسية</a> › <a href="{SECTION}">أكواد الألعاب</a> › {esc(g['ar'])}</p>
    <div class="gchero">
      <div class="hx">
        <h1>أكواد {esc(short)} — {arnum(n)} كود ثابت</h1>
        <p class="lead" style="margin:0">كل الأكواد الثابتة في {esc(g['ar'])} في صفحة واحدة: كل كود مكتوب جنبه بيعمل إيه، ومعاه طريقة إدخاله في اللعبة.</p>
        <div class="gmeta">
          <span><b>{arnum(n)}</b> كود</span>
          <span>المنصات: <b>{esc(g['plat'])}</b></span>
          <span>آخر تحديث: <b>{TODAY_AR}</b></span>
        </div>
      </div>
      <img src="{SECTION}img/{slug}.svg" alt="أكواد لعبة {esc(ar_short)} ({esc(en_short)}) — غلاف صفحة أكواد {esc(ar_short)}" width="640" height="400" loading="eager" decoding="async">
    </div>
    <div class="gnote"><b>الأكواد دي ثابتة، مش برومو</b>الأكواد اللي في الصفحة دي جزء من اللعبة نفسها: مكتوبة جوّاها من يوم ما نزلت ومش بتنتهي. اللي بيتغيّر بس هو إصدار اللعبة، عشان كده كل صفحة مكتوب فيها تاريخ آخر مراجعة.</div>
    <div class="dlwrap">
      <a class="dlbtn" href="/s/g-{slug}" rel="nofollow">تحميل كل الأكواد (ملف TXT)</a>
      <p>الملف فيه نفس الأكواد + شرح كل كود + طريقة الإدخال. آخر تحديث: {TODAY_AR}.</p>
    </div>
    <div class="card"><h2 style="font-size:19px;margin:0 0 8px">إزاي تدخل الكود في {esc(g['ar'].split('—')[0].strip())}{' (كمبيوتر)' if _plats else ''}</h2>
      <ol class="steps">{''.join(f'<li>{esc(s)}</li>' for s in g['how'])}</ol>
      <p style="margin:10px 0 0;color:#6b7280;font-size:14px">{esc(g['hownote'])}</p>
    </div>
    {tabbar}
    {open_pc}
    <nav class="gtoc" aria-label="أقسام الأكواد">{''.join(f'<a href="#{slug}-{i}">{esc(gr["t"])}</a>' for i, gr in enumerate(g["groups"]))}</nav>
""")
    for i, gr in enumerate(g["groups"]):
        rows = []
        for code, effect, note in gr["c"]:
            rows.append(
                f'<tr><td class="cd"><code>{esc(code)}</code></td>'
                f'<td class="ef">{esc(effect)}</td>'
                f'<td class="nt">{esc(note)}</td></tr>'
            )
        parts.append(f"""
    <div class="card" id="{slug}-{i}"><h2 style="font-size:19px;margin:0 0 10px">{esc(gr['t'])}</h2>
      <table class="gc"><thead><tr><th>الكود</th><th>بيعمل إيه</th><th>ملاحظات</th></tr></thead>
      <tbody>{''.join(rows)}</tbody></table>
    </div>""")
    if _plats:
        parts.append("</section>")
        for pi, pl in enumerate(_plats):
            ptab_id = "plat-" + pl["key"]
            pnav = "".join(f'<a href="#{ptab_id}-{j}">{esc(gr["t"])}</a>' for j, gr in enumerate(pl["groups"]))
            parts.append(f"""
    <section class="platset" data-plat="{esc(pl['key'])}" id="{ptab_id}" hidden>
      <div class="plnote">{esc(pl['note'])}</div>
      <nav class="gtoc" aria-label="أقسام أكواد {esc(pl['label'])}">{pnav}</nav>""")
            col = "الرقم" if pl["key"] == "phone" else "الأزرار"
            for j, gr in enumerate(pl["groups"]):
                prows = []
                for code, effect, note in gr["c"]:
                    prows.append(
                        f'<tr><td class="cd" dir="ltr"><code>{esc(code)}</code></td>'
                        f'<td class="ef">{esc(effect)}</td>'
                        f'<td class="nt">{esc(note)}</td></tr>'
                    )
                parts.append(f"""
      <div class="card" id="{ptab_id}-{j}"><h2 style="font-size:19px;margin:0 0 10px">{esc(gr['t'])}</h2>
        <table class="gc"><thead><tr><th>{col}</th><th>بيعمل إيه</th><th>ملاحظات</th></tr></thead>
        <tbody>{''.join(prows)}</tbody></table>
      </div>""")
            parts.append(f"""
      <p style="margin:12px 0 0;font-size:13.5px;color:#6b7280">مصدر أكواد {esc(pl['label'])}: <a href="{esc(pl['src'][1])}" rel="nofollow noopener" target="_blank">{esc(pl['src'][0])}</a></p>
    </section>""")
        parts.append("""
    <script>
    (function(){
      var tabs = document.querySelectorAll('.ptab');
      var sets = document.querySelectorAll('.platset');
      if (!tabs.length) return;
      function show(k){
        for (var i=0;i<tabs.length;i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-plat')===k);
        for (var j=0;j<sets.length;j++) sets[j].hidden = sets[j].getAttribute('data-plat')!==k;
      }
      for (var i=0;i<tabs.length;i++){
        tabs[i].addEventListener('click', function(){ show(this.getAttribute('data-plat')); });
      }
    })();
    </script>""")
    srcs = "".join(
        f'<li><a href="{esc(u)}" rel="nofollow noopener" target="_blank">{esc(t)}</a></li>' for t, u in g["src"]
    )
    faq = "".join(
        f'<h3 style="font-size:17px;margin:16px 0 4px">{esc(q)}</h3><p style="margin:0">{esc(a)}</p>'
        for q, a in g["faq"]
    )
    rel_slugs = RELATED.get(slug, [o["slug"] for o in GAMES if o["slug"] != slug][:3])
    related = "".join(
        f'<li><a href="{SECTION}{r}/">أكواد {esc(EN_SHORT.get(r, r))} — كل أكواد {esc(AR_SHORT.get(r, r))}</a></li>'
        for r in rel_slugs
    ) + f'<li><a href="{SECTION}">كل أكواد الألعاب — {arnum(len(GAMES))} لعبة في صفحة واحدة</a></li>'
    others = "".join(
        f'<a href="{SECTION}{o["slug"]}/"><img src="{SECTION}img/{o["slug"]}.svg" alt="أكواد {esc(AR_SHORT.get(o["slug"], o["en"]))} ({esc(EN_SHORT.get(o["slug"], o["en"]))})" loading="lazy" decoding="async" width="640" height="400">'
        f'<b>{esc(o["ar"].split("—")[0].strip())}</b><span>{arnum(count_codes(o))} كود</span></a>'
        for o in GAMES if o["slug"] != slug
    )
    parts.append(f"""
    <div class="card"><h2 style="font-size:19px;margin:0 0 8px">المصدر</h2>
      <p style="margin:0 0 8px;color:#6b7280;font-size:14px">كل كود في الصفحة دي اتطابق مع المصدر اللي تحت، وده اللي بنراجعه كل مرة.</p>
      <ul style="margin:0;padding-inline-start:20px">{srcs}</ul>
    </div>
    <div class="card faq"><h2>أسئلة بتتكرر</h2>{faq}</div>
    <div class="card"><h2 style="font-size:19px;margin:0 0 8px">أكواد ألعاب قريبة</h2>
      <ul style="margin:0;padding-inline-start:20px">{related}</ul>
    </div>
    <h2 style="font-size:20px;margin:26px 0 6px">ألعاب تانية بنفس الأكواد الثابتة</h2>
    <div class="ggrid">{others}</div>
    <p style="margin:18px 0 0;font-size:13.5px;color:#6b7280">ملاحظة: إحنا مش بنبيع أكواد ولا بنطلب منك تسجّل دخول. كل الأكواد مكتوبة هنا، والملف تحميله مجاني.</p>
  </main>
""")
    parts.append(FOOT)
    return "".join(parts)


def index_page():
    url = f"{SITE}{SECTION}"
    total = sum(count_codes(g) for g in GAMES)
    title = f"أكواد ألعاب ثابتة ({arnum(len(GAMES))} لعبة) — كل الأكواد بشرحها وطريقة إدخالها"
    desc = (f"{arnum(total)} كود ثابت لـ{arnum(len(GAMES))} لعبة: "
            + "، ".join(g["ar"].split("—")[0].strip() for g in GAMES[:6])
            + " وغيرها. كل كود بشرحه ومصدره.")
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": url + "#page",
                "url": url,
                "name": "أكواد ألعاب ثابتة",
                "description": desc,
                "inLanguage": "ar",
                "isPartOf": {"@id": SITE + "/#website"},
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": SITE + "/ar"},
                    {"@type": "ListItem", "position": 2, "name": "أكواد الألعاب", "item": url},
                ],
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {"@type": "Question", "name": "الأكواد دي بتنتهي؟",
                     "acceptedAnswer": {"@type": "Answer", "text": "لأ. كل الأكواد هنا جزء من اللعبة نفسها ومكتوبة جوّاها، مش أكواد برومو مؤقتة."}},
                    {"@type": "Question", "name": "الأكواد بتشتغل على الموبايل؟",
                     "acceptedAnswer": {"@type": "Answer", "text": "كل صفحة مكتوب فيها المنصات اللي الكود بيشتغل عليها. بعض الألعاب ليها أكواد مختلفة على الموبايل، ودي مكتوبة في صفحتها."}},
                    {"@type": "Question", "name": "ليه مش لاقي لعبة معيّنة؟",
                     "acceptedAnswer": {"@type": "Answer", "text": "بنضيف اللعبة لما نتأكد إن أكوادها حقيقية وثابتة. اللعبة اللي مفيهاش أكواد (زي Red Alert 2) مش بنعملها صفحة بأكواد وهمية."}},
                ],
            },
        ],
    }
    cards = "".join(
        f'<a href="{SECTION}{g["slug"]}/"><img src="{SECTION}img/{g["slug"]}.svg" alt="أكواد {esc(AR_SHORT.get(g["slug"], g["en"]))} ({esc(EN_SHORT.get(g["slug"], g["en"]))})" loading="lazy" decoding="async" width="640" height="400">'
        f'<b>{esc(g["ar"].split("—")[0].strip())}</b><span>{esc(g["en"])}</span>'
        f'<span>{arnum(count_codes(g))} كود · {esc(g["plat"].split("·")[0].strip())}</span></a>'
        for g in GAMES
    )
    return head(title, desc, url, ld, SECTION + "img/og/section.png",
                f"أكواد ألعاب ثابتة — {arnum(len(GAMES))} لعبة و{arnum(total)} كود بشرحها") + f"""
  <main class="ar">
    <p class="crumbs"><a href="/ar">الرئيسية</a> › أكواد الألعاب</p>
    <h1>أكواد ألعاب ثابتة: {arnum(total)} كود لـ{arnum(len(GAMES))} لعبة</h1>
    <p class="lead">أكواد مكتوبة جوّه الألعاب نفسها، مش أكواد برومو بتنتهي بعد أسبوع. كل كود هنا مكتوب جنبه بيعمل إيه بالظبط، وكل صفحة فيها طريقة إدخال الكود في اللعبة، وملف تحميل فيه كل حاجة.</p>
    <div class="gmeta">
      <span><b>{arnum(len(GAMES))}</b> لعبة</span>
      <span><b>{arnum(total)}</b> كود</span>
      <span>آخر تحديث: <b>{TODAY_AR}</b></span>
    </div>
    <div class="gnote"><b>إزاي بتتأكد من كود؟</b>كل كود بنطابقه على مصدر مرجعي (ويكي اللعبة أو صفحة الدعم الرسمية)، وبنكتب المصدر في آخر كل صفحة. الكود اللي مش متأكدين منه مش بنكتبه، واللعبة اللي مفيهاش أكواد حقيقية مش بنعملها صفحة.</div>
    <h2 style="font-size:20px;margin:26px 0 6px">إيه اللي في كل صفحة</h2>
    <p>كل لعبة ليها صفحة لوحدها فيها: جدول أكواد مقسّم بفئات (صحة وفلوس، أسلحة، مركبات، تحكّم في المباراة، وهكذا)، وكل كود مكتوب جنبه بيعمل إيه بالعربي، وملاحظات التحذير (زي الأكواد اللي بتفشّل مهمة في جاتا)، وطريقة إدخال الكود في اللعبة خطوة بخطوة حسب المنصة، ومصدر كل كود في آخر الصفحة. وفي آخر كل صفحة ملف TXT فيه القائمة كاملة + طريقة الإدخال تقدر تحمّله وتفتحه من غير نت.</p>
    <h2 style="font-size:20px;margin:26px 0 6px">اختار اللعبة</h2>
    <div class="ggrid">{cards}</div>
    <div class="card" style="margin-top:22px"><h2 style="font-size:19px;margin:0 0 8px">الفرق بين «كود ثابت» و«كود برومو»</h2>
      <p style="margin:0 0 10px">كود ثابت (زي <code>HESOYAM</code> في سان أندرياس أو <code>iddqd</code> في دوم) مكتوب جوّه اللعبة ومش بيتغير ولا بيخلص. كود البرومو (زي أكواد الهدايا في الألعاب الأونلاين) بيتنشر في حدث أو بث، وبيتقفل بعد فترة أو بعد عدد استخدامات، وده مش اللي في الصفحة دي.</p>
      <p style="margin:0">لو بتدور على أكواد المشغلين في مصر (فودافون واتصالات وأورنج وWE)، دي في <a href="/ar/codes/">قسم أكواد المشغلين</a>.</p>
    </div>
    <div class="card faq"><h2>أسئلة بتتكرر</h2>
      <h3 style="font-size:17px;margin:16px 0 4px">الأكواد دي بتنتهي؟</h3><p style="margin:0">لأ. كل الأكواد هنا جزء من اللعبة نفسها، مش أكواد برومو مؤقتة.</p>
      <h3 style="font-size:17px;margin:16px 0 4px">الأكواد بتشتغل على الموبايل؟</h3><p style="margin:0">كل صفحة مكتوب فيها المنصات اللي الكود بيشتغل عليها. بعض الألعاب ليها أكواد مختلفة على الموبايل، ودي مكتوبة في صفحتها.</p>
      <h3 style="font-size:17px;margin:16px 0 4px">ليه مش لاقي لعبة معيّنة؟</h3><p style="margin:0">بنضيف اللعبة لما نتأكد إن أكوادها حقيقية وثابتة. اللعبة اللي مفيهاش أكواد (زي Red Alert 2) مش بنعملها صفحة بأكواد وهمية.</p>
    </div>
  </main>
""" + FOOT


def txt_for(g):
    lines = []
    lines.append(f"أكواد {g['ar']}")
    lines.append(g["en"])
    lines.append("")
    lines.append(f"عدد الأكواد: {arnum(count_codes(g))}")
    lines.append(f"المنصات: {g['plat']}")
    lines.append(f"آخر تحديث: {TODAY_AR}")
    lines.append(f"الصفحة: {SITE}{SECTION}{g['slug']}/")
    lines.append("")
    lines.append("=" * 46)
    lines.append("طريقة إدخال الكود")
    lines.append("=" * 46)
    for i, s in enumerate(g["how"], 1):
        lines.append(f"{i}. {s}")
    lines.append(f"ملاحظة: {g['hownote']}")
    for gr in g["groups"]:
        lines.append("")
        lines.append("=" * 46)
        lines.append(gr["t"])
        lines.append("=" * 46)
        for code, effect, note in gr["c"]:
            lines.append("")
            lines.append(f"{code}")
            lines.append(f"  بيعمل إيه: {effect}")
            if note:
                lines.append(f"  ملاحظة: {note}")
    lines.append("")
    lines.append("=" * 46)
    lines.append("المصادر")
    lines.append("=" * 46)
    for t, u in g["src"]:
        lines.append(f"- {t}: {u}")
    lines.append("")
    lines.append("كل الأكواد في هذا الملف ثابتة وجزء من اللعبة، مش أكواد برومو.")
    lines.append(f"المصدر: {SITE}{SECTION}")
    return "\n".join(lines) + "\n"


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def patch(path, old, new, marker):
    with open(path, encoding="utf-8") as f:
        s = f.read()
    if marker in s:
        print("  already patched:", path)
        return
    if old not in s:
        print("  !! pattern not found:", path)
        return
    s = s.replace(old, new, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(s)
    print("  patched:", path)


def main():
    for g in GAMES:
        slug = g["slug"]
        write(os.path.join(ROOT, "ar/game-codes", slug, "index.html"), game_page(g, 0))
        write(os.path.join(ROOT, "ar/game-codes/files", slug + ".txt"), txt_for(g))
        write(os.path.join(ROOT, "ar/game-codes/img", slug + ".svg"), cover_svg(g))
    write(os.path.join(ROOT, "ar/game-codes/index.html"), index_page())
    print("pages written:", len(GAMES) + 1)

    # sitemap
    sp = os.path.join(ROOT, "sitemap.xml")
    with open(sp, encoding="utf-8") as f:
        sm = f.read()
    if SECTION + "</loc>" not in sm:
        urls = [SECTION] + [f"{SECTION}{g['slug']}/" for g in GAMES]
        block = "".join(
            f"  <url>\n    <loc>{SITE}{u}</loc>\n    <lastmod>{TODAY_ISO}</lastmod>\n"
            f"    <priority>{'0.8' if u == SECTION else '0.7'}</priority>\n  </url>\n"
            for u in urls
        )
        sm = sm.replace("</urlset>", block + "</urlset>", 1)
        with open(sp, "w", encoding="utf-8") as f:
            f.write(sm)
        print("sitemap: added", len(urls), "urls")

    # _redirects: keep the catch-all from swallowing /ar/game-codes/*
    patch(os.path.join(ROOT, "_redirects"),
          "/ar/*  /ar  301",
          "# Game code pages are real files under /ar/game-codes/.\n"
          "/ar/game-codes/*  /ar/game-codes/:splat  200\n"
          "/ar/*  /ar  301",
          "/ar/game-codes/*  /ar/game-codes/:splat  200")

    # _headers: TXT downloads must be served as UTF-8
    hp = os.path.join(ROOT, "_headers")
    with open(hp, encoding="utf-8") as f:
        hd = f.read()
    if "/ar/game-codes/files/*" not in hd:
        hd += ("\n/ar/game-codes/files/*\n"
               "  Content-Type: text/plain; charset=utf-8\n"
               "  Cache-Control: public, max-age=3600\n")
        with open(hp, "w", encoding="utf-8") as f:
            f.write(hd)
        print("_headers: txt charset added")

    # home page: nav link + section cards
    patch(os.path.join(ROOT, "index.html"),
          '<a href="/ar/codes/">أكواد المشغلين</a>',
          '<a href="/ar/codes/">أكواد المشغلين</a>\n<a href="/ar/game-codes/">أكواد الألعاب</a>',
          '<a href="/ar/game-codes/">أكواد الألعاب</a>')

    patch(os.path.join(ROOT, "index.html"),
          '<a href="/ar/codes/"><b>أكواد المشغلين</b><span>فودافون واتصالات وأورنج وWE بمصادرها.</span></a>',
          '<a href="/ar/codes/"><b>أكواد المشغلين</b><span>فودافون واتصالات وأورنج وWE بمصادرها.</span></a>\n'
          f'<a href="/ar/game-codes/"><b>أكواد الألعاب</b><span>{arnum(sum(count_codes(g) for g in GAMES))} كود ثابت لـ{arnum(len(GAMES))} لعبة: جاتا وماينكرافت وسيمز ودوم وغيرها.</span></a>',
          'أكواد الألعاب</b><span>')

    total = sum(count_codes(g) for g in GAMES)
    section_html = f"""    <h2 id="gamecodes" style="font-size:20px;margin:26px 0 8px">أكواد ألعاب ثابتة</h2>
    <div class="card">
      <h2 style="font-size:19px;margin:0 0 6px"><a href="/ar/game-codes/">أكواد {arnum(len(GAMES))} لعبة: {arnum(total)} كود ثابت بشرحه</a></h2>
      <p style="margin:0">جاتا سان أندرياس وفايس سيتي وV وIV، وماينكرافت، وسيمز ٤، وإيج أوف إمبايرز ٢، ودوم، وووركرافت ٣، وكاونتر سترايك ٢، وهيروز ٣، وسكايريم. كل كود مكتوب جنبه بيعمل إيه، وطريقة إدخاله في اللعبة، وملف تحميل فيه القائمة كلها.</p>
    </div>

"""
    patch(os.path.join(ROOT, "index.html"),
          '    <h2 style="font-size:20px;margin:26px 0 8px">بيشتغل إزاي</h2>',
          section_html + '    <h2 style="font-size:20px;margin:26px 0 8px">بيشتغل إزاي</h2>',
          'id="gamecodes"')

    # operator-codes index: add the new section to its nav too
    patch(os.path.join(ROOT, "ar/codes/index.html"),
          '<a href="/ar/codes/" aria-current="page">أكواد المشغلين</a>',
          '<a href="/ar/codes/" aria-current="page">أكواد المشغلين</a>\n<a href="/ar/game-codes/">أكواد الألعاب</a>',
          '<a href="/ar/game-codes/">أكواد الألعاب</a>')

    # middleware: fixed short codes for the TXT downloads
    mp = os.path.join(ROOT, "functions/_middleware.js")
    with open(mp, encoding="utf-8") as f:
        mw = f.read()
    if "GAME_FILES" not in mw:
        entries = "".join(
            f'  "g-{g["slug"]}": "{SECTION}files/{g["slug"]}.txt",\n' for g in GAMES
        )
        block = (
            "\n/* Game cheat-code sheets: fixed codes, so every download button goes\n"
            "   through the same ad page as the rest of the site. */\n"
            "const GAME_FILES = {\n" + entries + "};\n"
            "const GAME_CODE = /^g-[a-z0-9-]{2,40}$/;\n"
        )
        anchor = "const PROGRAM_CODE = /^p-[a-z0-9]{2,40}$/;"
        if anchor in mw:
            mw = mw.replace(anchor, anchor + "\n" + block, 1)
        else:
            print("  !! middleware anchor not found")
        mw = mw.replace(
            "      if (PROGRAM_CODE.test(code) && PROGRAM_FILES[code]) {\n"
            "        const target = \"https://\" + SELF_HOST + PROGRAM_FILES[code];",
            "      if ((PROGRAM_CODE.test(code) && PROGRAM_FILES[code]) ||\n"
            "          (GAME_CODE.test(code) && GAME_FILES[code])) {\n"
            "        const target = \"https://\" + SELF_HOST +\n"
            "          (PROGRAM_FILES[code] || GAME_FILES[code]);",
            1,
        )
        with open(mp, "w", encoding="utf-8") as f:
            f.write(mw)
        print("middleware: game codes added")
    else:
        print("  already patched: middleware")

    print("done")


main()
