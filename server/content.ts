import type Database from 'better-sqlite3';

/* ------------------------------------------------------------------ *
 * Original Nova English AI learning content.
 * All lessons, vocabulary and practice material are written for this app.
 * ------------------------------------------------------------------ */

type QuizQuestion = { q: string; options: string[]; answer: number };

type LessonSeed = {
  slug: string;
  title: string;
  level: string;
  skill: string;
  duration_min: number;
  summary: string;
  sections: { heading: string; body: string; examples?: string[] }[];
  practice: { prompt: string; sample: string };
  quiz: { title: string; questions: QuizQuestion[] };
};

type CourseSeed = {
  slug: string;
  title: string;
  level: string;
  description: string;
  icon: string;
  accent: string;
  lessons: LessonSeed[];
};

export const courses: CourseSeed[] = [
  {
    slug: 'beginner-first-steps',
    title: 'First Steps in English',
    level: 'beginner',
    description: 'Greetings, everyday words, simple sentences and your first self introduction.',
    icon: 'Sparkles',
    accent: 'nova',
    lessons: [
      {
        slug: 'greetings-and-introductions',
        title: 'Greetings & Introductions',
        level: 'beginner',
        skill: 'speaking',
        duration_min: 7,
        summary: 'Say hello, ask how someone is, and introduce yourself with confidence.',
        sections: [
          {
            heading: 'Formal and friendly greetings',
            body: 'Use "Good morning" before 12 pm, "Good afternoon" until about 5 pm and "Good evening" after that. With friends you can simply say "Hi" or "Hey". "Hello" works at any time of the day.',
            examples: [
              'Good morning, sir. How are you?',
              'Hi Priya! Nice to see you.',
              'Good evening, everyone.',
            ],
          },
          {
            heading: 'Answering "How are you?"',
            body: 'In English, "How are you?" is a friendly question, not a medical report. Answer briefly and return the question: "I am fine, thank you. And you?"',
            examples: ['I am good, thanks. How about you?', 'I am doing well, thank you.'],
          },
          {
            heading: 'Introducing yourself',
            body: 'Use this order: name, place, work or study. Keep it short and smile.',
            examples: [
              'My name is Ravi. I am from Hyderabad.',
              'I am Anjali. I study B.Tech in Warangal.',
            ],
          },
        ],
        practice: {
          prompt: 'Introduce yourself in three sentences: your name, your city, and what you do.',
          sample: 'Hello! My name is Ravi. I am from Hyderabad. I am a college student.',
        },
        quiz: {
          title: 'Greetings check',
          questions: [
            {
              q: 'It is 9 am. Which greeting is best for your teacher?',
              options: ['Good night', 'Good morning', 'Good evening'],
              answer: 1,
            },
            {
              q: 'Someone asks "How are you?". A natural answer is:',
              options: ['I am fine, thank you.', 'I am 22 years old.', 'Yes, I am.'],
              answer: 0,
            },
            {
              q: 'Which sentence introduces your city?',
              options: ['I am from Chennai.', 'I am fine.', 'I like tea.'],
              answer: 0,
            },
          ],
        },
      },
      {
        slug: 'everyday-vocabulary',
        title: 'Everyday Words',
        level: 'beginner',
        skill: 'vocabulary',
        duration_min: 8,
        summary: 'High-frequency words for home, college, travel and food.',
        sections: [
          {
            heading: 'Words you will use daily',
            body: 'Start with nouns you can see around you. Learn five words a day and use each one in a sentence. A word is only yours when you can use it.',
            examples: ['water, bottle, bus, ticket, market', 'kitchen, homework, friend, teacher, morning'],
          },
          {
            heading: 'Useful small verbs',
            body: 'Verbs carry the action. Master these: go, come, eat, drink, buy, take, give, need, want, like.',
            examples: ['I need a ticket.', 'She wants tea.', 'We go to college by bus.'],
          },
          {
            heading: 'Build a word web',
            body: 'Connect a new word to what you already know. "Bus" links to ticket, driver, stop, travel, journey.',
            examples: ['I take the bus at the stop near my house.', 'The driver gave me a ticket.'],
          },
        ],
        practice: {
          prompt: 'Use these three words in one short paragraph: market, buy, evening.',
          sample: 'In the evening I go to the market. I buy vegetables and fruit for my family.',
        },
        quiz: {
          title: 'Everyday words',
          questions: [
            { q: 'Which word means "a place to buy things"?', options: ['Market', 'Morning', 'Ticket'], answer: 0 },
            { q: 'Choose the correct verb: I ___ tea every morning.', options: ['drink', 'drinks', 'drinking'], answer: 0 },
            { q: 'Which sentence is correct?', options: ['I need a ticket.', 'I need ticket a.', 'I needing ticket.'], answer: 0 },
          ],
        },
      },
      {
        slug: 'simple-sentences',
        title: 'Simple Sentences',
        level: 'beginner',
        skill: 'grammar',
        duration_min: 8,
        summary: 'Subject + verb + object: the engine of English.',
        sections: [
          {
            heading: 'The three-part sentence',
            body: 'English sentences usually follow subject + verb + object. "I (subject) eat (verb) rice (object)." Put the doer first, then the action, then the receiver.',
            examples: ['She reads a book.', 'We play cricket.', 'He drinks milk.'],
          },
          {
            heading: 'Add one detail',
            body: 'Once the base sentence is correct, add where, when or how. Keep the order: subject, verb, object, place, time.',
            examples: ['She reads a book in the library every evening.', 'We play cricket in the park on Sundays.'],
          },
          {
            heading: 'Common beginner mistake',
            body: 'Do not drop "am/is/are". "I happy" becomes "I am happy". "He teacher" becomes "He is a teacher".',
            examples: ['I am tired.', 'They are students.', 'She is a teacher.'],
          },
        ],
        practice: {
          prompt: 'Write four simple sentences about your morning. Use am/is/are at least once.',
          sample: 'I wake up at 7 am. I am a student. I drink tea. I go to college by bus.',
        },
        quiz: {
          title: 'Sentence order',
          questions: [
            { q: 'Choose the correct sentence.', options: ['He is a doctor.', 'He a doctor.', 'He doctor is.'], answer: 0 },
            { q: 'Where does the object usually go?', options: ['After the verb', 'Before the subject', 'At the end only'], answer: 0 },
            { q: 'Fix this: "They students."', options: ['They are students.', 'They student.', 'Are they students.'], answer: 0 },
          ],
        },
      },
      {
        slug: 'self-introduction',
        title: 'Introduce Yourself',
        level: 'beginner',
        skill: 'speaking',
        duration_min: 9,
        summary: 'A ready-to-use 40-second introduction for college, work and interviews.',
        sections: [
          {
            heading: 'The four-part formula',
            body: 'Name, background, strength, goal. Practise until it feels natural rather than memorised.',
            examples: [
              'My name is Manu. I am from Vijayawada and I am studying mechanical engineering.',
              'I enjoy fixing machines, so I joined a workshop last year.',
              'I want to become a design engineer in the next two years.',
            ],
          },
          {
            heading: 'Useful connecting words',
            body: 'Connect your sentences with "and", "because", "so" and "also" so your introduction flows.',
            examples: ['I like coding because it is creative.', 'I also enjoy teaching my friends.'],
          },
          {
            heading: 'Finish with a question',
            body: 'End with a friendly question to keep the conversation going: "What about you?"',
            examples: ['That is a little about me. What about you?'],
          },
        ],
        practice: {
          prompt: 'Record a 40-second self introduction using the four-part formula.',
          sample:
            'Hello, my name is Manu. I am from Vijayawada and I study mechanical engineering. I like solving problems, so I practise design every week. My goal is to become a design engineer.',
        },
        quiz: {
          title: 'Introduction check',
          questions: [
            { q: 'Which order works best?', options: ['Name, background, strength, goal', 'Goal, name, age', 'Name only'], answer: 0 },
            { q: 'Which word connects a reason?', options: ['because', 'but', 'or'], answer: 0 },
            { q: 'A friendly way to end your introduction is:', options: ['What about you?', 'Goodbye forever.', 'Nothing.'], answer: 0 },
          ],
        },
      },
    ],
  },
  {
    slug: 'elementary-confidence',
    title: 'Building Confidence',
    level: 'elementary',
    description: 'Tenses, questions, daily conversations and joining ideas smoothly.',
    icon: 'Layers',
    accent: 'mint',
    lessons: [
      {
        slug: 'three-tenses',
        title: 'Present, Past, Future',
        level: 'elementary',
        skill: 'grammar',
        duration_min: 10,
        summary: 'Say when something happens without hesitating.',
        sections: [
          {
            heading: 'Present simple',
            body: 'Use the base verb for I, you, we, they. Add -s for he, she, it. Use it for habits and facts.',
            examples: ['I work in a bank.', 'She works in a bank.', 'Water boils at 100 degrees.'],
          },
          {
            heading: 'Past simple',
            body: 'Regular verbs take -ed. Irregular verbs change: go → went, eat → ate, buy → bought. Use "did not + base verb" for negatives.',
            examples: ['I visited my uncle yesterday.', 'She went to Delhi last week.', 'I did not see the message.'],
          },
          {
            heading: 'Future',
            body: 'Use "will + base verb" for decisions and predictions, and "going to" for plans.',
            examples: ['I will call you tonight.', 'We are going to start a new course on Monday.'],
          },
        ],
        practice: {
          prompt: 'Write one sentence about yesterday, one about today and one about tomorrow.',
          sample: 'Yesterday I studied for my exam. Today I am practising English. Tomorrow I will meet my friend.',
        },
        quiz: {
          title: 'Tense check',
          questions: [
            { q: 'She ___ to college every day.', options: ['go', 'goes', 'going'], answer: 1 },
            { q: 'I ___ my homework yesterday.', options: ['finish', 'finished', 'will finish'], answer: 1 },
            { q: 'We ___ start a new lesson tomorrow.', options: ['will', 'did', 'was'], answer: 0 },
          ],
        },
      },
      {
        slug: 'asking-questions',
        title: 'Asking Questions',
        level: 'elementary',
        skill: 'speaking',
        duration_min: 9,
        summary: 'Yes/no questions and WH questions with the right word order.',
        sections: [
          {
            heading: 'Yes/no questions',
            body: 'Put the helping verb first: do/does/did, am/is/are, have/has, can/will.',
            examples: ['Do you speak English?', 'Does he live in Chennai?', 'Can you help me?'],
          },
          {
            heading: 'WH questions',
            body: 'WH word + helping verb + subject + main verb. Keep that order.',
            examples: ['Where do you work?', 'Why did she leave early?', 'How can I improve my English?'],
          },
          {
            heading: 'Polite question forms',
            body: 'Add "Could you" or "Would you mind" for polite requests.',
            examples: ['Could you repeat that, please?', 'Would you mind speaking a little slower?'],
          },
        ],
        practice: {
          prompt: 'Ask five questions you would use on the first day at a new college.',
          sample: 'Where is the library? Who is our class teacher? What time does the class start?',
        },
        quiz: {
          title: 'Question forms',
          questions: [
            { q: 'Choose the correct question.', options: ['Where do you live?', 'Where you live?', 'Where living you?'], answer: 0 },
            { q: '___ he work here?', options: ['Do', 'Does', 'Is'], answer: 1 },
            { q: 'Polite request:', options: ['Could you help me?', 'Help me now.', 'You help?'], answer: 0 },
          ],
        },
      },
      {
        slug: 'daily-conversations',
        title: 'Daily Conversations',
        level: 'elementary',
        skill: 'speaking',
        duration_min: 10,
        summary: 'Shop, travel and order food with short, natural phrases.',
        sections: [
          {
            heading: 'At a shop',
            body: 'Ask for what you need and confirm the price politely.',
            examples: ['How much is this shirt?', 'Do you have this in a larger size?', 'Can I pay by card?'],
          },
          {
            heading: 'Ordering food',
            body: 'Use "I would like" instead of "I want" for a softer tone.',
            examples: ['I would like one masala dosa, please.', 'Could we get the bill, please?'],
          },
          {
            heading: 'Travel and directions',
            body: 'Ask for the destination and confirm the platform or stop.',
            examples: ['Which platform does the train to Guntur leave from?', 'Is this the right bus for the market?'],
          },
        ],
        practice: {
          prompt: 'Role-play ordering food for two people and asking for the bill.',
          sample: 'I would like two veg meals and one bottle of water, please. Could we get the bill?',
        },
        quiz: {
          title: 'Everyday situations',
          questions: [
            { q: 'Which is more polite?', options: ['I would like a coffee, please.', 'Give coffee.', 'Coffee!'], answer: 0 },
            { q: 'Ask about price:', options: ['How much is this?', 'How many this?', 'What cost?'], answer: 0 },
            { q: 'Ask for the bill:', options: ['Could we get the bill, please?', 'Bill now.', 'I want bill.'], answer: 0 },
          ],
        },
      },
      {
        slug: 'joining-ideas',
        title: 'Joining Ideas',
        level: 'elementary',
        skill: 'grammar',
        duration_min: 9,
        summary: 'Use and, but, because and although to sound natural.',
        sections: [
          {
            heading: 'Adding and contrasting',
            body: '"And" adds information, "but" contrasts it, "because" gives a reason.',
            examples: ['I like tea and coffee.', 'I like tea, but I prefer coffee.', 'I drink tea because it helps me focus.'],
          },
          {
            heading: 'Although and however',
            body: '"Although" joins two clauses. "However" starts a new sentence and takes a comma.',
            examples: ['Although it was raining, we went out.', 'It was raining. However, we went out.'],
          },
          {
            heading: 'Keep sentences short',
            body: 'Two clear sentences are better than one long confusing sentence. Aim for 12 to 18 words.',
            examples: ['I studied hard, so I passed the exam.', 'She was tired, so she went to bed early.'],
          },
        ],
        practice: {
          prompt: 'Join these ideas: "I was tired." "I finished my work." Use a connector.',
          sample: 'Although I was tired, I finished my work.',
        },
        quiz: {
          title: 'Connectors',
          questions: [
            { q: 'Choose the reason connector.', options: ['because', 'but', 'or'], answer: 0 },
            { q: '___ it was late, we kept practising.', options: ['Although', 'Because', 'So'], answer: 0 },
            { q: 'Best sentence:', options: ['I was tired, so I slept early.', 'I was tired so I sleeping early.', 'Tired I was, early slept.'], answer: 0 },
          ],
        },
      },
    ],
  },
  {
    slug: 'intermediate-fluency',
    title: 'Fluent Conversations',
    level: 'intermediate',
    description: 'Keep conversations alive, tell stories and use richer vocabulary.',
    icon: 'MessageCircle',
    accent: 'sun',
    lessons: [
      {
        slug: 'keep-talking',
        title: 'Keeping a Conversation Alive',
        level: 'intermediate',
        skill: 'speaking',
        duration_min: 11,
        summary: 'React, add detail and ask follow-up questions.',
        sections: [
          {
            heading: 'React before you answer',
            body: 'Short reactions show you are listening: "Really?", "That sounds great", "I see what you mean".',
            examples: ['That sounds interesting! How did you start?', 'Really? I did not know that.'],
          },
          {
            heading: 'Add detail with the 3W trick',
            body: 'After every answer, add what, why or how. It turns a two-word answer into a conversation.',
            examples: ['I like cricket. I play every Sunday with my cousins because it keeps me active.'],
          },
          {
            heading: 'Ask follow-up questions',
            body: 'Follow-ups keep the other person talking and give you thinking time.',
            examples: ['What made you choose that field?', 'How long have you been learning English?'],
          },
        ],
        practice: {
          prompt: 'Answer with detail: "What did you do last weekend?"',
          sample: 'I visited my grandparents in the village. We cooked together and I helped my grandfather with his garden.',
        },
        quiz: {
          title: 'Conversation flow',
          questions: [
            { q: 'Best reaction to surprising news:', options: ['Really? Tell me more.', 'Okay.', 'Nothing.'], answer: 0 },
            { q: 'A follow-up question is:', options: ['How did that happen?', 'Good.', 'Yes.'], answer: 0 },
            { q: 'Adding detail makes answers:', options: ['Longer and more natural', 'Confusing', 'Wrong'], answer: 0 },
          ],
        },
      },
      {
        slug: 'storytelling',
        title: 'Telling Stories',
        level: 'intermediate',
        skill: 'speaking',
        duration_min: 12,
        summary: 'Structure a story with setting, problem and result.',
        sections: [
          {
            heading: 'Set the scene',
            body: 'Start with time, place and people. Use past continuous for the background.',
            examples: ['Last December, I was travelling to Bengaluru on a night bus.'],
          },
          {
            heading: 'The problem',
            body: 'Every story needs tension. Use past simple for the main events.',
            examples: ['Suddenly the bus stopped. The driver said the engine had failed.'],
          },
          {
            heading: 'The result and feeling',
            body: 'Finish with what happened and how you felt. Use "in the end", "finally" or "luckily".',
            examples: ['Luckily, another bus arrived after an hour. We reached home safely.'],
          },
        ],
        practice: {
          prompt: 'Tell a 60-second story about a day when something went wrong and then got better.',
          sample: 'Last month I missed my bus. I was worried about my exam. Luckily a friend was passing by and gave me a lift.',
        },
        quiz: {
          title: 'Story structure',
          questions: [
            { q: 'Background of a story often uses:', options: ['past continuous', 'future perfect', 'present simple only'], answer: 0 },
            { q: 'Main events usually use:', options: ['past simple', 'present continuous', 'will'], answer: 0 },
            { q: 'Which phrase ends a story?', options: ['In the end, ...', 'Firstly, ...', 'For example, ...'], answer: 0 },
          ],
        },
      },
      {
        slug: 'listening-details',
        title: 'Listening for Details',
        level: 'intermediate',
        skill: 'listening',
        duration_min: 10,
        summary: 'Catch names, numbers and intentions in fast speech.',
        sections: [
          {
            heading: 'Listen for the shape',
            body: 'Do not translate every word. Catch the topic, then the key details: who, when, how much.',
            examples: ['Topic: appointment. Details: Tuesday, 4 pm, Dr Rao.'],
          },
          {
            heading: 'Numbers and dates',
            body: 'Practise pairs that sound similar: thirteen/thirty, fifteen/fifty, 4.15 vs 4.50.',
            examples: ['The meeting is at a quarter past four on the fifteenth.'],
          },
          {
            heading: 'Connected speech',
            body: 'Native speakers join words: "What do you" sounds like "Whaddya". Train your ear, not your eyes.',
            examples: ['Could you send it to me? → "Couldja send it tome?"'],
          },
        ],
        practice: {
          prompt: 'Play the listening exercise and note the time, place and action in one line.',
          sample: 'The interview is on Tuesday at 10.30 am at the second floor office.',
        },
        quiz: {
          title: 'Listening focus',
          questions: [
            { q: 'When listening, first catch:', options: ['the topic', 'every single word', 'the grammar'], answer: 0 },
            { q: 'Which is 30?', options: ['thirty', 'thirteen', 'third'], answer: 0 },
            { q: 'Connected speech means:', options: ['words join together in fast speech', 'speaking slowly', 'writing formally'], answer: 0 },
          ],
        },
      },
      {
        slug: 'powerful-words',
        title: 'Powerful Word Choices',
        level: 'intermediate',
        skill: 'vocabulary',
        duration_min: 10,
        summary: 'Replace weak words like "good" and "very" with precise ones.',
        sections: [
          {
            heading: 'Upgrade weak adjectives',
            body: '"Good" becomes excellent, reliable, helpful, impressive — choose based on meaning.',
            examples: ['The service was excellent.', 'He is a reliable teammate.'],
          },
          {
            heading: 'Avoid "very + weak word"',
            body: 'Instead of "very tired" say exhausted; "very happy" say delighted.',
            examples: ['I was exhausted after the journey.', 'She was delighted with the result.'],
          },
          {
            heading: 'Collocations matter',
            body: 'Some words travel together: make a decision, take a break, strong coffee, heavy rain.',
            examples: ['Let us take a short break.', 'We had heavy rain last night.'],
          },
        ],
        practice: {
          prompt: 'Rewrite: "The food was very good and I was very happy."',
          sample: 'The food was delicious and I was delighted.',
        },
        quiz: {
          title: 'Word power',
          questions: [
            { q: 'Better than "very tired":', options: ['exhausted', 'very very tired', 'tiredness'], answer: 0 },
            { q: 'Correct collocation:', options: ['make a decision', 'do a decision', 'take a decision'], answer: 0 },
            { q: 'Better than "very good food":', options: ['delicious food', 'good good food', 'food very good'], answer: 0 },
          ],
        },
      },
    ],
  },
  {
    slug: 'advanced-professional',
    title: 'Professional English',
    level: 'advanced',
    description: 'Workplace communication, interviews, presentations and public speaking.',
    icon: 'Briefcase',
    accent: 'nova',
    lessons: [
      {
        slug: 'workplace-english',
        title: 'Workplace English',
        level: 'advanced',
        skill: 'speaking',
        duration_min: 12,
        summary: 'Emails, meetings and polite disagreement.',
        sections: [
          {
            heading: 'Meeting language',
            body: 'Use clear signposts: "I would like to add a point", "Can we come back to that?", "To summarise".',
            examples: ['To summarise, we need two more days for testing.'],
          },
          {
            heading: 'Polite disagreement',
            body: 'Soften disagreement: "I see your point, however..." or "I would suggest a different approach."',
            examples: ['I see your point, however the timeline looks tight.'],
          },
          {
            heading: 'Email tone',
            body: 'State the purpose in the first line, keep paragraphs short, end with a clear action.',
            examples: ['Could you please share the report by Thursday?'],
          },
        ],
        practice: {
          prompt: 'Disagree politely with a teammate who wants to skip testing.',
          sample: 'I understand the deadline pressure, however skipping testing could cost us more time later. Could we test the critical paths only?',
        },
        quiz: {
          title: 'Professional tone',
          questions: [
            { q: 'Polite disagreement:', options: ['I see your point, however...', 'You are wrong.', 'No.'], answer: 0 },
            { q: 'Best email opening:', options: ['I am writing to request the report.', 'Hey, report.', 'Give report.'], answer: 0 },
            { q: 'A signpost phrase:', options: ['To summarise, ...', 'Anyway, ...', 'Whatever, ...'], answer: 0 },
          ],
        },
      },
      {
        slug: 'interview-mastery',
        title: 'Interview Mastery',
        level: 'advanced',
        skill: 'speaking',
        duration_min: 14,
        summary: 'STAR answers, strengths and salary conversations.',
        sections: [
          {
            heading: 'The STAR method',
            body: 'Situation, Task, Action, Result. Keep each part to one or two sentences.',
            examples: ['Situation: our app crashed during exams. Action: I added monitoring. Result: downtime fell by 80%.'],
          },
          {
            heading: 'Answering "Tell me about yourself"',
            body: 'Present, past, future: what you do now, relevant experience, why this role.',
            examples: ['I am a final-year student specialising in data. I built two dashboards for a local shop. I am looking for a role where I can grow as an analyst.'],
          },
          {
            heading: 'Salary and closing',
            body: 'Be specific but flexible: "Based on my skills and market range, I am looking at 6 to 8 lakhs, and I am open to discussing the full package."',
            examples: ['I am open to discussing the complete compensation package.'],
          },
        ],
        practice: {
          prompt: 'Answer "Tell me about a time you solved a difficult problem" using STAR.',
          sample: 'During my final project our data pipeline failed two days before submission. I traced the issue to a timezone bug and fixed it. We submitted on time and scored 92%.',
        },
        quiz: {
          title: 'Interview structure',
          questions: [
            { q: 'STAR stands for:', options: ['Situation, Task, Action, Result', 'Story, Talk, Answer, Reply', 'Skill, Talent, Ability, Role'], answer: 0 },
            { q: 'Best answer length:', options: ['60 to 90 seconds', '5 seconds', '10 minutes'], answer: 0 },
            { q: 'Salary question response:', options: ['Give a range and stay flexible', 'Refuse to answer', 'Say anything'], answer: 0 },
          ],
        },
      },
      {
        slug: 'presentations',
        title: 'Presentations',
        level: 'advanced',
        skill: 'speaking',
        duration_min: 13,
        summary: 'Open strong, signpost clearly, close with a call to action.',
        sections: [
          {
            heading: 'The first 20 seconds',
            body: 'Open with a hook: a number, a question or a short story. Never open with "Today I will talk about".',
            examples: ['Last year, 60 percent of our support tickets came from one screen.'],
          },
          {
            heading: 'Signpost the journey',
            body: 'Tell the audience the structure: three points, then the takeaway.',
            examples: ['I will cover three things: the problem, our approach and the result.'],
          },
          {
            heading: 'Close with action',
            body: 'End with a clear request: decide, approve, try. Repeat your main point.',
            examples: ['So, my request is simple: approve the pilot for next month.'],
          },
        ],
        practice: {
          prompt: 'Give a 45-second opening for a presentation about saving water in your college.',
          sample: 'Every day our hostel wastes enough water to fill a small pool. I want to show you a simple fix that costs almost nothing.',
        },
        quiz: {
          title: 'Presentation skills',
          questions: [
            { q: 'A strong opening is:', options: ['a surprising fact', 'an apology', 'a long history'], answer: 0 },
            { q: 'Signposting means:', options: ['telling the audience the structure', 'reading slides', 'speaking fast'], answer: 0 },
            { q: 'A strong close includes:', options: ['a clear call to action', 'a new topic', 'silence'], answer: 0 },
          ],
        },
      },
      {
        slug: 'public-speaking',
        title: 'Public Speaking',
        level: 'advanced',
        skill: 'speaking',
        duration_min: 12,
        summary: 'Manage nerves, pace, pauses and audience questions.',
        sections: [
          {
            heading: 'Control your pace',
            body: 'Nervous speakers rush. Pause after key points; a two-second pause feels long to you and confident to the audience.',
            examples: ['Our results improved. (pause) By 40 percent.'],
          },
          {
            heading: 'Handling questions',
            body: 'Repeat the question, answer briefly, then check: "Does that answer your question?"',
            examples: ['You asked about cost. The pilot needs about 20,000 rupees. Does that answer your question?'],
          },
          {
            heading: 'If you forget your words',
            body: 'Pause, breathe, and return to your last point. Audiences remember clarity, not perfection.',
            examples: ['Let me return to my earlier point about the pilot.'],
          },
        ],
        practice: {
          prompt: 'Speak for one minute about a skill you want to teach. Pause twice.',
          sample: 'I want to teach people how to make a simple budget. First, list your monthly income. Then, split it into needs, wants and savings.',
        },
        quiz: {
          title: 'Speaking with confidence',
          questions: [
            { q: 'When nervous, you should:', options: ['slow down and pause', 'speak faster', 'read word by word'], answer: 0 },
            { q: 'Handling a question starts with:', options: ['repeating it', 'ignoring it', 'guessing'], answer: 0 },
            { q: 'Audiences remember:', options: ['clarity', 'perfection', 'speed'], answer: 0 },
          ],
        },
      },
    ],
  },
];

