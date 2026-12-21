export interface Theme {
  primaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
  borderRadius?: string;
  name?: string;
  logoUrl?: string;
}

export interface WidgetConfig {
  workspace: string;
  userToken: string;
  apiUrl?: string;
  wsUrl?: string;
  theme?: Theme;
  locale?: string;
  greeting?: string;
  suggestedQuestions?: string[];
  position?: 'bottom-right' | 'bottom-left';
}

export interface WidgetAPI {
  init(config: WidgetConfig): WidgetAPI;
  open(): void;
  close(): void;
  destroy(): void;
  on(event: string, callback: (...args: unknown[]) => void): WidgetAPI;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: Citation[];
  createdAt: Date;
  isStreaming?: boolean;
}

export interface Citation {
  source: string;
  content: string;
}

export interface Conversation {
  id: string;
  messages: Message[];
  status: 'active' | 'handoff' | 'closed';
}
