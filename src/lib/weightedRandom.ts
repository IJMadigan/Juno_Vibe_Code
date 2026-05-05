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
 * Supports nested/recursive calls up to 25 times.
 */
export function processTemplate(template: string, datasets: Array<{ name: string; items: DatasetItem[] }>): string {
  const regex = /\[([^\]]+)\]/g;
  let result = template;
  let iterations = 0;
  const MAX_ITERATIONS = 25;

  // Continue processing as long as there are brackets and we haven't hit the limit
  while (regex.test(result) && iterations < MAX_ITERATIONS) {
    // Reset regex index for the next pass
    regex.lastIndex = 0;
    
    result = result.replace(regex, (match, name) => {
      const dataset = datasets.find(d => d.name.toLowerCase() === name.toLowerCase());
      if (dataset) {
        return getWeightedRandom(dataset.items);
      }
      return match; // Return as is if no dataset found (this avoids infinite loops if a bracket pair has no matching dataset)
    });
    
    iterations++;
  }
  
  return result;
}
