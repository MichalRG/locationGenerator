import type { SpriteSource } from './prop-sprites';

type InteriorSheet =
  'interiorFurniture' | 'wovenRugs' | 'hideRugs' | 'royalBeds' | 'flowerVases' | 'castleBaths';
type FurnitureFallback = 'wardrobe' | 'bookshelf' | 'desk' | 'bench';

function sprite(
  title: string,
  width: number,
  sheet: InteriorSheet,
  crop: SpriteSource[1],
  fallback: FurnitureFallback | 'carpet' | 'double-bed' | 'jug' | 'wooden-bathtub',
  path?: string,
) {
  const height = (width * crop[3]) / crop[2];
  return { listing: [title, width, height] as const, frame: { sheet, crop, fallback, path } };
}

const furniture = (
  title: string,
  width: number,
  crop: SpriteSource[1],
  fallback: FurnitureFallback,
) => sprite(title, width, 'interiorFurniture', crop, fallback);
const woven = (title: string, width: number, crop: SpriteSource[1]) =>
  sprite(title, width, 'wovenRugs', crop, 'carpet');
const hide = (title: string, width: number, crop: SpriteSource[1], path: string) =>
  sprite(title, width, 'hideRugs', crop, 'carpet', path);

const wardrobeSprites = {
  'wooden-wardrobe': furniture('Wooden wardrobe', 1.48, [45, 37, 196, 152], 'wardrobe'),
  'ironbound-wardrobe': furniture('Ironbound wardrobe', 1.48, [277, 36, 190, 152], 'wardrobe'),
  'gilded-wardrobe': furniture('Gilded wardrobe', 1.48, [513, 36, 197, 152], 'wardrobe'),
  'open-wardrobe': furniture('Open wardrobe', 1.49, [44, 206, 199, 201], 'wardrobe'),
  'open-gilded-wardrobe': furniture('Open gilded wardrobe', 1.51, [515, 205, 197, 201], 'wardrobe'),
};

const bookshelfSprites = {
  'tall-bookshelf': furniture('Tall bookshelf', 1.55, [768, 119, 205, 168], 'bookshelf'),
  'ivy-bookshelf': furniture('Ivy-covered bookshelf', 1.53, [1022, 112, 201, 176], 'bookshelf'),
  'archive-bookshelf': furniture('Archive bookshelf', 1.56, [1277, 119, 199, 168], 'bookshelf'),
  'scribe-bookshelf': furniture('Scribe’s bookshelf', 1.55, [770, 306, 202, 141], 'bookshelf'),
  'globe-bookshelf': furniture('Bookshelf with globe', 1.55, [1025, 306, 198, 139], 'bookshelf'),
};

const deskSprites = {
  'reading-desk': furniture('Reading desk', 1.38, [826, 759, 172, 98], 'desk'),
  'cartography-desk': furniture('Cartography desk', 1.52, [829, 880, 183, 118], 'desk'),
};

const interiorFurniture = {
  ...wardrobeSprites,
  ...bookshelfSprites,
  ...deskSprites,
  'folding-screen': furniture('Wooden folding screen', 1.82, [44, 740, 240, 129], 'bench'),
  'linen-screen': furniture('Linen folding screen', 1.82, [45, 878, 239, 118], 'bench'),
};

const wovenRugs = {
  'heraldic-rug': woven('Heraldic lion rug', 2.45, [26, 24, 235, 315]),
  'compass-rug': woven('Blue compass rug', 2.35, [294, 25, 222, 313]),
  'tree-of-life-rug': woven('Tree of life rug', 2.35, [541, 25, 214, 313]),
  'oracle-rug': woven('Purple oracle rug', 2.35, [782, 25, 215, 313]),
  'diamond-rug': woven('Ivory diamond rug', 2.42, [1027, 26, 227, 312]),
  'knotwork-rug': woven('Blue knotwork rug', 2.42, [1283, 25, 224, 313]),
  'tiled-rug': woven('Teal tiled rug', 2.8, [24, 361, 246, 198]),
  'rose-rug': woven('Red floral rug', 2.8, [288, 361, 232, 198]),
  'sunburst-rug': woven('Round sunburst rug', 2.42, [470, 579, 211, 214]),
  'garden-medallion-rug': woven('Round garden rug', 2.42, [684, 580, 209, 211]),
  'heraldic-runner': woven('Red heraldic runner', 4.1, [31, 814, 299, 114]),
  'knotwork-runner': woven('Blue knotwork runner', 3.9, [341, 814, 279, 116]),
  'ivy-runner': woven('Green ivy runner', 3.9, [627, 813, 276, 115]),
  'ivory-runner': woven('Ivory floral runner', 3.9, [912, 814, 281, 113]),
};