type VocabSeed = {
  word: string;
  meaning: string;
  phonetic: string;
  example: string;
  translations: Record<string, string>;
  synonyms: string[];
  antonyms: string[];
  level: string;
  category: string;
};

export const vocabulary: VocabSeed[] = [
  { word: 'hello', meaning: 'A greeting used when you meet someone', phonetic: '/həˈləʊ/', example: 'Hello, nice to meet you.', translations: { te: 'నమస్కారం', hi: 'नमस्ते', ta: 'வணக்கம்', kn: 'ನಮಸ್ಕಾರ', ml: 'ഹലോ' }, synonyms: ['hi', 'greetings'], antonyms: ['goodbye'], level: 'beginner', category: 'greetings' },
  { word: 'friend', meaning: 'A person you like and know well', phonetic: '/frend/', example: 'My friend helps me practise English.', translations: { te: 'స్నేహితుడు', hi: 'दोस्त', ta: 'நண்பன்', kn: 'ಸ್ನೇಹಿತ', ml: 'സുഹൃത്ത്' }, synonyms: ['companion', 'buddy'], antonyms: ['enemy'], level: 'beginner', category: 'people' },
  { word: 'water', meaning: 'The clear liquid we drink', phonetic: '/ˈwɔːtə/', example: 'Please drink enough water every day.', translations: { te: 'నీరు', hi: 'पानी', ta: 'தண்ணீர்', kn: 'ನೀರು', ml: 'വെള്ളം' }, synonyms: ['liquid'], antonyms: [], level: 'beginner', category: 'everyday' },
  { word: 'family', meaning: 'Parents, children and relatives', phonetic: '/ˈfæməli/', example: 'I live with my family in Pune.', translations: { te: 'కుటుంబం', hi: 'परिवार', ta: 'குடும்பம்', kn: 'ಕುಟುಂಬ', ml: 'കുടുംബം' }, synonyms: ['relatives'], antonyms: ['stranger'], level: 'beginner', category: 'people' },
  { word: 'college', meaning: 'A place of higher education', phonetic: '/ˈkɒlɪdʒ/', example: 'She goes to college by bus.', translations: { te: 'కళాశాల', hi: 'कॉलेज', ta: 'கல்லூரி', kn: 'ಕಾಲೇಜು', ml: 'കോളേജ്' }, synonyms: ['university', 'campus'], antonyms: [], level: 'beginner', category: 'education' },
  { word: 'market', meaning: 'A place where things are bought and sold', phonetic: '/ˈmɑːkɪt/', example: 'We buy vegetables at the market.', translations: { te: 'మార్కెట్', hi: 'बाज़ार', ta: 'சந்தை', kn: 'ಮಾರುಕಟ್ಟೆ', ml: 'ചന്ത' }, synonyms: ['bazaar', 'shop'], antonyms: [], level: 'beginner', category: 'places' },
  { word: 'happy', meaning: 'Feeling pleased and good', phonetic: '/ˈhæpi/', example: 'I am happy to see you.', translations: { te: 'సంతోషం', hi: 'खुश', ta: 'மகிழ்ச்சி', kn: 'ಸಂತೋಷ', ml: 'സന്തോഷം' }, synonyms: ['glad', 'delighted'], antonyms: ['sad'], level: 'beginner', category: 'feelings' },
  { word: 'practice', meaning: 'Doing something regularly to improve', phonetic: '/ˈpræktɪs/', example: 'Daily practice makes speaking easier.', translations: { te: 'అభ్యాసం', hi: 'अभ्यास', ta: 'பயிற்சி', kn: 'ಅಭ್ಯಾಸ', ml: 'പരിശീലനം' }, synonyms: ['training', 'rehearsal'], antonyms: ['neglect'], level: 'beginner', category: 'learning' },
  { word: 'travel', meaning: 'To go from one place to another', phonetic: '/ˈtrævl/', example: 'I travel to Hyderabad every month.', translations: { te: 'ప్రయాణం', hi: 'यात्रा', ta: 'பயணம்', kn: 'ಪ್ರಯಾಣ', ml: 'യാത്ര' }, synonyms: ['journey', 'trip'], antonyms: ['stay'], level: 'beginner', category: 'travel' },
  { word: 'listen', meaning: 'To pay attention to sound', phonetic: '/ˈlɪsn/', example: 'Listen carefully to the question.', translations: { te: 'వినడం', hi: 'सुनना', ta: 'கேட்க', kn: 'ಕೇಳು', ml: 'കേൾക്കുക' }, synonyms: ['hear', 'attend'], antonyms: ['ignore'], level: 'beginner', category: 'learning' },
  { word: 'speak', meaning: 'To say words aloud', phonetic: '/spiːk/', example: 'I want to speak English confidently.', translations: { te: 'మాట్లాడటం', hi: 'बोलना', ta: 'பேச', kn: 'ಮಾತನಾಡು', ml: 'സംസാരിക്കുക' }, synonyms: ['talk', 'say'], antonyms: ['stay silent'], level: 'beginner', category: 'learning' },
  { word: 'question', meaning: 'Something you ask to get information', phonetic: '/ˈkwestʃən/', example: 'May I ask a question?', translations: { te: 'ప్రశ్న', hi: 'प्रश्न', ta: 'கேள்வி', kn: 'ಪ್ರಶ್ನೆ', ml: 'ചോദ്യം' }, synonyms: ['query', 'inquiry'], antonyms: ['answer'], level: 'beginner', category: 'communication' },
  { word: 'answer', meaning: 'A reply to a question', phonetic: '/ˈɑːnsə/', example: 'Your answer was very clear.', translations: { te: 'సమాధానం', hi: 'उत्तर', ta: 'பதில்', kn: 'ಉತ್ತರ', ml: 'ഉത്തരം' }, synonyms: ['reply', 'response'], antonyms: ['question'], level: 'beginner', category: 'communication' },
  { word: 'improve', meaning: 'To become better', phonetic: '/ɪmˈpruːv/', example: 'Reading daily will improve your vocabulary.', translations: { te: 'మెరుగుపరచు', hi: 'सुधारना', ta: 'மேம்படுத்து', kn: 'ಸುಧಾರಿಸು', ml: 'മെച്ചപ്പെടുത്തുക' }, synonyms: ['enhance', 'develop'], antonyms: ['worsen'], level: 'elementary', category: 'learning' },
  { word: 'confident', meaning: 'Sure about your ability', phonetic: '/ˈkɒnfɪdənt/', example: 'She is confident when she speaks.', translations: { te: 'ఆత్మవిశ్వాసం', hi: 'आत्मविश्वासी', ta: 'நம்பிக்கை', kn: 'ಆತ್ಮವಿಶ್ವಾಸ', ml: 'ആത്മവിശ്വാസം' }, synonyms: ['assured', 'self-assured'], antonyms: ['nervous', 'doubtful'], level: 'elementary', category: 'feelings' },
  { word: 'explain', meaning: 'To make something clear', phonetic: '/ɪkˈspleɪn/', example: 'Could you explain that again?', translations: { te: 'వివరించు', hi: 'समझाना', ta: 'விளக்கு', kn: 'ವಿವರಿಸು', ml: 'വിശദീകരിക്കുക' }, synonyms: ['clarify', 'describe'], antonyms: ['confuse'], level: 'elementary', category: 'communication' },
  { word: 'difficult', meaning: 'Not easy', phonetic: '/ˈdɪfɪkəlt/', example: 'This lesson is difficult but useful.', translations: { te: 'కష్టం', hi: 'मुश्किल', ta: 'கடினம்', kn: 'ಕಷ್ಟ', ml: 'ബുദ്ധിമുട്ട്' }, synonyms: ['hard', 'tough'], antonyms: ['easy'], level: 'elementary', category: 'general' },
  { word: 'schedule', meaning: 'A plan of times and activities', phonetic: '/ˈʃedjuːl/', example: 'My study schedule starts at 7 am.', translations: { te: 'షెడ్యూల్', hi: 'समय-सारणी', ta: 'அட்டவணை', kn: 'ವೇಳಾಪಟ್ಟಿ', ml: 'സമയക്രമം' }, synonyms: ['timetable', 'plan'], antonyms: [], level: 'elementary', category: 'work' },
  { word: 'recommend', meaning: 'To suggest something good', phonetic: '/ˌrekəˈmend/', example: 'I recommend this book for beginners.', translations: { te: 'సిఫారసు చేయు', hi: 'सुझाव देना', ta: 'பரிந்துரை', kn: 'ಶಿಫಾರಸು', ml: 'ശുപാർശ' }, synonyms: ['suggest', 'advise'], antonyms: ['discourage'], level: 'elementary', category: 'communication' },
  { word: 'comfortable', meaning: 'Relaxed and free from pain', phonetic: '/ˈkʌmftəbl/', example: 'I feel comfortable speaking with Nova.', translations: { te: 'సౌకర్యవంతం', hi: 'आरामदायक', ta: 'வசதியான', kn: 'ಆರಾಮದಾಯಕ', ml: 'സുഖകരം' }, synonyms: ['at ease', 'relaxed'], antonyms: ['uncomfortable'], level: 'elementary', category: 'feelings' },
  { word: 'opportunity', meaning: 'A good chance to do something', phonetic: '/ˌɒpəˈtjuːnəti/', example: 'This is a great opportunity to learn.', translations: { te: 'అవకాశం', hi: 'अवसर', ta: 'வாய்ப்பு', kn: 'ಅವಕಾಶ', ml: 'അവസരം' }, synonyms: ['chance', 'opening'], antonyms: ['loss'], level: 'elementary', category: 'general' },
  { word: 'confident speaker', meaning: 'Someone who speaks without fear', phonetic: '/ˈkɒnfɪdənt ˈspiːkə/', example: 'Practice turns learners into confident speakers.', translations: { te: 'ఆత్మవిశ్వాసంతో మాట్లాడేవాడు', hi: 'आत्मविश्वासी वक्ता', ta: 'நம்பிக்கையான பேச்சாளர்' }, synonyms: ['fluent speaker'], antonyms: ['hesitant speaker'], level: 'elementary', category: 'speaking' },
  { word: 'conversation', meaning: 'A talk between two or more people', phonetic: '/ˌkɒnvəˈseɪʃn/', example: 'We had a long conversation about careers.', translations: { te: 'సంభాషణ', hi: 'बातचीत', ta: 'உரையாடல்', kn: 'ಸಂಭಾಷಣೆ', ml: 'സംഭാഷണം' }, synonyms: ['discussion', 'chat'], antonyms: ['silence'], level: 'intermediate', category: 'communication' },
  { word: 'fluent', meaning: 'Able to speak smoothly and easily', phonetic: '/ˈfluːənt/', example: 'Her English is fluent and natural.', translations: { te: 'ధారాళంగా', hi: 'धाराप्रवाह', ta: 'சரளமான', kn: 'ನಿರರ್ಗಳ', ml: 'ഒഴുക്കുള്ള' }, synonyms: ['smooth', 'articulate'], antonyms: ['hesitant'], level: 'intermediate', category: 'speaking' },
  { word: 'achieve', meaning: 'To succeed in reaching a goal', phonetic: '/əˈtʃiːv/', example: 'You can achieve fluency with daily practice.', translations: { te: 'సాధించు', hi: 'हासिल करना', ta: 'அடைய', kn: 'ಸಾಧಿಸು', ml: 'നേടുക' }, synonyms: ['attain', 'reach'], antonyms: ['fail'], level: 'intermediate', category: 'learning' },
  { word: 'describe', meaning: 'To say what something is like', phonetic: '/dɪˈskraɪb/', example: 'Describe your hometown in three sentences.', translations: { te: 'వర్ణించు', hi: 'वर्णन करना', ta: 'விவரிக்க', kn: 'ವಿವರಿಸು', ml: 'വിവരിക്കുക' }, synonyms: ['explain', 'portray'], antonyms: [], level: 'intermediate', category: 'communication' },
  { word: 'opinion', meaning: 'What you think about something', phonetic: '/əˈpɪnjən/', example: 'In my opinion, listening is the fastest way to learn.', translations: { te: 'అభిప్రాయం', hi: 'राय', ta: 'கருத்து', kn: 'ಅಭಿಪ್ರಾಯ', ml: 'അഭിപ്രായം' }, synonyms: ['view', 'belief'], antonyms: ['fact'], level: 'intermediate', category: 'communication' },
  { word: 'although', meaning: 'Used to contrast two ideas', phonetic: '/ɔːlˈðəʊ/', example: 'Although it was late, we kept practising.', translations: { te: 'అయినప్పటికీ', hi: 'हालाँकि', ta: 'இருந்தாலும்', kn: 'ಆದರೂ', ml: 'എന്നിരുന്നാലും' }, synonyms: ['though', 'even though'], antonyms: [], level: 'intermediate', category: 'grammar' },
  { word: 'exhausted', meaning: 'Extremely tired', phonetic: '/ɪɡˈzɔːstɪd/', example: 'I was exhausted after the journey.', translations: { te: 'అలసట', hi: 'थका हुआ', ta: 'களைப்பு', kn: 'ದಣಿದ', ml: 'ക്ഷീണിതൻ' }, synonyms: ['worn out', 'drained'], antonyms: ['energetic'], level: 'intermediate', category: 'feelings' },
  { word: 'reliable', meaning: 'Able to be trusted', phonetic: '/rɪˈlaɪəbl/', example: 'He is a reliable teammate.', translations: { te: 'నమ్మదగిన', hi: 'भरोसेमंद', ta: 'நம்பகமான', kn: 'ವಿಶ್ವಾಸಾರ್ಹ', ml: 'വിശ്വസനീയം' }, synonyms: ['dependable', 'trustworthy'], antonyms: ['unreliable'], level: 'intermediate', category: 'work' },
  { word: 'collocation', meaning: 'Words that naturally go together', phonetic: '/ˌkɒləˈkeɪʃn/', example: '"Heavy rain" is a natural collocation.', translations: { te: 'పద సముదాయం', hi: 'शब्द-संयोजन', ta: 'சொல் இணைவு' }, synonyms: ['word pair'], antonyms: [], level: 'intermediate', category: 'vocabulary' },
  { word: 'narrate', meaning: 'To tell a story', phonetic: '/nəˈreɪt/', example: 'Narrate a funny incident from your school days.', translations: { te: 'కథనం చెప్పు', hi: 'सुनाना', ta: 'கதை சொல்' }, synonyms: ['recount', 'tell'], antonyms: [], level: 'intermediate', category: 'speaking' },
  { word: 'negotiate', meaning: 'To discuss to reach an agreement', phonetic: '/nɪˈɡəʊʃieɪt/', example: 'We negotiated a better deadline.', translations: { te: 'చర్చలు జరుపు', hi: 'बातचीत करना', ta: 'பேச்சுவார்த்தை' }, synonyms: ['bargain', 'discuss'], antonyms: ['dictate'], level: 'advanced', category: 'work' },
  { word: 'summarise', meaning: 'To state the main points briefly', phonetic: '/ˈsʌməraɪz/', example: 'To summarise, we need two more days.', translations: { te: 'సారాంశం చెప్పు', hi: 'सारांश देना', ta: 'சுருக்கமாக கூறு' }, synonyms: ['outline', 'recap'], antonyms: ['elaborate'], level: 'advanced', category: 'work' },
  { word: 'stakeholder', meaning: 'A person affected by a project', phonetic: '/ˈsteɪkhəʊldə/', example: 'We shared the report with all stakeholders.', translations: { te: 'భాగస్వామి', hi: 'हितधारक', ta: 'பங்குதாரர்' }, synonyms: ['participant'], antonyms: [], level: 'advanced', category: 'work' },
  { word: 'articulate', meaning: 'Able to express ideas clearly', phonetic: '/ɑːˈtɪkjələt/', example: 'She gave an articulate explanation.', translations: { te: 'స్పష్టంగా మాట్లాడే', hi: 'सुस्पष्ट', ta: 'தெளிவான' }, synonyms: ['eloquent', 'clear'], antonyms: ['inarticulate'], level: 'advanced', category: 'speaking' },
  { word: 'concise', meaning: 'Short and clear', phonetic: '/kənˈsaɪs/', example: 'Keep your email concise and specific.', translations: { te: 'సంక్షిప్తమైన', hi: 'संक्षिप्त', ta: 'சுருக்கமான' }, synonyms: ['brief', 'succinct'], antonyms: ['verbose'], level: 'advanced', category: 'writing' },
  { word: 'persuasive', meaning: 'Good at convincing people', phonetic: '/pəˈsweɪsɪv/', example: 'His presentation was persuasive.', translations: { te: 'ఒప్పించే', hi: 'प्रेरक', ta: 'நம்பவைக்கும்' }, synonyms: ['convincing', 'compelling'], antonyms: ['unconvincing'], level: 'advanced', category: 'speaking' },
  { word: 'resilience', meaning: 'The ability to recover from difficulty', phonetic: '/rɪˈzɪliəns/', example: 'Learning a language needs resilience.', translations: { te: 'పట్టుదల', hi: 'लचीलापन', ta: 'மீள்திறன்' }, synonyms: ['grit', 'toughness'], antonyms: ['fragility'], level: 'advanced', category: 'general' },
  { word: 'compensation', meaning: 'Money paid for work or loss', phonetic: '/ˌkɒmpenˈseɪʃn/', example: 'We discussed the full compensation package.', translations: { te: 'పరిహారం', hi: 'मुआवज़ा', ta: 'இழப்பீடு' }, synonyms: ['salary', 'remuneration'], antonyms: [], level: 'advanced', category: 'work' },
  { word: 'feedback', meaning: 'Comments to help someone improve', phonetic: '/ˈfiːdbæk/', example: 'Nova gives feedback on every answer.', translations: { te: 'అభిప్రాయం', hi: 'प्रतिक्रिया', ta: 'கருத்து', kn: 'ಪ್ರತಿಕ್ರಿಯೆ', ml: 'പ്രതികരണം' }, synonyms: ['response', 'review'], antonyms: [], level: 'elementary', category: 'learning' },
];

