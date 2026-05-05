import { DatasetItem } from '../types';

/**
 * Selects a random item from a list based on its weight.
 */
export function getWeightedRandom(items: DatasetItem[]): string {
  if (items.length === 0) return '';
  
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return items[0].value;

  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    if (random < item.weight) {
      return item.value;
    }
    random -= item.weight;
  }
  
  return items[items.length - 1].value;
}

/**
 * Processes a template string, replacing placeholders like [datasetName]
 * with random selections from the provided datasets.
 */
export function processTemplate(template: string, datasets: Array<{ name: string; items: DatasetItem[] }>): string {
  // Regex to find content inside brackets, excluding nested ones if any (simple case)
  const regex = /\[([^\]]+)\]/g;
  
  return template.replace(regex, (match, name) => {
    const dataset = datasets.find(d => d.name.toLowerCase() === name.toLowerCase());
    if (dataset) {
      return getWeightedRandom(dataset.items);
    }
    return match; // Return as is if no dataset found
  });
}
