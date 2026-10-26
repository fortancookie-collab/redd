// DATOS DE EJEMPLO. Se reemplazan por la base de datos (Supabase) más adelante.
// Las tiendas y sus WhatsApp son ficticios. Las fotos son de Unsplash (licencia libre),
// elegidas a mano para que se parezcan al producto y no muestren marcas conocidas.
import type { Category, Localized, Plan, Product, Store } from "./types";

const UNSPLASH = {
  headphonesYellow: "1505740420928-5e560c06d30e",
  smartwatchWhite: "1523275335684-37898b6baf30",
  suedeShoe: "1560343090-f0409e92791a",
  sneakerGrey: "1491553895911-0055eca6402d",
  backpackNavy: "1553062407-98eeb64c6a62",
  handbagRed: "1584917865442-de89df76afd3",
  sneakerPastel: "1595950653106-6c9ebd614d3a",
  creamTube: "1620916566398-39f1143ab7be",
  makeupPalette: "1512496015851-a90fb38ba796",
  makeupBrushes: "1596462502278-27bfdc403348",
  dressWhite: "1515372039744-b8f02a3ae446",
  dressRed: "1572804013309-59a88b7e92f1",
  jeans: "1541099649105-f69ad21f3246",
  knitFlatlay: "1556905055-8f358a7a47b2",
  drillRed: "1504148455328-c376907d081c",
  sockets: "1581244277943-fe4a9c777189",
  toolWall: "1530124566582-a618bc2615dc",
  kitchen: "1556911220-bff31c812dba",
  lamp: "1507473885765-e6ed057f782c",
  bricks: "1587654780291-39c9404d746b",
  toyRobots: "1558060370-d644479cb6f7",
  wallet: "1627123424574-724758594e93",
  backpackOutdoor: "1491637639811-60e2756cc1c7",
  knitTop: "1434389677669-e08b4cac3105",
  denimFlatlay: "1525507119028-ed4c629a60a3",
  teeOriginal: "1576566588028-4147f3842f27",
  teeBlack: "1618354691373-d851c5c3a990",
  earrings: "1535632066927-ab7c9ab60908",
  yogaMats: "1601925260368-ae2f83cf8b7f",
  amberBottles: "1611930022073-b7a4ba5fcccd",
  pantsFlatlay: "1544441893-675973e31985",
  clothesRack: "1567401893414-76b7b1e5a7a5",
  headphonesWhite: "1583394838336-acd977736f90",
  headphonesRetro: "1484704849700-f032a568e944",
  livingRoom: "1618220179428-22790b461013",
  chair: "1592078615290-033ee584e267",
  serum: "1608571423902-eed4a5ad8108",
  necklace: "1599643478518-a784e5dc4c8f",
  stool: "1503602642458-232111445657",
  backpackLeather: "1622560480605-d83c853bc5c3",
  battleRope: "1599058917212-d750089bc07e",
  smartwatchBlack: "1617043786394-f977fa12eddf",
} as const;
type PhotoKey = keyof typeof UNSPLASH;

const photo = (key: PhotoKey, w = 800, h = 800, zoom = 1) =>
  `https://images.unsplash.com/photo-${UNSPLASH[key]}?w=${w}&h=${h}&fit=crop&auto=format&q=70` +
  (zoom > 1 ? `&crop=focalpoint&fp-x=0.5&fp-y=0.5&fp-z=${zoom}` : "");

export const plans: Plan[] = [
  { id: "basic", pricePen: 99, maxProducts: 20, featuredSlots: 0, highlight: false },
  { id: "pro", pricePen: 299, maxProducts: 200, featuredSlots: 3, highlight: true },
  { id: "premium", pricePen: 649, maxProducts: null, featuredSlots: 10, highlight: false },
];

