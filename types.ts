export interface WorkflowTemplate {
  id: string;
  title: string;
  description: string;
  prompt?: string;
  tags: string[];
  rating: number; // 0 to 5
  loras: {
    high: string[];
    low: string[];
  };
  targetHighId?: string;
  targetLowId?: string;
  jsonContent: string;
  videoUrl: string;
  videoBlob?: Blob; // Optional: stores the raw file for local persistence
  createdAt: number;
  updatedAt: number;
}

export type ViewState = 'dashboard' | 'detail' | 'create' | 'edit';

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}