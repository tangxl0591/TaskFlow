import { Task, Product } from '../types';

// Define the shape of our storage file
interface StorageData {
  tasks: Task[];
  products: Product[];
}

const DEFAULT_PRODUCTS: Product[] = [
  { id: 'prod_1', name: 'Core Platform', color: '#6366f1' }, // Indigo
  { id: 'prod_2', name: 'Mobile App', color: '#ec4899' },    // Pink
  { id: 'prod_3', name: 'Legacy System', color: '#f59e0b' }  // Amber
];

// Helper to access Node.js modules safely in Electron Renderer
const getElectronModule = (moduleName: string) => {
  if ((window as any).require) {
    return (window as any).require(moduleName);
  }
  return null;
};

const fs = getElectronModule('fs');
const path = getElectronModule('path');
// Access the global process object from Electron
const electronProcess = (window as any).process;

const getDbPath = (): string => {
  if (!fs || !path || !electronProcess) return '';

  // Determine the base path.
  // In Dev: process.cwd() is the project root.
  // In Prod: path.dirname(process.execPath) is the folder containing the .exe
  const basePath = electronProcess.env.NODE_ENV === 'development'
    ? electronProcess.cwd()
    : path.dirname(electronProcess.execPath);

  const dataDir = path.join(basePath, 'data');

  // Ensure 'data' directory exists
  if (!fs.existsSync(dataDir)) {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
    } catch (e) {
      console.error('Failed to create data directory:', e);
    }
  }

  return path.join(dataDir, 'taskflow_db.json');
};

export const loadData = (): StorageData => {
  // Fallback to defaults if not in Electron or fs fails
  const defaults = { tasks: [], products: DEFAULT_PRODUCTS };
  
  const dbPath = getDbPath();
  if (!dbPath || !fs.existsSync(dbPath)) {
    return defaults;
  }

  try {
    const fileContent = fs.readFileSync(dbPath, 'utf-8');
    const data = JSON.parse(fileContent);
    
    // Merge with defaults to ensure structure exists
    return {
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      products: Array.isArray(data.products) && data.products.length > 0 ? data.products : DEFAULT_PRODUCTS
    };
  } catch (e) {
    console.error('Failed to load data from file:', e);
    return defaults;
  }
};

export const saveData = (data: StorageData): void => {
  const dbPath = getDbPath();
  if (!dbPath) return;

  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save data to file:', e);
  }
};