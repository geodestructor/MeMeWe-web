// CustomLevelOrchestrator — detección por palabras clave (keywords.json) + swaps de objetos
import { kwMatches, shuffle, normText } from "./levels.js";
import { buildUniqueFallback } from "./names.js";

const SIZE_KEYS = ["SMALL", "MEDIUM", "LARGE"];

const norm = normText;
;

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const containsWord = (text, ...words) => 
  words.some(w => new RegExp(`(^|\\s|[^a-z0-9])${esc(norm(w))}($|\\s|[^a-z0-9])`).test(text));

// ── Frases extra por objeto (equivale a los containsWord del Kotlin) ──
const EXTRA_WORDS = {
  // Basic enemies
  obj_goombrat_res: ["goombrat", "goombrats", "goomba rata", "rat goomba", "goomba marron", "brown goomba"],
  obj_galoomba_res: ["galoomba", "galoombas", "goomba gallo", "galloomba", "goomba volador", "flying goomba"],
  obj_goomba_res: ["goomba", "goombas", "hongo enemigo", "enemigo hongo", "goomba normal"],
  obj_koopa_red_res: ["koopa rojo", "koopas rojos", "koopa red", "tortuga roja", "tortugas rojas", "red koopa", "koopa con caparazon rojo"],
  obj_koopa_res: ["koopa", "tortuga koopa", "tortugas verdes", "koopa verde", "green koopa", "koopa normal"],
  obj_buzzybeetle_res: ["buzzy beetle", "escarabajo azul", "blue beetle", "buzzy caparazon"],
  obj_drybones_res: ["dry bones", "huesos secos", "esqueleto caminante", "drybones", "hueso reanimado"],
  obj_bonybeetle_res: ["bony beetle", "escarabajo hueso", "beetle huesos", "bony escarabajo"],
  obj_lakitu_res: ["lakitu enemigo", "lakitus", "lakitu lanza", "lakitu spiny", "enemigo nube", "lakitu lanzador"],
  
  // Special enemies / bosses
  obj_bowserjr_res: ["bowser jr", "bowsers jr", "bowser junior", "hijo bowser", "pequeno bowser", "bowser hijo", "jr bowser"],
  obj_bowser_res: ["bowser", "bowsers", "rey koopa", "bowser final", "bowser jefe", "king koopa"],
  obj_boomboom_res: ["boom boom", "boomboom", "jefe boom", "boss boom", "boomboom arena"],
  obj_sledgebro_res: ["sledge bro", "hammer grande", "hammer grandes", "hammers grandes", "hammer bro grande", "hammer bros grandes", "sledgebro", "hermano grande", "bro grande", "giant hammer", "big hammer bro", "sledge hermano"],
  obj_firebro_res: ["fire bro", "firebro", "hermano fuego", "bro fuego", "hammer bro fuego", "hammer bros fuego", "hammer bros de fuego", "hammer bro de fuego", "hammer de fuego", "bro llamas"],
  obj_icebro_res: ["ice bro", "icebro", "hermano hielo", "bro hielo", "hammer bro hielo", "hammer bros hielo", "hammer bros de hielo", "hammer bro de hielo", "hammer de hielo", "bro congelado"],
  obj_boomerangbro_res: ["boomerang bro", "boomerangbro", "hermano boomerang", "bro boomerang", "hammer bro boomerang", "hammer bros boomerang", "hammer bros de boomerang", "hammer bro de boomerang", "hammer de boomerang", "bro bumeran"],
  obj_hammerbro_res: ["hammer bro", "hammerbro", "hammerbros", "hermano martillo", "bro martillo", "hammer bros", "bros martillo", "hammer brother", "brothers martillo"],
  obj_podoboo_res: ["bola fuego lava", "bolas de fuego", "podoboo", "salto lava", "lava jump", "fuego saltarin", "lava fuego"],
  obj_angrysun_res: ["angry sun", "sol", "soles", "sol enojado", "sol furioso", "sun angry", "sol cielo", "enemigo sol"],
  obj_billbanzai_res: ["bala banzai", "banzai bill", "mega bala", "banzai bullet", "bala gigante", "bill banzai"],
  obj_bullebill_base_res: ["bala bill", "bullet bill", "bala teledirigida", "misil bill", "bulletbill", "bala voladora"],
  
  // Blocks and gadgets
  obj_qblock_res: ["bloque pregunta", "bloques de pregunta", "bloque interrogacion", "question block", "? block", "bloque ?", "bloque signo"],
  obj_onoffblock_res: ["bloque on off", "bloques onoff", "bloques on off", "bloque interruptor", "on off block", "switch block", "bloque switch", "bloque activar"],
  obj_block_hidden_res: ["bloque oculto", "bloques ocultos", "bloque invisible", "bloques invisibles", "hidden block", "invisible block", "bloque secreto", "bloque fantasma"],
  obj_block_rock: ["bloque roca", "bloques de roca", "rock block", "piedra bloque", "bloque piedra", "bloques de piedra", "bloque duro", "rocky block"],
  obj_block_ice: ["bloque hielo", "bloques de hielo", "ice block", "bloque congelado", "bloque de hielo", "bloque frio", "frozen block"],
  obj_block_res: ["bloque basico", "bloques basicos", "bloque normal", "basic block", "bloque estandar", "bloque comun"],
  obj_big_pplant_res: ["planta piranha grande", "plantas piranha grande", "plantas piranha de la grande", "big piranha", "piranha gigante", "planta grande", "piranha big", "piranha enorme"],
  obj_pplant_res: ["planta piranha", "plantas piranha", "piranha plant", "planta morder", "planta tubo", "piranha verde", "planta mordedora"],
  obj_mushroom_platform_res: ["plataforma hongo", "plataformas hongo", "plataformas decorativas", "mushroom platform", "plataforma seta", "hongo plataforma", "plataforma rebotable"],
  obj_onoffplatform_res: ["plataforma on off", "plataformas on off", "plataformas onoff", "plataforma interruptor", "on off platform", "switch platform", "plataforma activar"],
  obj_spring_res: ["resorte salto", "resortes", "trampolin", "trampolines", "spring jump", "muelle rebote", "resorte verde", "jump spring", "resorte plataforma"],
  obj_platform_res: ["plataforma basica", "plataformas basicas", "plataforma normal", "basic platform", "plataforma movil", "plataforma estandar"],
  obj_cannon_red_res: ["canon rojo", "canones rojos", "red cannon", "cannon red", "canon colorado", "canon fuego"],
  obj_cannon_res: ["canon", "cannon", "tubo disparo", "canon bolas"],
  obj_pink_coin_res: ["moneda rosada", "moneda rosa", "monedas rosas", "monedas rosadas", "moneda roja", "monedas rojas", "pink coin", "pink coins", "red coins", "red coin"],
  obj_icecoin_res: ["moneda hielo", "monedas hielo", "monedas de hielo", "moneda congelada", "monedas congeladas", "ice coin", "ice coins", "frozen coin", "frozen coins"],
  obj_coin_res: ["moneda", "coin", "moneda oro", "gold coin", "moneda normal"],
  obj_1up_res: ["hongo 1up", "vida", "vidas", "1 up mushroom", "vida extra", "extra life", "hongo verde", "1up", "hongo vida"],
  obj_mushroom_res: ["hongo", "hongos", "mushroom", "seta", "hongo rojo", "super mushroom", "hongo poder"],
  obj_nube_res: ["nube lakitu", "lakitu cloud", "nube enemiga", "nube spawn", "lakitu nube", "nube lanzadora"],
  obj_bouncycloud_res: ["nube plataforma", "nubes de plataforma", "plataformas de nube", "cloud platform", "plataforma nube", "nube rebotable", "bounce cloud"],
  obj_pipebase_res: ["tuberia verde", "tuberia roja", "tuberia azul", "pipe green", "pipe red", "warp pipe", "tubo transporte", "tuberia transporte"],
  obj_firebar_res: ["barra fuego", "barras de fuego", "fire bar", "barras giratorias fuego", "firebar giratorio", "barra llamas", "fireball bar"],
  obj_soplete_res: ["lanza fuego continuo", "flamethrower", "soplete fuego", "sopletes de fuego", "fire launcher", "llama continua", "canon fuego fijo"],
  obj_grinder_res: ["sierra circular", "sierras", "grinder", "rueda sierra", "circular saw", "sierra giratoria", "grinder metal"],
  obj_skewer_res: ["pinchos rectos", "skewer", "pared pinchos", "spike wall", "skewer pared", "pinchos deslizantes"],
  obj_lava_lift_res: ["plataforma lava", "lava lift", "lift lava", "plataforma magma", "lava plataforma movil", "magma lift"],
  obj_star_res: ["estrella poder", "estrellas", "star power", "estrella invencible", "super star", "estrella mario", "power star"],
  obj_fireflower_res: ["flor fuego", "flores de fuego", "fire flower", "flor llama", "flor roja poder"],
  obj_bumper_res: ["trampolin nube", "trampolines nube", "trampolines de nube", "trampoline cloud", "cloud trampolines"],
  obj_chomp_res: ["chomp cadena", "chomps cadena", "chain chomp", "perro cadena", "chomp bola"],
  obj_puente_res: ["puente madera", "puentes de madera", "bridge", "puente destruible", "wooden bridge"],
  obj_egg_res: ["huevo yoshi", "yoshi", "yoshis", "yoshi egg", "huevo dinosuario", "egg yoshi"],
  obj_key_res: ["llave nivel", "llaves", "key level", "llave dorada", "golden key", "llave puerta"],
  obj_checkpoint_res: ["punto control", "checkpoint", "checkpoints", "bandera nivel", "flag pole", "checkpoint nivel"],
  obj_door_res: ["puerta", "puertas", "door", "doors"],
  obj_arrow_res: ["flecha direccion", "arrow sign", "senal flecha", "direction arrow"],
  obj_claw_res: ["garra enemigo", "garras", "claw enemy", "mano garra", "claw boss"],
  obj_pow_res: ["pow bloque", "bloques pow", "pow block", "bloque pow", "explosion pow"],
  obj_pswitch_res: ["p switch", "interruptor p", "bloques p", "pswitch azul", "p switch block"],
  obj_rails_res: ["rieles", "rails", "rail"],
  obj_torbellino_res: ["torbellino agua", "whirlpool mar", "remolino oceano", "water whirlpool", "torbellino submarino"],
  obj_icicle_res: ["carambano hielo", "icicle", "punta hielo", "stalactite hielo", "ice spike"],
};

