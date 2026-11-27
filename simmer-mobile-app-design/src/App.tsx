import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, FormEvent, ReactNode, TouchEvent } from "react";

type IconName =
  | "arrowLeft"
  | "arrowRight"
  | "bookmark"
  | "book"
  | "calendar"
  | "camera"
  | "check"
  | "chevronDown"
  | "chevronRight"
  | "clock"
  | "close"
  | "folder"
  | "home"
  | "house"
  | "image"
  | "leaf"
  | "link"
  | "list"
  | "mic"
  | "minus"
  | "plus"
  | "search"
  | "spark"
  | "timer"
  | "user"
  | "utensils";

const iconPaths: Record<IconName, ReactNode> = {
  arrowLeft: <path d="m15 18-6-6 6-6M9 12h12" />,
  arrowRight: <path d="M4 12h16m-7-7 7 7-7 7" />,
  bookmark: <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />,
  book: <><path d="M4.5 5.75A2.75 2.75 0 0 1 7.25 3H20v16H7.25A2.75 2.75 0 0 0 4.5 21V5.75Z" /><path d="M4.5 17.5A2.5 2.5 0 0 1 7 15h13M9 7h7" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2" /></>,
  camera: <><path d="M4 7.5h3l1.6-2h6.8l1.6 2h3A1.5 1.5 0 0 1 21.5 9v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V9A1.5 1.5 0 0 1 4 7.5Z" /><circle cx="12" cy="14" r="3.5" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  folder: <><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h5l2 2h8A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-11Z" /></>,
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z" /></>,
  house: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>,
  leaf: <><path d="M20.5 3.5C11 3.5 5 6.5 5 13c0 3.6 2.4 5.5 5.2 5.5 6.5 0 9.3-6 10.3-15Z" /><path d="M3.5 21c2.2-5.2 5.7-8.6 11-11" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.2 1.2" /><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.2-1.2" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
  mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M9 21.5h6" /></>,
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" /></>,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2.5h6M12 2.5v2.3m5.8.8 1.3-1.3" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
  utensils: <><path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3m-3 7v11M17 3v18m0-18c2 2 3 4.5 3 7v2h-3" /></>,
};