// Hide outlines keep the brown atlas backdrop out of the map and preview.
const hideRugs = {
  'wolfskin-rug': hide(
    'Grey wolfskin rug',
    2,
    [25, 17, 211, 312],
    'M128 21L139 26L149 43L156 71L155 92L176 90L191 85L216 66L228 68L233 80L219 95L207 100L198 118L192 138L196 176L191 206L198 226L211 246L230 269L228 279L218 285L199 277L178 267L163 274L151 295L145 313L137 324L127 321L119 310L115 294L99 277L86 268L67 275L43 285L32 279L32 268L46 251L60 229L66 213L62 192L68 173L61 148L60 123L47 100L29 85L27 74L35 67L51 68L70 85L87 90L106 89L106 68L112 45Z',
  ),
  'bearskin-rug': hide(
    'Brown bearskin rug',
    2.7,
    [702, 29, 294, 309],
    'M714 44L722 35L740 34L768 46L793 59L820 62L838 44L854 39L871 45L881 62L908 64L927 57L953 42L974 32L986 33L994 43L986 63L971 84L958 104L954 132L958 170L970 210L985 243L994 274L988 291L978 303L963 297L949 283L936 268L914 268L891 285L878 301L870 320L859 330L846 332L836 322L829 306L809 286L793 272L776 265L759 273L747 293L731 302L719 300L706 290L706 270L720 236L735 203L745 172L748 145L743 113L732 89L714 68Z',
  ),
  'deerskin-rug': hide(
    'Spotted deerskin rug',
    2.15,
    [19, 399, 234, 237],
    'M25 411L39 406L52 414L71 428L92 428L110 417L125 414L136 419L145 413L163 420L178 428L194 429L216 421L237 405L247 409L251 421L236 439L223 453L214 472L211 501L214 530L231 568L247 590L244 600L232 601L206 585L183 582L169 592L157 604L146 625L136 633L125 628L115 609L103 591L90 584L69 586L43 601L30 602L24 593L34 573L48 555L56 524L57 497L53 471L46 453L22 426Z',
  ),
  'boarskin-rug': hide(
    'Bristled boarskin rug',
    2.2,
    [1015, 355, 241, 291],
    'M1021 387L1031 378L1048 384L1066 394L1089 399L1103 380L1121 366L1134 361L1151 369L1167 386L1175 400L1197 397L1226 381L1240 377L1251 389L1245 406L1225 423L1220 443L1223 466L1216 499L1229 531L1246 552L1251 579L1242 591L1230 591L1215 580L1200 568L1184 563L1166 578L1162 604L1156 624L1140 641L1126 638L1116 625L1109 599L1100 575L1082 564L1066 572L1046 588L1032 595L1022 588L1019 575L1034 546L1045 522L1053 493L1046 466L1049 443L1042 424L1024 405Z',
  ),
  'sheepskin-rug': hide(
    'Woolly sheepskin rug',
    1.88,
    [1269, 656, 236, 306],
    'M1392 664L1420 662L1445 672L1473 678L1494 691L1498 707L1490 725L1476 733L1487 747L1483 765L1491 785L1485 805L1494 822L1490 839L1482 855L1486 873L1472 900L1465 916L1449 931L1427 938L1414 951L1391 957L1368 951L1355 938L1335 935L1315 925L1308 909L1296 894L1298 874L1292 855L1295 837L1286 821L1293 803L1287 785L1291 766L1282 750L1285 734L1275 717L1275 703L1287 690L1312 678L1329 672L1350 675L1362 666Z',
  ),
};

const royalBed = (title: string, crop: SpriteSource[1], path: string, width = 1.68) =>
  sprite(title, width, 'royalBeds', crop, 'double-bed', path);
const vase = (title: string, crop: SpriteSource[1], path: string) =>
  sprite(title, 0.53, 'flowerVases', crop, 'jug', path);
const bath = (title: string, crop: SpriteSource[1], path: string, width = 2.15) =>
  sprite(title, width, 'castleBaths', crop, 'wooden-bathtub', path);

