/* Shared client-side view models. Fields are optional where the API may
   omit them so pages stay resilient to small backend changes. */

export type Level = 'beginner' | 'elementary' | 'intermediate' | 'advanced';

export type Course = {
  id: number;
  slug: string;
  title: string;
  level: string;
  description: string;
  icon?: string;
  accent?: string;
  lessons?: LessonSummary[];
  total_lessons?: number;
  completed_lessons?: number;
  completed?: number;
  progress?: number;
};

export type LessonSummary = {
  id: number;
  slug: string;
  title: string;
  level: string;
  skill?: string;
  duration_min?: number;
  summary?: string;
  completed?: boolean;
  score?: number;
};

export type LessonDetail = LessonSummary & {
  course_title?: string;
  content?: {
    objectives?: string[];
    explanation?: string;
    examples?: { english: string; note?: string }[];
    phrases?: { phrase: string; meaning: string }[];
    practice?: string[];
    tips?: string[];
  };
  quiz?: { id: number; title: string; questions?: unknown[] };
};

export type VocabularyWord = {
  id: number;
  word: string;
  meaning: string;
  phonetic?: string;
  example?: string;
  translations?: Record<string, string> | string;
  synonyms?: string[] | string;
  antonyms?: string[] | string;
  level?: string;
  category?: string;
  saved?: boolean;
};

export type Scenario = {
  id: number;
  slug: string;
  title: string;
  level: string;
  description: string;
  prompt: string;
  follow_ups?: string[] | string;
  icon?: string;
};

export type GrammarIssue = {
  type?: string;
  wrong?: string;
  fix?: string;
  note?: string;
  original?: string;
  corrected?: string;
  explanation?: string;
};

export type GrammarResult = {
  original: string;
  corrected: string;
  improved?: string;
  explanation?: string;
  issues?: GrammarIssue[];
  examples?: string[];
  source?: 'ai' | 'rules';
  notice?: string;
};

export type TutorMessage = {
  id?: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  corrections?: GrammarIssue[] | string;
  created_at?: string;
};

export type Conversation = {
  id: number;
  mode: string;
  title: string;
  updated_at?: string;
  messages?: TutorMessage[];
};

export type Achievement = {
  code: string;
  title: string;
  description: string;
  icon?: string;
  earned?: boolean;
  earned_at?: string;
};

export type ProgressData = {
  totals?: {
    lessons_completed?: number;
    speaking_sessions?: number;
    words_learned?: number;
    grammar_checks?: number;
    minutes?: number;
    xp?: number;
    streak?: number;
    longest_streak?: number;
  };
  weekly?: { day: string; minutes: number; xp?: number }[];
  monthly?: { week: string; minutes: number }[];
  skills?: Record<string, number>;
  recent?: { label: string; detail: string; date: string }[];
};
