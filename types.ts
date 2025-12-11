export type Category = 'Life' | 'Work';

export type WorkSubCategory = 
  | 'New Project' 
  | 'Maintenance' 
  | 'Research' 
  | 'Meeting' 
  | 'Assistance'
  | 'NRE Customization';

export interface Product {
  id: string;
  name: string;
  color: string; // Hex color for charts
}

export interface Task {
  id: string;
  date: string; // ISO format YYYY-MM-DD.
  title: string;
  description: string;
  category: Category;
  workSubCategory?: WorkSubCategory;
  productId?: string; // Optional, linked to Product.id
  startTime?: string; // HH:mm, optional (only for meetings)
  endTime?: string; // HH:mm, optional (only for meetings)
  manHours?: number; // Duration in hours (for non-meeting work)
  completed: boolean;
}

export const WORK_SUB_CATEGORIES: WorkSubCategory[] = [
  'New Project',
  'Maintenance',
  'Research',
  'Meeting',
  'Assistance',
  'NRE Customization'
];

export type Language = 'en' | 'zh';