// The bed crops isolate the furniture from the painted rugs and nightstands.
const royalBeds = {
  'heraldic-royal-bed': royalBed(
    'Heraldic royal bed',
    [104, 49, 193, 319],
    'M107 74L115 65L128 65L133 75L169 62L186 59L193 52L207 51L219 60L239 61L271 74L277 66L289 66L295 75L292 91L290 325L294 336L292 353L284 363L270 364L261 357L138 357L131 365L120 365L108 356L107 342L110 326L110 91Z',
  ),
  'compass-royal-bed': royalBed(
    'Blue compass royal bed',
    [489, 49, 184, 322],
    'M493 76L500 68L512 66L517 74L548 64L569 59L579 52L588 55L599 63L625 66L648 73L655 67L665 69L671 77L667 94L668 326L671 337L668 354L659 365L646 367L638 360L520 361L514 367L503 367L494 358L492 340L496 328L496 94Z',
  ),
  'verdant-royal-bed': royalBed(
    'Tree of life royal bed',
    [862, 49, 180, 321],
    'M865 74L873 66L884 65L890 75L921 66L943 61L951 52L966 54L976 63L999 67L1018 74L1024 67L1034 68L1040 76L1036 94L1035 324L1040 341L1036 355L1027 365L1015 366L1007 358L894 358L885 364L872 364L866 355L864 339L868 326L867 92Z',
  ),
  'oracle-royal-bed': royalBed(
    'Purple oracle royal bed',
    [1230, 49, 183, 320],
    'M1233 74L1241 66L1252 66L1258 75L1288 65L1310 60L1322 52L1335 56L1342 64L1367 68L1388 76L1395 66L1405 68L1410 78L1406 92L1406 324L1410 335L1409 353L1400 362L1389 363L1379 356L1262 356L1253 363L1242 363L1235 354L1232 339L1237 326L1236 92Z',
  ),
  'crimson-canopy-bed': royalBed(
    'Crimson canopy bed',
    [72, 507, 253, 359],
    'M76 522L83 511L93 511L101 520L299 520L304 512L315 512L322 521L320 844L313 859L299 861L291 850L243 849L225 860L151 862L138 852L106 850L98 859L85 858L77 848Z',
    1.83,
  ),
  'ivory-canopy-bed': royalBed(
    'Ivory canopy bed',
    [449, 511, 246, 342],
    'M455 530L463 518L475 518L481 526L561 527L572 517L584 520L588 527L665 527L671 518L684 519L691 530L687 836L680 844L668 847L660 839L483 840L474 847L461 846L453 838Z',
    1.82,
  ),
  'fur-lined-noble-bed': royalBed(
    'Fur-lined noble bed',
    [827, 513, 244, 356],
    'M832 530L839 518L849 520L855 527L1043 527L1049 519L1059 520L1067 528L1063 665L1069 692L1069 750L1063 778L1065 850L1058 865L1045 865L1036 855L862 855L853 865L840 864L832 853L836 777L831 745L831 691L836 667Z',
    1.78,
  ),
  'embroidered-noble-bed': royalBed(
    'Embroidered noble bed',
    [1220, 515, 220, 338],
    'M1224 531L1232 521L1244 521L1252 528L1411 528L1418 522L1428 523L1435 532L1432 832L1426 843L1413 845L1405 837L1253 837L1246 848L1233 847L1225 838Z',
    1.73,
  ),
};

