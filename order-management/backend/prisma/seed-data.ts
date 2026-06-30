export interface SeedProduct {
  name: string;
  description: string;
  price: number;
  stock: number;
  imageSeed: string;
}

export interface SeedSubCategory {
  name: string;
  products: SeedProduct[];
}

export interface SeedCategory {
  name: string;
  subcategories: SeedSubCategory[];
}

function p(
  name: string,
  description: string,
  price: number,
  stock: number,
  imageSeed: string
): SeedProduct {
  return { name, description, price, stock, imageSeed };
}

export const catalog: SeedCategory[] = [
  {
    name: "Electronics",
    subcategories: [
      {
        name: "Computers",
        products: [
          p("Wireless Mouse", "Ergonomic wireless mouse with USB receiver", 29.99, 50, "wireless-mouse"),
          p("Mechanical Keyboard", "RGB mechanical keyboard with blue switches", 89.99, 25, "mech-keyboard"),
          p("USB-C Hub", "7-in-1 USB-C hub with HDMI and SD card reader", 45.0, 0, "usbc-hub"),
          p("Monitor Stand", "Adjustable aluminum monitor stand", 39.99, 15, "monitor-stand"),
          p("Webcam HD", "1080p webcam with built-in microphone", 59.99, 8, "webcam-hd"),
          p("Laptop Stand", "Foldable ventilated laptop riser", 34.99, 30, "laptop-stand"),
          p("External SSD 1TB", "Portable USB 3.2 solid state drive", 119.99, 18, "external-ssd"),
          p("Graphics Tablet", "Drawing tablet with pressure-sensitive pen", 79.99, 12, "graphics-tablet"),
        ],
      },
      {
        name: "Audio",
        products: [
          p("Bluetooth Headphones", "Over-ear noise isolating headphones", 69.99, 40, "bt-headphones"),
          p("True Wireless Earbuds", "Compact earbuds with charging case", 49.99, 55, "wireless-earbuds"),
          p("USB Microphone", "Podcast mic with mute button", 89.99, 20, "usb-mic"),
          p("Portable Speaker", "Water-resistant Bluetooth speaker", 39.99, 35, "portable-speaker"),
          p("Soundbar", "Compact TV soundbar with subwoofer", 129.99, 10, "soundbar"),
          p("Studio Monitor Pair", "Powered bookshelf speakers for desk setup", 199.99, 6, "studio-monitors"),
        ],
      },
      {
        name: "Mobile Accessories",
        products: [
          p("Phone Case", "Shockproof case for latest smartphones", 19.99, 100, "phone-case"),
          p("Screen Protector", "Tempered glass 2-pack", 12.99, 80, "screen-protector"),
          p("Wireless Charger", "15W Qi fast charging pad", 24.99, 45, "wireless-charger"),
          p("Car Phone Mount", "Vent clip magnetic mount", 16.99, 60, "car-mount"),
          p("Power Bank 20000mAh", "Dual-port fast charge battery pack", 34.99, 28, "power-bank"),
          p("Lightning Cable 2m", "Braided durable charging cable", 14.99, 90, "lightning-cable"),
        ],
      },
    ],
  },
  {
    name: "Home & Kitchen",
    subcategories: [
      {
        name: "Furniture",
        products: [
          p("Office Chair", "Ergonomic mesh back office chair", 199.99, 14, "office-chair"),
          p("Standing Desk", "Electric height-adjustable desk", 349.99, 8, "standing-desk"),
          p("Bookshelf 5-Tier", "Modern wooden bookshelf", 89.99, 16, "bookshelf"),
          p("Coffee Table", "Minimalist living room coffee table", 129.99, 9, "coffee-table"),
          p("Bedside Table", "Compact nightstand with drawer", 59.99, 22, "bedside-table"),
        ],
      },
      {
        name: "Appliances",
        products: [
          p("Air Fryer", "4.2L digital air fryer", 79.99, 20, "air-fryer"),
          p("Blender Pro", "High-speed smoothie blender", 59.99, 18, "blender-pro"),
          p("Electric Kettle", "1.7L stainless steel kettle", 34.99, 30, "electric-kettle"),
          p("Toaster 2-Slice", "Retro style wide slot toaster", 29.99, 25, "toaster"),
          p("Coffee Maker", "Programmable drip coffee machine", 49.99, 17, "coffee-maker"),
          p("Rice Cooker", "Multi-function fuzzy logic cooker", 64.99, 13, "rice-cooker"),
        ],
      },
      {
        name: "Decor",
        products: [
          p("Desk Lamp LED", "Adjustable warm/cool desk lamp", 27.99, 40, "desk-lamp"),
          p("Wall Clock", "Silent modern wall clock", 22.99, 35, "wall-clock"),
          p("Throw Pillow Set", "Decorative cushion covers set of 2", 18.99, 50, "throw-pillow"),
          p("Indoor Plant Pot", "Ceramic planter with drainage", 15.99, 45, "plant-pot"),
          p("Scented Candle Set", "Soy wax candles gift pack", 24.99, 38, "scented-candles"),
        ],
      },
    ],
  },
  {
    name: "Fashion",
    subcategories: [
      {
        name: "Men",
        products: [
          p("Classic Polo Shirt", "Cotton pique polo shirt", 29.99, 40, "mens-polo"),
          p("Slim Fit Jeans", "Stretch denim jeans", 49.99, 35, "mens-jeans"),
          p("Leather Belt", "Genuine leather dress belt", 34.99, 28, "mens-belt"),
          p("Casual Sneakers", "Lightweight everyday sneakers", 59.99, 24, "mens-sneakers"),
          p("Winter Jacket", "Insulated hooded parka", 89.99, 15, "mens-jacket"),
        ],
      },
      {
        name: "Women",
        products: [
          p("Floral Summer Dress", "Lightweight midi dress", 44.99, 30, "womens-dress"),
          p("High-Waist Leggings", "Yoga leggings with pocket", 32.99, 45, "womens-leggings"),
          p("Crossbody Bag", "Vegan leather shoulder bag", 39.99, 22, "crossbody-bag"),
          p("Knit Cardigan", "Soft open-front cardigan", 54.99, 18, "knit-cardigan"),
          p("Running Shoes", "Breathable cushioned trainers", 64.99, 20, "womens-runners"),
        ],
      },
      {
        name: "Accessories",
        products: [
          p("Aviator Sunglasses", "UV400 polarized sunglasses", 24.99, 55, "aviator-sunglasses"),
          p("Silk Scarf", "Printed lightweight scarf", 19.99, 40, "silk-scarf"),
          p("Leather Wallet", "Bifold wallet with RFID block", 27.99, 33, "leather-wallet"),
          p("Analog Watch", "Stainless steel wristwatch", 79.99, 12, "analog-watch"),
          p("Beanie Hat", "Warm knit winter beanie", 14.99, 60, "beanie-hat"),
        ],
      },
    ],
  },
  {
    name: "Sports & Outdoors",
    subcategories: [
      {
        name: "Fitness",
        products: [
          p("Yoga Mat", "Non-slip 6mm exercise mat", 26.99, 42, "yoga-mat"),
          p("Dumbbell Set 10kg", "Adjustable pair dumbbells", 69.99, 16, "dumbbell-set"),
          p("Resistance Bands", "Set of 5 loop bands", 18.99, 50, "resistance-bands"),
          p("Foam Roller", "Deep tissue muscle roller", 22.99, 30, "foam-roller"),
          p("Jump Rope", "Speed rope with counters", 12.99, 65, "jump-rope"),
        ],
      },
      {
        name: "Camping",
        products: [
          p("Camping Tent 2-Person", "Waterproof dome tent", 89.99, 11, "camping-tent"),
          p("Sleeping Bag", "3-season compact sleeping bag", 54.99, 19, "sleeping-bag"),
          p("LED Lantern", "Rechargeable camp lantern", 29.99, 25, "led-lantern"),
          p("Portable Stove", "Compact backpacking stove", 39.99, 14, "portable-stove"),
          p("Hydration Backpack", "2L bladder hiking pack", 44.99, 17, "hydration-pack"),
        ],
      },
      {
        name: "Team Sports",
        products: [
          p("Soccer Ball", "FIFA quality match ball", 24.99, 30, "soccer-ball"),
          p("Basketball", "Indoor/outdoor composite ball", 29.99, 22, "basketball"),
          p("Tennis Racket", "Lightweight graphite racket", 79.99, 10, "tennis-racket"),
          p("Cricket Bat", "Kashmir willow practice bat", 49.99, 8, "cricket-bat"),
          p("Volleyball", "Official size soft touch ball", 27.99, 15, "volleyball"),
        ],
      },
    ],
  },
  {
    name: "Books & Office",
    subcategories: [
      {
        name: "Books",
        products: [
          p("Atomic Habits", "Bestselling self-improvement book", 16.99, 40, "atomic-habits"),
          p("The Pragmatic Programmer", "Classic software development guide", 42.99, 20, "pragmatic-programmer"),
          p("Clean Code", "Guide to writing readable code", 38.99, 18, "clean-code"),
          p("Notebook Journal", "Hardcover dotted journal", 14.99, 55, "notebook-journal"),
        ],
      },
      {
        name: "Stationery",
        products: [
          p("Gel Pen Set", "Smooth writing pens pack of 12", 9.99, 80, "gel-pen-set"),
          p("Sticky Notes Pack", "Assorted color sticky notes", 6.99, 100, "sticky-notes"),
          p("Highlighter Set", "Pastel highlighters pack of 6", 8.99, 70, "highlighter-set"),
          p("Desk Organizer", "Multi-compartment pen holder", 17.99, 35, "desk-organizer"),
        ],
      },
      {
        name: "Office Supplies",
        products: [
          p("A4 Paper Ream", "500 sheets 80gsm copy paper", 7.99, 90, "a4-paper"),
          p("Stapler Heavy Duty", "Metal desktop stapler", 12.99, 45, "stapler"),
          p("File Folders 50-Pack", "Manila folders letter size", 11.99, 60, "file-folders"),
          p("Whiteboard Markers", "Dry erase markers set of 8", 10.99, 50, "whiteboard-markers"),
        ],
      },
    ],
  },
];

export function imageUrlFromSeed(seed: string): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/400/300`;
}

export function totalSeedProducts(): number {
  return catalog.reduce(
    (sum, cat) =>
      sum + cat.subcategories.reduce((s, sub) => s + sub.products.length, 0),
    0
  );
}