function Icon({ name, size = 20, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 54 54" role="img" aria-label="Simmer Dutch oven with rising steam">
      <path d="M17 22c1-2-1.5-3.3-1.5-5.4 0-1.4 1-2.6 2.3-3.8M27 21c1.4-2.1-1.3-3.5-1.3-5.8 0-1.3.8-2.5 1.6-3.6M37 22c1-2-1.5-3.3-1.5-5.4 0-1.4 1-2.6 2.3-3.8" fill="none" stroke="#D95D39" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M17 24h20M23 21.5a4 4 0 0 1 8 0" fill="none" stroke="#A7442B" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 27c0-1.2 1-2.2 2.2-2.2h21.6c1.2 0 2.2 1 2.2 2.2v8.2c0 6.2-5 11.3-11.3 11.3h-3.4C19 46.5 14 41.4 14 35.2V27Z" fill="#D95D39" />
      <path d="M11.5 29.5H8.2a2 2 0 0 0-2 2v3.2a2 2 0 0 0 2 2H14m28.5-7.2h3.3a2 2 0 0 1 2 2v3.2a2 2 0 0 1-2 2H40" fill="none" stroke="#D95D39" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M20 28.5v2m7-2v2m7-2v2" stroke="#F8D8CA" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

type Ingredient = { name: string; amount: number; unit: string; aisle: string };
type CookStep = { title: string; detail: string; timerSeconds?: number };
type RecipeCategory = "quick" | "sunday" | "holiday";
type Recipe = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  minutes: number;
  servings: number;
  category: RecipeCategory;
  tags: string[];
  ingredients: Ingredient[];
  steps: CookStep[];
  source?: string;
};

const images = {
  chicken: "https://images.pexels.com/photos/15059692/pexels-photo-15059692.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  curry: "https://images.pexels.com/photos/7111537/pexels-photo-7111537.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  carbonara: "https://images.pexels.com/photos/12557543/pexels-photo-12557543.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  pasta: "https://images.pexels.com/photos/3214159/pexels-photo-3214159.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  chickenPasta: "https://images.pexels.com/photos/9760210/pexels-photo-9760210.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  roast: "https://images.pexels.com/photos/5718015/pexels-photo-5718015.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  roastPotatoes: "https://images.pexels.com/photos/33328012/pexels-photo-33328012.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  potatoes: "https://images.pexels.com/photos/35459472/pexels-photo-35459472.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  mac: "https://images.pexels.com/photos/41172648/pexels-photo-41172648.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  bread: "https://images.pexels.com/photos/30666738/pexels-photo-30666738.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  breadFlat: "https://images.pexels.com/photos/10202985/pexels-photo-10202985.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  lemons: "https://images.pexels.com/photos/7195174/pexels-photo-7195174.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  chickenSalad: "https://images.pexels.com/photos/1860205/pexels-photo-1860205.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
};

const recipes: Recipe[] = [
  {
    id: "chicken-spinach",
    title: "Creamy lemon chicken",
    subtitle: "with garlicky greens",
    image: images.chicken,
    minutes: 20,
    servings: 4,
    category: "quick",
    tags: ["One-Pan", "High-Protein", "Gluten-Free"],
    ingredients: [
      { name: "Chicken thighs", amount: 4, unit: "pieces", aisle: "Meat & seafood" },
      { name: "Baby spinach", amount: 3, unit: "cups", aisle: "Fresh produce" },
      { name: "Garlic", amount: 3, unit: "cloves", aisle: "Fresh produce" },
      { name: "Lemon", amount: 1, unit: "", aisle: "Fresh produce" },
      { name: "Cream", amount: 0.5, unit: "cup", aisle: "Dairy & eggs" },
      { name: "Chicken stock", amount: 0.5, unit: "cup", aisle: "Pantry" },
    ],
    steps: [
      { title: "Get everything ready.", detail: "Pat the chicken dry, then season it generously with salt and black pepper. Mince the garlic and zest the lemon." },
      { title: "Build a golden crust.", detail: "Warm a splash of olive oil in a wide pan. Lay the chicken in skin-side down and leave it alone until deeply golden.", timerSeconds: 6 * 60 },
      { title: "Make the silky pan sauce.", detail: "Turn the chicken. Add garlic, stock, cream and lemon zest, scraping up all the good browned bits." },
      { title: "Let the greens wilt.", detail: "Tuck spinach into the pan a handful at a time. Simmer until just soft and the chicken is cooked through.", timerSeconds: 4 * 60 },
      { title: "Bring it to the table.", detail: "Finish with a squeeze of lemon and a little flaky salt. Spoon the sauce over everything while it is still warm." },
    ],
  },
  {
    id: "spinach-pasta",
    title: "Green garlic pasta",
    subtitle: "a bright bowl in 20 minutes",
    image: images.carbonara,
    minutes: 20,
    servings: 4,
    category: "quick",
    tags: ["Vegetarian", "One-Pan"],
    ingredients: [
      { name: "Linguine", amount: 12, unit: "oz", aisle: "Pantry" },
      { name: "Baby spinach", amount: 4, unit: "cups", aisle: "Fresh produce" },
      { name: "Garlic", amount: 3, unit: "cloves", aisle: "Fresh produce" },
      { name: "Parmesan", amount: 0.75, unit: "cup", aisle: "Dairy & eggs" },
      { name: "Lemon", amount: 1, unit: "", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Salt the water well.", detail: "Bring a big pot of water to a lively boil. Add the pasta and cook just shy of al dente." },
      { title: "Wake up the garlic.", detail: "Warm olive oil in a pan. Add sliced garlic and cook gently until fragrant, never letting it brown." },
      { title: "Make it bright and green.", detail: "Add spinach, a splash of pasta water, lemon and parmesan. Toss until silky, then finish with black pepper.", timerSeconds: 2 * 60 },
    ],
  },
  {
    id: "air-fryer-chicken",
    title: "Crispy air-fryer chicken",
    subtitle: "with lemony spinach salad",
    image: images.chickenSalad,
    minutes: 20,
    servings: 2,
    category: "quick",
    tags: ["Air Fryer", "High-Protein", "Gluten-Free"],
    ingredients: [
      { name: "Chicken thighs", amount: 2, unit: "pieces", aisle: "Meat & seafood" },
      { name: "Baby spinach", amount: 2, unit: "cups", aisle: "Fresh produce" },
      { name: "Garlic", amount: 2, unit: "cloves", aisle: "Fresh produce" },
      { name: "Lemon", amount: 1, unit: "", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Season the chicken.", detail: "Dry the thighs well, then toss with olive oil, garlic, smoked paprika and a generous pinch of salt." },
      { title: "Let the air fryer do its thing.", detail: "Arrange the chicken in one layer so the hot air can move around every piece.", timerSeconds: 12 * 60 },
      { title: "Toss a quick salad.", detail: "Dress spinach with lemon, olive oil and a little salt. Rest the chicken for a moment, then serve together." },
    ],
  },
  {
    id: "tomato-beans",
    title: "Tomato butter beans",
    subtitle: "with garlicky greens and toast",
    image: images.pasta,
    minutes: 18,
    servings: 2,
    category: "quick",
    tags: ["Vegetarian", "One-Pan", "Gluten-Free"],
    ingredients: [
      { name: "Butter beans", amount: 2, unit: "cans", aisle: "Pantry" },
      { name: "Cherry tomatoes", amount: 2, unit: "cups", aisle: "Fresh produce" },
      { name: "Baby spinach", amount: 2, unit: "cups", aisle: "Fresh produce" },
      { name: "Garlic", amount: 3, unit: "cloves", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Start with a little olive oil.", detail: "Warm a pan over medium heat. Add the garlic and let it turn fragrant and soft." },
      { title: "Let the tomatoes burst.", detail: "Add tomatoes with a pinch of salt. Cook until their skins split and the pan turns glossy.", timerSeconds: 6 * 60 },
      { title: "Fold in the good stuff.", detail: "Add drained beans and spinach. Stir gently until warm and just wilted, then finish with lemon." },
    ],
  },
  {
    id: "sunday-roast",
    title: "The slow Sunday roast",
    subtitle: "with crisp potatoes and herbs",
    image: images.roast,
    minutes: 95,
    servings: 6,
    category: "sunday",
    tags: ["Gluten-Free", "High-Protein"],
    ingredients: [
      { name: "Whole chicken", amount: 1, unit: "", aisle: "Meat & seafood" },
      { name: "Baby potatoes", amount: 2, unit: "lb", aisle: "Fresh produce" },
      { name: "Carrots", amount: 4, unit: "", aisle: "Fresh produce" },
      { name: "Rosemary", amount: 3, unit: "sprigs", aisle: "Fresh produce" },
      { name: "Garlic", amount: 1, unit: "head", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Make room for a slow roast.", detail: "Heat the oven to 425 F. Pat the chicken dry and season all over, including the little corners." },
      { title: "Settle everything in.", detail: "Tumble potatoes, carrots, garlic and rosemary into a roasting pan. Nestle the chicken on top.", timerSeconds: 65 * 60 },
      { title: "Give it a proper rest.", detail: "Check the thickest part of the thigh, then rest the chicken while the vegetables finish crisping." },
    ],
  },
  {
    id: "pot-roast",
    title: "Rosemary pot roast",
    subtitle: "the one that fills the house",
    image: images.potatoes,
    minutes: 180,
    servings: 6,
    category: "sunday",
    tags: ["One-Pan", "High-Protein"],
    ingredients: [
      { name: "Beef chuck roast", amount: 3, unit: "lb", aisle: "Meat & seafood" },
      { name: "Yellow onion", amount: 2, unit: "", aisle: "Fresh produce" },
      { name: "Carrots", amount: 4, unit: "", aisle: "Fresh produce" },
      { name: "Beef stock", amount: 2, unit: "cups", aisle: "Pantry" },
      { name: "Rosemary", amount: 3, unit: "sprigs", aisle: "Fresh produce" },
      { name: "Garlic", amount: 4, unit: "cloves", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Brown the roast on every side.", detail: "Take a minute to get a deep, savory crust. It is the start of a very good sauce." },
      { title: "Add the quiet flavors.", detail: "Nestle onions, carrots, rosemary and stock around the roast. Cover with a snug lid.", timerSeconds: 150 * 60 },
      { title: "Let the fork do the talking.", detail: "When the beef yields easily, lift it out and spoon all those soft vegetables and juices alongside." },
    ],
  },
  {
    id: "Sunday-pasta",
    title: "Sunday table lasagna",
    subtitle: "slow tomato, soft layers",
    image: images.chickenPasta,
    minutes: 75,
    servings: 8,
    category: "sunday",
    tags: ["Vegetarian", "High-Protein"],
    ingredients: [
      { name: "Lasagna sheets", amount: 12, unit: "sheets", aisle: "Pantry" },
      { name: "Crushed tomatoes", amount: 2, unit: "cans", aisle: "Pantry" },
      { name: "Ricotta", amount: 2, unit: "cups", aisle: "Dairy & eggs" },
      { name: "Mozzarella", amount: 2, unit: "cups", aisle: "Dairy & eggs" },
      { name: "Garlic", amount: 2, unit: "cloves", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Let the tomato sauce simmer.", detail: "Soften onion and garlic in olive oil, then add tomatoes and a good pinch of salt." },
      { title: "Layer it with care.", detail: "Build soft layers of sauce, pasta and ricotta in a deep baking dish." },
      { title: "Wait for the corners to bubble.", detail: "Bake until the top is bronzed and the edges are bubbling. Rest before cutting.", timerSeconds: 40 * 60 },
    ],
  },
  {
    id: "holiday-roast",
    title: "Gather-round roast chicken",
    subtitle: "with lemon, herbs and potatoes",
    image: images.roastPotatoes,
    minutes: 105,
    servings: 8,
    category: "holiday",
    tags: ["Gluten-Free", "High-Protein"],
    ingredients: [
      { name: "Whole chicken", amount: 1, unit: "", aisle: "Meat & seafood" },
      { name: "Potatoes", amount: 3, unit: "lb", aisle: "Fresh produce" },
      { name: "Lemon", amount: 2, unit: "", aisle: "Fresh produce" },
      { name: "Rosemary", amount: 4, unit: "sprigs", aisle: "Fresh produce" },
      { name: "Butter", amount: 0.5, unit: "cup", aisle: "Dairy & eggs" },
      { name: "Garlic", amount: 4, unit: "cloves", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Make a little room at the table.", detail: "Heat the oven and soften butter with chopped herbs, lemon zest and salt." },
      { title: "Tuck the good things underneath.", detail: "Rub the herb butter over the chicken. Set it over potatoes and lemon in a roasting pan.", timerSeconds: 75 * 60 },
      { title: "Carve when everyone is ready.", detail: "Rest until the juices settle, then bring the whole pan to the table." },
    ],
  },
  {
    id: "holiday-mac",
    title: "Sunday-best baked mac",
    subtitle: "crackly top, soft middle",
    image: images.mac,
    minutes: 50,
    servings: 8,
    category: "holiday",
    tags: ["Vegetarian", "One-Pan"],
    ingredients: [
      { name: "Elbow pasta", amount: 1, unit: "lb", aisle: "Pantry" },
      { name: "Sharp cheddar", amount: 3, unit: "cups", aisle: "Dairy & eggs" },
      { name: "Milk", amount: 3, unit: "cups", aisle: "Dairy & eggs" },
      { name: "Breadcrumbs", amount: 1, unit: "cup", aisle: "Pantry" },
      { name: "Garlic", amount: 1, unit: "clove", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Cook the pasta just shy of done.", detail: "Drain it while there is still a little bite left. The oven will finish the job." },
      { title: "Stir together a gentle cheese sauce.", detail: "Warm milk, melt in the cheddar, then fold through the pasta." },
      { title: "Give the top a little crunch.", detail: "Scatter breadcrumbs over the dish and bake until golden at the edges.", timerSeconds: 25 * 60 },
    ],
  },
  {
    id: "holiday-bread",
    title: "Pull-apart herb bread",
    subtitle: "warm from the oven, always",
    image: images.bread,
    minutes: 45,
    servings: 8,
    category: "holiday",
    tags: ["Vegetarian"],
    ingredients: [
      { name: "Soft dinner rolls", amount: 12, unit: "", aisle: "Bakery" },
      { name: "Butter", amount: 0.5, unit: "cup", aisle: "Dairy & eggs" },
      { name: "Garlic", amount: 3, unit: "cloves", aisle: "Fresh produce" },
      { name: "Parsley", amount: 0.5, unit: "cup", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Stir up a herby butter.", detail: "Mix soft butter with chopped garlic, parsley and a pinch of flaky salt." },
      { title: "Tuck butter into every corner.", detail: "Brush the rolls generously, letting a little slip down between them." },
      { title: "Bake until the tops are toasty.", detail: "Keep the rolls close together so the middle stays soft and pull-apart tender.", timerSeconds: 18 * 60 },
    ],
  },
];

type Folder = { id: string; name: string; privacy: "Private" | "Shared"; image: string; recipeIds: string[] };
type GroceryItem = { id: string; name: string; amount: string; aisle: string; checked: boolean; haveAtHome: boolean };

const initialFolders: Folder[] = [
  { id: "family", name: "Family Heirlooms", privacy: "Private", image: images.roast, recipeIds: ["sunday-roast", "pot-roast"] },
  { id: "quick", name: "Quick Dinners", privacy: "Shared", image: images.chicken, recipeIds: ["chicken-spinach", "spinach-pasta", "air-fryer-chicken"] },
  { id: "baking", name: "Baking", privacy: "Private", image: images.breadFlat, recipeIds: ["holiday-bread", "holiday-mac"] },
];

const initialGroceries: GroceryItem[] = [
  { id: "baby spinach", name: "Baby spinach", amount: "3 cups", aisle: "Fresh produce", checked: false, haveAtHome: false },
  { id: "garlic", name: "Garlic", amount: "1 head", aisle: "Fresh produce", checked: false, haveAtHome: true },
  { id: "lemon", name: "Lemon", amount: "2", aisle: "Fresh produce", checked: false, haveAtHome: false },
  { id: "chicken thighs", name: "Chicken thighs", amount: "4 pieces", aisle: "Meat & seafood", checked: false, haveAtHome: false },
  { id: "cream", name: "Cream", amount: "1/2 cup", aisle: "Dairy & eggs", checked: false, haveAtHome: true },
  { id: "chicken stock", name: "Chicken stock", amount: "1/2 cup", aisle: "Pantry", checked: false, haveAtHome: false },
];

const filterOptions = ["Air Fryer", "One-Pan", "Vegetarian", "High-Protein", "Gluten-Free"];
const ingredientSuggestions = ["Chicken thighs", "Spinach", "Garlic", "Lemon", "Tomatoes", "Pasta"];

function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatQuantity(value: number) {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function formatIngredient(ingredient: Ingredient, multiplier = 1) {
  const amount = formatQuantity(ingredient.amount * multiplier);
  return `${amount}${ingredient.unit ? ` ${ingredient.unit}` : ""} ${ingredient.name}`;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function getWeekDays() {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return labels.map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { id: label, label, date: date.getDate(), today: date.toDateString() === now.toDateString() };
  });
}

function RecipeTile({ recipe, onSelect }: { recipe: Recipe; onSelect: (recipe: Recipe) => void }) {
  return (
    <button className="recipe-tile" type="button" onClick={() => onSelect(recipe)}>
      <span className="recipe-tile-image-wrap">
        <img src={recipe.image} alt={recipe.title} className="recipe-tile-image" loading="lazy" />
      </span>
      <span className="recipe-tile-title">{recipe.title}</span>
      <span className="recipe-tile-subtitle">{recipe.subtitle}</span>
      <span className="recipe-tile-meta">{recipe.minutes} MIN <i /> {recipe.tags[0]?.toUpperCase()}</span>
    </button>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action ? <div className="page-heading-action">{action}</div> : null}
    </div>
  );
}

type VoiceResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type VoiceRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: VoiceResultEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type VoiceWindow = Window & {
  SpeechRecognition?: new () => VoiceRecognition;
  webkitSpeechRecognition?: new () => VoiceRecognition;
};

export default function App() {
  const [screen, setScreen] = useState<"discover" | "cookbook" | "plan" | "groceries" | "cook">("discover");
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(["Chicken thighs", "Spinach", "Garlic"]);
  const [ingredientSearch, setIngredientSearch] = useState("");
  const [addingIngredient, setAddingIngredient] = useState(false);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [extraRecipes, setExtraRecipes] = useState<Recipe[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(["chicken-spinach", "sunday-roast", "spinach-pasta", "holiday-bread"]);
  const [folders, setFolders] = useState<Folder[]>(initialFolders);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [plans, setPlans] = useState<Record<string, string[]>>({ "week-Wed": ["chicken-spinach"] });
  const [planMode, setPlanMode] = useState<"week" | "festive">("week");
  const [selectedPlanDay, setSelectedPlanDay] = useState("Wed");
  const [groceries, setGroceries] = useState<GroceryItem[]>(initialGroceries);
  const [activeSheet, setActiveSheet] = useState<"import" | "folder" | null>(null);
  const [importMode, setImportMode] = useState<"menu" | "link" | "scan" | "ai">("menu");
  const [recipeDetail, setRecipeDetail] = useState<Recipe | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderPrivacy, setFolderPrivacy] = useState<"Private" | "Shared">("Private");
  const [importUrl, setImportUrl] = useState("");
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [importError, setImportError] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [scanPreview, setScanPreview] = useState("");
  const [scanReady, setScanReady] = useState(false);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [servingScale, setServingScale] = useState(1);
  const [ingredientsOpen, setIngredientsOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerNotice, setTimerNotice] = useState("");
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [cookCompleted, setCookCompleted] = useState(false);
  const [communityPhoto, setCommunityPhoto] = useState("");
  const recognitionRef = useRef<VoiceRecognition | null>(null);
  const currentStepRef = useRef(0);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const cookPhotoInputRef = useRef<HTMLInputElement>(null);
  const touchStartX = useRef<number | null>(null);

  const allRecipes = useMemo(() => [...recipes, ...extraRecipes], [extraRecipes]);
  const weekDays = useMemo(() => getWeekDays(), []);
  const festiveDays = [
    { id: "Christmas Eve", label: "Eve", date: "24", today: false },
    { id: "Christmas Day", label: "Day", date: "25", today: false },
    { id: "Boxing Day", label: "Boxing", date: "26", today: false },
    { id: "New Year's Day", label: "New year", date: "01", today: false },
  ];
  const visibleDays = planMode === "week" ? weekDays : festiveDays;
  const planKey = `${planMode}-${selectedPlanDay}`;
  const plannedIds = plans[planKey] ?? [];
  const cookingRecipe = activeRecipe ?? recipes[0];
  const cookingSteps = cookingRecipe.steps;
  const currentCookStep = cookingSteps[Math.min(currentStep, cookingSteps.length - 1)];
  currentStepRef.current = currentStep;

  const speakText = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.94;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const toggleIngredient = (ingredient: string) => {
    setSelectedIngredients((current) =>
      current.some((item) => item.toLowerCase() === ingredient.toLowerCase())
        ? current.filter((item) => item.toLowerCase() !== ingredient.toLowerCase())
        : [...current, ingredient],
    );
  };

  const addIngredient = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = ingredientSearch.trim();
    if (!value) return;
    setSelectedIngredients((current) => (current.some((item) => item.toLowerCase() === value.toLowerCase()) ? current : [...current, titleCase(value)]));
    setIngredientSearch("");
    setAddingIngredient(false);
  };

  const matchesFridge = (recipe: Recipe) =>
    selectedIngredients.length === 0 ||
    selectedIngredients.some((selected) => recipe.ingredients.some((item) => item.name.toLowerCase().includes(selected.toLowerCase())));

  const matchesQuickFilter = (recipe: Recipe) => !quickFilter || recipe.tags.includes(quickFilter);
  const matchingQuickRecipes = allRecipes.filter((recipe) => recipe.category === "quick" && matchesFridge(recipe) && matchesQuickFilter(recipe));
  const featuredRecipe = matchingQuickRecipes[0] ?? allRecipes.find((recipe) => recipe.id === "chicken-spinach") ?? recipes[0];

  const toggleSaved = (recipe: Recipe) => {
    setSavedIds((current) => (current.includes(recipe.id) ? current.filter((id) => id !== recipe.id) : [...current, recipe.id]));
  };

  const startCooking = (recipe: Recipe) => {
    setRecipeDetail(null);
    setActiveSheet(null);
    setActiveRecipe(recipe);
    setCurrentStep(0);
    setTimerSeconds(null);
    setTimerNotice("");
    setCookCompleted(false);
    setServingScale(1);
    setIngredientsOpen(false);
    setVoiceMessage("");
    setScreen("cook");
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setVoiceListening(false);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  const exitCookMode = () => {
    stopVoice();
    setTimerSeconds(null);
    setIngredientsOpen(false);
    setScreen("discover");
  };

  const completeCooking = () => {
    setCookCompleted(true);
    setVoiceMessage("A lovely dinner, made by you.");
  };

  const advanceStep = () => {
    setTimerSeconds(null);
    setTimerNotice("");
    if (currentStep >= cookingSteps.length - 1) {
      completeCooking();
    } else {
      setCurrentStep((step) => Math.min(step + 1, cookingSteps.length - 1));
    }
  };

  const goBackStep = () => {
    setTimerSeconds(null);
    setTimerNotice("");
    setCurrentStep((step) => Math.max(0, step - 1));
  };

  const handleVoiceCommand = (transcript: string) => {
    const command = transcript.toLowerCase();
    const stepIndex = currentStepRef.current;
    if (command.includes("next")) {
      if (stepIndex >= cookingSteps.length - 1) completeCooking();
      else {
        setCurrentStep(stepIndex + 1);
        const nextStep = cookingSteps[stepIndex + 1];
        if (nextStep) speakText(`${nextStep.title} ${nextStep.detail}`);
      }
      setVoiceMessage("Moving to the next step.");
      return;
    }
    if (command.includes("back") || command.includes("previous")) {
      const previousStep = Math.max(stepIndex - 1, 0);
      setCurrentStep(previousStep);
      const step = cookingSteps[previousStep];
      if (step) speakText(`${step.title} ${step.detail}`);
      setVoiceMessage("Going back one step.");
      return;
    }
    if (command.includes("ingredient")) {
      setIngredientsOpen(true);
      speakText(`Ingredients for ${cookingRecipe.title}: ${cookingRecipe.ingredients.map((ingredient) => formatIngredient(ingredient, servingScale)).join(", ")}.`);
      setVoiceMessage("Here are the ingredients for this recipe.");
      return;
    }
    const requestedMinutes = command.match(/(\d+)\s*minute/);
    if (command.includes("timer") || requestedMinutes) {
      const seconds = requestedMinutes ? Number(requestedMinutes[1]) * 60 : currentCookStep.timerSeconds ?? 10 * 60;
      setTimerSeconds(seconds);
      setTimerNotice("");
      setVoiceMessage(`Timer set for ${Math.round(seconds / 60)} minutes.`);
      speakText(`Timer set for ${Math.round(seconds / 60)} minutes.`);
      return;
    }
    setVoiceMessage("Try saying next step, read ingredients, or set a 10-minute timer.");
  };

  const toggleVoice = () => {
    if (voiceListening) {
      stopVoice();
      setVoiceMessage("Voice guide paused.");
      return;
    }
    const speechWindow = window as VoiceWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage("Voice input is not available here. Use the step controls below.");
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = "en-US";
      recognition.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        const transcript = result?.[0]?.transcript;
        if (transcript) handleVoiceCommand(transcript);
      };
      recognition.onerror = () => {
        setVoiceMessage("Microphone paused. Tap to try again.");
        setVoiceListening(false);
        recognitionRef.current = null;
      };
      recognition.start();
      recognitionRef.current = recognition;
      setVoiceListening(true);
      setVoiceMessage("");
    } catch {
      setVoiceMessage("Microphone is not ready. Use the step controls below.");
    }
  };

  const openImportSheet = () => {
    setImportMode("menu");
    setImportError("");
    setActiveSheet("import");
  };

  const createCustomRecipe = (title: string, source: string): Recipe => ({
    id: `made-${Date.now()}`,
    title: titleCase(title.trim() || "A little kitchen inspiration"),
    subtitle: source,
    image: images.chicken,
    minutes: 25,
    servings: 2,
    category: "quick",
    tags: ["One-Pan", "High-Protein"],
    ingredients: [
      { name: "Chicken thighs", amount: 2, unit: "pieces", aisle: "Meat & seafood" },
      { name: "Baby spinach", amount: 2, unit: "cups", aisle: "Fresh produce" },
      { name: "Garlic", amount: 2, unit: "cloves", aisle: "Fresh produce" },
      { name: "Lemon", amount: 1, unit: "", aisle: "Fresh produce" },
    ],
    steps: [
      { title: "Gather a few good things.", detail: "Set everything on the counter and take a moment to get comfortable." },
      { title: "Build flavor in the pan.", detail: "Warm a little olive oil, add garlic and let the kitchen start to smell wonderful.", timerSeconds: 5 * 60 },
      { title: "Finish gently and serve.", detail: "Add the rest of the ingredients and cook until everything is tender and bright." },
    ],
    source,
  });

  const saveCreatedRecipe = (recipe: Recipe) => {
    setExtraRecipes((current) => [...current, recipe]);
    setSavedIds((current) => (current.includes(recipe.id) ? current : [...current, recipe.id]));
    setActiveSheet(null);
    setImportMode("menu");
    setRecipeDetail(recipe);
  };

  const handleImportLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let host = "your link";
    try {
      host = new URL(importUrl).hostname.replace(/^www\./, "");
    } catch {
      setImportError("Add a complete link, including https://");
      return;
    }
    const imported = createCustomRecipe(`Recipe from ${host}`, autoTranslate ? "Imported and translated" : "Imported from a link");
    saveCreatedRecipe(imported);
  };

  const handleAiRecipe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!aiPrompt.trim()) return;
    const generated = createCustomRecipe(aiPrompt.trim(), "An AI recipe draft");
    const idea = aiPrompt.toLowerCase();
    if (/chickpea|bean|lentil|vegetarian|vegan/.test(idea)) {
      generated.image = images.pasta;
      generated.tags = ["Vegetarian", "High-Protein", "One-Pan"];
      generated.ingredients = [
        { name: idea.includes("lentil") ? "Brown lentils" : "Chickpeas", amount: 2, unit: "cans", aisle: "Pantry" },
        { name: "Baby spinach", amount: 2, unit: "cups", aisle: "Fresh produce" },
        { name: "Garlic", amount: 2, unit: "cloves", aisle: "Fresh produce" },
        { name: "Lemon", amount: 1, unit: "", aisle: "Fresh produce" },
      ];
      generated.steps = [
        { title: "Give the garlic a gentle start.", detail: "Warm olive oil in a wide pan and let the garlic turn fragrant without browning." },
        { title: "Let the chickpeas get cozy.", detail: "Tip in chickpeas, a splash of stock and a pinch of salt. Simmer until tender.", timerSeconds: 8 * 60 },
        { title: "Finish with greens and lemon.", detail: "Fold in spinach until just wilted, then squeeze lemon over the top and serve warm." },
      ];
    } else if (/pasta|noodle|spaghetti/.test(idea)) {
      generated.image = images.carbonara;
      generated.tags = ["Vegetarian", "One-Pan"];
      generated.ingredients = [
        { name: "Pasta", amount: 12, unit: "oz", aisle: "Pantry" },
        { name: "Baby spinach", amount: 3, unit: "cups", aisle: "Fresh produce" },
        { name: "Garlic", amount: 2, unit: "cloves", aisle: "Fresh produce" },
        { name: "Parmesan", amount: 0.75, unit: "cup", aisle: "Dairy & eggs" },
      ];
    }
    saveCreatedRecipe(generated);
    setAiPrompt("");
  };

  const handleScanImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setScanPreview(String(reader.result ?? ""));
      setScanReady(false);
    };
    reader.readAsDataURL(file);
  };

  const handleCookPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCommunityPhoto(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  const addRecipeToPlan = (recipe: Recipe, day = selectedPlanDay, mode = planMode) => {
    const key = `${mode}-${day}`;
    setPlans((current) => ({
      ...current,
      [key]: current[key]?.includes(recipe.id) ? current[key] : [...(current[key] ?? []), recipe.id],
    }));
  };

  const addRecipeToFolder = (folderId: string, recipeId: string) => {
    setFolders((current) => current.map((folder) => folder.id === folderId && !folder.recipeIds.includes(recipeId)
      ? { ...folder, recipeIds: [...folder.recipeIds, recipeId] }
      : folder));
    setSavedIds((current) => current.includes(recipeId) ? current : [...current, recipeId]);
  };

  const removeRecipeFromPlan = (recipeId: string) => {
    setPlans((current) => ({ ...current, [planKey]: (current[planKey] ?? []).filter((id) => id !== recipeId) }));
  };

  const buildGroceryList = () => {
    const recipeIdsForPlan = Object.entries(plans)
      .filter(([key]) => key.startsWith(`${planMode}-`))
      .flatMap(([, ids]) => ids);
    const sourceRecipes = (recipeIdsForPlan.length ? recipeIdsForPlan : savedIds)
      .map((id) => allRecipes.find((recipe) => recipe.id === id))
      .filter((recipe): recipe is Recipe => Boolean(recipe));
    const aggregated = new Map<string, { name: string; amount: number; unit: string; aisle: string }>();
    sourceRecipes.forEach((recipe) => {
      recipe.ingredients.forEach((ingredient) => {
        const key = ingredient.name.toLowerCase();
        const existing = aggregated.get(key);
        if (existing && existing.unit === ingredient.unit) existing.amount += ingredient.amount;
        else if (!existing) aggregated.set(key, { ...ingredient });
      });
    });
    const nextList = Array.from(aggregated.values()).map((ingredient) => ({
      id: ingredient.name.toLowerCase(),
      name: ingredient.name,
      amount: `${formatQuantity(ingredient.amount)}${ingredient.unit ? ` ${ingredient.unit}` : ""}`,
      aisle: ingredient.aisle,
      checked: false,
      haveAtHome: false,
    }));
    setGroceries(nextList.length ? nextList : initialGroceries);
    setScreen("groceries");
  };

  const toggleGrocery = (id: string, field: "checked" | "haveAtHome") => {
    setGroceries((current) => current.map((item) => (item.id === id ? { ...item, [field]: !item[field] } : item)));
  };

  const addFolder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!folderName.trim()) return;
    const folder: Folder = { id: `folder-${Date.now()}`, name: folderName.trim(), privacy: folderPrivacy, image: images.lemons, recipeIds: [] };
    setFolders((current) => [...current, folder]);
    setActiveFolderId(folder.id);
    setFolderName("");
    setFolderPrivacy("Private");
    setActiveSheet(null);
  };

  useEffect(() => {
    if (timerSeconds === null) return;
    if (timerSeconds <= 0) {
      setTimerSeconds(null);
      setTimerNotice("Timer finished. You're right on time.");
      return;
    }
    const timer = window.setTimeout(() => setTimerSeconds((seconds) => (seconds === null ? null : seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [timerSeconds]);

  useEffect(() => {
    if (screen !== "cook" && recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setVoiceListening(false);
    }
  }, [screen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveSheet(null);
        setRecipeDetail(null);
        setIngredientsOpen(false);
        if (screen === "cook") exitCookMode();
      }
      if (screen === "cook" && event.key === "ArrowRight") advanceStep();
      if (screen === "cook" && event.key === "ArrowLeft") goBackStep();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const openRecipeDetail = (recipe: Recipe) => setRecipeDetail(recipe);

  const renderDiscover = () => {
    const categoryRecipes = (category: RecipeCategory) =>
      allRecipes.filter((recipe) => recipe.category === category && matchesFridge(recipe) && matchesQuickFilter(recipe));

    const carousel = (title: string, category: RecipeCategory, id: string) => {
      const items = categoryRecipes(category);
      return (
        <section className="carousel-section" id={id} key={category}>
          <div className="carousel-heading">
            <div>
              <span className="section-overline">{category === "quick" ? "A GOOD PLACE TO START" : category === "sunday" ? "TAKE YOUR TIME" : "SAVE ROOM FOR EVERYONE"}</span>
              <h2>{title}</h2>
            </div>
            <span className="carousel-count">{items.length ? `${items.length} recipes` : "Try another filter"}</span>
          </div>
          {items.length ? (
            <div className="recipe-track">
              {items.map((recipe) => <RecipeTile key={recipe.id} recipe={recipe} onSelect={openRecipeDetail} />)}
            </div>
          ) : (
            <div className="empty-filter-row">
              <p>Nothing in this collection matches just yet.</p>
              <button type="button" onClick={() => setQuickFilter(null)}>Clear filters <Icon name="arrowRight" size={16} /></button>
            </div>
          )}
        </section>
      );
    };

    return (
      <main className="page-content discover-page">
        <section className="discover-hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> COOK WHAT YOU HAVE</span>
            <h1>Dinner starts<br />right here.</h1>
            <p className="hero-description">A good meal is closer than you think. Tell us what's in your fridge and we'll find the delicious bit.</p>

            <div className="ingredient-picker">
              <div className="ingredient-label-row">
                <span className="field-label">WHAT'S IN YOUR FRIDGE?</span>
                <span className="ingredient-count">{selectedIngredients.length ? `${selectedIngredients.length} in your kitchen` : "Start with anything"}</span>
              </div>
              <div className="ingredient-chips">
                {selectedIngredients.map((ingredient) => (
                  <button key={ingredient} type="button" className="ingredient-chip is-selected" onClick={() => toggleIngredient(ingredient)} aria-label={`Remove ${ingredient}`}>
                    <span className="chip-dot" />{ingredient}<span className="chip-x">x</span>
                  </button>
                ))}
                {!addingIngredient ? (
                  <button type="button" className="ingredient-add" onClick={() => setAddingIngredient(true)}><Icon name="plus" size={15} /> Add ingredient</button>
                ) : (
                  <form className="ingredient-add-form" onSubmit={addIngredient}>
                    <input autoFocus list="ingredient-suggestions" value={ingredientSearch} onChange={(event) => setIngredientSearch(event.target.value)} placeholder="Try mushrooms" aria-label="Add an ingredient" />
                    <datalist id="ingredient-suggestions">{ingredientSuggestions.map((item) => <option key={item} value={item} />)}</datalist>
                    <button type="submit" aria-label="Add ingredient"><Icon name="check" size={16} /></button>
                    <button type="button" aria-label="Cancel" onClick={() => { setAddingIngredient(false); setIngredientSearch(""); }}><Icon name="close" size={15} /></button>
                  </form>
                )}
              </div>
              <button className="text-action find-recipes" type="button" onClick={() => document.getElementById("weeknight")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                Find something good <Icon name="arrowRight" size={17} />
              </button>
            </div>
          </div>

          <article className="featured-recipe">
            <button className="feature-photo-button" type="button" onClick={() => openRecipeDetail(featuredRecipe)} aria-label={`Open ${featuredRecipe.title}`}>
              <img src={featuredRecipe.image} alt={featuredRecipe.title} className="feature-photo" />
            </button>
            <div className="feature-caption">
              <div>
                <span className="feature-kicker">TONIGHT'S LITTLE INSPIRATION</span>
                <button className="feature-title" type="button" onClick={() => openRecipeDetail(featuredRecipe)}>{featuredRecipe.title}</button>
                <span className="feature-subtitle">{featuredRecipe.subtitle}</span>
              </div>
              <div className="feature-actions">
                <span className="feature-time"><Icon name="clock" size={15} /> {featuredRecipe.minutes} min</span>
                <button className={`icon-button save-button ${savedIds.includes(featuredRecipe.id) ? "is-saved" : ""}`} type="button" onClick={() => toggleSaved(featuredRecipe)} aria-label={savedIds.includes(featuredRecipe.id) ? "Remove from cookbook" : "Save to cookbook"}>
                  <Icon name="bookmark" size={19} />
                </button>
              </div>
            </div>
          </article>
        </section>

        <section className="quick-filter-section" aria-label="Quick recipe filters">
          <div className="filter-intro"><Icon name="search" size={18} /><span>Find your kind of dinner</span></div>
          <div className="filter-options">
            {filterOptions.map((option) => (
              <button key={option} type="button" className={`filter-chip ${quickFilter === option ? "is-active" : ""}`} onClick={() => setQuickFilter((current) => current === option ? null : option)} aria-pressed={quickFilter === option}>{option}</button>
            ))}
          </div>
          {quickFilter ? <button type="button" className="clear-filter" onClick={() => setQuickFilter(null)}>Clear</button> : null}
        </section>

        <div className="recipe-carousels">
          {carousel("Weeknight 20-Min Meals", "quick", "weeknight")}
          {carousel("Sunday Classics", "sunday", "sunday")}
          {carousel("Holiday Menus", "holiday", "holiday")}
        </div>
      </main>
    );
  };

  const renderCookbook = () => {
    const activeFolder = folders.find((folder) => folder.id === activeFolderId);
    if (activeFolder) {
      const folderRecipes = activeFolder.recipeIds.map((id) => allRecipes.find((recipe) => recipe.id === id)).filter((recipe): recipe is Recipe => Boolean(recipe));
      const contents = folderRecipes;
      return (
        <main className="page-content secondary-page">
          <button className="back-link" type="button" onClick={() => setActiveFolderId(null)}><Icon name="arrowLeft" size={17} /> All folders</button>
          <PageHeading eyebrow={`${activeFolder.privacy.toUpperCase()} COLLECTION`} title={activeFolder.name} description={`${contents.length} recipes gathered here, ready when you are.`} />
          <div className="folder-add-recipe">
            <span className="add-plan-icon"><Icon name="plus" size={17} /></span>
              <span className="folder-add-label">Add a recipe</span>
            <div className="select-wrap">
              <select defaultValue="" onChange={(event) => { if (event.target.value) addRecipeToFolder(activeFolder.id, event.target.value); event.target.value = ""; }} aria-label="Add a recipe to this collection">
                <option value="" disabled>Choose a recipe</option>
                {allRecipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.title}{savedIds.includes(recipe.id) ? " - saved" : ""}</option>)}
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
          </div>
          {contents.length ? <div className="saved-recipe-grid">{contents.map((recipe) => <RecipeTile key={recipe.id} recipe={recipe} onSelect={openRecipeDetail} />)}</div> : <div className="empty-state"><Icon name="book" size={26} /><p>Start this collection with a recipe you love.</p><button className="text-action" type="button" onClick={() => setScreen("discover")}>Explore recipes <Icon name="arrowRight" size={16} /></button></div>}
        </main>
      );
    }

    const savedRecipes = allRecipes.filter((recipe) => savedIds.includes(recipe.id));
    return (
      <main className="page-content secondary-page cookbook-page">
        <PageHeading
          eyebrow="YOUR KITCHEN, COLLECTED"
          title="A cookbook that feels like yours."
          description="Keep the recipes you love close, and the ones you share even closer."
          action={<button type="button" className="outline-action" onClick={() => { setFolderName(""); setActiveSheet("folder"); }}><Icon name="plus" size={17} /> New folder</button>}
        />
        <div className="folder-grid">
          {folders.map((folder) => {
            const folderRecipeCount = folder.recipeIds.length;
            return (
              <button className="folder-tile" key={folder.id} type="button" onClick={() => setActiveFolderId(folder.id)}>
                <span className="folder-photo-wrap"><img src={folder.image} alt="" className="folder-photo" loading="lazy" /><span className="folder-open-mark"><Icon name="arrowRight" size={17} /></span></span>
                <span className="folder-title-row"><span className="folder-name">{folder.name}</span><Icon name="chevronRight" size={16} /></span>
                <span className="folder-meta"><span className={`privacy-badge ${folder.privacy.toLowerCase()}`}>{folder.privacy}</span><span>{folderRecipeCount} recipes</span></span>
              </button>
            );
          })}
          <button type="button" className="new-folder-tile" onClick={() => { setFolderName(""); setActiveSheet("folder"); }}>
            <span className="new-folder-icon"><Icon name="plus" size={23} /></span>
            <span>Make a new collection</span>
            <span className="new-folder-caption">A place for the next favorite.</span>
          </button>
        </div>
        <section className="saved-section">
          <div className="saved-heading"><div><span className="section-overline">KEPT CLOSE</span><h2>Saved recipes</h2></div><span className="carousel-count">{savedRecipes.length} recipes</span></div>
          {savedRecipes.length ? <div className="recipe-track saved-track">{savedRecipes.map((recipe) => <RecipeTile key={recipe.id} recipe={recipe} onSelect={openRecipeDetail} />)}</div> : <p className="quiet-note">Save a recipe while you browse and it will find a home here.</p>}
        </section>
      </main>
    );
  };

  const renderPlan = () => {
    const allPlannedIds = Object.entries(plans).filter(([key]) => key.startsWith(`${planMode}-`)).flatMap(([, ids]) => ids);
    const assignedRecipes = plannedIds.map((id) => allRecipes.find((recipe) => recipe.id === id)).filter((recipe): recipe is Recipe => Boolean(recipe));
    return (
      <main className="page-content secondary-page plan-page">
        <PageHeading
          eyebrow="MAKE ROOM FOR A GOOD MEAL"
          title={planMode === "week" ? "The week, at a gentler pace." : "A menu worth gathering for."}
          description={planMode === "week" ? "A loose plan, a little more breathing room. Move recipes around whenever you like." : "Give the special days a little shape. Add a recipe to any place at the table."}
          action={<button className="terracotta-action" type="button" onClick={buildGroceryList}><Icon name="list" size={17} /> Build grocery list</button>}
        />
        <div className="planner-mode-row">
          <div className="segmented-control" role="tablist" aria-label="Planner view">
            <button type="button" className={planMode === "week" ? "is-current" : ""} onClick={() => { setPlanMode("week"); setSelectedPlanDay("Wed"); }}>This week</button>
            <button type="button" className={planMode === "festive" ? "is-current" : ""} onClick={() => { setPlanMode("festive"); setSelectedPlanDay("Christmas Eve"); }}>Festive menu</button>
          </div>
          <span className="planner-caption"><Icon name="calendar" size={15} /> {planMode === "week" ? "A little plan goes a long way" : "A table made for sharing"}</span>
        </div>
        <div className={`day-strip ${planMode === "festive" ? "festive-strip" : ""}`} role="tablist" aria-label={planMode === "week" ? "Days of the week" : "Festive menu days"}>
          {visibleDays.map((day) => (
            <button type="button" key={day.id} className={`day-option ${selectedPlanDay === day.id ? "is-selected" : ""} ${day.today ? "is-today" : ""}`} onClick={() => setSelectedPlanDay(day.id)} aria-pressed={selectedPlanDay === day.id}>
              <span className="day-name">{day.label}</span><span className="day-number">{day.date}</span>
              {(plans[`${planMode}-${day.id}`] ?? []).length ? <span className="day-planned-dot" aria-label="Meal planned" /> : null}
            </button>
          ))}
        </div>
        <section className="selected-day-panel">
          <div className="selected-day-heading">
            <div>
              <span className="section-overline">{planMode === "week" ? "ON THE MENU" : "AT THE TABLE"}</span>
              <h2>{selectedPlanDay}</h2>
            </div>
            <span className="meal-count">{assignedRecipes.length ? `${assignedRecipes.length} planned` : "A little space to fill"}</span>
          </div>
          {assignedRecipes.length ? (
            <div className="planned-recipe-list">
              {assignedRecipes.map((recipe) => (
                <article className="planned-recipe" key={recipe.id}>
                  <button type="button" className="planned-recipe-main" onClick={() => openRecipeDetail(recipe)}>
                    <img src={recipe.image} alt="" />
                    <span><strong>{recipe.title}</strong><small>{recipe.subtitle} <i /> {recipe.minutes} min</small></span>
                    <Icon name="chevronRight" size={17} />
                  </button>
                  <button className="remove-plan" type="button" onClick={() => removeRecipeFromPlan(recipe.id)} aria-label={`Remove ${recipe.title} from ${selectedPlanDay}`}><Icon name="close" size={16} /></button>
                </article>
              ))}
            </div>
          ) : (
            <p className="plan-empty-copy">A good dinner can start with one small idea.</p>
          )}
          <div className="add-plan-row">
            <label htmlFor="recipe-picker"><span className="add-plan-icon"><Icon name="plus" size={17} /></span><span>Add a recipe</span></label>
            <div className="select-wrap">
              <select id="recipe-picker" defaultValue="" onChange={(event) => { const recipe = allRecipes.find((item) => item.id === event.target.value); if (recipe) addRecipeToPlan(recipe); event.target.value = ""; }}>
                <option value="" disabled>Choose something to cook</option>
                <optgroup label="Saved recipes">{allRecipes.filter((recipe) => savedIds.includes(recipe.id)).map((recipe) => <option key={`saved-${recipe.id}`} value={recipe.id}>{recipe.title}</option>)}</optgroup>
                <optgroup label="Explore all recipes">{allRecipes.filter((recipe) => !savedIds.includes(recipe.id)).map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.title}</option>)}</optgroup>
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
          </div>
        </section>
        <div className="planner-footer-note"><span className="planner-note-mark"><Icon name="leaf" size={17} /></span><p>Plans are a starting point, not a promise. Change them as the week unfolds.</p><span>{allPlannedIds.length} meals on your {planMode === "week" ? "week" : "menu"}</span></div>
      </main>
    );
  };

  const renderGroceries = () => {
    const aisles = ["Fresh produce", "Meat & seafood", "Dairy & eggs", "Pantry", "Bakery"];
    const notAtHome = groceries.filter((item) => !item.haveAtHome && !item.checked).length;
    const haveAtHomeCount = groceries.filter((item) => item.haveAtHome).length;
    return (
      <main className="page-content secondary-page grocery-page">
        <PageHeading
          eyebrow="A SHORTER SHOPPING TRIP"
          title="Your grocery list."
          description={`${notAtHome} things to pick up, ${haveAtHomeCount} already at home.`}
          action={<button className="outline-action" type="button" onClick={buildGroceryList}><Icon name="spark" size={17} /> Build from meal plan</button>}
        />
        <div className="grocery-list-heading"><span>YOUR LIST <b>{groceries.length}</b></span><button type="button" onClick={() => setGroceries((current) => current.map((item) => ({ ...item, checked: false })))}>Clear checks</button></div>
        {groceries.length ? (
          <div className="aisle-list">
            {aisles.map((aisle) => {
              const items = groceries.filter((item) => item.aisle === aisle);
              if (!items.length) return null;
              return (
                <section className="aisle-section" key={aisle}>
                  <div className="aisle-heading"><h2>{aisle}</h2><span>{items.length} {items.length === 1 ? "item" : "items"}</span></div>
                  <div className="grocery-rows">
                    {items.map((item) => (
                      <div className={`grocery-row ${item.checked ? "is-checked" : ""} ${item.haveAtHome ? "is-home" : ""}`} key={item.id}>
                        <button className={`grocery-check ${item.checked ? "is-checked" : ""}`} type="button" onClick={() => toggleGrocery(item.id, "checked")} aria-label={`${item.checked ? "Uncheck" : "Check off"} ${item.name}`} aria-pressed={item.checked}>{item.checked ? <Icon name="check" size={17} strokeWidth={2.4} /> : null}</button>
                        <button className="grocery-item-copy" type="button" onClick={() => toggleGrocery(item.id, "checked")}>
                          <span>{item.name}</span><small>{item.amount}</small>
                        </button>
                        <button className={`home-toggle ${item.haveAtHome ? "is-active" : ""}`} type="button" onClick={() => toggleGrocery(item.id, "haveAtHome")} aria-pressed={item.haveAtHome}>
                          <Icon name="house" size={15} /><span>{item.haveAtHome ? "At home" : "Have at home"}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="empty-state"><Icon name="list" size={27} /><p>Your list is clear. Add a recipe to the meal plan, then build a list.</p><button className="terracotta-action" type="button" onClick={() => setScreen("plan")}>Go to meal plan <Icon name="arrowRight" size={17} /></button></div>
        )}
        <div className="grocery-bottom-note"><span className="grocery-note-check"><Icon name="check" size={15} /></span> No ads, no noise. Just what you came for.</div>
      </main>
    );
  };

  const renderCookMode = () => {
    const step = currentCookStep;
    const touchStart = (event: TouchEvent<HTMLDivElement>) => { touchStartX.current = event.touches[0]?.clientX ?? null; };
    const touchEnd = (event: TouchEvent<HTMLDivElement>) => {
      if (touchStartX.current === null) return;
      const distance = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
      if (Math.abs(distance) > 70) distance < 0 ? advanceStep() : goBackStep();
      touchStartX.current = null;
    };

    return (
      <main className="cook-mode">
        <header className="cook-topbar">
          <button type="button" className="cook-exit" onClick={exitCookMode} aria-label="Exit cook mode"><Icon name="close" size={21} /></button>
          <div className="cook-recipe-heading"><span>COOK MODE</span><strong>{cookingRecipe.title}</strong></div>
          <div className="cook-top-step">{cookCompleted ? "ALL DONE" : `${String(currentStep + 1).padStart(2, "0")} / ${String(cookingSteps.length).padStart(2, "0")}`}</div>
        </header>

        <div className="cook-progress" aria-label={`Step ${currentStep + 1} of ${cookingSteps.length}`}>
          {cookingSteps.map((item, index) => <span key={item.title} className={index <= currentStep ? "is-filled" : ""} />)}
        </div>

        <section className={`cook-main-content ${cookCompleted ? "is-complete" : ""}`} onTouchStart={touchStart} onTouchEnd={touchEnd}>
          {cookCompleted ? (
            <div className="cooked-it-view">
              <span className="eyebrow"><span className="eyebrow-dot" /> MADE WITH YOUR HANDS</span>
              <h1>Cooked it.</h1>
              <p className="cooked-intro">{cookingRecipe.title} is ready. Take a look at what everyone made around the table.</p>
              <div className="community-wall-heading"><span>THE SIMMER TABLE</span><button type="button" onClick={() => cookPhotoInputRef.current?.click()}><Icon name="image" size={16} /> Add your photo</button></div>
              <div className="community-photo-wall">
                {[images.chicken, images.roastPotatoes, images.mac].map((image, index) => <img src={image} alt={`Simmer cook community dish ${index + 1}`} key={image} />)}
                {communityPhoto ? <img src={communityPhoto} alt="Your cooked recipe" className="your-community-photo" /> : null}
              </div>
              <input ref={cookPhotoInputRef} type="file" accept="image/*" capture="environment" className="visually-hidden" onChange={handleCookPhoto} />
              <div className="cooked-actions"><button className="cook-primary-action" type="button" onClick={exitCookMode}>Back to Simmer <Icon name="arrowRight" size={18} /></button><button className="cook-secondary-action" type="button" onClick={() => { setCookCompleted(false); setScreen("discover"); }}>Find another recipe</button></div>
            </div>
          ) : (
            <div className="cook-step-wrap" key={`${cookingRecipe.id}-${currentStep}`}>
              <span className="cook-step-label">STEP {String(currentStep + 1).padStart(2, "0")}</span>
              <h1 className="cook-step-title">{step.title}</h1>
              <p className="cook-step-detail">{step.detail}</p>
              <div className="cook-timer-row">
                <div className="timer-description"><span className="timer-icon"><Icon name="timer" size={19} /></span><span>{timerSeconds !== null ? "TIME LEFT" : step.timerSeconds ? "THIS STEP" : "YOUR TIMER"}<strong>{timerSeconds !== null ? formatTime(timerSeconds) : step.timerSeconds ? `${Math.round(step.timerSeconds / 60)} min` : "Ready when you are"}</strong></span></div>
                {timerSeconds !== null ? (
                  <div className="timer-buttons"><button type="button" onClick={() => setTimerSeconds((seconds) => seconds === null ? null : seconds + 60)}>+ 1 min</button><button type="button" onClick={() => { setTimerSeconds(null); setTimerNotice(""); }}>Reset</button></div>
                ) : <button type="button" className="timer-start" onClick={() => { setTimerSeconds(step.timerSeconds ?? 10 * 60); setTimerNotice(""); }}>{step.timerSeconds ? "Start timer" : "Set 10-min timer"} <Icon name="arrowRight" size={15} /></button>}
              </div>
            </div>
          )}
        </section>

        {!cookCompleted ? (
          <div className="cook-control-row">
            <button type="button" className="cook-ingredients-button" onClick={() => setIngredientsOpen(true)}><Icon name="list" size={18} /> Ingredients</button>
            <div className="step-controls">
              <button type="button" className="step-control-previous" onClick={goBackStep} disabled={currentStep === 0} aria-label="Previous step"><Icon name="arrowLeft" size={19} /><span>Previous</span></button>
              <button type="button" className="step-control-next" onClick={advanceStep}>{currentStep === cookingSteps.length - 1 ? "Cooked it" : "Next step"}<Icon name="arrowRight" size={18} /></button>
            </div>
          </div>
        ) : null}

        <div className={`voice-assistant-bar ${voiceListening ? "is-listening" : ""}`}>
          <div className="voice-assistant-inner">
            <button type="button" className={`voice-mic-button ${voiceListening ? "is-active" : ""}`} onClick={toggleVoice} aria-label={voiceListening ? "Pause voice assistant" : "Start voice assistant"}><Icon name={voiceListening ? "mic" : "mic"} size={20} /></button>
            <div className="voice-status-copy"><span className="voice-status-label"><span className="voice-status-dot" />{voiceListening ? "LISTENING" : "VOICE GUIDE"}</span><p>{voiceListening ? 'Say "Next step", "Read ingredients", or "Set 10-min timer".' : voiceMessage || 'Tap the mic to cook hands-free. Your hands can stay right where they are.'}</p></div>
            <div className={`waveform ${voiceListening ? "is-active" : ""}`} aria-label={voiceListening ? "Voice listening" : "Voice inactive"}>{Array.from({ length: 13 }, (_, index) => <span key={index} style={{ height: `${[7, 12, 17, 10, 21, 14, 8, 17, 12, 21, 13, 9, 15][index]}px`, "--bar": index } as CSSProperties} />)}</div>
            <button type="button" className="voice-toggle-label" onClick={toggleVoice}>{voiceListening ? "Pause" : "Listen"}</button>
          </div>
          {timerNotice ? <div className="timer-notice"><Icon name="check" size={14} /> {timerNotice}</div> : null}
        </div>

        {ingredientsOpen ? (
          <div className="drawer-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIngredientsOpen(false); }}>
            <section className="ingredients-drawer" role="dialog" aria-modal="true" aria-label="Recipe ingredients">
              <div className="drawer-grab" />
              <div className="drawer-heading"><div><span className="section-overline">READY WHEN YOU ARE</span><h2>Ingredients</h2></div><button type="button" className="icon-button" onClick={() => setIngredientsOpen(false)} aria-label="Close ingredients"><Icon name="close" size={20} /></button></div>
              <div className="serving-selector"><span>Scale servings</span><div>{[1, 2, 3].map((amount) => <button key={amount} className={servingScale === amount ? "is-selected" : ""} type="button" onClick={() => setServingScale(amount)}>{amount}x</button>)}</div></div>
              <ul className="drawer-ingredient-list">{cookingRecipe.ingredients.map((ingredient) => <li key={ingredient.name}><span className="ingredient-checkmark"><Icon name="check" size={14} /></span><span>{formatIngredient(ingredient, servingScale)}</span></li>)}</ul>
              <button type="button" className="drawer-done" onClick={() => setIngredientsOpen(false)}>Back to the recipe <Icon name="arrowRight" size={16} /></button>
            </section>
          </div>
        ) : null}
      </main>
    );
  };

  const renderImportSheet = () => {
    const goBack = () => { setImportMode("menu"); setImportError(""); };
    return (
      <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveSheet(null); }}>
        <section className="bottom-sheet import-sheet" role="dialog" aria-modal="true" aria-labelledby="import-title">
          <div className="sheet-topline"><span className="sheet-grab" /><button type="button" className="icon-button sheet-close" onClick={() => setActiveSheet(null)} aria-label="Close"><Icon name="close" size={19} /></button></div>
          {importMode === "menu" ? (
            <>
              <span className="eyebrow">A RECIPE WORTH KEEPING</span><h2 id="import-title">Bring something good in.</h2><p className="sheet-intro">Save a recipe from anywhere, or make a new one with Simmer.</p>
              <div className="import-options">
                <button type="button" className="import-option" onClick={() => setImportMode("link")}><span className="import-icon"><Icon name="link" size={21} /></span><span><strong>Import a link</strong><small>TikTok, Instagram or a recipe site</small></span><Icon name="arrowRight" size={18} /></button>
                <button type="button" className="import-option" onClick={() => { setScanReady(false); setScanPreview(""); setImportMode("scan"); }}><span className="import-icon"><Icon name="camera" size={21} /></span><span><strong>Scan a recipe card</strong><small>Turn a book or handwritten card into a recipe</small></span><Icon name="arrowRight" size={18} /></button>
                <button type="button" className="import-option" onClick={() => setImportMode("ai")}><span className="import-icon"><Icon name="spark" size={21} /></span><span><strong>Create with AI</strong><small>Start with what you have, or what you crave</small></span><Icon name="arrowRight" size={18} /></button>
              </div>
              <p className="sheet-footnote">Free from ads. Always yours to keep.</p>
            </>
          ) : null}
          {importMode === "link" ? (
            <>
              <button className="sheet-back" type="button" onClick={goBack}><Icon name="arrowLeft" size={16} /> All ways to add</button>
              <span className="eyebrow">IMPORT A LINK</span><h2 id="import-title">A recipe from anywhere.</h2><p className="sheet-intro">Paste a link from TikTok, Instagram, or the open web.</p>
              <form className="sheet-form" onSubmit={handleImportLink}>
                <label className="input-label" htmlFor="recipe-url">RECIPE LINK</label>
                <div className="url-input-wrap"><Icon name="link" size={17} /><input id="recipe-url" type="url" value={importUrl} onChange={(event) => { setImportUrl(event.target.value); setImportError(""); }} placeholder="https://..." required /></div>
                {importError ? <p className="form-error">{importError}</p> : null}
                <label className="toggle-line"><span><strong>Auto-translate recipe</strong><small>Keep the original measurements, too.</small></span><input type="checkbox" checked={autoTranslate} onChange={(event) => setAutoTranslate(event.target.checked)} /><span className="toggle-track" /></label>
                <button className="terracotta-action sheet-submit" type="submit">Import recipe <Icon name="arrowRight" size={17} /></button>
              </form>
            </>
          ) : null}
          {importMode === "scan" ? (
            <>
              <button className="sheet-back" type="button" onClick={goBack}><Icon name="arrowLeft" size={16} /> All ways to add</button>
              <span className="eyebrow">SCAN A RECIPE CARD / BOOK</span><h2 id="import-title">Let's save the old favorites.</h2><p className="sheet-intro">Frame the recipe in good light. Simmer will help pull the ingredients into a tidy list.</p>
              <div className={`scanner-viewfinder ${scanPreview ? "has-preview" : ""}`}>
                {scanPreview ? <img src={scanPreview} alt="Recipe card preview" /> : <div className="scanner-placeholder"><Icon name="camera" size={33} /><span>Place the recipe inside the frame</span></div>}
                <span className="scan-corner top-left" /><span className="scan-corner top-right" /><span className="scan-corner bottom-left" /><span className="scan-corner bottom-right" />
                {scanReady ? <div className="scan-ready-label"><Icon name="check" size={16} /> Recipe text found</div> : null}
              </div>
              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="visually-hidden" onChange={handleScanImage} />
              {scanReady ? <button className="terracotta-action sheet-submit" type="button" onClick={() => saveCreatedRecipe(createCustomRecipe("A family recipe card", "Scanned from a recipe card"))}>Save scanned recipe <Icon name="arrowRight" size={17} /></button> : <button className="terracotta-action sheet-submit" type="button" onClick={() => scanPreview ? setScanReady(true) : cameraInputRef.current?.click()}>{scanPreview ? "Read this recipe card" : "Open camera"} <Icon name="camera" size={17} /></button>}
              <p className="sheet-footnote scanner-note">You can review every ingredient before you cook.</p>
            </>
          ) : null}
          {importMode === "ai" ? (
            <>
              <button className="sheet-back" type="button" onClick={goBack}><Icon name="arrowLeft" size={16} /> All ways to add</button>
              <span className="eyebrow">A LITTLE HELP FROM AI</span><h2 id="import-title">What sounds good?</h2><p className="sheet-intro">Give Simmer a few ingredients, a craving, or a feeling. We'll shape it into a cookable first draft.</p>
              <form className="sheet-form" onSubmit={handleAiRecipe}>
                <label className="input-label" htmlFor="ai-prompt">YOUR IDEA</label>
                <textarea id="ai-prompt" className="prompt-textarea" value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="Something cozy with chickpeas and lemon..." required />
                <div className="prompt-hint"><Icon name="leaf" size={16} /> Works with what you already have, too.</div>
                <button className="terracotta-action sheet-submit" type="submit"><Icon name="spark" size={17} /> Make me a recipe</button>
              </form>
            </>
          ) : null}
        </section>
      </div>
    );
  };

  const renderFolderSheet = () => (
    <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveSheet(null); }}>
      <section className="bottom-sheet folder-sheet" role="dialog" aria-modal="true" aria-labelledby="folder-title">
        <div className="sheet-topline"><span className="sheet-grab" /><button type="button" className="icon-button sheet-close" onClick={() => setActiveSheet(null)} aria-label="Close"><Icon name="close" size={19} /></button></div>
        <span className="eyebrow">MAKE A LITTLE ROOM</span><h2 id="folder-title">A new collection.</h2><p className="sheet-intro">Give a favorite corner of your cookbook a name.</p>
        <form className="sheet-form" onSubmit={addFolder}>
          <label className="input-label" htmlFor="folder-name">COLLECTION NAME</label>
          <input className="text-field" id="folder-name" autoFocus value={folderName} onChange={(event) => setFolderName(event.target.value)} placeholder="Sunday lunches" required />
          <span className="input-label privacy-label">WHO CAN SEE IT?</span>
          <div className="privacy-choice">
            {(["Private", "Shared"] as const).map((choice) => <button key={choice} type="button" className={folderPrivacy === choice ? "is-selected" : ""} onClick={() => setFolderPrivacy(choice)}><Icon name={choice === "Private" ? "user" : "user"} size={17} />{choice}<span>{choice === "Private" ? "Only you" : "People you invite"}</span></button>)}
          </div>
          <button type="submit" className="terracotta-action sheet-submit">Create collection <Icon name="arrowRight" size={17} /></button>
        </form>
      </section>
    </div>
  );

  const renderRecipeDetail = () => {
    if (!recipeDetail) return null;
    const isSaved = savedIds.includes(recipeDetail.id);
    return (
      <div className="overlay recipe-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setRecipeDetail(null); }}>
        <section className="bottom-sheet recipe-detail-sheet" role="dialog" aria-modal="true" aria-labelledby="recipe-detail-title">
          <div className="detail-photo-wrap"><img src={recipeDetail.image} alt={recipeDetail.title} /><button className="detail-close" type="button" onClick={() => setRecipeDetail(null)} aria-label="Close recipe"><Icon name="close" size={19} /></button></div>
          <div className="recipe-detail-content">
            <span className="eyebrow">{recipeDetail.source ? "NEW IN YOUR COOKBOOK" : recipeDetail.category === "quick" ? "A GOOD WEEKDAY DINNER" : recipeDetail.category === "sunday" ? "SUNDAY CLASSIC" : "FOR A TABLE FULL OF PEOPLE"}</span>
            <h2 id="recipe-detail-title">{recipeDetail.title}</h2><p className="detail-subtitle">{recipeDetail.subtitle}</p>
            <div className="detail-facts"><span><Icon name="clock" size={16} />{recipeDetail.minutes} minutes</span><span><Icon name="utensils" size={16} />Serves {recipeDetail.servings}</span><span><Icon name="leaf" size={16} />{recipeDetail.tags[0]}</span></div>
            <p className="detail-intro">A simple, comforting recipe made to fit a real home kitchen. Keep it close, make it your own, and take it one step at a time.</p>
            <div className="detail-action-row"><button className="terracotta-action" type="button" onClick={() => startCooking(recipeDetail)}>Start cooking <Icon name="arrowRight" size={17} /></button><button type="button" className={`outline-action detail-save ${isSaved ? "is-saved" : ""}`} onClick={() => toggleSaved(recipeDetail)}><Icon name="bookmark" size={17} />{isSaved ? "Saved" : "Save recipe"}</button></div>
            <div className="detail-secondary-actions"><button type="button" onClick={() => { addRecipeToPlan(recipeDetail); setRecipeDetail(null); setScreen("plan"); }}>Add to meal plan <Icon name="calendar" size={16} /></button><span>INGREDIENTS <b>{recipeDetail.ingredients.length}</b></span></div>
            <ul className="detail-ingredient-list">{recipeDetail.ingredients.slice(0, 5).map((ingredient) => <li key={ingredient.name}><span>{ingredient.name}</span><span>{formatIngredient(ingredient).split(` ${ingredient.name}`)[0]}</span></li>)}</ul>
          </div>
        </section>
      </div>
    );
  };

  if (screen === "cook") return renderCookMode();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <button className="brand-lockup" type="button" onClick={() => { setScreen("discover"); setActiveFolderId(null); }} aria-label="Simmer home">
            <BrandMark />
            <span className="brand-copy"><span className="brand-word">simmer</span><span className="brand-tagline">Hands-free home cooking</span></span>
          </button>
          <div className="header-kitchen-note"><span className="header-note-dot" /><span>YOUR KITCHEN, AT YOUR PACE</span></div>
          <button className="profile-button" type="button" aria-label="Your profile"><span className="profile-initial">S</span><span className="profile-copy">Sam's kitchen<small>Home cook</small></span><Icon name="chevronDown" size={15} /></button>
        </div>
      </header>

      {screen === "discover" ? renderDiscover() : null}
      {screen === "cookbook" ? renderCookbook() : null}
      {screen === "plan" ? renderPlan() : null}
      {screen === "groceries" ? renderGroceries() : null}

      <nav className="bottom-nav" aria-label="Main navigation">
        <button type="button" className={`nav-item ${screen === "discover" ? "is-active" : ""}`} onClick={() => { setScreen("discover"); setActiveFolderId(null); }}><Icon name="home" size={19} /><span>Discover</span></button>
        <button type="button" className={`nav-item ${screen === "cookbook" ? "is-active" : ""}`} onClick={() => { setScreen("cookbook"); setActiveFolderId(null); }}><Icon name="book" size={19} /><span>My Cookbook</span></button>
        <button type="button" className="nav-add" onClick={openImportSheet} aria-label="Add or import a recipe"><span><Icon name="plus" size={24} /></span></button>
        <button type="button" className={`nav-item ${screen === "plan" ? "is-active" : ""}`} onClick={() => setScreen("plan")}><Icon name="calendar" size={19} /><span>Meal Plan</span></button>
        <button type="button" className={`nav-item ${screen === "groceries" ? "is-active" : ""}`} onClick={() => setScreen("groceries")}><Icon name="list" size={19} /><span>Grocery List</span></button>
      </nav>

      {activeSheet === "import" ? renderImportSheet() : null}
      {activeSheet === "folder" ? renderFolderSheet() : null}
      {recipeDetail ? renderRecipeDetail() : null}
    </div>
  );
}