export const speakingScenarios = [
  { slug: 'introduce-yourself', title: 'Introduce Yourself', level: 'beginner', icon: 'UserRound', description: 'Say your name, city and what you do.', prompt: 'Please introduce yourself in three or four sentences. Tell me your name, your city and what you do every day.', follow_ups: ['What do you enjoy most about your studies or work?', 'What is one goal you have for this year?'] },
  { slug: 'daily-routine', title: 'Daily Routine', level: 'beginner', icon: 'Sunrise', description: 'Talk about your typical day.', prompt: 'Tell me about your daily routine from morning to night. What time do you wake up, and what do you do after that?', follow_ups: ['Which part of your day do you enjoy most?', 'What would you like to change about your routine?'] },
  { slug: 'talking-with-friends', title: 'Talking with Friends', level: 'beginner', icon: 'Users', description: 'Casual chat about weekends and hobbies.', prompt: 'Imagine we are friends meeting after a long time. Greet me and ask what I did last weekend.', follow_ups: ['What are you planning for next weekend?', 'Do you prefer movies or cricket? Why?'] },
  { slug: 'college-conversation', title: 'College Conversation', level: 'elementary', icon: 'GraduationCap', description: 'Ask about classes, teachers and exams.', prompt: 'You are a new student. Ask me three questions about the college, the classes and the library.', follow_ups: ['How do you prepare for exams?', 'Which subject is the most difficult for you?'] },
  { slug: 'shopping', title: 'Shopping', level: 'elementary', icon: 'ShoppingBag', description: 'Buy a shirt and ask about sizes and price.', prompt: 'You are in a shop. Ask for a shirt in your size, ask the price and decide whether to buy it.', follow_ups: ['Can I pay by card?', 'Do you have this in another colour?'] },
  { slug: 'restaurant', title: 'Restaurant', level: 'elementary', icon: 'UtensilsCrossed', description: 'Order food politely and ask for the bill.', prompt: 'You are at a restaurant with a friend. Order food and drinks politely, then ask for the bill.', follow_ups: ['Could we get some water, please?', 'What do you recommend today?'] },
  { slug: 'travel', title: 'Travel', level: 'elementary', icon: 'Plane', description: 'Ask for directions and confirm a booking.', prompt: 'You are at a railway station. Ask which platform your train leaves from and what time it departs.', follow_ups: ['Is there a waiting room nearby?', 'How long does the journey take?'] },
  { slug: 'workplace', title: 'Workplace', level: 'intermediate', icon: 'Building2', description: 'Give an update in a team meeting.', prompt: 'Give your manager a short update about your project: what is done, what is pending and what you need help with.', follow_ups: ['What risk do you see in the timeline?', 'When can you share the next update?'] },
  { slug: 'interview', title: 'Interview', level: 'advanced', icon: 'Briefcase', description: 'Answer common interview questions.', prompt: 'You are in a job interview. Tell me about yourself and why you are interested in this role.', follow_ups: ['Tell me about a difficult problem you solved.', 'What are your salary expectations?'] },
  { slug: 'public-speaking', title: 'Public Speaking', level: 'advanced', icon: 'Megaphone', description: 'Open a talk with a strong hook.', prompt: 'You have two minutes to speak to a group of students about one habit that changed your life. Begin with a strong opening.', follow_ups: ['How would you close your talk?', 'How do you handle questions from the audience?'] },
];