// ── Reglas en ORDEN (específico → genérico), igual que en el Kotlin ──
const SWAP_RULES = [
  // Basic enemies
  ["enemy_goombrat","obj_goombrat_res"],
  ["enemy_galoomba","obj_galoomba_res"],
  ["enemy_goomba","obj_goomba_res"],
  ["enemy_koopa_red","obj_koopa_red_res"],
  ["enemy_koopa","obj_koopa_res"],
  ["enemy_spiny","obj_spiny_res"],
  ["enemy_buzzybeetle","obj_buzzybeetle_res"],
  ["enemy_drybones","obj_drybones_res"],
  ["enemy_bonybeetle","obj_bonybeetle_res"],
  ["enemy_lakitu","obj_lakitu_res"],
  ["enemy_boo","obj_boo_res"],
  ["enemy_blooper","obj_blooper_res"],
  ["enemy_bobomb","obj_bobomb_res"],
  ["enemy_charginchuck","obj_charginchuck_res"],
  ["enemy_cheepcheep","obj_cheepcheep_res"],
  ["enemy_fishbone","obj_fishbone_res"],
  ["enemy_floruga","obj_floruga_res"],
  ["enemy_monty","obj_monty_res"],
  ["enemy_ninji","obj_ninji_res"],
  ["enemy_rocky","obj_rocky_res"],
  ["enemy_spike","obj_spike_res"],
  ["enemy_waddlewing","obj_waddlewing_res"],
  ["enemy_mechakoopa","obj_mechakoopa_res"],
  ["enemy_pokey","obj_pokey_res"],
  ["enemy_grrrol","obj_grrrol_res"],
  ["enemy_cooligan","obj_cooligan_res"],
  ["enemy_beachkoopa","obj_beachkoopa_res"],
  
  // Special enemies / bosses
  ["enemy_bowserjr","obj_bowserjr_res"],
  ["enemy_bowser","obj_bowser_res"],
  ["enemy_boomboom","obj_boomboom_res"],
  ["enemy_magikoopa","obj_magikoopa_res"],
  ["enemy_thwomp","obj_thwomp_res"],
  ["enemy_sledgebro","obj_sledgebro_res"],
  ["enemy_firebro","obj_firebro_res"],
  ["enemy_icebro","obj_icebro_res"],
  ["enemy_boomerangbro","obj_boomerangbro_res"],
  ["enemy_hammerbro","obj_hammerbro_res"],
  ["enemy_podoboo","obj_podoboo_res"],
  ["enemy_angrysun","obj_angrysun_res"],
  ["enemy_banzai","obj_billbanzai_res"],
  ["enemy_bulletbill","obj_bullebill_base_res"],
  
  // Blocks and gadgets
  ["block_question","obj_qblock_res"],
  ["block_onoff","obj_onoffblock_res"],
  ["block_hidden","obj_block_hidden_res"],
  ["block_rock","obj_block_rock"],
  ["block_ice","obj_block_ice"],
  ["block_basic","obj_block_res"],
  ["plant_piranha_big","obj_big_pplant_res"],
  ["plant_piranha","obj_pplant_res"],
  ["platform_mushroom","obj_mushroom_platform_res"],
  ["platform_onoff","obj_onoffplatform_res"],
  ["spring","obj_spring_res"],
  ["platform_basic","obj_platform_res"],
  ["cannon_red","obj_cannon_red_res"],
  ["cannon","obj_cannon_res"],
  ["coin_pink","obj_pink_coin_res"],
  ["coin_ice","obj_icecoin_res"],
  ["coin","obj_coin_res"],
  ["mushroom_1up","obj_1up_res"],
  ["mushroom","obj_mushroom_res"],
  ["cloud_lakitu","obj_nube_res"],
  ["cloud_platform","obj_bouncycloud_res"],
  ["pipe","obj_pipebase_res"],
  ["firebar","obj_firebar_res"],
  ["flamethrower","obj_soplete_res"],
  ["grinder","obj_grinder_res"],
  ["skewer","obj_skewer_res"],
  ["lava_lift","obj_lava_lift_res"],
  ["star","obj_star_res"],
  ["flower_fire","obj_fireflower_res"],
  ["bumper","obj_bumper_res"],
  ["noteblock","obj_noteblock_res"],
  ["musicblock","obj_musicblock_res"],
  ["chomp","obj_chomp_res"],
  ["bridge","obj_puente_res"],
  ["egg","obj_egg_res"],
  ["key","obj_key_res"],
  ["checkpoint","obj_checkpoint_res"],
  ["door","obj_door_res"],
  ["arrow","obj_arrow_res"],
  ["claw","obj_claw_res"],
  ["pow","obj_pow_res"],
  ["pswitch","obj_pswitch_res"],
  ["rails","obj_rails_res"],
  ["whirlpool","obj_torbellino_res"],
  ["icicle","obj_icicle_res"],
];