const flowerVases = {
  'lily-vase': vase(
    'White lily vase',
    [64, 42, 226, 221],
    'M126 48L149 56L168 86L175 57L188 45L195 51L192 76L216 58L214 80L253 59L247 82L232 100L269 99L286 115L265 112L243 116L273 139L273 153L258 142L230 142L249 163L255 190L244 190L228 171L229 207L223 231L204 250L179 260L156 253L138 240L124 221L122 192L134 166L115 176L84 197L87 171L106 147L68 168L75 143L96 124L72 106L90 99L109 90L129 95L125 76L150 84Z',
  ),
  'rose-vase': vase(
    'Red rose vase',
    [331, 50, 190, 210],
    'M353 86L370 87L387 72L407 76L424 83L431 57L447 55L462 63L457 80L481 69L491 82L509 85L499 107L488 112L503 134L517 156L499 160L510 187L488 184L476 228L454 248L424 256L399 245L382 230L366 205L369 181L344 174L355 153L334 139L350 122L357 103Z',
  ),
  'lavender-vase': vase(
    'Lavender vase',
    [567, 48, 188, 206],
    'M570 83L582 80L618 112L609 83L624 93L618 54L626 53L652 105L648 68L660 60L666 85L668 129L679 99L695 66L705 60L708 77L688 123L718 94L738 82L741 91L714 126L748 130L750 142L730 156L710 166L723 187L709 188L711 213L700 232L684 245L659 249L635 239L622 222L617 198L625 177L604 193L600 181L611 159L591 149L578 126L587 120L611 137Z',
  ),
  'hydrangea-vase': vase(
    'Blue hydrangea vase',
    [804, 46, 201, 214],
    'M806 103L836 93L849 82L858 50L873 55L891 73L922 86L941 65L951 65L957 95L949 109L981 111L1000 140L978 135L965 144L978 158L981 186L957 183L967 210L958 233L941 247L909 257L880 254L854 242L839 220L836 197L842 172L816 174L819 141Z',
  ),
  'sunflower-vase': vase(
    'Sunflower vase',
    [1042, 55, 187, 206],
    'M1048 107L1070 97L1084 77L1092 79L1104 62L1122 72L1134 65L1143 81L1162 73L1184 59L1215 57L1206 82L1190 114L1209 119L1221 140L1210 173L1188 185L1184 210L1176 234L1157 253L1127 258L1103 244L1087 225L1080 194L1056 204L1059 170L1045 162L1055 133Z',
  ),
  'daisy-vase': vase(
    'White daisy vase',
    [334, 296, 177, 205],
    'M346 359L351 335L369 316L399 317L407 299L426 304L442 301L455 324L480 322L501 348L499 374L508 403L484 410L486 433L470 473L445 491L420 498L389 486L368 462L355 436L357 405L337 379Z',
  ),
  'poppy-vase': vase(
    'Scarlet poppy vase',
    [555, 294, 203, 206],
    'M561 369L586 363L577 340L600 351L613 356L596 329L605 309L628 300L649 306L671 328L670 350L691 332L700 303L716 297L734 311L727 329L711 340L704 366L719 358L737 368L752 391L731 387L742 419L725 412L714 429L700 433L693 464L677 486L652 497L630 487L614 468L608 442L615 423L587 433L593 411L565 424L567 400L580 383L558 379Z',
  ),
  'peony-vase': vase(
    'Pink peony vase',
    [1037, 306, 204, 201],
    'M1048 343L1065 350L1070 314L1092 319L1100 331L1110 310L1127 310L1148 327L1163 327L1174 313L1198 312L1206 327L1197 347L1219 344L1237 349L1218 375L1227 404L1201 422L1212 442L1186 446L1184 468L1167 492L1140 503L1114 496L1094 478L1080 448L1060 456L1057 431L1040 423L1055 396L1043 382L1060 368Z',
  ),
  'herb-vase': vase(
    'Potted green foliage',
    [818, 766, 172, 183],
    'M825 812L844 794L856 794L847 777L875 775L902 790L916 773L935 774L929 787L954 778L948 797L971 800L980 826L963 818L979 850L956 848L952 879L952 901L941 926L923 942L902 946L878 937L861 917L854 895L858 863L869 846L825 855L831 833L846 818Z',
  ),
};