export const listeningItems = [
  {
    slug: 'library-timing',
    title: 'The Library Timing',
    level: 'beginner',
    script:
      'Hello, this is a message from the city library. The library will open at nine thirty tomorrow morning instead of eight o clock. Please bring your student card. The reading room closes at six in the evening.',
    questions: [
      { q: 'What time will the library open?', options: ['8:00', '9:30', '6:00'], answer: 1 },
      { q: 'What should you bring?', options: ['Student card', 'Laptop', 'Water bottle'], answer: 0 },
    ],
  },
  {
    slug: 'interview-call',
    title: 'Interview Appointment',
    level: 'elementary',
    script:
      'Good morning, Ravi. This is Meera from Sunrise Technologies. Your interview is on Tuesday at ten thirty in the morning. Please come to the second floor reception and ask for Mr Sharma. The interview will take about forty five minutes.',
    questions: [
      { q: 'When is the interview?', options: ['Tuesday 10:30 am', 'Thursday 10:30 am', 'Tuesday 12:30 pm'], answer: 0 },
      { q: 'Who should Ravi ask for?', options: ['Meera', 'Mr Sharma', 'The manager'], answer: 1 },
    ],
  },
  {
    slug: 'market-announcement',
    title: 'Market Announcement',
    level: 'intermediate',
    script:
      'Attention shoppers. The fresh vegetable section will close for cleaning at four o clock. All other sections stay open until nine. Customers with purchases above five hundred rupees can collect a free cloth bag at the counter near the entrance.',
    questions: [
      { q: 'Which section closes early?', options: ['Vegetables', 'Clothing', 'Bakery'], answer: 0 },
      { q: 'How can you get a free cloth bag?', options: ['Spend above 500 rupees', 'Ask the manager', 'Buy vegetables'], answer: 0 },
    ],
  },
  {
    slug: 'project-update',
    title: 'Project Update',
    level: 'advanced',
    script:
      'Quick update on the pilot. We completed the data migration yesterday, which was two days earlier than planned. Testing is still pending and we are waiting for the security review. The main risk is the review timeline. I suggest we present the pilot results in next Friday s leadership meeting and ask for one additional week for testing.',
    questions: [
      { q: 'What was completed early?', options: ['Testing', 'Data migration', 'Security review'], answer: 1 },
      { q: 'What is the main risk?', options: ['Security review timeline', 'Budget', 'Hiring'], answer: 0 },
    ],
  },
];