// ── Lista completa de IDs candidatos como fuente ──
const FALLBACK_IDS = [
  // getFallbackEnemyIds()
  "obj_boomboom_res", "obj_boomboom_b_res",
  "obj_bowserjr_res", "obj_magikoopa_res",
  "obj_hammerbro_res", "obj_sledgebro_res",
  "obj_boomerangbro_res", "obj_firebro_res",
  "obj_thwomp_res", "obj_thwomp_b_res",
  "obj_charginchuck_res", "obj_lakitu_res",
  "obj_koopa_res", "obj_koopa_red_res",
  "obj_goomba_res", "obj_spiny_res",
  "obj_drybones_res", "obj_bobomb_res",
  "obj_boo_res", "obj_podoboo_res",
  "obj_ninji_res", "obj_mechakoopa_res",
  "obj_icicle_res", "obj_torbellino_res", "obj_rails_res", "obj_pswitch_res", "obj_pow_res",
  "obj_claw_res", "obj_arrow_res", "obj_checkpoint_res", "obj_door_res", "obj_key_res", "obj_egg_res",
  "obj_puente_res", "obj_chomp_res", "obj_musicblock_res", "obj_bumper_res", "obj_fireflower_res",
  "obj_star_res", "obj_lava_lift_res", "obj_skewer_res", "obj_grinder_res", "obj_soplete_res",
  "obj_firebar_res", "obj_pipebase_res", "obj_bouncycloud_res", "obj_nube_res", "obj_mushroom_res",
  "obj_1up_res", "obj_coin_res", "obj_icecoin_res", "obj_pink_coin_res", "obj_cannon_res",
  "obj_cannon_red_res", "obj_platform_res", "obj_spring_res", "obj_onoffplatform_res",
  "obj_mushroom_platform_res", "obj_pplant_res", "obj_big_pplant_res", "obj_block_res",
  "obj_block_ice", "obj_block_rock", "obj_block_hidden_res", "obj_onoffblock_res", "obj_qblock_res",
  "obj_bullebill_base_res", "obj_billbanzai_res", "obj_angrysun_res", "obj_icebro_res",
  "obj_bowser_res", "obj_beachkoopa_res", "obj_cooligan_res", "obj_grrrol_res", "obj_pokey_res",
  "obj_waddlewing_res", "obj_spike_res", "obj_rocky_res", "obj_monty_res", "obj_floruga_res",
  "obj_fishbone_res", "obj_cheepcheep_res", "obj_blooper_res", "obj_bonybeetle_res",
  "obj_buzzybeetle_res", "obj_galoomba_res", "obj_goombrat_res",
  
  // candidateIds adicionales de applyObjectSwaps
  "obj_bobomb_ready_res",
  "obj_cheepcheep2_res",
  "obj_grrrol_b_res",
  "obj_billbanzai_red_res",
  "obj_bullebill_base_red_res",
  "obj_beachkoopa_red_res",
  "obj_fast_lava_lift_res",
  "obj_onoffplatform_blue_res",
  "obj_noteblock_res",
  "obj_chomp_b_res",
  "obj_podoboo_b_res",
  "obj_bonybeetle_b_res",
];

