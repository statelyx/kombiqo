// Compares src/foods.ts with the USDA SR Legacy download.
// Usage: node scripts/check-foods.mjs <folder with food.csv and food_nutrient.csv>
// Download: https://fdc.nal.usda.gov/download-datasets (SR Legacy, CSV)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOODS } from '../src/foods.ts';

const cells = line => line.slice(1, -1).split('","');
const rows = file => readFileSync(join(process.argv[2], file), 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map(cells);
const wanted = new Map(Object.values(FOODS).filter(food => food.fdc).map(food => [String(food.fdc), {}]));
for (const [, fdc, nutrient, amount] of rows('food_nutrient.csv')) if (wanted.has(fdc)) wanted.get(fdc)[nutrient] = Number(amount);
const names = new Map(rows('food.csv').map(([fdc, , name]) => [fdc, name]));
let wrong = 0;
for (const [id, food] of Object.entries(FOODS)) {
  if (!food.fdc) { console.log(`- ${id}: no record`); continue; }
  const source = wanted.get(String(food.fdc)), values = ['1008', '1003', '1005', '1004'].map(key => source[key] ?? 0);
  const ok = values.every((value, index) => Math.abs(value - food.per100[index]) <= .06);
  if (!ok) wrong++;
  console.log(`${ok ? '✓' : '✗'} ${food.name} = ${names.get(String(food.fdc))}${ok ? '' : ` | ours ${food.per100} | USDA ${values}`}`);
}
process.exitCode = wrong ? 1 : 0;