export const readingItems = [
  {
    slug: 'a-new-start',
    title: 'A New Start',
    level: 'beginner',
    passage:
      'Anita is nineteen years old. She lives in a small town near Mysuru. Every morning she takes a bus to her college. She studies computer science. In the evening, she practises English with her friend Riya. Anita wants to speak English confidently in her first job interview.',
    questions: [
      { q: 'How does Anita travel to college?', options: ['By bus', 'By train', 'By bicycle'], answer: 0 },
      { q: 'What does Anita practise in the evening?', options: ['Cooking', 'English', 'Music'], answer: 1 },
    ],
  },
  {
    slug: 'the-village-market',
    title: 'The Village Market',
    level: 'elementary',
    passage:
      'Every Sunday, the village market comes alive. Farmers bring fresh vegetables, and women sell flowers near the temple gate. The air smells of jasmine and fried snacks. Children run between the stalls, and old friends stop to talk. By noon, the crowd is thickest. By evening, the stalls fold away and the square becomes quiet again.',
    questions: [
      { q: 'When is the market busiest?', options: ['Morning', 'Noon', 'Night'], answer: 1 },
      { q: 'What is sold near the temple gate?', options: ['Flowers', 'Clothes', 'Books'], answer: 0 },
    ],
  },
  {
    slug: 'learning-by-speaking',
    title: 'Learning by Speaking',
    level: 'intermediate',
    passage:
      'Many learners spend years studying grammar rules but still hesitate when they speak. Research suggests that speaking early, even with mistakes, builds fluency faster than silent study. The reason is simple: speaking forces you to retrieve words quickly and to notice gaps in your knowledge. Recording yourself and listening back can reveal habits you never noticed, such as rushing or dropping word endings. A short daily conversation, repeated honestly, is worth more than a long list of rules you never use.',
    questions: [
      { q: 'What builds fluency faster, according to the passage?', options: ['Speaking early', 'Silent study', 'Memorising rules'], answer: 0 },
      { q: 'Why is recording yourself useful?', options: ['It reveals hidden habits', 'It improves your accent instantly', 'It replaces practice'], answer: 0 },
    ],
  },
  {
    slug: 'the-quiet-leader',
    title: 'The Quiet Leader',
    level: 'advanced',
    passage:
      'Not every effective leader dominates the room. Some lead by asking precise questions, listening carefully and then making a decision that others can defend. This style is often mistaken for indecision in the first weeks of a project, yet teams working under such leaders tend to report higher psychological safety and fewer repeated mistakes. The lesson for anyone preparing for interviews or presentations is that authority is not volume. It is the ability to make your reasoning visible and to invite correction before the cost of being wrong becomes high.',
    questions: [
      { q: 'How do quiet leaders often lead?', options: ['By asking precise questions', 'By speaking loudly', 'By avoiding decisions'], answer: 0 },
      { q: 'What is authority described as?', options: ['Visible reasoning', 'Volume', 'Seniority'], answer: 0 },
    ],
  },
];