const MAX_COUNT = { 
  obj_bowser_res: 3, 
  obj_bowserjr_res: 3, 
  obj_boomboom_res: 5, 
  obj_angrysun_res: 1, 
  obj_checkpoint_res: 1, 
  obj_pink_coin_res: 17, 
  obj_door_res: 6 
};

const BIG_2x2 = new Set([
  "obj_bowser_res","obj_boomboom_res","obj_angrysun_res","obj_checkpoint_res","obj_thwomp_res",
  "obj_goomba_b_res","obj_chomp_b_res","obj_goombrat_b_res","obj_koopa_b_res","obj_torpedolauncher_res",
  "obj_koopa_red_b_res","obj_bonybeetle_b_res","obj_charginchuck_res","obj_grrrol_new_res",
  "obj_clown_res","obj_podoboo_b_res","obj_buzzybeetle_b_res","obj_sledgebro_res",
  "obj_pipebase_res","plant_piranha_big"
]);

const BIG_4x4 = new Set(["obj_billbanzai_res","obj_skewer_res","obj_grrrol_b_res"]);

// ── stripSizeWordsNearObjects — listas multilenguaje completas ──
const SIZE_MODIFIERS = [
  // Español
  "grande", "grandes", "gigante", "gigantes", "enorme", "enormes",
  "pequeno", "pequena", "pequenos", "pequenas", "chico", "chica", "chicos", "chicas",
  "gordo", "gorda", "gordos", "gordas", "largo", "larga", "largos", "largas",
  // Inglés
  "big", "large", "giant", "giants", "huge", "enormous", "massive", "colossal",
  "small", "tiny", "tinies", "mini", "minis", "little", "petite",
  "fat", "thick", "wide", "broad", "long", "lengthy", "extended",
  // Ruso
  "большой", "большая", "большие", "огромный", "огромная", "огромные",
  "маленький", "маленькая", "маленькие", "крошечный", "крошечная", "крошечные",
  "толстый", "толстая", "толстые", "длинный", "длинная", "длинные",
  // Chino
  "大", "大的", "巨大", "巨大的", "小", "小的", "微小", "微小的", "迷你",
  "胖", "胖的", "肥", "肥的", "长", "长的", "很长",
  // Árabe
  "كبير", "كبيرة", "كبار", "ضخم", "ضخمة", "ضخام",
  "صغير", "صغيرة", "صغار", "صغير جداً", "صغيرة جداً",
  "سمين", "سمينة", "سمان", "طويل", "طويلة", "طوال"
];