export const categories: Category[] = [
  { slug: "apparel", icon: "Shirt", name: { es: "Ropa", en: "Apparel", pt: "Roupas", zh: "服装" } },
  { slug: "shoes", icon: "Footprints", name: { es: "Calzado", en: "Shoes", pt: "Calçados", zh: "鞋类" } },
  { slug: "electronics", icon: "Smartphone", name: { es: "Electrónica", en: "Electronics", pt: "Eletrônicos", zh: "电子产品" } },
  { slug: "home", icon: "Sofa", name: { es: "Hogar y cocina", en: "Home & kitchen", pt: "Casa e cozinha", zh: "家居厨房" } },
  { slug: "beauty", icon: "Sparkles", name: { es: "Belleza", en: "Beauty", pt: "Beleza", zh: "美妆个护" } },
  { slug: "toys", icon: "ToyBrick", name: { es: "Juguetes", en: "Toys", pt: "Brinquedos", zh: "玩具" } },
  { slug: "bags", icon: "ShoppingBag", name: { es: "Bolsos y accesorios", en: "Bags & accessories", pt: "Bolsas e acessórios", zh: "箱包配饰" } },
  { slug: "sports", icon: "Dumbbell", name: { es: "Deportes", en: "Sports", pt: "Esportes", zh: "运动户外" } },
  { slug: "tools", icon: "Wrench", name: { es: "Herramientas", en: "Tools", pt: "Ferramentas", zh: "五金工具" } },
  { slug: "jewelry", icon: "Gem", name: { es: "Joyería", en: "Jewelry", pt: "Joias", zh: "珠宝首饰" } },
];

const city = (es: string, zh: string): Localized => ({ es, en: es, pt: es, zh });
const fast: Localized = { es: "en menos de 1 hora", en: "within 1 hour", pt: "em menos de 1 hora", zh: "1小时内" };
const sameDay: Localized = { es: "en el día", en: "same day", pt: "no mesmo dia", zh: "当天" };

