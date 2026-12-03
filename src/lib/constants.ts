export const LANGUAGES = [
  { value: 'telugu', label: 'Telugu', native: 'తెలుగు' },
  { value: 'hindi', label: 'Hindi', native: 'हिन्दी' },
  { value: 'tamil', label: 'Tamil', native: 'தமிழ்' },
  { value: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { value: 'malayalam', label: 'Malayalam', native: 'മലയാളം' },
  { value: 'english', label: 'English', native: 'English' },
] as const;

export const LEVELS = [
  { value: 'beginner', label: 'Beginner', hint: 'I know a few words' },
  { value: 'elementary', label: 'Elementary', hint: 'I can make simple sentences' },
  { value: 'intermediate', label: 'Intermediate', hint: 'I can hold a basic conversation' },
  { value: 'advanced', label: 'Advanced', hint: 'I want polish and fluency' },
] as const;

export const GOALS = [
  { value: 'speak_fluently', label: 'Speak fluently', icon: '🗣️' },
  { value: 'improve_grammar', label: 'Improve grammar', icon: '📝' },
  { value: 'improve_pronunciation', label: 'Improve pronunciation', icon: '🔊' },
  { value: 'improve_vocabulary', label: 'Improve vocabulary', icon: '📚' },
  { value: 'interview_prep', label: 'Prepare for interviews', icon: '💼' },
] as const;

export const DAILY_MINUTES = [
  { value: 5, label: '5 minutes' },
  { value: 10, label: '10 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
] as const;

export const TUTOR_MODES = [
  { value: 'teacher', label: 'Friendly teacher', hint: 'Nova teaches and corrects gently' },
  { value: 'speaking', label: 'Speaking partner', hint: 'Natural conversation practice' },
  { value: 'grammar', label: 'Grammar teacher', hint: 'Focus on accuracy and rules' },
  { value: 'interview', label: 'Interview coach', hint: 'Job interview questions' },
] as const;

export function labelForLanguage(value?: string): string {
  return LANGUAGES.find((language) => language.value === value)?.label ?? 'English';
}

export function labelForLevel(value?: string): string {
  return LEVELS.find((level) => level.value === value)?.label ?? 'Beginner';
}

export function labelForGoal(value?: string): string {
  return GOALS.find((goal) => goal.value === value)?.label ?? 'Speak fluently';
}

export function labelForMode(value?: string): string {
  return TUTOR_MODES.find((mode) => mode.value === value)?.label ?? 'Friendly teacher';
}
