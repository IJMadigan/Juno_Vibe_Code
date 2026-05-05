export interface DatasetItem {
  id: string;
  value: string;
  weight: number;
}

export interface Dataset {
  id: string;
  name: string;
  items: DatasetItem[];
}

export interface AppState {
  datasets: Dataset[];
}
