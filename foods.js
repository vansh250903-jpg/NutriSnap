// Starter food database. Values are approximate, per ONE serving, and vary by recipe and portion.
// Row: [id, name, group, serving label, grams per serving, kcal, protein g, carbs g, fat g, search aliases]
const rows = [
  ['roti', 'Roti (phulka, no ghee)', 'Indian', '1 medium', 40, 110, 3.5, 21, 1.2, 'phulka fulka'],
  ['chapati', 'Chapati (with oil)', 'Indian', '1 medium', 45, 135, 3.6, 21, 4, 'chapathi'],
  ['paratha', 'Paratha (plain)', 'Indian', '1 piece', 80, 260, 5.5, 34, 11, 'parantha'],
  ['rice', 'Rice (white, cooked)', 'Indian', '1 katori', 150, 195, 4, 43, 0.4, 'chawal bhaat'],
  ['dal', 'Dal (cooked, tadka)', 'Indian', '1 katori', 150, 160, 8.5, 20, 5, 'daal lentil toor moong'],
  ['rajma', 'Rajma curry', 'Indian', '1 katori', 150, 190, 8, 26, 6, 'kidney beans'],
  ['chole', 'Chole (chickpea curry)', 'Indian', '1 katori', 150, 240, 10, 30, 9, 'chana chickpeas'],
  ['paneer', 'Paneer (raw)', 'Indian', '100 g', 100, 296, 19, 4.5, 22, 'cottage cheese'],
  ['pbm', 'Paneer butter masala', 'Indian', '1 katori', 150, 340, 11, 12, 28, 'paneer makhani'],
  ['biryani', 'Chicken biryani', 'Indian', '1 plate', 300, 490, 24, 58, 18, 'biriyani'],
  ['vegbiryani', 'Veg biryani', 'Indian', '1 plate', 300, 420, 10, 65, 13, 'biriyani pulao'],
  ['dosa', 'Dosa (plain)', 'Indian', '1 dosa', 100, 170, 4, 29, 4, 'dosai'],
  ['idli', 'Idli', 'Indian', '1 idli', 40, 58, 2, 12, 0.2, 'idly'],
  ['samosa', 'Samosa', 'Indian', '1 piece', 100, 300, 5, 32, 17, ''],
  ['poha', 'Poha', 'Indian', '1 plate', 200, 270, 6, 47, 7, 'pohe aval'],
  ['upma', 'Upma', 'Indian', '1 bowl', 200, 250, 6, 38, 8, 'uppittu'],
  ['curd', 'Curd (dahi)', 'Indian', '1 katori', 150, 92, 5, 7, 5, 'dahi yogurt'],
  ['milk', 'Milk (toned)', 'Indian', '1 glass', 250, 150, 8, 12, 7.5, 'doodh'],
  ['banana', 'Banana', 'Indian', '1 medium', 118, 105, 1.3, 27, 0.4, 'kela fruit'],
  ['egg', 'Egg (boiled)', 'International', '1 large', 50, 72, 6.3, 0.4, 4.8, 'eggs anda'],
  ['omelette', 'Omelette (2 eggs)', 'International', '1 omelette', 120, 190, 13, 1.5, 15, 'eggs omelet anda'],
  ['chicken', 'Chicken breast (cooked)', 'International', '100 g', 100, 165, 31, 0, 3.6, 'murgh'],
  ['salmon', 'Salmon (cooked)', 'International', '100 g', 100, 208, 22, 0, 12.5, 'fish'],
  ['oats', 'Oats (dry)', 'International', '40 g', 40, 152, 5.3, 27, 2.6, 'oatmeal porridge'],
  ['bread', 'Bread (white)', 'International', '1 slice', 28, 75, 2.6, 14, 1, 'toast'],
  ['brownbread', 'Bread (whole wheat)', 'International', '1 slice', 32, 81, 4, 14, 1.1, 'brown toast'],
  ['pb', 'Peanut butter', 'International', '1 tbsp', 16, 95, 3.6, 3.5, 8, ''],
  ['apple', 'Apple', 'International', '1 medium', 182, 95, 0.5, 25, 0.3, 'seb fruit'],
  ['orange', 'Orange', 'International', '1 medium', 131, 62, 1.2, 15, 0.2, 'santra fruit'],
  ['pizza', 'Pizza (cheese)', 'International', '1 slice', 107, 285, 12, 36, 10, ''],
  ['burger', 'Burger (chicken or veg)', 'International', '1 burger', 200, 450, 18, 48, 20, 'hamburger'],
  ['pasta', 'Pasta with tomato sauce', 'International', '1 plate', 250, 330, 11, 58, 6, 'spaghetti macaroni'],
  ['greek', 'Greek yogurt (plain)', 'International', '1 cup', 170, 100, 17, 6, 0.7, 'yoghurt'],
];

export const FOODS = rows.map(([id, name, group, serving, grams, cal, p, c, f, alias]) =>
  ({ id, name, group, serving, grams, per: { cal, p, c, f }, alias }));

export function searchFoods(query = '', group = 'All') {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return FOODS.filter(x => (group === 'All' || x.group === group) &&
    words.every(w => `${x.name} ${x.alias}`.toLowerCase().includes(w)));
}
