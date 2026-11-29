/* Athenable Journal — PROTOTYPE DATA ONLY.
   In production everything below comes from Sanity (see sanity-schema/ and queries.ts).
   Articles, series and references are labelled SAMPLES that only demonstrate the layout.
   They contain no regulatory facts: never publish them as real content. */
window.JOURNAL = {
  categories: [
    { slug: 'pharmaceutical-intelligence', number: '01', title: 'Pharmaceutical Intelligence', primary: true, accent: '#7FA6F0', icon: 'capsule', order: 1,
      description: 'Our primary editorial pillar: regulatory intelligence, European pharmaceutical legislation and the prevention of medicine shortages.',
      topics: ['Regulatory intelligence', 'European pharmaceutical legislation', 'Shortage Prevention Plans', 'Medicine shortage prevention', 'Regulatory compliance', 'Regulatory affairs'] },
    { slug: 'pharma-supply-chain', number: '02', title: 'Pharma & Supply Chain', accent: '#4FA3C7', icon: 'network', order: 2,
      description: 'Manufacturing, sourcing and distribution: the industrial dependencies behind pharmaceutical market continuity.',
      topics: ['Manufacturing', 'Supply chain resilience', 'Procurement and sourcing', 'Distribution networks', 'Industrial dependencies', 'Market continuity', 'Stakeholder relationships'] },
    { slug: 'ai-digital-transformation', number: '03', title: 'AI & Digital Transformation', accent: '#8E9BFF', icon: 'neural', order: 3,
      description: 'How artificial intelligence, automation and data governance are reshaping pharmaceutical operations and decisions.',
      topics: ['AI in pharmaceutical operations', 'Intelligent automation', 'Data governance', 'Digital transformation', 'AI-assisted decision-making', 'Workflow optimization'] },
    { slug: 'medtech-innovation', number: '04', title: 'MedTech Innovation', accent: '#7FD0E6', icon: 'pulse', order: 4,
      description: 'Medical technology, MedTech entrepreneurship and the emerging business models of healthcare innovation.',
      topics: ['Medical technology', 'MedTech entrepreneurship', 'Medical devices', 'Healthcare innovation', 'Technology development', 'Emerging business models'] },
    { slug: 'strategic-perspectives', number: '05', title: 'Strategic Perspectives', accent: '#B7C6E6', icon: 'compass', order: 5,
      description: 'Business strategy, governance and competitiveness: executive thinking on the transformation of the industry.',
      topics: ['Business strategy', 'Corporate governance', 'Industry competitiveness', 'Executive decision-making', 'Strategic transformation', 'Economic and industrial models'] }
  ],
  formats: [
    { slug: 'regulatory-briefing',   title: 'Regulatory Briefing',   description: 'Regulatory developments, their scope and their implications.' },
    { slug: 'industry-analysis',     title: 'Industry Analysis',     description: 'Structural changes and challenges within the pharmaceutical sector.' },
    { slug: 'strategic-insight',     title: 'Strategic Insight',     description: 'Original perspectives on pharmaceutical intelligence and industry transformation.' },
    { slug: 'technology-outlook',    title: 'Technology Outlook',    description: 'The impact of AI, automation and emerging technologies.' },
    { slug: 'executive-perspective', title: 'Executive Perspective', description: 'Strategic thinking on governance, competitiveness and decision-making.' }
  ],
  authors: {
    'athenable-editorial': { name: 'Athenable Editorial', title: 'Editorial team, Brussels', bio: 'Author biographies, photographs and LinkedIn profiles are managed in Sanity.' }
  },
  series: [
    { slug: 'future-of-pharmaceutical-intelligence', title: 'The Future of Pharmaceutical Intelligence', description: 'How regulatory information becomes structured, shared and actionable.' },
    { slug: 'understanding-eu-pharmaceutical-regulation', title: 'Understanding European Pharmaceutical Regulation', description: 'A guided reading of the framework, its stages and its obligations.' },
    { slug: 'ai-across-the-value-chain', title: 'AI Across the Pharmaceutical Value Chain', description: 'Where intelligent automation creates value, and where it should not be used.' },
    { slug: 'evolution-of-shortage-prevention', title: 'The Evolution of Medicine Shortage Prevention', description: 'From reactive reporting to anticipation and continuity planning.' }
  ],
  // Chosen in Sanity: Journal settings → Featured analysis
  featuredSlug: 'sample-shortage-prevention-plans-where-to-start',
  posts: [
    { slug: 'sample-shortage-prevention-plans-where-to-start', sample: true, featured: true,
      title: 'Shortage Prevention Plans: where to start', subtitle: 'Organising the information a plan depends on before writing it.',
      excerpt: 'A structured way to approach the information a Shortage Prevention Plan relies on, from suppliers and sites to internal documentation.',
      category: 'pharmaceutical-intelligence', format: 'regulatory-briefing', series: 'evolution-of-shortage-prevention',
      tags: ['SPP', 'EU regulation', 'documentation'], author: 'athenable-editorial', publishedAt: '2026-11-18', lastReviewed: '2026-11-18', readingTime: 6,
      jurisdiction: 'European Union', regulatory: true },
    { slug: 'sample-mapping-supplier-dependencies', sample: true,
      title: 'Mapping supplier dependencies before they become risks', subtitle: 'Single-source exposure as an information problem.',
      excerpt: 'Why a clear view of suppliers, sites and single-source dependencies is the foundation of supply continuity.',
      category: 'pharma-supply-chain', format: 'industry-analysis', series: 'evolution-of-shortage-prevention',
      tags: ['suppliers', 'risk', 'supply chain'], author: 'athenable-editorial', publishedAt: '2026-11-10', readingTime: 5 },
    { slug: 'sample-ai-inside-existing-tools', sample: true, featured: true,
      title: 'AI inside the tools teams already use', subtitle: 'Assistance in the working environment, not another platform.',
      excerpt: 'Bringing assistance to the working environment instead of asking teams to adopt yet another platform.',
      category: 'ai-digital-transformation', format: 'technology-outlook', series: 'ai-across-the-value-chain',
      tags: ['AI', 'workflow', 'adoption'], author: 'athenable-editorial', publishedAt: '2026-11-03', readingTime: 5 },
    { slug: 'sample-reading-regulation-in-stages', sample: true,
      title: 'Proposed, adopted, applicable: reading regulation in stages', subtitle: 'Why the stage of a text changes what it means for a company.',
      excerpt: 'A method to distinguish what is proposed, what is adopted, what is in force and what actually applies.',
      category: 'pharmaceutical-intelligence', format: 'strategic-insight', series: 'understanding-eu-pharmaceutical-regulation',
      tags: ['method', 'EU regulation', 'compliance'], author: 'athenable-editorial', publishedAt: '2026-10-27', lastReviewed: '2026-10-27', readingTime: 7,
      jurisdiction: 'European Union', regulatory: true },
    { slug: 'sample-structuring-a-medtech-project', sample: true,
      title: 'Structuring a MedTech project from the first prototype', subtitle: 'Evidence, decisions and documentation from day one.',
      excerpt: 'How founders can organise information, decisions and evidence early, without slowing innovation down.',
      category: 'medtech-innovation', format: 'strategic-insight',
      tags: ['founders', 'MedTech', 'structure'], author: 'athenable-editorial', publishedAt: '2026-10-20', readingTime: 4 },
    { slug: 'sample-regulation-as-a-strategic-signal', sample: true,
      title: 'Reading regulation as a strategic signal', subtitle: 'What new requirements reveal about an organisation.',
      excerpt: 'New requirements also reveal where an organisation needs better information, coordination and foresight.',
      category: 'strategic-perspectives', format: 'executive-perspective', series: 'future-of-pharmaceutical-intelligence',
      tags: ['strategy', 'regulation', 'leadership'], author: 'athenable-editorial', publishedAt: '2026-10-13', readingTime: 7 },
    { slug: 'sample-from-spreadsheets-to-structured-intelligence', sample: true,
      title: 'From spreadsheets to structured intelligence', subtitle: 'A reviewable source of truth for regulatory work.',
      excerpt: 'What changes when scattered files become a structured, reviewable source of truth for regulatory work.',
      category: 'pharmaceutical-intelligence', format: 'industry-analysis', series: 'future-of-pharmaceutical-intelligence',
      tags: ['data', 'Excel', 'structure'], author: 'athenable-editorial', publishedAt: '2026-10-06', readingTime: 4 },
    { slug: 'sample-audit-a-workflow-before-automating-it', sample: true,
      title: 'Audit a workflow before automating it', subtitle: 'Automation works best on processes that are understood.',
      excerpt: 'A short method to map a process, its data and its decisions before you optimise it.',
      category: 'ai-digital-transformation', format: 'technology-outlook', series: 'ai-across-the-value-chain',
      tags: ['audit', 'automation', 'method'], author: 'athenable-editorial', publishedAt: '2026-09-29', readingTime: 6 }
  ]
};