const OBJECT_WORDS = [
  // Español
  "planta", "plantas", "piranha", "piranhas", "bowser", "goomba", "koopa", "koopas",
  "tortuga", "tortugas", "bala", "balas", "hammer", "hammers", "martillo", "martillos", "bro", "bros",
  "hongo", "hongos", "estrella", "estrellas", "moneda", "monedas",
  "bloque", "bloques", "tuber", "tubers", "pipe", "pipes", "cannon", "cannons",
  "bomba", "bombas", "fantasma", "fantasmas", "boo", "boos", "thwomp", "thwomps",
  "chomp", "chomps", "lakitu", "lakitus", "sol", "soles", "checkpoint", "checkpoints",
  "llave", "llaves", "puerta", "puertas", "huevo", "huevos", "sierra", "sierras",
  "grinder", "grinders", "skewer", "skewers", "firebar", "firebars",
  "soplete", "sopletes", "resorte", "resortes", "plataforma", "plataformas",
  "nube", "nubes", "flor", "flores", "enemigo", "enemigos", "spiny", "spinys",
  "buzzy", "buzzies", "drybones", "dry bones", "blooper", "bloopers",
  "bobomb", "bobombs", "cheep", "cheeps", "fishbone", "fishbones",
  "floruga", "florugas", "monty", "montys", "ninji", "ninjis", "rocky", "rockys",
  "spike", "spikes", "waddlewing", "waddlewings", "mechakoopa", "mechakoopas",
  "pokey", "pokeys", "grrrol", "grrrols", "cooligan", "cooligans",
  "beachkoopa", "beachkoopas", "magikoopa", "magikoopas", "sledge", "sledges",
  "firebro", "firebros", "icebro", "icebros", "boomerang", "boomerangs",
  "hammerbro", "hammerbros", "podoboo", "podobooes", "banzai", "banzais",
  "billboard", "billboards", "angrysun", "angrysuns", "boomboom", "boombooms",
  // Inglés
  "plant", "plants", "piranha plant", "piranha plants", "turtle", "turtles",
  "bullet", "bullets", "hammer", "hammers", "mushroom", "mushrooms",
  "star", "stars", "coin", "coins", "block", "blocks", "cannon", "cannons",
  "bomb", "bombs", "ghost", "ghosts", "sun", "suns", "key", "keys",
  "door", "doors", "egg", "eggs", "saw", "saws", "flamethrower", "flamethrowers",
  "spring", "springs", "platform", "platforms", "cloud", "clouds",
  "flower", "flowers", "enemy", "enemies",
  // Portugués
  "cogumelo", "cogumelos", "estrela", "estrelas", "moeda", "moedas",
  "bloco", "blocos", "canhao", "canhoes", "ovo", "ovos", "serra", "serras",
  "mola", "molas", "nuvem", "nuvens", "inimigo", "inimigos", "porta", "portas",
  "chave", "chaves",
  // Ruso
  "растение", "растения", "пиранья", "пираньи", "черепаха", "черепахи",
  "пуля", "пули", "молот", "молоты", "гриб", "грибы", "звезда", "звезды",
  "монета", "монеты", "блок", "блоки", "труба", "трубы", "пушка", "пушки",
  "бомба", "бомбы", "призрак", "призраки", "яйцо", "яйца", "пила", "пилы",
  "пружина", "пружины", "облако", "облака", "цветок", "цветы", "враг", "враги",
  "дверь", "двери", "ключ", "ключи",
  // Chino
  "植物", "植物们", "食人花", "食人花们", "乌龟", "乌龟们", "子弹", "子弹们",
  "锤子", "锤子们", "蘑菇", "蘑菇们", "星星", "星星们", "金币", "金币们",
  "方块", "方块们", "管道", "管道们", "大炮", "大炮们", "炸弹", "炸弹们",
  "幽灵", "幽灵们", "蛋", "蛋们", "锯", "锯们", "弹簧", "弹簧们",
  "平台", "平台们", "云", "云们", "花", "花们", "敌人", "敌人们",
  "门", "门们", "钥匙", "钥匙们", "检查点", "检查点们",
  // Árabe
  "نبات", "نباتات", "بيرانا", "بيراناس", "سلحفاة", "سلاحف", "رصاصة", "رصاص",
  "مطرقة", "مطارق", "فطر", "فطريات", "نجمة", "نجوم", "عملة", "عملات",
  "كتلة", "كتل", "أنبوب", "أنابيب", "مدفع", "مدافع", "قنبلة", "قنابل",
  "شبح", "أشباح", "بيضة", "بيض", "منشار", "مناشير", "نابض", "نوابض",
  "منصة", "منصات", "سحابة", "سحب", "زهرة", "أزهار", "عدو", "أعداء",
  "باب", "أبواب", "مفتاح", "مفاتيح", "نقطة تفتيش", "نقاط تفتيش"
];