export const writingPrompts = [
  { slug: 'my-morning', title: 'My Morning', level: 'beginner', prompt: 'Write five sentences about your morning. Use am, is or are at least twice.', tips: ['Start with the time you wake up.', 'Use simple subject + verb + object sentences.', 'End with how you feel.'] },
  { slug: 'my-hometown', title: 'My Hometown', level: 'elementary', prompt: 'Describe your hometown in about 80 words: what it is famous for, one place you like and one thing you would change.', tips: ['Use "there is" and "there are".', 'Add one reason with "because".', 'Keep sentences under 18 words.'] },
  { slug: 'a-memorable-day', title: 'A Memorable Day', level: 'intermediate', prompt: 'Tell the story of a memorable day in about 120 words. Include a problem and how you solved it.', tips: ['Set the scene with past continuous.', 'Use past simple for the main events.', 'Finish with how you felt.'] },
  { slug: 'interview-answer', title: 'Interview Answer', level: 'advanced', prompt: 'Write a STAR answer (about 150 words) to: "Tell me about a time you handled a difficult deadline."', tips: ['Label Situation, Task, Action, Result.', 'Include one measurable result.', 'Keep the tone professional.'] },
];

export const achievements = [
  { code: 'first_step', title: 'First Step', description: 'Complete your first lesson', icon: 'Footprints', threshold: 1 },
  { code: 'streak_3', title: 'Three Day Streak', description: 'Practise three days in a row', icon: 'Flame', threshold: 3 },
  { code: 'streak_7', title: 'Week Warrior', description: 'Practise seven days in a row', icon: 'Flame', threshold: 7 },
  { code: 'words_10', title: 'Word Collector', description: 'Learn ten vocabulary words', icon: 'BookMarked', threshold: 10 },
  { code: 'words_50', title: 'Word Master', description: 'Learn fifty vocabulary words', icon: 'Library', threshold: 50 },
  { code: 'speaker_5', title: 'Brave Speaker', description: 'Finish five speaking sessions', icon: 'Mic', threshold: 5 },
  { code: 'grammar_10', title: 'Grammar Guardian', description: 'Check ten sentences with Nova', icon: 'SpellCheck', threshold: 10 },
  { code: 'lesson_10', title: 'Course Explorer', description: 'Complete ten lessons', icon: 'Trophy', threshold: 10 },
];

