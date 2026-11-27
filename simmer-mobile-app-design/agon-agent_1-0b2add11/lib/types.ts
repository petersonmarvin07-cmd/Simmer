export type Aisle =
  | 'Produce'
  | 'Meat & Seafood'
  | 'Dairy & Eggs'
  | 'Bakery'
  | 'Pantry'
  | 'Spices & Oils'
  | 'Frozen';

export const AISLES: Aisle[] = [
  'Produce',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Spices & Oils',
  'Frozen',
];

export type FilterKey = 'Air Fryer' | 'One-Pan' | 'Vegetarian' | 'High-Protein' | 'Gluten-Free';
export const FILTERS: FilterKey[] = ['Air Fryer', 'One-Pan', 'Vegetarian', 'High-Protein', 'Gluten-Free'];

export interface Ingredient {
  name: string;
  qty: number;
  unit: string;
  aisle: Aisle;
  /** matches a "what's in your fridge" chip key */
  key?: string;
  /** main ingredients used for fridge-match scoring */
  core?: boolean;
}

export interface Step {
  text: string;
  timerMin?: number;
  tip?: string;
}

export type SourceKind = 'tiktok' | 'instagram' | 'web' | 'scan' | 'ai';

export interface RecipeSource {
  kind: SourceKind;
  label: string;
  lang?: string;
  translated?: boolean;
}

export interface CommunityPost {
  id: string;
  user: string;
  photo: string;
  likes: number;
  mine?: boolean;
}

export type Section = 'weeknight' | 'sunday' | 'holiday' | 'baking';

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  timeMin: number;
  servings: number;
  kcal: number;
  difficulty: 'Easy' | 'Medium' | 'Project';
  tags: string[];
  filters: FilterKey[];
  ingredients: Ingredient[];
  steps: Step[];
  author: string;
  section: Section;
  source?: RecipeSource;
  community: CommunityPost[];
}

export interface Folder {
  id: string;
  name: string;
  privacy: 'private' | 'shared';
  recipeIds: string[];
  cover: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  aisle: Aisle;
  checked: boolean;
  haveAtHome: boolean;
}

export interface CookedEntry {
  id: string;
  recipeId: string;
  photo: string;
  date: string;
}

export interface TimerItem {
  id: string;
  label: string;
  totalSec: number;
  leftSec: number;
  running: boolean;
  done: boolean;
}

export interface HolidayMenu {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  courses: { course: string; recipeId: string }[];
}

export interface FridgeChip {
  key: string;
  label: string;
  icon: string;
}