// WhatsApp de ejemplo: números +51 000… (en Perú ningún número empieza con 0), para que la demo no le escriba a nadie.
export const stores: Store[] = [
  {
    id: "s1", slug: "guangzhou-moda-lin", name: "Lin Fashion Factory", nameZh: "广州林氏服装厂",
    city: city("Guangzhou", "广州"), province: "Guangdong", whatsapp: "510000000001",
    logo: "/logos/s1.svg", banner: photo("clothesRack", 1200, 400),
    description: {
      es: "Fábrica de ropa de mujer con 12 años de experiencia. Diseños propios, OEM y envíos a Latinoamérica.",
      en: "Women's clothing factory with 12 years of experience. Own designs, OEM and shipping to Latin America.",
      pt: "Fábrica de roupas femininas com 12 anos de experiência. Designs próprios, OEM e envio para a América Latina.",
      zh: "女装工厂，12年生产经验。自主设计，支持OEM，可发货至拉丁美洲。",
    },
    plan: "premium", verified: true, status: "active", followers: 4820, yearsInBusiness: 12,
    responseTime: fast, categories: ["apparel", "bags"], joinedAt: "2025-03-10",
  },
  {
    id: "s2", slug: "yiwu-hogar-chen", name: "Chen Home Goods", nameZh: "义乌陈记家居",
    city: city("Yiwu", "义乌"), province: "Zhejiang", whatsapp: "510000000002",
    logo: "/logos/s2.svg", banner: photo("livingRoom", 1200, 400),
    description: {
      es: "Mayorista de artículos para el hogar y cocina en el mercado de Yiwu. Más de 3.000 modelos.",
      en: "Wholesaler of home and kitchen goods in Yiwu market. Over 3,000 models.",
      pt: "Atacadista de artigos para casa e cozinha no mercado de Yiwu. Mais de 3.000 modelos.",
      zh: "义乌市场家居厨房用品批发商，超过3000款产品。",
    },
    plan: "pro", verified: true, status: "active", followers: 2310, yearsInBusiness: 8,
    responseTime: fast, categories: ["home", "toys"], joinedAt: "2025-05-22",
  },
  {
    id: "s3", slug: "shenzhen-tech-wang", name: "Wang Smart Tech", nameZh: "深圳王氏智能科技",
    city: city("Shenzhen", "深圳"), province: "Guangdong", whatsapp: "510000000003",
    logo: "/logos/s3.svg", banner: photo("headphonesRetro", 1200, 400),
    description: {
      es: "Fabricante de accesorios electrónicos: audífonos, cargadores, relojes inteligentes. Certificados CE y FCC.",
      en: "Manufacturer of electronic accessories: earphones, chargers, smartwatches. CE and FCC certified.",
      pt: "Fabricante de acessórios eletrônicos: fones, carregadores, relógios inteligentes. Certificados CE e FCC.",
      zh: "电子配件生产商：耳机、充电器、智能手表。通过CE和FCC认证。",
    },
    plan: "premium", verified: true, status: "active", followers: 6150, yearsInBusiness: 10,
    responseTime: fast, categories: ["electronics"], joinedAt: "2025-02-01",
  },
  {
    id: "s4", slug: "jinjiang-calzado-xu", name: "Xu Sports Shoes", nameZh: "晋江许氏运动鞋业",
    city: city("Jinjiang", "晋江"), province: "Fujian", whatsapp: "510000000004",
    logo: "/logos/s4.svg", banner: photo("yogaMats", 1200, 400),
    description: {
      es: "Fábrica de zapatillas deportivas y casuales. Producción de 50.000 pares al mes.",
      en: "Factory of sports and casual sneakers. Production of 50,000 pairs per month.",
      pt: "Fábrica de tênis esportivos e casuais. Produção de 50.000 pares por mês.",
      zh: "运动鞋及休闲鞋工厂，月产量5万双。",
    },
    plan: "pro", verified: true, status: "active", followers: 3075, yearsInBusiness: 15,
    responseTime: sameDay, categories: ["shoes", "sports"], joinedAt: "2025-04-18",
  },
  {
    id: "s5", slug: "hangzhou-belleza-zhao", name: "Zhao Beauty Lab", nameZh: "杭州赵氏美妆",
    city: city("Hangzhou", "杭州"), province: "Zhejiang", whatsapp: "510000000005",
    logo: "/logos/s5.svg", banner: photo("makeupPalette", 1200, 400),
    description: {
      es: "Laboratorio de cosméticos y cuidado personal. Marca propia y fabricación para tu marca.",
      en: "Cosmetics and personal care lab. Own brand and private label manufacturing.",
      pt: "Laboratório de cosméticos e cuidados pessoais. Marca própria e fabricação para sua marca.",
      zh: "化妆品及个护实验室，自有品牌，支持贴牌代工。",
    },
    plan: "basic", verified: false, status: "active", followers: 890, yearsInBusiness: 5,
    responseTime: sameDay, categories: ["beauty"], joinedAt: "2025-08-05",
  },
  {
    id: "s6", slug: "ningbo-herramientas-sun", name: "Sun Hardware Tools", nameZh: "宁波孙氏五金工具",
    city: city("Ningbo", "宁波"), province: "Zhejiang", whatsapp: "510000000006",
    logo: "/logos/s6.svg", banner: photo("toolWall", 1200, 400),
    description: {
      es: "Herramientas manuales y eléctricas para ferreterías y distribuidores.",
      en: "Hand and power tools for hardware stores and distributors.",
      pt: "Ferramentas manuais e elétricas para lojas de ferragens e distribuidores.",
      zh: "手动及电动工具，面向五金店和经销商。",
    },
    plan: "basic", verified: true, status: "active", followers: 1240, yearsInBusiness: 9,
    responseTime: sameDay, categories: ["tools"], joinedAt: "2025-06-30",
  },
  {
    id: "s7", slug: "guangzhou-bolsos-li", name: "Li Leather Bags", nameZh: "广州李氏皮具",
    city: city("Guangzhou", "广州"), province: "Guangdong", whatsapp: "510000000007",
    logo: "/logos/s7.svg", banner: photo("backpackLeather", 1200, 400),
    description: {
      es: "Bolsos, mochilas y billeteras de cuero y sintético. Personalización con tu logo.",
      en: "Leather and synthetic bags, backpacks and wallets. Customization with your logo.",
      pt: "Bolsas, mochilas e carteiras de couro e sintético. Personalização com seu logo.",
      zh: "真皮及人造革手袋、背包、钱包，支持定制logo。",
    },
    plan: "pro", verified: true, status: "active", followers: 1980, yearsInBusiness: 7,
    responseTime: fast, categories: ["bags", "jewelry"], joinedAt: "2025-07-12",
  },
  {
    id: "s8", slug: "dongguan-juguetes-huang", name: "Huang Toys", nameZh: "东莞黄氏玩具",
    city: city("Dongguan", "东莞"), province: "Guangdong", whatsapp: "510000000008",
    logo: "/logos/s8.svg", banner: photo("bricks", 1200, 400),
    description: {
      es: "Juguetes educativos y de peluche. Nueva en la plataforma, en revisión.",
      en: "Educational and plush toys. New on the platform, under review.",
      pt: "Brinquedos educativos e de pelúcia. Nova na plataforma, em análise.",
      zh: "益智及毛绒玩具。新入驻，审核中。",
    },
    plan: "basic", verified: false, status: "pending", followers: 0, yearsInBusiness: 4,
    responseTime: sameDay, categories: ["toys"], joinedAt: "2026-10-20",
  },
];

