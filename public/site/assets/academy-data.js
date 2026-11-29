/* Athenable Academy — PROTOTYPE DATA. In production: Sanity (sanity-schema/academy/*).
   Pathways and modules follow the Academy brief. Lessons have NO written content yet:
   every lesson is shown as "In preparation" until it is published in Sanity. */
window.ACADEMY = {
  dimensions: [
    { id: 'literacy',  title: 'AI Literacy',             short: 'Literacy' },
    { id: 'tools',     title: 'Tool Proficiency',        short: 'Tools' },
    { id: 'workflow',  title: 'Workflow Intelligence',   short: 'Workflow' },
    { id: 'agents',    title: 'Agent Development',       short: 'Agents' },
    { id: 'data',      title: 'Data & Analytical Skills', short: 'Data' },
    { id: 'strategy',  title: 'Strategic Application',   short: 'Strategy' }
  ],
  levels: [
    { n: 1, title: 'AI Foundations' },
    { n: 2, title: 'Applied AI' },
    { n: 3, title: 'Workflow Automation' },
    { n: 4, title: 'AI Agents & Systems' },
    { n: 5, title: 'Strategic AI Integration' }
  ],
  profiles: [
    { id: 'student', title: 'Student', text: 'For university students, graduates and people preparing to enter the workforce.' },
    { id: 'professional', title: 'Professional', text: 'For employees, consultants, managers and specialists developing their AI capabilities.' },
    { id: 'entrepreneur', title: 'Entrepreneur', text: 'For founders, business owners and independent professionals integrating AI into their business.' }
  ],

  /* ---------- diagnostic ---------- */
  // type: single (one answer), multi (select all that apply). Scored items test understanding.
  questions: {
    shared: [
      { id: 'q-llm', dim: 'literacy', type: 'single', kind: 'Knowledge check',
        q: 'A large language model produces its answers mainly by…',
        options: ['Searching a database of verified facts', 'Predicting likely continuations of text, based on patterns learned during training', 'Applying fixed rules written by programmers', 'Copying answers from websites in real time'],
        answer: [1], why: 'LLMs generate text by predicting likely next tokens. This is why they can sound confident and still be wrong, and why outputs must be checked.' },
      { id: 'q-prompt', dim: 'tools', type: 'single', kind: 'Short exercise',
        q: 'You must summarise a 20-page supplier contract for your manager. Which instruction will give the most useful result?',
        options: ['“Summarise this.”', '“Make it short and professional.”', '“Summarise this contract in 5 bullet points for a manager: obligations, deadlines, penalties and renewal terms. Give the clause number for each point and write “not found” if an item is missing.”', '“You are the best lawyer in the world. Summarise.”'],
        answer: [2], why: 'Good instructions state the audience, the format, what to extract, and how to handle missing information, which also makes the output easier to verify.' },
      { id: 'q-auto', dim: 'workflow', type: 'single', kind: 'Situational decision',
        q: 'Which task is the best first candidate for automation?',
        options: ['A one-off decision about entering a new market', 'A negotiation with a key supplier', 'A weekly report built by copying the same figures from three spreadsheets', 'The final decision on which candidate to hire'],
        answer: [2], why: 'Frequent, repetitive tasks with clear inputs and a checkable output are the safest and most valuable to automate first.' },
      { id: 'q-agent', dim: 'agents', type: 'multi', kind: 'Short exercise',
        q: 'Which elements must you define when you build an AI agent? Select all that apply.',
        options: ['Its instructions and role', 'The tools it is allowed to use', 'The information it can access', 'How its output is checked, and when a human takes over', 'A guarantee that it will never make mistakes'],
        answer: [0, 1, 2, 3], why: 'An agent is defined by instructions, tools, context and oversight. No agent can guarantee error-free output, which is why checks matter.' },
      { id: 'q-data', dim: 'data', type: 'single', kind: 'Practical scenario',
        q: 'Sales rose 40% the month you launched an AI chatbot, which was also your usual seasonal peak. What can you conclude?',
        options: ['The chatbot increased sales by 40%', 'Nothing yet about the chatbot: the seasonal peak may explain the rise, so you need a comparison', 'The chatbot had no effect', 'Seasonal peaks no longer matter once AI is used'],
        answer: [1], why: 'Two changes happened at once. Without a baseline or comparison (same month last year, a control group), the effect of the chatbot cannot be isolated.' },
      { id: 'q-value', dim: 'strategy', type: 'single', kind: 'Practical scenario',
        q: 'How should you measure the value of an AI implementation?',
        options: ['Count how many employees opened the tool', 'Trust the productivity gain announced by the vendor', 'Measure a defined process before and after (time, errors, cost, quality)', 'Count the number of prompts sent'],
        answer: [2], why: 'Value is measured against a baseline on a defined process. Usage alone does not show impact.' }
    ],
    student: [
      { id: 's-apply', dim: 'workflow', type: 'single', kind: 'Practical scenario',
        q: 'You are applying to 30 internships. Which use of AI is the most useful and appropriate?',
        options: ['Send the same AI-written letter everywhere', 'Use AI to adapt each letter to the offer, then review and correct every letter yourself', 'Let AI add experience you do not have, to match each offer', 'Avoid AI entirely: recruiters always reject it'],
        answer: [1], why: 'AI saves time on adaptation, but you remain responsible for accuracy and honesty in every application.' },
      { id: 's-agent', dim: 'agents', type: 'single', kind: 'Situational decision',
        q: 'You build an agent that tracks your applications. What should it NOT do without your approval?',
        options: ['Organise offers in a table', 'Remind you of deadlines', 'Summarise job descriptions', 'Send emails to recruiters on your behalf'],
        answer: [3], why: 'Actions that speak for you or cannot be undone should always require human approval.' },
      { id: 's-show', dim: 'strategy', type: 'single', kind: 'Situational decision',
        q: 'What is the most convincing way to show an employer your AI skills?',
        options: ['List as many AI tools as possible on your CV', 'A short project showing a real problem, your workflow, and a result you checked', 'Say you use AI every day', 'Share screenshots of long conversations with a chatbot'],
        answer: [1], why: 'Employers look for applied judgement: a real problem, a clear method and a verified result.' }
    ],
    professional: [
      { id: 'p-map', dim: 'workflow', type: 'single', kind: 'Practical scenario',
        q: 'Your team spends 6 hours a week reconciling data. What is the first step before choosing a tool?',
        options: ['Buy the most popular AI tool', 'Map the current process: inputs, steps, decisions and exceptions', 'Ask each person to automate their part on their own', 'Replace the process entirely'],
        answer: [1], why: 'You can only optimise a process you understand. Mapping reveals where AI helps and where it adds risk.' },
      { id: 'p-conf', dim: 'data', type: 'single', kind: 'Situational decision',
        q: 'Can you paste confidential client data into a public AI tool?',
        options: ['Yes, if you delete the conversation afterwards', 'Yes, AI tools never store data', 'Only if your organisation has approved that tool for this type of data', 'Yes, if the client will never know'],
        answer: [2], why: 'Data handling depends on the tool’s terms and your organisation’s policies. Approval comes before use.' },
      { id: 'p-reg', dim: 'strategy', type: 'single', kind: 'Practical scenario',
        q: 'A colleague says a new AI rule “applies from next month”. What do you check first?',
        options: ['A summary on social media', 'Whether the text is adopted, and which provisions apply from which date, in the official source', 'What a competitor is doing', 'Nothing: rules apply to everyone at the same time'],
        answer: [1], why: 'Legislation moves through stages (proposed, adopted, in force, applicable) and provisions often apply at different dates.' }
    ],
    entrepreneur: [
      { id: 'e-use', dim: 'workflow', type: 'single', kind: 'Situational decision',
        q: 'Which AI use case should your business prioritise first?',
        options: ['The most impressive one for a demo', 'A frequent, time-consuming task with clear inputs and an easy-to-check output', 'Your most sensitive client relationship', 'Whatever your competitors announced'],
        answer: [1], why: 'Start where value is frequent and verification is easy. It builds confidence and measurable results.' },
      { id: 'e-support', dim: 'agents', type: 'single', kind: 'Practical scenario',
        q: 'You deploy a customer-support agent. What is essential?',
        options: ['Letting it answer every question, whatever happens', 'Hiding from customers that they talk to an agent', 'A clear handover to a human when it cannot resolve a case, and monitoring of its answers', 'Never updating it once deployed'],
        answer: [2], why: 'Human handover and monitoring protect your customers and your reputation.' },
      { id: 'e-cost', dim: 'strategy', type: 'single', kind: 'Practical scenario',
        q: 'An automation saves 10 hours a month, but the tool costs more than those hours are worth. What do you do?',
        options: ['Keep it: automation is always worth it', 'Reconsider: it is not profitable unless it brings other measurable value (quality, speed, scale)', 'Automate more tasks with the same tool to justify it', 'Stop measuring costs'],
        answer: [1], why: 'Automation is an investment: compare its full cost with the value it creates.' }
    ]
  },
  selfAssessment: [
    { dim: 'literacy', q: 'I can explain what generative AI does, and where it fails.' },
    { dim: 'tools',    q: 'I use AI tools in my work or studies, with instructions that give reliable results.' },
    { dim: 'workflow', q: 'I can map a process and identify which steps AI could support.' },
    { dim: 'agents',   q: 'I have designed or configured an AI agent or an automation.' },
    { dim: 'data',     q: 'I can structure data and interpret results critically.' },
    { dim: 'strategy', q: 'I can decide where AI creates value, and measure it.' }
  ],

  /* ---------- pathways ---------- */
  pathways: {
    student: { title: 'Prepare for the future of work',
      project: { title: 'Create an AI-assisted job-search workflow', text: 'Design a workflow that finds relevant offers, adapts your applications and tracks deadlines, with a human review at every step.' },
      modules: [
        { id: 'st-01', title: 'Understanding AI', dims: ['literacy'], level: 1, lessons: ['What artificial intelligence actually is', 'Machine learning and generative AI', 'Large language models', 'AI agents', 'AI limitations, reliability and responsible use'] },
        { id: 'st-02', title: 'AI & Employability', dims: ['strategy', 'tools'], level: 2, lessons: ['Skills employers increasingly expect', 'AI in recruitment and professional environments', 'Using AI for internship and job searches', 'CV, interview and portfolio preparation', 'Demonstrating AI capabilities to employers'] },
        { id: 'st-03', title: 'AI in the Workplace', dims: ['workflow'], level: 2, lessons: ['Understanding business workflows', 'Identifying repetitive and complex tasks', 'Applying AI to professional processes', 'Practical workplace scenarios'] },
        { id: 'st-04', title: 'Build Your First AI Agents', dims: ['agents'], level: 4, lessons: ['Understanding agent architecture', 'Instructions, tools and context', 'Creating specialized agents', 'Testing and improving agents'] },
        { id: 'st-05', title: 'Your AI Career Toolkit', dims: ['strategy'], level: 3, lessons: ['Practical projects', 'Portfolio development', 'Professional positioning', 'Continuous learning'] }
      ] },
    professional: { title: 'Become an AI-enabled professional',
      project: { title: 'Optimise an existing work process', text: 'Choose a real process, map it, identify where AI helps, define how outputs are checked, and measure the result against a baseline.' },
      modules: [
        { id: 'pr-01', title: 'The AI Workflow', dims: ['workflow'], level: 2, lessons: ['How AI changes professional workflows', 'Understanding human-AI collaboration', 'Identifying opportunities for optimization'] },
        { id: 'pr-02', title: 'Skills for the AI Era', dims: ['literacy', 'data'], level: 1, lessons: ['Technical and analytical skills', 'Critical thinking and problem solving', 'AI literacy and communication', 'Role-specific skill development'] },
        { id: 'pr-03', title: 'Applied AI', dims: ['tools', 'data'], level: 2, lessons: ['Selecting appropriate AI tools', 'Integrating AI into existing professional activities', 'Data security and responsible use'] },
        { id: 'pr-04', title: 'Certifications & Assessment', dims: ['tools'], level: 3, note: 'Athenable Academy training is not an accredited certification. Official certifications are delivered by their issuing organisations.',
          lessons: ['Relevant AI certifications for your field', 'Preparation materials and practice assessments', 'Learning objectives and exam readiness'] },
        { id: 'pr-05', title: 'Regulatory Intelligence', dims: ['strategy'], level: 3, note: 'Each regulatory lesson distinguishes adopted legislation, proposals, guidance and recommendations, with dated official sources.',
          lessons: ['The regulatory environment surrounding AI', 'Following legislative developments', 'Adopted legislation, proposals, guidance and recommendations', 'Sector-specific regulatory developments'] },
        { id: 'pr-06', title: 'Advanced AI Agents', dims: ['agents'], level: 4, lessons: ['Designing specialized agents', 'Connecting agents to authorized tools and data', 'Evaluating outputs', 'Security, governance and human oversight'] }
      ] },
    entrepreneur: { title: 'Build an AI-powered business',
      project: { title: 'Design an AI agent for a real business task', text: 'Pick one task in your business, define the agent’s instructions, tools, data access and human checkpoints, then test it on real cases.' },
      modules: [
        { id: 'en-01', title: 'AI for Business', dims: ['literacy', 'strategy'], level: 1, lessons: ['AI opportunities and limitations', 'AI business applications', 'The economics of automation', 'Identifying high-value use cases'] },
        { id: 'en-02', title: 'Business Process Intelligence', dims: ['workflow'], level: 2, lessons: ['Mapping business processes', 'Identifying operational bottlenecks', 'Prioritizing complex and repetitive tasks', 'Evaluating automation opportunities'] },
        { id: 'en-03', title: 'Build Your AI Agents', dims: ['agents'], level: 4, lessons: ['Designing business-specific agents', 'Agents for operations, research, sales and support', 'Connecting tools and authorized information sources', 'Testing, monitoring and improving agents'] },
        { id: 'en-04', title: 'Business Intelligence', dims: ['data'], level: 3, lessons: ['Collecting and structuring business data', 'Building dashboards', 'Tracking operational and financial indicators', 'Translating data into decisions'] },
        { id: 'en-05', title: 'Connected Operations', dims: ['workflow', 'agents'], level: 4, lessons: ['Sharing relevant information with employees', 'Communicating with clients and partners', 'Designing controlled information flows', 'Managing permissions and data access', 'Maintaining human oversight'] },
        { id: 'en-06', title: 'Market Intelligence', dims: ['data', 'strategy'], level: 3, lessons: ['Customer needs and behavior', 'Competitors and market dynamics', 'Suppliers and distribution channels', 'Investor expectations', 'Mapping the ecosystem from customer to investor'] },
        { id: 'en-07', title: 'AI-Driven Growth', dims: ['strategy'], level: 5, lessons: ['AI in business development', 'Strategic decision support', 'Operational scalability', 'Measuring the value of AI implementation'] }
      ] }
  }
};
