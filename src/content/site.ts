const base = 'Vietnam';

export const site = {
  name: 'CommsDock',
  url: 'https://commsdock.com',
  email: 'info@commsdock.com',
  description:
    `Independent voice engineering for businesses, MSPs and telco teams. Based in ${base}, working remotely with teams across Australia and the wider APAC region.`,
  positioning:
    'Work directly with one engineer to migrate phone systems, fix call quality, connect your CRM and plan voice AI handoffs.',
  availability: 'Enquire about availability',
  base,
  timezone: 'Asia/Ho_Chi_Minh',
  areaServed: 'Australia, APAC, and remote-first global engagements',
} as const;

export const navItems = [
  { href: '/services/', label: 'Services' },
  { href: '/work/', label: 'Work' },
  { href: '/notes/', label: 'Notes' },
  { href: '/about/', label: 'About' },
] as const;

export const services = [
  {
    slug: 'voice-telecommunications-engineering',
    shortTitle: 'PBX & contact centres',
    challenge: 'Move your PBX or contact centre',
    approach: 'Map numbers, queues and call routes before switching carriers or platforms.',
    title: 'PBX and contact centre engineering',
    summary:
      'Plan a migration around the calls your team needs to answer. Map numbers, SIP trunks, queues and overflow routes before the carrier cutover.',
    scope: 'Bring a list of sites, the current phone platform and any porting dates. Start with the number your team can least afford to miss.',
    related: { href: '/work/#pbx-migration', label: 'How a stalled migration became assignable work' },
    demo: {
      title: 'Where does a sales call go?',
      cases: [
        { label: 'Office open', path: ['Sales number', 'Sales queue', 'Available agent'], check: 'Call from an outside line and confirm the agent sees the correct queue.' },
        { label: 'Queue full', path: ['Sales number', 'Queue at capacity', 'Overflow team'], check: 'Fill the test queue and check that the overflow team can answer without sending the caller back.' },
        { label: 'After hours', path: ['Sales number', 'Closed greeting', 'Sales voicemail'], check: 'Leave a test message and confirm the right team receives it before the next shift.' },
      ],
    },
    outcomes: [
      'Cleaner call flows, routing logic, and handover documentation',
      'Voice platforms configured around business operations instead of vendor defaults',
      'Reduced ambiguity across carriers, trunks, endpoints, queues, and users',
    ],
    capabilities: [
      'NEC PBX',
      'Panasonic PBX',
      'Avaya IP Office',
      'Avaya Contact Center',
      'Webex Calling',
      'BroadWorks call centre',
      '3CX',
      'Yeastar Cloud PBX',
    ],
  },
  {
    slug: 'voice-network-cloud-infrastructure',
    shortTitle: 'Networks & cloud',
    challenge: 'Track down unreliable calls',
    approach: 'Trace the path from office Wi-Fi and routers to the cloud phone system to isolate where calls break up or drop.',
    title: 'Networks and cloud for voice',
    summary:
      'Trace dropped calls across Wi-Fi, routers and cloud services. Plan how phones and approved applications should connect when a site changes internet links.',
    scope: 'Start with one affected site. Describe when calls drop, which devices are affected and whether the fault follows a change of connection.',
    related: { href: '/work/#static-egress', label: 'One public IP across multiple links' },
    demo: {
      title: 'Which address does a service see?',
      cases: [
        { label: 'Primary link', path: ['Office network', 'Primary internet link', 'Primary public IP'], check: 'Record the address seen by the destination service on a normal connection.' },
        { label: 'Backup link', path: ['Office network', 'Backup internet link', 'Different public IP'], check: 'A service that only accepts the primary address may reject this traffic. Check the destination logs.' },
        { label: 'Fixed exit', path: ['Either internet link', 'Shared egress gateway', 'One fixed public IP'], check: 'Route selected traffic through the gateway. Confirm the destination sees the same address on both links.' },
      ],
    },
    outcomes: [
      'Voice-ready LAN, WAN, Wi-Fi, and cloud foundations',
      'Single public egress IP patterns for customers with multiple WAN links and allowlisted outbound connections',
      'Practical migration and coexistence plans across legacy PBX, cloud PBX, UC, and call centre platforms',
    ],
    capabilities: [
      'AWS EC2 on Ubuntu',
      'AWS security groups',
      'Amazon SES',
      'Static egress IP design',
      'VLAN design',
      'Ubiquiti Wi-Fi and AP configuration',
      'DrayTek router configuration',
      'TP-Link router configuration',
      'SIP trunking and call flow design',
      'Voice-ready LAN/WAN configuration',
    ],
  },
  {
    slug: 'software-for-voice-operations',
    shortTitle: 'CRM & software',
    challenge: 'Connect calls to your CRM',
    approach: 'Bring call records into the tools your team uses for follow-up, reporting and support.',
    title: 'Software for voice operations',
    summary:
      'Connect your phone system to the CRM or service desk so staff can see who called, what happened and who owns the follow-up.',
    scope: 'Pick one manual step. Describe which platform produces the call record, where it needs to appear and what the next person should do.',
    related: { href: '/notes/field-to-api-telecom-software/', label: 'From PBX to API — why voice AI starts with call-flow reality' },
    demo: {
      title: 'Who follows up a missed call?',
      cases: [
        { label: 'Known caller', path: ['Missed call', 'One CRM match', 'Task for account owner'], check: 'Confirm the task contains a callback number and a link to the original call.' },
        { label: 'No match', path: ['Missed call', 'No CRM match', 'Team callback queue'], check: 'Check that staff can pick up the callback without linking it to the wrong account.' },
        { label: 'Repeat event', path: ['Call event replayed', 'Existing call ID', 'Keep original task'], check: 'Replay the same event and verify that the CRM still shows a single task for that call.' },
      ],
    },
    outcomes: [
      'Internal tools that reduce manual provisioning, reporting, and ticketing drag',
      'Integrations that connect voice platforms with CRM, service desk, and business systems',
      'Maintainable software delivered by someone who understands voice telecom context',
    ],
    capabilities: [
      'Application development',
      'API design',
      'System integration',
      'Automation tooling',
      'Code review and modernisation',
      'Voice analytics dashboards',
    ],
  },
  {
    slug: 'voice-ai-systems',
    shortTitle: 'Voice AI',
    challenge: 'Give voice AI a human fallback',
    approach: 'Decide which calls AI can handle and how callers reach the right person when they need help.',
    title: 'Voice AI systems',
    summary:
      'Choose which calls a voice assistant can handle, test its answers and design a clear path to a person when the caller needs help.',
    scope: 'Bring one common caller request, the source your team trusts for the answer and the queue that should receive escalations.',
    related: { href: '/work/#voice-ai', label: 'Reviewing call handling and escalation risks' },
    demo: {
      title: 'When should AI transfer a call?',
      cases: [
        { label: 'Routine question', path: ['Opening hours request', 'Approved hours available', 'Read the hours to the caller'], check: 'Compare the spoken answer with the approved schedule, including public holidays.' },
        { label: 'No answer', path: ['Opening hours request', 'Lookup unavailable', 'Transfer to reception'], check: 'Simulate a failed lookup. The assistant should explain the handoff without guessing the hours.' },
        { label: 'Person requested', path: ['Caller asks for a person', 'Stop automation', 'Transfer to reception'], check: 'Try asking for a person mid-sentence and confirm the caller reaches the intended queue.' },
      ],
    },
    outcomes: [
      'Voice AI workflows tied to measurable caller and operator outcomes',
      'Safer retrieval and automation patterns for customer and internal knowledge',
      'Cost, latency, quality, and evaluation discipline before production rollout',
    ],
    capabilities: [
      'Voice AI stack design',
      'Call workflow automation',
      'Speech-to-text and text-to-speech integration',
      'Retrieval systems',
      'Evaluation harnesses',
      'Guardrails and escalation paths',
    ],
  },
] as const;

export const engagementModels = [
  {
    title: 'Discovery',
    summary: 'A focused scoping conversation to understand the voice estate, call flows, platform risk, and business goal.',
  },
  {
    title: 'Project',
    summary: 'Fixed-scope design, build, review, or modernisation work with defined outcomes and handover.',
  },
  {
    title: 'Fractional',
    summary: 'Ongoing voice telecom, architecture, and software support for teams that need senior engineering capacity without a permanent hire.',
  },
  {
    title: 'Remote contractor',
    summary: 'Senior remote delivery support for telco vendors, MSPs, integrators, and project teams that need specific PBX, contact centre, cloud, network, or voice AI expertise.',
  },
] as const;