// Unidades de venta
const U = {
  pcs: { es: "piezas", en: "pieces", pt: "peças", zh: "件" },
  pairs: { es: "pares", en: "pairs", pt: "pares", zh: "双" },
  sets: { es: "juegos", en: "sets", pt: "conjuntos", zh: "套" },
} satisfies Record<string, Localized>;

type Row = [
  id: string,
  storeId: string,
  category: string,
  title: Localized,
  priceMin: number,
  priceMax: number,
  moq: number,
  unit: keyof typeof U,
  featured: boolean,
  views: number,
  contacts: number,
  daysAgo: number,
  photos: PhotoKey[],
  status?: Product["status"],
];

const t = (es: string, en: string, pt: string, zh: string): Localized => ({ es, en, pt, zh });

const rows: Row[] = [
  // s1 · ropa
  ["p1", "s1", "apparel", t("Vestido de verano estilo boho", "Boho summer dress", "Vestido de verão estilo boho", "波西米亚风夏季连衣裙"), 19.5, 28.5, 50, "pcs", true, 5320, 214, 3, ["dressRed", "dressWhite"]],
  ["p2", "s1", "apparel", t("Blusa tejida de crochet", "Crochet knit blouse", "Blusa de tricô crochê", "钩针针织上衣"), 15, 21.5, 100, "pcs", false, 2140, 86, 10, ["knitTop", "knitFlatlay"]],
  ["p3", "s1", "apparel", t("Camiseta estampada unisex de algodón", "Unisex printed cotton T-shirt", "Camiseta estampada unissex de algodão", "男女同款纯棉印花T恤"), 9.5, 13.5, 100, "pcs", true, 3980, 167, 6, ["teeOriginal", "teeBlack"]],
  ["p4", "s1", "apparel", t("Jeans rotos de corte recto", "Straight-fit ripped jeans", "Calça jeans destroyed reta", "直筒破洞牛仔裤"), 23, 31, 100, "pcs", false, 1760, 52, 20, ["jeans", "denimFlatlay", "pantsFlatlay"]],
  // s2 · hogar
  ["p5", "s2", "home", t("Set de ollas antiadherentes 5 piezas", "5-piece non-stick cookware set", "Jogo de panelas antiaderentes 5 peças", "不粘锅五件套"), 62, 86.5, 20, "sets", true, 4410, 198, 2, ["kitchen"]],
  ["p6", "s2", "home", t("Silla nórdica de comedor", "Nordic dining chair", "Cadeira nórdica de jantar", "北欧风餐椅"), 33.5, 50.5, 50, "pcs", false, 1980, 61, 14, ["chair", "livingRoom"]],
  ["p7", "s2", "home", t("Lámpara de escritorio minimalista", "Minimalist desk lamp", "Luminária de mesa minimalista", "极简风台灯"), 13.5, 18, 100, "pcs", false, 2260, 74, 8, ["lamp"]],
  ["p8", "s2", "toys", t("Bloques de construcción 1000 piezas", "1000-piece building blocks", "Blocos de montar 1000 peças", "1000颗粒拼装积木"), 24.5, 37, 50, "sets", false, 1590, 49, 25, ["bricks"]],
  ["p23", "s2", "home", t("Taburete alto de madera", "Tall wooden stool", "Banqueta alta de madeira", "实木高脚凳"), 18, 27, 50, "pcs", false, 1320, 38, 27, ["stool"]],
  // s3 · electrónica
  ["p9", "s3", "electronics", t("Audífonos inalámbricos con cancelación de ruido", "Noise-cancelling wireless headphones", "Fones sem fio com cancelamento de ruído", "降噪无线头戴式耳机"), 30, 49, 100, "pcs", true, 8920, 412, 1, ["headphonesYellow"]],
  ["p10", "s3", "electronics", t("Reloj inteligente deportivo", "Sports smartwatch", "Relógio inteligente esportivo", "运动智能手表"), 43.5, 72, 50, "pcs", true, 7310, 355, 4, ["smartwatchBlack"]],
  ["p11", "s3", "electronics", t("Audífonos de diadema plegables", "Foldable over-ear headphones", "Fones de ouvido dobráveis", "折叠头戴式耳机"), 16.5, 23, 200, "pcs", false, 3640, 128, 9, ["headphonesWhite", "headphonesRetro"]],
  ["p12", "s3", "electronics", t("Reloj inteligente con correa de silicona", "Smartwatch with silicone strap", "Relógio inteligente com pulseira de silicone", "硅胶表带智能手表"), 21.5, 34, 100, "pcs", false, 2870, 97, 16, ["smartwatchWhite"]],
  // s4 · calzado y deportes
  ["p13", "s4", "shoes", t("Zapatillas running livianas", "Lightweight running shoes", "Tênis de corrida leve", "轻便跑步鞋"), 38.5, 56.5, 120, "pairs", true, 6280, 301, 2, ["sneakerGrey"]],
  ["p14", "s4", "shoes", t("Zapatillas urbanas color pastel", "Pastel casual sneakers", "Tênis casual tons pastel", "马卡龙色休闲板鞋"), 30, 41, 120, "pairs", false, 3920, 143, 11, ["sneakerPastel"]],
  ["p15", "s4", "shoes", t("Zapatos de gamuza para hombre", "Men's suede shoes", "Sapatos de camurça masculinos", "男士麂皮休闲鞋"), 35, 49, 100, "pairs", false, 1450, 40, 30, ["suedeShoe"]],
  ["p16", "s4", "sports", t("Mochila deportiva impermeable", "Waterproof sports backpack", "Mochila esportiva impermeável", "防水运动背包"), 18.5, 27, 100, "pcs", false, 1830, 58, 18, ["backpackNavy", "backpackOutdoor"]],
  ["p29", "s4", "sports", t("Mat de yoga antideslizante 6 mm", "6 mm non-slip yoga mat", "Tapete de yoga antiderrapante 6 mm", "6毫米防滑瑜伽垫"), 11.5, 18, 100, "pcs", false, 2410, 81, 5, ["yogaMats"]],
  ["p30", "s4", "sports", t("Cuerda de batalla para gimnasio", "Gym battle rope", "Corda naval para academia", "健身战绳"), 43.5, 62, 30, "pcs", false, 980, 29, 19, ["battleRope"]],
  // s5 · belleza
  ["p17", "s5", "beauty", t("Sérum facial de vitamina C", "Vitamin C face serum", "Sérum facial de vitamina C", "维生素C精华液"), 4.5, 7.5, 500, "pcs", false, 2690, 93, 7, ["serum", "amberBottles"]],
  ["p18", "s5", "beauty", t("Set de brochas de maquillaje 12 piezas", "12-piece makeup brush set", "Kit de pincéis de maquiagem 12 peças", "12支化妆刷套装"), 9.5, 13.5, 200, "sets", false, 2120, 70, 12, ["makeupBrushes"]],
  ["p19", "s5", "beauty", t("Paleta de sombras 18 colores", "18-color eyeshadow palette", "Paleta de sombras 18 cores", "18色眼影盘"), 7, 11.5, 300, "pcs", false, 1740, 55, 21, ["makeupPalette"]],
  // s6 · herramientas
  ["p20", "s6", "tools", t("Taladro inalámbrico 20V con 2 baterías", "20V cordless drill with 2 batteries", "Furadeira sem fio 20V com 2 baterias", "20V无线电钻（双电池）"), 74.5, 108, 30, "sets", false, 2980, 112, 5, ["drillRed"]],
  ["p21", "s6", "tools", t("Juego de dados y llaves 46 piezas", "46-piece socket set", "Jogo de soquetes 46 peças", "46件套筒工具套装"), 24.5, 36, 50, "sets", false, 1610, 47, 15, ["sockets"]],
  ["p22", "s6", "tools", t("Set de alicates profesionales", "Professional pliers set", "Kit de alicates profissionais", "专业钳子套装"), 19.5, 28.5, 100, "sets", false, 2050, 66, 9, ["toolWall"]],
  // s7 · bolsos y joyería
  ["p24", "s7", "bags", t("Cartera de cuero para mujer", "Women's leather handbag", "Bolsa de couro feminina", "女士真皮手提包"), 45.5, 69.5, 50, "pcs", true, 4870, 220, 3, ["handbagRed"]],
  ["p25", "s7", "bags", t("Mochila de cuero estilo vintage", "Vintage leather backpack", "Mochila de couro estilo vintage", "复古真皮双肩包"), 49, 72, 50, "pcs", false, 3110, 118, 8, ["backpackLeather"]],
  ["p26", "s7", "bags", t("Billetera de cuero para hombre", "Men's leather wallet", "Carteira de couro masculina", "男士真皮钱包"), 11.5, 17.5, 200, "pcs", false, 1920, 64, 13, ["wallet"]],
  ["p31", "s7", "jewelry", t("Collar con dije de piedra", "Stone pendant necklace", "Colar com pingente de pedra", "宝石吊坠项链"), 6, 10.5, 200, "pcs", false, 1430, 52, 6, ["necklace"]],
  ["p32", "s7", "jewelry", t("Aretes de cristal estilo vintage", "Vintage crystal earrings", "Brincos de cristal estilo vintage", "复古水晶耳环"), 4.5, 8, 300, "pcs", true, 2280, 97, 4, ["earrings"]],
  // pendientes de aprobación (para probar el panel de administración)
  ["p27", "s5", "beauty", t("Crema hidratante facial", "Facial moisturizing cream", "Creme hidratante facial", "保湿面霜"), 5.5, 8, 500, "pcs", false, 0, 0, 0, ["creamTube"], "pending"],
  ["p28", "s8", "toys", t("Robots de juguete coleccionables", "Collectible toy robots", "Robôs de brinquedo colecionáveis", "收藏级玩具机器人"), 10, 14.5, 100, "pcs", false, 0, 0, 0, ["toyRobots"], "pending"],
];