export function seedContent(db: Database.Database) {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM courses').get() as { c: number };
  if (existing.c > 0) return;

  const insertCourse = db.prepare(
    'INSERT INTO courses (slug, title, level, description, icon, accent, order_index) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertLesson = db.prepare(
    'INSERT INTO lessons (course_id, slug, title, level, skill, duration_min, summary, content, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertQuiz = db.prepare('INSERT INTO quizzes (lesson_id, title, level, questions) VALUES (?, ?, ?, ?)');

  const seedCourses = db.transaction(() => {
    courses.forEach((course, courseIndex) => {
      const courseId = insertCourse.run(
        course.slug,
        course.title,
        course.level,
        course.description,
        course.icon,
        course.accent,
        courseIndex
      ).lastInsertRowid as number;

      course.lessons.forEach((lesson, lessonIndex) => {
        const content = JSON.stringify({ sections: lesson.sections, practice: lesson.practice });
        const lessonId = insertLesson.run(
          courseId,
          lesson.slug,
          lesson.title,
          lesson.level,
          lesson.skill,
          lesson.duration_min,
          lesson.summary,
          content,
          lessonIndex
        ).lastInsertRowid as number;
        insertQuiz.run(lessonId, lesson.quiz.title, lesson.level, JSON.stringify(lesson.quiz.questions));
      });
    });
  });
  seedCourses();

  const insertVocab = db.prepare(
    'INSERT OR IGNORE INTO vocabulary (word, meaning, phonetic, example, translations, synonyms, antonyms, level, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const seedVocab = db.transaction(() => {
    vocabulary.forEach((v) =>
      insertVocab.run(
        v.word,
        v.meaning,
        v.phonetic,
        v.example,
        JSON.stringify(v.translations),
        JSON.stringify(v.synonyms),
        JSON.stringify(v.antonyms),
        v.level,
        v.category
      )
    );
  });
  seedVocab();

  const insertScenario = db.prepare(
    'INSERT OR IGNORE INTO speaking_scenarios (slug, title, level, icon, description, prompt, follow_ups, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  speakingScenarios.forEach((s, i) =>
    insertScenario.run(s.slug, s.title, s.level, s.icon, s.description, s.prompt, JSON.stringify(s.follow_ups), i)
  );

  const insertListening = db.prepare(
    'INSERT OR IGNORE INTO listening_items (slug, title, level, script, questions, order_index) VALUES (?, ?, ?, ?, ?, ?)'
  );
  listeningItems.forEach((l, i) =>
    insertListening.run(l.slug, l.title, l.level, l.script, JSON.stringify(l.questions), i)
  );

  const insertReading = db.prepare(
    'INSERT OR IGNORE INTO reading_items (slug, title, level, passage, questions, order_index) VALUES (?, ?, ?, ?, ?, ?)'
  );
  readingItems.forEach((r, i) =>
    insertReading.run(r.slug, r.title, r.level, r.passage, JSON.stringify(r.questions), i)
  );

  const insertWriting = db.prepare(
    'INSERT OR IGNORE INTO writing_prompts (slug, title, level, prompt, tips, order_index) VALUES (?, ?, ?, ?, ?, ?)'
  );
  writingPrompts.forEach((w, i) =>
    insertWriting.run(w.slug, w.title, w.level, w.prompt, JSON.stringify(w.tips), i)
  );

  const insertAchievement = db.prepare(
    'INSERT OR IGNORE INTO achievements (code, title, description, icon, threshold) VALUES (?, ?, ?, ?, ?)'
  );
  achievements.forEach((a) => insertAchievement.run(a.code, a.title, a.description, a.icon, a.threshold));
}