const castleBaths = {
  'stone-tub': bath(
    'Stone bathtub',
    [57, 55, 307, 222],
    'M61 133L68 112L86 96L113 87L185 86L184 66L195 59L222 59L236 63L237 86L298 87L322 95L343 113L355 138L361 164L354 203L337 230L314 250L280 259L165 260L158 275L127 275L105 267L102 249L86 235L71 216L60 188L59 154Z',
  ),
  'oak-tub': bath(
    'Oak bathtub',
    [420, 61, 305, 211],
    'M424 144L435 118L455 99L481 91L547 85L546 72L555 65L590 66L601 73L598 85L653 89L683 97L702 111L716 131L722 158L719 193L706 220L685 245L657 260L609 269L501 269L478 262L452 250L437 228L425 199L422 169Z',
  ),
  'rosewater-tub': bath(
    'Gilded rosewater bathtub',
    [783, 55, 314, 216],
    'M791 146L797 121L813 102L844 89L910 86L911 68L921 60L958 60L974 66L971 85L1029 87L1058 98L1077 117L1091 143L1094 178L1086 208L1069 233L1066 253L1060 266L1045 269L1034 261L1031 253L847 252L842 266L828 267L817 257L794 254L784 244L784 228L791 210L790 181Z',
  ),
  'royal-gilded-tub': bath(
    'Royal gilded bathtub',
    [1162, 35, 321, 240],
    'M1171 143L1177 115L1199 96L1230 87L1285 85L1288 61L1301 51L1312 51L1320 39L1332 38L1342 51L1354 51L1365 58L1363 86L1387 85L1398 80L1413 78L1432 81L1445 85L1464 97L1468 113L1475 132L1480 156L1474 183L1463 207L1465 231L1457 255L1445 267L1424 265L1418 252L1300 257L1285 270L1250 269L1234 260L1232 249L1207 269L1194 267L1188 254L1196 223L1181 207L1170 193L1164 170Z',
  ),
  'copper-tub': bath(
    'Copper bathtub',
    [415, 381, 335, 219],
    'M437 451L453 431L481 416L535 413L554 412L555 398L565 386L604 386L618 396L617 411L659 412L693 425L718 446L732 458L743 462L748 479L744 495L733 501L720 529L700 557L675 577L630 586L568 586L556 598L516 597L499 589L496 574L478 566L456 550L440 527L432 502L418 492L417 478L424 463L434 460Z',
  ),
  'tiled-bath': bath(
    'Tiled stone bath',
    [1168, 709, 315, 232],
    'M1177 788L1190 762L1209 748L1235 737L1298 735L1302 719L1314 715L1347 716L1361 722L1360 735L1429 739L1451 750L1470 774L1478 801L1481 843L1477 878L1465 899L1434 922L1431 936L1394 939L1369 931L1367 925L1237 924L1207 914L1184 898L1174 873L1171 831Z',
  ),
  'round-soaking-tub': bath(
    'Round soaking tub',
    [58, 709, 260, 265],
    'M65 817L71 787L90 760L116 744L146 734L192 731L198 716L207 712L230 714L243 720L244 735L274 750L295 775L310 803L316 838L313 881L300 919L280 943L250 961L209 970L171 970L138 962L113 948L94 931L76 905L66 880L61 851Z',
    1.78,
  ),
};

function keys<K extends string>(sprites: Record<K, unknown>): K[] {
  return Object.keys(sprites) as K[];
}

export const wardrobeSpriteKinds = keys(wardrobeSprites);
export const bookshelfSpriteKinds = keys(bookshelfSprites);
export const deskSpriteKinds = keys(deskSprites);
export const interiorFurnitureKinds = keys(interiorFurniture);
const rugs = { ...wovenRugs, ...hideRugs };
export type InteriorRugKind = keyof typeof rugs;
export const wovenRugKinds = keys(wovenRugs);
export const hideRugKinds = keys(hideRugs);

export function isRug(kind: string): kind is InteriorRugKind {
  return Object.hasOwn(rugs, kind);
}

export const royalBedKinds = keys(royalBeds);
export const vaseKinds = keys(flowerVases);
export const bathKinds = keys(castleBaths);

export function isFixedWardrobe(kind: string): kind is keyof typeof wardrobeSprites {
  return Object.hasOwn(wardrobeSprites, kind);
}

export function isVase(kind: string): kind is keyof typeof flowerVases {
  return Object.hasOwn(flowerVases, kind);
}

export function hasFixedOrientation(kind: string): boolean {
  return isFixedWardrobe(kind) || isVase(kind);
}

export function isHideRug(kind: string): kind is keyof typeof hideRugs {
  return Object.hasOwn(hideRugs, kind);
}

const interiorSprites = {
  ...interiorFurniture,
  ...rugs,
  ...royalBeds,
  ...flowerVases,
  ...castleBaths,
};
type InteriorProp = keyof typeof interiorSprites;
type InteriorSprite = (typeof interiorSprites)[InteriorProp];

export const interiorCatalog = Object.fromEntries(
  keys(interiorSprites).map((kind) => [kind, interiorSprites[kind].listing]),
) as Record<InteriorProp, InteriorSprite['listing']>;

export const interiorPropSheetFrames = Object.fromEntries(
  keys(interiorSprites).map((kind) => [kind, interiorSprites[kind].frame]),
) as Record<InteriorProp, InteriorSprite['frame']>;
