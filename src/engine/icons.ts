import { CustomIconData, IconId } from '../types/infographic';
import { applySvgColorMap } from './customSvgParser';

export type IconCategory =
  | 'Strategy'
  | 'Business'
  | 'Analytics'
  | 'Tech'
  | 'People'
  | 'Process'
  | 'Design'
  | 'Nature';

export const ICON_CATEGORIES: IconCategory[] = [
  'Strategy',
  'Business',
  'Analytics',
  'Tech',
  'People',
  'Process',
  'Design',
  'Nature',
];

export interface VectorIconDef {
  id: IconId;
  label: string;
  category: IconCategory;
  tags: string[];
  paths: string[]; // 24x24 viewBox stroke paths
}

export const VECTOR_ICONS: VectorIconDef[] = [
  // ── Strategy (10) ──
  {
    id: 'target',
    label: 'Target',
    category: 'Strategy',
    tags: ['goal', 'focus', 'bullseye', 'kpi', 'objective'],
    paths: [
      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
      'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',
      'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    ],
  },
  {
    id: 'rocket',
    label: 'Rocket',
    category: 'Strategy',
    tags: ['launch', 'startup', 'growth', 'speed', 'boost'],
    paths: [
      'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z',
      'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z',
      'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0',
      'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
    ],
  },
  {
    id: 'compass',
    label: 'Compass',
    category: 'Strategy',
    tags: ['direction', 'discovery', 'navigate', 'explore', 'north'],
    paths: [
      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
      'm16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z',
    ],
  },
  {
    id: 'flag',
    label: 'Milestone',
    category: 'Strategy',
    tags: ['flag', 'checkpoint', 'goal', 'phase', 'mark'],
    paths: [
      'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z',
      'M4 22v-7',
    ],
  },
  {
    id: 'lightbulb',
    label: 'Idea',
    category: 'Strategy',
    tags: ['insight', 'brainstorm', 'creative', 'concept', 'innovation'],
    paths: [
      'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5',
      'M9 18h6',
      'M10 22h4',
    ],
  },
  {
    id: 'sparkles',
    label: 'Innovation',
    category: 'Strategy',
    tags: ['magic', 'ai', 'highlight', 'new', 'spark'],
    paths: [
      'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z',
      'M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z',
    ],
  },
  {
    id: 'crown',
    label: 'Leadership',
    category: 'Strategy',
    tags: ['king', 'premium', 'winner', 'top', 'market-leader'],
    paths: [
      'M2 18h20v2H2z',
      'M2 7l5 5 5-7 5 7 5-5-2 11H4L2 7Z',
    ],
  },
  {
    id: 'trophy',
    label: 'Trophy',
    category: 'Strategy',
    tags: ['victory', 'achievement', 'champion', 'success', 'cup'],
    paths: [
      'M6 9H4.5a2.5 2.5 0 0 1 0-5H6',
      'M18 9h1.5a2.5 2.5 0 0 0 0-5H18',
      'M4 22h16',
      'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22',
      'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22',
      'M18 2H6v7a6 6 0 0 0 12 0V2Z',
    ],
  },
  {
    id: 'award',
    label: 'Award',
    category: 'Strategy',
    tags: ['medal', 'badge', 'ribbon', 'recognition', 'certificate'],
    paths: [
      'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z',
      'M8.21 13.89 7 23l5-3 5 3-1.21-9.12',
    ],
  },
  {
    id: 'flame',
    label: 'Momentum',
    category: 'Strategy',
    tags: ['fire', 'hot', 'energy', 'trending', 'passion'],
    paths: [
      'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z',
    ],
  },

  // ── Business (11) ──
  {
    id: 'briefcase',
    label: 'Business',
    category: 'Business',
    tags: ['work', 'corporate', 'enterprise', 'office', 'job'],
    paths: [
      'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z',
      'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
    ],
  },
  {
    id: 'dollar',
    label: 'Revenue',
    category: 'Business',
    tags: ['money', 'finance', 'profit', 'usd', 'cost', 'pricing'],
    paths: [
      'M12 2v20',
      'M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    ],
  },
  {
    id: 'wallet',
    label: 'Budget',
    category: 'Business',
    tags: ['wallet', 'payment', 'cash', 'treasury', 'spend'],
    paths: [
      'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1',
      'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
    ],
  },
  {
    id: 'credit-card',
    label: 'Card',
    category: 'Business',
    tags: ['billing', 'checkout', 'payment', 'stripe', 'purchase'],
    paths: [
      'M2 5h20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
      'M2 10h20',
    ],
  },
  {
    id: 'bank',
    label: 'Enterprise',
    category: 'Business',
    tags: ['bank', 'institution', 'building', 'finance', 'pillars'],
    paths: [
      'M3 22h18',
      'M6 18v-7',
      'M10 18v-7',
      'M14 18v-7',
      'M18 18v-7',
      'M12 2 2 7h20L12 2Z',
    ],
  },
  {
    id: 'building',
    label: 'Company',
    category: 'Business',
    tags: ['hq', 'office', 'tower', 'organization', 'agency'],
    paths: [
      'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z',
      'M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2',
      'M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2',
      'M10 6h4',
      'M10 10h4',
      'M10 14h4',
      'M10 18h4',
    ],
  },
  {
    id: 'shopping-cart',
    label: 'E-Commerce',
    category: 'Business',
    tags: ['cart', 'retail', 'shop', 'store', 'buy', 'sales'],
    paths: [
      'M8 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
      'M19 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
      'M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12',
    ],
  },
  {
    id: 'shopping-bag',
    label: 'Retail',
    category: 'Business',
    tags: ['bag', 'product', 'merch', 'consumer', 'order'],
    paths: [
      'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z',
      'M3 6h18',
      'M16 10a4 4 0 0 1-8 0',
    ],
  },
  {
    id: 'package',
    label: 'Product',
    category: 'Business',
    tags: ['box', 'shipping', 'parcel', 'supply', 'inventory'],
    paths: [
      'M16.5 9.4 7.55 4.24',
      'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z',
      'M3.27 6.96 12 12.01l8.73-5.05',
      'M12 22.08V12',
    ],
  },
  {
    id: 'truck',
    label: 'Logistics',
    category: 'Business',
    tags: ['delivery', 'freight', 'supply-chain', 'transport', 'fleet'],
    paths: [
      'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2',
      'M15 18H9',
      'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14',
      'M17 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
      'M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
    ],
  },
  {
    id: 'megaphone',
    label: 'Marketing',
    category: 'Business',
    tags: ['campaign', 'announce', 'promo', 'ads', 'brand', 'pr'],
    paths: [
      'm3 11 18-5v12L3 14v-3Z',
      'M11.6 16.8a3 3 0 1 1-5.8-1.6',
    ],
  },

  // ── Analytics (10) ──
  {
    id: 'chart',
    label: 'Bar Chart',
    category: 'Analytics',
    tags: ['analytics', 'metrics', 'data', 'stats', 'report'],
    paths: ['M3 3v18h18', 'M18 17V9', 'M13 17V5', 'M8 17v-3'],
  },
  {
    id: 'trending',
    label: 'Growth',
    category: 'Analytics',
    tags: ['trend', 'up', 'scale', 'increase', 'roi', 'performance'],
    paths: ['m22 7-8.5 8.5-5-5L2 17', 'M16 7h6v6'],
  },
  {
    id: 'trending-down',
    label: 'Reduction',
    category: 'Analytics',
    tags: ['cost-cut', 'decrease', 'churn', 'risk', 'drop'],
    paths: ['m22 17-8.5-8.5-5 5L2 7', 'M16 17h6v-6'],
  },
  {
    id: 'pie-chart',
    label: 'Market Share',
    category: 'Analytics',
    tags: ['pie', 'donut', 'proportion', 'split', 'segment'],
    paths: [
      'M21.21 15.89A10 10 0 1 1 8 2.83',
      'M22 12A10 10 0 0 0 12 2v10Z',
    ],
  },
  {
    id: 'activity',
    label: 'Pulse',
    category: 'Analytics',
    tags: ['telemetry', 'live', 'health', 'monitor', 'heartbeat', 'signal'],
    paths: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  },
  {
    id: 'percent',
    label: 'Conversion',
    category: 'Analytics',
    tags: ['rate', 'ratio', 'discount', 'margin', 'percentage'],
    paths: [
      'M19 5 5 19',
      'M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
      'M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    ],
  },
  {
    id: 'gauge',
    label: 'Benchmark',
    category: 'Analytics',
    tags: ['speedometer', 'score', 'performance', 'index', 'meter'],
    paths: [
      'm12 14 4-4',
      'M3.34 19a10 10 0 1 1 17.32 0',
    ],
  },
  {
    id: 'search',
    label: 'Research',
    category: 'Analytics',
    tags: ['find', 'audit', 'discover', 'magnify', 'inspect'],
    paths: [
      'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
      'm21 21-4.3-4.3',
    ],
  },
  {
    id: 'eye',
    label: 'Visibility',
    category: 'Analytics',
    tags: ['view', 'impressions', 'watch', 'transparency', 'review'],
    paths: [
      'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z',
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    ],
  },
  {
    id: 'filter',
    label: 'Funnel',
    category: 'Analytics',
    tags: ['filter', 'pipeline', 'qualify', 'sort', 'narrow'],
    paths: ['M22 3H2l8 9.46V19l4 2v-8.54L22 3Z'],
  },

  // ── Tech (13) ──
  {
    id: 'cpu',
    label: 'System',
    category: 'Tech',
    tags: ['chip', 'processor', 'compute', 'hardware', 'ai', 'core'],
    paths: [
      'M6 6h12v12H6z',
      'M9 9h6v6H9z',
      'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4',
    ],
  },
  {
    id: 'database',
    label: 'Database',
    category: 'Tech',
    tags: ['storage', 'sql', 'data', 'warehouse', 'records'],
    paths: [
      'M12 8c4.42 0 8-1.34 8-3s-3.58-3-8-3-8 1.34-8 3 3.58 3 8 3Z',
      'M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5',
      'M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3',
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud',
    category: 'Tech',
    tags: ['saas', 'hosting', 'infra', 'aws', 'sync'],
    paths: [
      'M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z',
    ],
  },
  {
    id: 'server',
    label: 'Server',
    category: 'Tech',
    tags: ['backend', 'node', 'rack', 'cluster', 'infrastructure'],
    paths: [
      'M2 4h20a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
      'M2 14h20a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z',
      'M6 8h.01',
      'M6 18h.01',
    ],
  },
  {
    id: 'code',
    label: 'Code',
    category: 'Tech',
    tags: ['dev', 'engineering', 'api', 'software', 'programming'],
    paths: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'],
  },
  {
    id: 'terminal',
    label: 'Terminal',
    category: 'Tech',
    tags: ['cli', 'script', 'devops', 'console', 'command'],
    paths: ['m4 17 6-6-6-6', 'M12 19h8'],
  },
  {
    id: 'smartphone',
    label: 'Mobile',
    category: 'Tech',
    tags: ['phone', 'app', 'ios', 'android', 'device'],
    paths: [
      'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z',
      'M12 18h.01',
    ],
  },
  {
    id: 'laptop',
    label: 'Desktop',
    category: 'Tech',
    tags: ['web', 'computer', 'mac', 'dashboard', 'workspace'],
    paths: [
      'M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16',
    ],
  },
  {
    id: 'wifi',
    label: 'Network',
    category: 'Tech',
    tags: ['wireless', 'internet', 'iot', 'connect', 'signal'],
    paths: [
      'M12 20h.01',
      'M2 8.82a15 15 0 0 1 20 0',
      'M5 12.859a10 10 0 0 1 14 0',
      'M8.5 16.429a5 5 0 0 1 7 0',
    ],
  },
  {
    id: 'bot',
    label: 'AI Agent',
    category: 'Tech',
    tags: ['robot', 'automation', 'llm', 'chatbot', 'machine'],
    paths: [
      'M12 8V4H8',
      'M4 8h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z',
      'M2 14h2',
      'M20 14h2',
      'M15 13v2',
      'M9 13v2',
    ],
  },
  {
    id: 'shield',
    label: 'Shield',
    category: 'Tech',
    tags: ['security', 'protect', 'compliance', 'safe', 'trust'],
    paths: [
      'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
      'm9 12 2 2 4-4',
    ],
  },
  {
    id: 'lock',
    label: 'Security',
    category: 'Tech',
    tags: ['privacy', 'encrypt', 'auth', 'vault', 'secure'],
    paths: [
      'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
      'M7 11V7a5 5 0 0 1 10 0v4',
    ],
  },
  {
    id: 'key',
    label: 'Access',
    category: 'Tech',
    tags: ['key', 'token', 'permission', 'unlock', 'credentials'],
    paths: [
      'M7.5 19a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z',
      'm21 2-9.6 9.6',
      'm15.5 7.5 3 3L22 7l-3-3',
    ],
  },

  // ── People (10) ──
  {
    id: 'users',
    label: 'Team',
    category: 'People',
    tags: ['group', 'community', 'staff', 'customers', 'collab'],
    paths: [
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
      'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
      'M22 21v-2a4 4 0 0 0-3-3.87',
      'M16 3.13a4 4 0 0 1 0 7.75',
    ],
  },
  {
    id: 'user',
    label: 'Persona',
    category: 'People',
    tags: ['profile', 'customer', 'client', 'account', 'member'],
    paths: [
      'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2',
      'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    ],
  },
  {
    id: 'user-plus',
    label: 'Acquisition',
    category: 'People',
    tags: ['onboard', 'hire', 'signup', 'invite', 'new-user'],
    paths: [
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
      'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
      'M19 8v6',
      'M22 11h-6',
    ],
  },
  {
    id: 'heart',
    label: 'Loyalty',
    category: 'People',
    tags: ['love', 'retention', 'care', 'health', 'favorite'],
    paths: [
      'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
    ],
  },
  {
    id: 'message',
    label: 'Feedback',
    category: 'People',
    tags: ['chat', 'comment', 'support', 'interview', 'talk'],
    paths: [
      'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
    ],
  },
  {
    id: 'mail',
    label: 'Email',
    category: 'People',
    tags: ['newsletter', 'outreach', 'inbox', 'contact', 'message'],
    paths: [
      'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
      'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
    ],
  },
  {
    id: 'phone',
    label: 'Support',
    category: 'People',
    tags: ['call', 'sales', 'helpline', 'hotline', 'contact'],
    paths: [
      'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z',
    ],
  },
  {
    id: 'thumbs-up',
    label: 'Approval',
    category: 'People',
    tags: ['like', 'endorse', 'nps', 'positive', 'agree'],
    paths: [
      'M7 10v12',
      'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z',
    ],
  },
  {
    id: 'graduation-cap',
    label: 'Learning',
    category: 'People',
    tags: ['education', 'training', 'academy', 'school', 'course'],
    paths: [
      'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0Z',
      'M22 10v6',
      'M6 12.5V16a6 3 0 0 0 12 0v-3.5',
    ],
  },
  {
    id: 'book',
    label: 'Playbook',
    category: 'People',
    tags: ['guide', 'docs', 'manual', 'knowledge', 'wiki'],
    paths: [
      'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2Z',
      'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7Z',
    ],
  },

  // ── Process (13) ──
  {
    id: 'layers',
    label: 'Layers',
    category: 'Process',
    tags: ['architecture', 'stack', 'tiers', 'structure', 'modular'],
    paths: [
      'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z',
      'm22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65',
      'm22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65',
    ],
  },
  {
    id: 'zap',
    label: 'Velocity',
    category: 'Process',
    tags: ['fast', 'lightning', 'automation', 'power', 'instant'],
    paths: ['M13 2 3 14h9l-1 8 10-12h-9l1-8Z'],
  },
  {
    id: 'check',
    label: 'Verified',
    category: 'Process',
    tags: ['done', 'complete', 'success', 'qa', 'approved'],
    paths: [
      'M22 11.08V12a10 10 0 1 1-5.93-9.14',
      'M22 4 12 14.01l-3-3',
    ],
  },
  {
    id: 'clock',
    label: 'Schedule',
    category: 'Process',
    tags: ['time', 'deadline', 'sprint', 'duration', 'sla'],
    paths: [
      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
      'M12 6v6l4 2',
    ],
  },
  {
    id: 'calendar',
    label: 'Roadmap',
    category: 'Process',
    tags: ['date', 'quarter', 'plan', 'event', 'timeline'],
    paths: [
      'M8 2v4',
      'M16 2v4',
      'M3 4h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
      'M3 10h18',
    ],
  },
  {
    id: 'repeat',
    label: 'Iteration',
    category: 'Process',
    tags: ['cycle', 'loop', 'agile', 'sync', 'refresh'],
    paths: [
      'm17 2 4 4-4 4',
      'M3 11v-1a4 4 0 0 1 4-4h14',
      'm7 22-4-4 4-4',
      'M21 13v1a4 4 0 0 1-4 4H3',
    ],
  },
  {
    id: 'git-branch',
    label: 'Workflow',
    category: 'Process',
    tags: ['branch', 'split', 'version', 'deploy', 'flow'],
    paths: [
      'M6 3v12',
      'M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
      'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
      'M18 9a9 9 0 0 1-9 9',
    ],
  },
  {
    id: 'clipboard',
    label: 'Checklist',
    category: 'Process',
    tags: ['tasks', 'audit', 'sop', 'requirements', 'brief'],
    paths: [
      'M8 2h8a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z',
      'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
      'm9 14 2 2 4-4',
    ],
  },
  {
    id: 'settings',
    label: 'Operations',
    category: 'Process',
    tags: ['gear', 'config', 'engine', 'system', 'ops'],
    paths: [
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
    ],
  },
  {
    id: 'sliders',
    label: 'Optimize',
    category: 'Process',
    tags: ['tune', 'adjust', 'control', 'calibrate', 'parameters'],
    paths: [
      'M4 21v-7',
      'M4 10V3',
      'M12 21v-9',
      'M12 8V3',
      'M20 21v-5',
      'M20 12V3',
      'M2 14h4',
      'M10 8h4',
      'M18 16h4',
    ],
  },
  {
    id: 'wrench',
    label: 'Build',
    category: 'Process',
    tags: ['tool', 'fix', 'maintain', 'craft', 'support'],
    paths: [
      'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z',
    ],
  },
  {
    id: 'send',
    label: 'Delivery',
    category: 'Process',
    tags: ['ship', 'publish', 'plane', 'dispatch', 'launch'],
    paths: ['m22 2-7 20-4-9-9-4Z', 'M22 2 11 13'],
  },
  {
    id: 'puzzle',
    label: 'Integration',
    category: 'Process',
    tags: ['plugin', 'connect', 'module', 'fit', 'ecosystem'],
    paths: [
      'M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z',
    ],
  },

  // ── Design (10) ──
  {
    id: 'star',
    label: 'Excellence',
    category: 'Design',
    tags: ['quality', 'rating', 'featured', 'highlight', 'top'],
    paths: [
      'm12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z',
    ],
  },
  {
    id: 'pen-tool',
    label: 'Vector Design',
    category: 'Design',
    tags: ['pen', 'bezier', 'figma', 'illustrate', 'craft', 'ui'],
    paths: [
      'm12 19 7-7 3 3-7 7-3-3Z',
      'm18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5Z',
      'm2 2 7.586 7.586',
      'M11 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    ],
  },
  {
    id: 'palette',
    label: 'Brand Style',
    category: 'Design',
    tags: ['color', 'paint', 'art', 'theme', 'identity'],
    paths: [
      'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8Z',
      'M13.5 6.5h.01',
      'M17.5 10.5h.01',
      'M8.5 7.5h.01',
      'M6.5 12.5h.01',
    ],
  },
  {
    id: 'layout',
    label: 'Wireframe',
    category: 'Design',
    tags: ['grid', 'template', 'ui', 'bento', 'interface'],
    paths: [
      'M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z',
      'M3 9h18',
      'M9 21V9',
    ],
  },
  {
    id: 'image',
    label: 'Visuals',
    category: 'Design',
    tags: ['photo', 'media', 'gallery', 'asset', 'creative'],
    paths: [
      'M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z',
      'M9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
      'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21',
    ],
  },
  {
    id: 'video',
    label: 'Video',
    category: 'Design',
    tags: ['film', 'demo', 'stream', 'motion', 'content'],
    paths: [
      'm22 8-6 4 6 4V8Z',
      'M2 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
    ],
  },
  {
    id: 'camera',
    label: 'Capture',
    category: 'Design',
    tags: ['photo', 'snapshot', 'studio', 'shoot', 'lens'],
    paths: [
      'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z',
      'M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    ],
  },
  {
    id: 'mic',
    label: 'Podcast',
    category: 'Design',
    tags: ['audio', 'voice', 'speak', 'interview', 'pitch'],
    paths: [
      'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z',
      'M19 10v2a7 7 0 0 1-14 0v-2',
      'M12 19v3',
    ],
  },
  {
    id: 'bookmark',
    label: 'Bookmark',
    category: 'Design',
    tags: ['save', 'pin', 'library', 'favorite', 'curate'],
    paths: ['m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z'],
  },
  {
    id: 'tag',
    label: 'Label',
    category: 'Design',
    tags: ['price', 'category', 'badge', 'taxonomy', 'offer'],
    paths: [
      'M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z',
      'M7 7h.01',
    ],
  },

  // ── Nature & Global (10) ──
  {
    id: 'globe',
    label: 'Global',
    category: 'Nature',
    tags: ['world', 'international', 'web', 'scale', 'earth'],
    paths: [
      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
      'M2 12h20',
      'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z',
    ],
  },
  {
    id: 'map-pin',
    label: 'Location',
    category: 'Nature',
    tags: ['place', 'region', 'local', 'geo', 'hub'],
    paths: [
      'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z',
      'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    ],
  },
  {
    id: 'leaf',
    label: 'Sustainability',
    category: 'Nature',
    tags: ['eco', 'green', 'esg', 'organic', 'climate'],
    paths: [
      'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z',
      'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
    ],
  },
  {
    id: 'sun',
    label: 'Energy',
    category: 'Nature',
    tags: ['solar', 'bright', 'day', 'clarity', 'clean'],
    paths: [
      'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
      'M12 2v2',
      'M12 20v2',
      'm4.93 4.93 1.41 1.41',
      'm17.66 17.66 1.41 1.41',
      'M2 12h2',
      'M20 12h2',
      'm6.34 17.66-1.41 1.41',
      'm19.07 4.93-1.41 1.41',
    ],
  },
  {
    id: 'moon',
    label: 'Night',
    category: 'Nature',
    tags: ['dark', 'sleep', 'calm', 'lunar', 'phase'],
    paths: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z'],
  },
  {
    id: 'droplet',
    label: 'Water',
    category: 'Nature',
    tags: ['liquid', 'pure', 'flow', 'resource', 'clean'],
    paths: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0Z'],
  },
  {
    id: 'wind',
    label: 'Airflow',
    category: 'Nature',
    tags: ['breeze', 'clean', 'renewable', 'motion', 'fast'],
    paths: [
      'M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2',
      'M9.6 4.6A2 2 0 1 1 11 8H2',
      'M12.6 19.4A2 2 0 1 0 14 16H2',
    ],
  },
  {
    id: 'home',
    label: 'Home',
    category: 'Nature',
    tags: ['house', 'base', 'real-estate', 'dashboard', 'core'],
    paths: [
      'm3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
      'M9 22V12h6v10',
    ],
  },
  {
    id: 'anchor',
    label: 'Stability',
    category: 'Nature',
    tags: ['foundation', 'ground', 'steady', 'core', 'maritime'],
    paths: [
      'M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
      'M12 22V8',
      'M5 12H2a10 10 0 0 0 20 0h-3',
    ],
  },
  {
    id: 'alert',
    label: 'Risk Alert',
    category: 'Nature',
    tags: ['warning', 'caution', 'issue', 'priority', 'attention'],
    paths: [
      'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z',
      'M12 9v4',
      'M12 17h.01',
    ],
  },
];

const ICON_MAP = new Map<IconId, VectorIconDef>(
  VECTOR_ICONS.map((icon) => [icon.id, icon])
);

/**
 * Renders an inline, pure SVG vector icon centered at (cx, cy) with given size, paint, and stroke width.
 * Supports built-in 80+ icons AND uploaded .svg icons with 5-color rule enforcement:
 * - <= 1 color (monochrome): applies active paint (solid/linear/radial) & stroke thickness seamlessly.
 * - 2..5 colors: recolorable via per-swatch colorOverrides (or preserves detected palette by default).
 * - > 5 colors: locked complex illustration — preserves original multi-color SVG artwork untouched.
 */
export function renderSvgIcon(
  id: IconId,
  cx: number,
  cy: number,
  size: number,
  color: string,
  strokeWidth = 2.1,
  customIcon?: CustomIconData | null
): string {
  const sw = Math.max(0.75, Math.min(4.5, Number.isFinite(strokeWidth) ? strokeWidth : 2.1));

  if (customIcon && customIcon.innerSvg) {
    const vw = Math.max(1, customIcon.viewBoxWidth || 24);
    const vh = Math.max(1, customIcon.viewBoxHeight || 24);
    const scale = Math.min(size / vw, size / vh);
    const tx = cx - (vw * scale) / 2;
    const ty = cy - (vh * scale) / 2;
    const normalizedSw = (sw * (Math.max(vw, vh) / 24)).toFixed(2);

    // Complex illustration (> 5 colors): preserve original artwork untouched!
    if (customIcon.isRecolorable === false) {
      return `<g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${customIcon.innerSvg}</g>`;
    }

    // 2..5 color recolorable SVG: apply custom swatch overrides if provided, otherwise keep detected colors
    if ((customIcon.colorCount ?? 0) >= 2) {
      const mapped = applySvgColorMap(
        customIcon.innerSvg,
        customIcon.detectedColors ?? [],
        customIcon.colorOverrides
      ).replace(/__DYNAMIC_SW__/g, normalizedSw);
      return `<g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${mapped}</g>`;
    }

    // 0..1 color monochrome SVG: dynamically apply active Icon Paint & Stroke Width
    const recolored = customIcon.innerSvg
      .replace(/currentColor/g, color)
      .replace(/__DYNAMIC_SW__/g, normalizedSw);
    const groupStrokeAttrs = customIcon.hasStroke
      ? ` fill="none" stroke="${color}" stroke-width="${normalizedSw}" stroke-linecap="round" stroke-linejoin="round"`
      : ` fill="${color}"`;
    return `<g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})" color="${color}"${groupStrokeAttrs}>${recolored}</g>`;
  }

  const def = ICON_MAP.get(id) ?? VECTOR_ICONS[0];
  const scale = size / 24;
  const tx = (cx - size / 2).toFixed(2);
  const ty = (cy - size / 2).toFixed(2);
  const pathsMarkup = def.paths.map((d) => `<path d="${d}" />`).join('');

  return `<g transform="translate(${tx}, ${ty}) scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${pathsMarkup}</g>`;
}
