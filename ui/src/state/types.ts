export type EdgeType = 'normal' | 'global_nav';

export interface FlowStep {
  node_id: string;
  url: string;
  title: string | null;
  depth: number;
  is_global_nav: boolean;
}

export interface LinearFlow {
  id: string;
  steps: FlowStep[];
}

export interface FlowNode {
  id: string;
  url: string;
  title: string | null;
  is_global_nav: boolean;
}

export interface FlowEdge {
  id: string | null;
  source: string;
  target: string;
  label: string | null;
  type: EdgeType;
}

export interface CrawlStats {
  pages_visited: number;
  edges: number;
  max_depth_reached: number;
}

export interface CrawlResponse {
  nodes: FlowNode[];
  edges: FlowEdge[];
  stats: CrawlStats;
  flows: LinearFlow[];
}