function stripSizeWordsNearObjects(lower) {
  const tokens = lower.split(/\s+/);
  tokens.forEach((t, i) => {
    if (!SIZE_MODIFIERS.includes(t)) return;
    const from = Math.max(0, i - 3), to = Math.min(tokens.length - 1, i + 3);
    for (let j = from; j <= to; j++) {
      if (j !== i && OBJECT_WORDS.some(o => tokens[j].includes(o))) {
        tokens[i] = "";
        break;
      }
    }
  });
  return tokens.filter(Boolean).join(" ");
}

// ── Detectores ──
const detectCategory = l => kwMatches(l, "category_kaizo") ? "kaizo" : "traditional";
const detectSize = l => kwMatches(l, "size_large") ? "LARGE" : kwMatches(l, "size_small") ? "SMALL" : "MEDIUM";
export const detectSizeFromPrompt = p => detectSize(norm(p));

function detectGamestyle(l) {
  if (containsWord(l, "smb3") || kwMatches(l, "gamestyle_smb3")) return 1;
  if (kwMatches(l, "gamestyle_nsmbu")) return 3;
  if (kwMatches(l, "gamestyle_smw")) return 2;
  if (kwMatches(l, "gamestyle_smb")) return 0;
  return 3;
}

function detectGametheme(l) {
  for (const t of ["underwater","castle","desert","snow","forest","ghost","airship","sky","underground","beach","mountain","fall","ground"])
    if (kwMatches(l, "theme_" + t)) return t;
  const d = ["sky","ground","castle","forest","desert"];
  return d[Math.floor(Math.random() * d.length)];
}