function describe(title: Localized, store: Store, moq: number, unit: Localized): Localized {
  return {
    es: `${title.es}. Fabricado por ${store.name} en ${store.city.es}, China. Pedido mínimo de ${moq} ${unit.es}. Aceptamos personalización con tu logo (OEM/ODM), enviamos muestras y hacemos envíos internacionales. Escríbenos por WhatsApp para precios por volumen.`,
    en: `${title.en}. Made by ${store.name} in ${store.city.en}, China. Minimum order of ${moq} ${unit.en}. We accept customization with your logo (OEM/ODM), send samples and ship internationally. Message us on WhatsApp for volume pricing.`,
    pt: `${title.pt}. Fabricado por ${store.name} em ${store.city.pt}, China. Pedido mínimo de ${moq} ${unit.pt}. Aceitamos personalização com seu logo (OEM/ODM), enviamos amostras e fazemos envios internacionais. Fale conosco pelo WhatsApp para preços por volume.`,
    zh: `${title.zh}。由${store.nameZh}生产（${store.city.zh}）。起订量${moq}${unit.zh}。支持定制logo（OEM/ODM），可寄样品，支持国际发货。批量价格请通过WhatsApp咨询。`,
  };
}

// Fecha fija de referencia para que los datos de ejemplo no cambien en cada carga.
const REFERENCE_DATE = Date.UTC(2026, 9, 24);

export const products: Product[] = rows.map(
  ([id, storeId, category, title, priceMin, priceMax, moq, unit, featured, views, contacts, daysAgo, photos, status]) => {
    const store = stores.find((s) => s.id === storeId)!;
    return {
      id,
      storeId,
      category,
      title,
      description: describe(title, store, moq, U[unit]),
      // Fotos del producto + un acercamiento de la primera, como hacen los comerciantes.
      images: [...photos.map((key) => photo(key)), photo(photos[0], 800, 800, 1.8)],
      priceMin,
      priceMax,
      moq,
      unit: U[unit],
      tags: [],
      featured,
      status: status ?? "approved",
      views,
      contacts,
      createdAt: new Date(REFERENCE_DATE - daysAgo * 86_400_000).toISOString(),
    };
  },
);
