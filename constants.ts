import { WorkflowTemplate } from "./types";

export const STORAGE_KEY = 'workflow-manager-templates';

export const SAMPLE_TEMPLATE: WorkflowTemplate = {
  id: 'sample-1',
  title: 'Sample Workflow: Slow Motion',
  description: 'A basic example demonstrating a slow motion video effect workflow configuration.',
  prompt: 'A cinematic slow motion shot of a bird flying over the ocean at sunset, 4k, high detail.',
  tags: ['slow-mo', 'cinematic', 'sample'],
  rating: 5,
  loras: {
    high: ['film_grain_v1.safetensors', 'cinematic_lighting.safetensors'],
    low: []
  },
  jsonContent: JSON.stringify({
    "node_1": { "type": "LoadVideo", "path": "input.mp4" },
    "node_2": { "type": "SlowMo", "factor": 0.5 },
    "node_3": { "type": "SaveVideo", "output": "result.mp4" },
    "node_4": { 
      "type": "LoraLoader", 
      "widgets_values": ["film_grain_v1.safetensors", 1.0] 
    }
  }, null, 2),
  videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
  createdAt: Date.now(),
  updatedAt: Date.now(),
};