const detectNight = l => kwMatches(l, "nightmode_on") ? 1 : 0;
const detectDensity = l => kwMatches(l, "density_many") ? "MUCHOS" : kwMatches(l, "density_few") ? "POCOS" : "REGULAR";

function detectSwapRequest(l) {
  const density = detectDensity(l);
  for (const [key, id] of SWAP_RULES)
    if (kwMatches(l, key) || containsWord(l, ...(EXTRA_WORDS[id] ?? [])))
      return { targetId: id, density, fallbackIds: FALLBACK_IDS, fixedCount: null };
  return null;
}

function detectFixedCount(l) {
  let c = l;
  [/nivel\s*\d+/g, /gamestyle\s*\d+/g, /estilo\s*\d+/g, /tamano\s*\d+/g, /\d+\s*x\s*\d+/g,
   /smb\s*3/g, /sm3dw/g, /\b3d\b/g].forEach(r => c = c.replace(r, ""));
  const m = c.match(/(\d+)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 1 ? n : null;
}

// ── Punto de entrada: texto → parámetros ──
export function interpretPrompt(userPrompt) {
  const lower = norm(userPrompt);
  let swap = detectSwapRequest(lower);
  const fixed = detectFixedCount(lower);
  if (swap && fixed != null) swap = { ...swap, fixedCount: fixed };
  const theme = detectGametheme(lower);
  return {
    category: detectCategory(lower),
    sizeKey: detectSize(swap ? stripSizeWordsNearObjects(lower) : lower),
    gamestyle: detectGamestyle(lower),
    gametheme: theme,
    nightmode: detectNight(lower),
    swapRequest: swap,
    levelName: buildUniqueFallback(theme, "memewe")[0],
  };
}

// ── Espacio libre 2x2 / 4x4 ──
const key = (x, y) => `${x},${y}`;

function hasSpace(xx, yy, occ, selfIdx, arr, huge) {
  const cells = [];
  if (huge) {
    for (let dx = -1; dx <= 3; dx++)
      for (let dy = -1; dy <= 3; dy++)
        if (!(dx === 0 && dy === 0))
          cells.push([xx + dx * 16, yy + dy * 16]);
  } else {
    [[-16,-16],[0,-16],[-16,0],[16,-16],[-16,16],[16,0],[0,16],[16,16]].forEach(([a,b]) => 
      cells.push([xx+a, yy+b])
    );
  }
  const self = key(arr[selfIdx].xx ?? 0, arr[selfIdx].yy ?? 0);
  return cells.every(([x, y]) => key(x, y) === self || !occ.has(key(x, y)));
}

// ── Post-procesado: reemplaza objetos fuente por el objeto pedido ──
export function applyObjectSwaps(s4, req, sizeKey, s5 = null) {
  if (!req) return 0;
  const maxBy = MAX_COUNT[req.targetId] ?? 100;
  const table = {
    POCOS: { SMALL: 11, MEDIUM: 22, LARGE: 33 },
    REGULAR: { SMALL: 17, MEDIUM: 33, LARGE: 50 },
    MUCHOS: { SMALL: 33, MEDIUM: 66, LARGE: 99 }
  };
  const target = req.fixedCount != null 
    ? Math.min(req.fixedCount, maxBy) 
    : Math.min(table[req.density][sizeKey], maxBy);
  
  const candidates = new Set(req.fallbackIds);
  const DEFAULT_PIPE_ID = "obj_tuberia"; // mismo valor que generator.js
  const isPipeTarget = /pipe|tuberia|pipebase/i.test(req.targetId);
  const work = isPipeTarget && s5 ? s5 : s4;
  
  const src = [];
  work.forEach((o, i) => {
    const id = o.ID ?? "";
    if (candidates.has(id) || (isPipeTarget && (id === "" || id === DEFAULT_PIPE_ID))) src.push(i);
  });
  
  if (!src.length) {
    console.warn("No hay objetos fuente para swap");
    return 0;
  }
  
  const big = BIG_2x2.has(req.targetId);
  const huge = BIG_4x4.has(req.targetId);
  let valid = src;
  
  if (big || huge) {
    const occ = new Set(work.map(o => key(o.xx ?? 0, o.yy ?? 0)));
    valid = src.filter(i => hasSpace(work[i].xx ?? 0, work[i].yy ?? 0, occ, i, work, huge));
  }
  
  if (!valid.length) return 0;
  
  const chosen = valid.length <= target 
    ? valid 
    : shuffle(valid).slice(0, target);
  
  for (const idx of chosen) {
    const o = work[idx];
    const xx = o.xx ?? 0;
    const yy = o.yy ?? 0;
    
    Object.keys(o).forEach(k => delete o[k]);
    
    if (isPipeTarget) {
      Object.assign(o, {
        xx, yy, sz: 0, clr: 0, sclx: 1, t_rot: 0, t_y_pos: yy, wrp: 0,
        t_s_sclx: 1, msk: 0, xscl: 1, t_yscl: 1, rot: 0, t_sz: 0, t_clr: 0,
        t_x_pos: xx + 32, yscl: 1, dir: 0, t_xscl: 1, t_dir: 0
      });
    } else {
      ["air","fire","claw","energy","pinkcoin","rock","can_complement","sierra","bumper","ice"]
        .forEach(k => o[k] = 0);
      Object.assign(o, {
        xx, yy, ID: req.targetId, key: 0, sprout: 0, wings: 0, w_mode: 0,
        rot: 0, parachute: 0, progress: 0, inup: 0, dir: 0, sz: 0, i: 0,
        clr: 0, dph: 0, scl: 1, wth: 0, hht: 0
      });
      if (req.targetId === "obj_thwomp_res" || req.targetId === "obj_thwomp_b_res") {
        o.dir = 1;
      }
    }
  }
  
  return chosen.length;
}