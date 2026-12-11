import { 
  NetworkNode, 
  NetworkEdge, 
  Suspect, 
  TimelineEvent, 
  GangCluster, 
  FirDocument, 
  InvestigationReport, 
  IntelligenceDataset 
} from '../types/intelligence';

// Network Graph Nodes (Suspects, Cases, Locations, Vehicles, Gangs)
export const initialNodes: NetworkNode[] = [
  // Criminals / Suspects
  {
    id: 'sus-1',
    name: 'Vikram "Viper" Singh',
    alias: 'Viper',
    type: 'criminal',
    riskScore: 96,
    age: 42,
    gang: 'Syndicate Alpha',
    degreeCentrality: 0.88,
    betweennessCentrality: 0.94,
    connectedCasesCount: 7,
    connectedPeopleCount: 15,
    previousRecords: ['FIR-2016-089 (Theft)', 'FIR-2021-312 (Armed Robbery)', 'FIR-2026-104 (Illegal Arms)'],
    locationName: 'North Delhi / Burari',
    x: 450,
    y: 280
  },
  {
    id: 'sus-2',
    name: 'Rajesh "Shadow" Malhotra',
    alias: 'Shadow',
    type: 'criminal',
    riskScore: 89,
    age: 38,
    gang: 'Cobra Syndicate',
    degreeCentrality: 0.74,
    betweennessCentrality: 0.81,
    connectedCasesCount: 5,
    connectedPeopleCount: 11,
    previousRecords: ['FIR-2019-144 (Carjacking)', 'FIR-2024-520 (Extortion)'],
    locationName: 'West Mumbai / Andheri',
    x: 250,
    y: 180
  },
  {
    id: 'sus-3',
    name: 'Anand "Professor" Roy',
    alias: 'Professor',
    type: 'criminal',
    riskScore: 92,
    age: 51,
    gang: 'Shadow Cartel',
    degreeCentrality: 0.82,
    betweennessCentrality: 0.96,
    connectedCasesCount: 8,
    connectedPeopleCount: 19,
    previousRecords: ['FIR-2017-042 (Money Laundering)', 'FIR-2022-801 (Cyber Fraud)', 'FIR-2026-090 (Crypto Heist)'],
    locationName: 'Bangalore / Indiranagar',
    x: 650,
    y: 200
  },
  {
    id: 'sus-4',
    name: 'Devraj "Ghost" Naik',
    alias: 'Ghost',
    type: 'criminal',
    riskScore: 84,
    age: 35,
    gang: 'Syndicate Alpha',
    degreeCentrality: 0.61,
    betweennessCentrality: 0.58,
    connectedCasesCount: 4,
    connectedPeopleCount: 8,
    previousRecords: ['FIR-2021-312 (Armed Robbery)'],
    locationName: 'North Delhi / Rohini',
    x: 320,
    y: 390
  },
  {
    id: 'sus-5',
    name: 'Karan "Blade" Sharma',
    alias: 'Blade',
    type: 'criminal',
    riskScore: 78,
    age: 29,
    gang: 'Cobra Syndicate',
    degreeCentrality: 0.52,
    betweennessCentrality: 0.44,
    connectedCasesCount: 3,
    connectedPeopleCount: 7,
    previousRecords: ['FIR-2023-411 (Assault)'],
    locationName: 'Noida / Sector 62',
    x: 180,
    y: 310
  },
  {
    id: 'sus-6',
    name: 'Sameer "Scorpio" Merchant',
    alias: 'Scorpio',
    type: 'criminal',
    riskScore: 87,
    age: 46,
    gang: 'Shadow Cartel',
    degreeCentrality: 0.69,
    betweennessCentrality: 0.72,
    connectedCasesCount: 6,
    connectedPeopleCount: 13,
    previousRecords: ['FIR-2018-902 (Smuggling)', 'FIR-2025-115 (Narcotics)'],
    locationName: 'Goa / Panaji',
    x: 750,
    y: 350
  },

  // Cases
  {
    id: 'case-101',
    name: 'FIR-2026-104: Inter-state Arms Supply',
    type: 'case',
    riskScore: 95,
    category: 'Arms Trafficking',
    degreeCentrality: 0.85,
    betweennessCentrality: 0.70,
    connectedCasesCount: 0,
    connectedPeopleCount: 6,
    locationName: 'Delhi-NCR Highway Checkpoint',
    x: 480,
    y: 120
  },
  {
    id: 'case-102',
    name: 'FIR-2024-520: Metro Extortion Racket',
    type: 'case',
    riskScore: 82,
    category: 'Extortion & Protection',
    degreeCentrality: 0.65,
    betweennessCentrality: 0.50,
    connectedCasesCount: 0,
    connectedPeopleCount: 4,
    locationName: 'Mumbai Central Transport Hub',
    x: 200,
    y: 450
  },
  {
    id: 'case-103',
    name: 'FIR-2026-090: Tech Park Crypto Siphoning',
    type: 'case',
    riskScore: 91,
    category: 'Cyber Crime & Money Laundering',
    degreeCentrality: 0.78,
    betweennessCentrality: 0.65,
    connectedCasesCount: 0,
    connectedPeopleCount: 5,
    locationName: 'Bangalore Electronic City',
    x: 780,
    y: 150
  },
  {
    id: 'case-104',
    name: 'FIR-2021-312: Central Bank Armored Truck Robbery',
    type: 'case',
    riskScore: 88,
    category: 'Armed Robbery',
    degreeCentrality: 0.70,
    betweennessCentrality: 0.60,
    connectedCasesCount: 0,
    connectedPeopleCount: 5,
    locationName: 'Connaught Place Outer Ring',
    x: 350,
    y: 220
  },

  // Locations
  {
    id: 'loc-1',
    name: 'Burari Warehousing District',
    type: 'location',
    riskScore: 75,
    category: 'Stash House / Safehouse',
    degreeCentrality: 0.60,
    betweennessCentrality: 0.55,
    connectedCasesCount: 4,
    connectedPeopleCount: 6,
    x: 580,
    y: 400
  },
  {
    id: 'loc-2',
    name: 'Container Terminal 4, JNPT Port',
    type: 'location',
    riskScore: 88,
    category: 'Transit Point',
    degreeCentrality: 0.72,
    betweennessCentrality: 0.68,
    connectedCasesCount: 3,
    connectedPeopleCount: 5,
    x: 120,
    y: 220
  },

  // Vehicles
  {
    id: 'veh-1',
    name: 'Black SUV DL-01-AX-9901',
    type: 'vehicle',
    riskScore: 90,
    category: 'Armor Tinted Vehicle',
    vehiclePlate: 'DL-01-AX-9901',
    degreeCentrality: 0.68,
    betweennessCentrality: 0.75,
    connectedCasesCount: 3,
    connectedPeopleCount: 4,
    x: 390,
    y: 490
  },
  {
    id: 'veh-2',
    name: 'Cargo Truck MH-04-CZ-4412',
    type: 'vehicle',
    riskScore: 82,
    category: 'Custom Chassis Transport',
    vehiclePlate: 'MH-04-CZ-4412',
    degreeCentrality: 0.54,
    betweennessCentrality: 0.49,
    connectedCasesCount: 2,
    connectedPeopleCount: 3,
    x: 820,
    y: 280
  },

  // Gangs
  {
    id: 'gang-1',
    name: 'Syndicate Alpha',
    type: 'gang',
    riskScore: 98,
    category: 'Organized Crime Cartel',
    degreeCentrality: 0.92,
    betweennessCentrality: 0.98,
    connectedCasesCount: 14,
    connectedPeopleCount: 24,
    x: 420,
    y: 350
  },
  {
    id: 'gang-2',
    name: 'Cobra Syndicate',
    type: 'gang',
    riskScore: 85,
    category: 'Regional Extortion & Hijacking',
    degreeCentrality: 0.70,
    betweennessCentrality: 0.75,
    connectedCasesCount: 9,
    connectedPeopleCount: 14,
    x: 150,
    y: 380
  },
  {
    id: 'gang-3',
    name: 'Shadow Cartel',
    type: 'gang',
    riskScore: 93,
    category: 'Financial Cyber Crime Network',
    degreeCentrality: 0.88,
    betweennessCentrality: 0.91,
    connectedCasesCount: 11,
    connectedPeopleCount: 18,
    x: 700,
    y: 280
  }
];

// Edges connecting nodes
export const initialEdges: NetworkEdge[] = [
  { id: 'e1', source: 'sus-1', target: 'case-101', type: 'involved_in', label: 'Primary Operative', strength: 0.95, caseRef: 'FIR-2026-104' },
  { id: 'e2', source: 'sus-1', target: 'case-104', type: 'involved_in', label: 'Mastermind', strength: 0.90, caseRef: 'FIR-2021-312' },
  { id: 'e3', source: 'sus-1', target: 'sus-4', type: 'associated_with', label: 'Frequent Co-Accused', strength: 0.85 },
  { id: 'e4', source: 'sus-1', target: 'gang-1', type: 'same_gang', label: 'Gang Founder / Kingpin', strength: 1.0 },
  { id: 'e5', source: 'sus-1', target: 'veh-1', type: 'same_vehicle', label: 'Registered Owner', strength: 0.88 },
  { id: 'e6', source: 'sus-1', target: 'loc-1', type: 'same_location', label: 'Frequent Hideout', strength: 0.82 },
  
  { id: 'e7', source: 'sus-2', target: 'case-102', type: 'involved_in', label: 'Lead Enforcer', strength: 0.89, caseRef: 'FIR-2024-520' },
  { id: 'e8', source: 'sus-2', target: 'sus-5', type: 'associated_with', label: 'Cell Operative', strength: 0.76 },
  { id: 'e9', source: 'sus-2', target: 'gang-2', type: 'same_gang', label: 'Regional Chief', strength: 0.92 },
  { id: 'e10', source: 'sus-2', target: 'loc-2', type: 'same_location', label: 'Drop Point Contact', strength: 0.79 },

  { id: 'e11', source: 'sus-3', target: 'case-103', type: 'involved_in', label: 'Architect & Hacker', strength: 0.97, caseRef: 'FIR-2026-090' },
  { id: 'e12', source: 'sus-3', target: 'sus-6', type: 'associated_with', label: 'Financial Handler', strength: 0.84 },
  { id: 'e13', source: 'sus-3', target: 'gang-3', type: 'same_gang', label: 'Technical Director', strength: 0.95 },
  { id: 'e14', source: 'sus-3', target: 'veh-2', type: 'same_vehicle', label: 'Tracked Transport', strength: 0.70 },

  // Cross-gang bridge connection! (Critical Intelligence)
  { id: 'e15', source: 'sus-1', target: 'sus-3', type: 'associated_with', label: 'Cross-Network Arms Supplier', strength: 0.92 },
  { id: 'e16', source: 'sus-4', target: 'case-104', type: 'involved_in', label: 'Getaway Driver', strength: 0.78, caseRef: 'FIR-2021-312' },
  { id: 'e17', source: 'sus-5', target: 'case-102', type: 'involved_in', label: 'Lookout', strength: 0.65, caseRef: 'FIR-2024-520' },
  { id: 'e18', source: 'sus-6', target: 'loc-1', type: 'same_location', label: 'Met for Cash Exchange', strength: 0.81 },
  { id: 'e19', source: 'gang-1', target: 'gang-3', type: 'associated_with', label: 'Joint Offense Coalition', strength: 0.85 }
];

// Suspect intelligence ranking table & detailed records
export const mockSuspects: Suspect[] = [
  {
    id: 'sus-1',
    rank: 1,
    name: 'Vikram "Viper" Singh',
    alias: 'Viper',
    riskScore: 96,
    casesCount: 7,
    connectionsCount: 15,
    gang: 'Syndicate Alpha',
    status: 'MOST WANTED',
    networkImportance: 98,
    degreeCentrality: 0.88,
    betweennessCentrality: 0.94,
    connectedCases: ['FIR-2016-089', 'FIR-2021-312', 'FIR-2026-104', 'FIR-2023-119', 'FIR-2025-402'],
    connectedPeople: ['Devraj Naik', 'Anand Roy', 'Sameer Merchant', 'Rajesh Malhotra'],
    aiExplanation: 'Subject appears as a critical connecting bridge node between Syndicate Alpha and Shadow Cartel. The individual is linked with 7 cases and 15 associates, orchestrating cross-state arms trafficking and heavy heist logistical operations.',
    lastKnownLocation: 'Burari Warehousing Belt, North Delhi',
    knownModusOperandi: ['Modified Armored SUV Escorts', 'Encrypted Radio Channels', 'Shell Real Estate Stash Houses']
  },
  {
    id: 'sus-3',
    rank: 2,
    name: 'Anand "Professor" Roy',
    alias: 'Professor',
    riskScore: 92,
    casesCount: 8,
    connectionsCount: 19,
    gang: 'Shadow Cartel',
    status: 'ACTIVE',
    networkImportance: 94,
    degreeCentrality: 0.82,
    betweennessCentrality: 0.96,
    connectedCases: ['FIR-2017-042', 'FIR-2022-801', 'FIR-2026-090', 'FIR-2024-910'],
    connectedPeople: ['Vikram Singh', 'Sameer Merchant', 'Karan Sharma'],
    aiExplanation: 'Subject exhibits exceptionally high betweenness centrality (0.96), acting as the central financial conduit for laundering illegal proceeds across digital asset wallets and offline bullion traders.',
    lastKnownLocation: 'Indiranagar Tech Hub, Bangalore',
    knownModusOperandi: ['Defi Tumblers', 'Hawala Transfer Networks', 'Offshore Shell LLCs']
  },
  {
    id: 'sus-2',
    rank: 3,
    name: 'Rajesh "Shadow" Malhotra',
    alias: 'Shadow',
    riskScore: 89,
    casesCount: 5,
    connectionsCount: 11,
    gang: 'Cobra Syndicate',
    status: 'SURVEILLANCE',
    networkImportance: 85,
    degreeCentrality: 0.74,
    betweennessCentrality: 0.81,
    connectedCases: ['FIR-2019-144', 'FIR-2024-520', 'FIR-2025-012'],
    connectedPeople: ['Karan Sharma', 'Vikram Singh'],
    aiExplanation: 'Subject controls extortion networks in transport terminals. Serves as regional tactical captain for Cobra Syndicate, connecting localized street enforcers with high-level contraband distributors.',
    lastKnownLocation: 'Andheri West Commercial Complex, Mumbai',
    knownModusOperandi: ['Extortion Ring Coercion', 'Container Port Cargo Hijacking']
  },
  {
    id: 'sus-6',
    rank: 4,
    name: 'Sameer "Scorpio" Merchant',
    alias: 'Scorpio',
    riskScore: 87,
    casesCount: 6,
    connectionsCount: 13,
    gang: 'Shadow Cartel',
    status: 'ACTIVE',
    networkImportance: 82,
    degreeCentrality: 0.69,
    betweennessCentrality: 0.72,
    connectedCases: ['FIR-2018-902', 'FIR-2025-115'],
    connectedPeople: ['Anand Roy', 'Vikram Singh'],
    aiExplanation: 'Key logistics handler facilitating coastal maritime contraband drops. High degree centrality within Shadow Cartel maritime transport cells.',
    lastKnownLocation: 'Panaji Port Area, Goa',
    knownModusOperandi: ['Coastal Fishing Trawler Smuggling', 'Falsified Port Manifests']
  },
  {
    id: 'sus-4',
    rank: 5,
    name: 'Devraj "Ghost" Naik',
    alias: 'Ghost',
    riskScore: 84,
    casesCount: 4,
    connectionsCount: 8,
    gang: 'Syndicate Alpha',
    status: 'DETAINED',
    networkImportance: 76,
    degreeCentrality: 0.61,
    betweennessCentrality: 0.58,
    connectedCases: ['FIR-2021-312'],
    connectedPeople: ['Vikram Singh'],
    aiExplanation: 'Specialized heist tactician and getaway driver. Tactical connection to Vikram Singh during the 2021 Central Bank armored truck heist.',
    lastKnownLocation: 'Tihar High-Security Cell, Delhi',
    knownModusOperandi: ['High-Speed Pursuit Evasion', 'Cloned Vehicle Registration Plates']
  },
  {
    id: 'sus-5',
    rank: 6,
    name: 'Karan "Blade" Sharma',
    alias: 'Blade',
    riskScore: 78,
    casesCount: 3,
    connectionsCount: 7,
    gang: 'Cobra Syndicate',
    status: 'SURVEILLANCE',
    networkImportance: 68,
    degreeCentrality: 0.52,
    betweennessCentrality: 0.44,
    connectedCases: ['FIR-2023-411', 'FIR-2024-520'],
    connectedPeople: ['Rajesh Malhotra'],
    aiExplanation: 'Field operative tasked with armed enforcement and intimidation tactics. Functions primarily under direction from Rajesh Malhotra.',
    lastKnownLocation: 'Sector 62 Commercial Hub, Noida',
    knownModusOperandi: ['Street Level Extortion', 'Coerced Real Estate Contracts']
  }
];

// Timeline Events (Historical Cases spanning years with repeat suspect highlights)
export const mockTimelineEvents: TimelineEvent[] = [
  {
    id: 'tl-1',
    year: 2016,
    date: '14 APR 2016',
    caseId: 'FIR-2016-089',
    caseTitle: 'Luxury Cargo Depot Warehouse Theft',
    crimeType: 'Grand Commercial Theft',
    location: 'Okhla Industrial Area, Phase II, New Delhi',
    suspectsInvolved: [
      { id: 'sus-1', name: 'Vikram Singh', alias: 'Viper', isRepeatOffender: true, appearanceCount: 4 }
    ],
    summary: 'Forced entry into electronics logistics hub. High-value microprocessors worth ₹3.2 Cr stolen using cloned security keycards.',
    historicalConnectionNote: 'Initial recorded appearance of Vikram "Viper" Singh in law enforcement database.'
  },
  {
    id: 'tl-2',
    year: 2018,
    date: '22 SEP 2018',
    caseId: 'FIR-2018-902',
    caseTitle: 'Coastal Contraband Interception',
    crimeType: 'Maritime Smuggling',
    location: 'Mormugao Port Limits, Goa',
    suspectsInvolved: [
      { id: 'sus-6', name: 'Sameer Merchant', alias: 'Scorpio', isRepeatOffender: true, appearanceCount: 3 }
    ],
    summary: 'Customs patrol intercepted unflagged vessel carrying unregistered luxury commodities and illegal radio transmitters.',
    historicalConnectionNote: 'Linked vessel manifest to maritime holding company managed by Anand Roy.'
  },
  {
    id: 'tl-3',
    year: 2019,
    date: '05 NOV 2019',
    caseId: 'FIR-2019-144',
    caseTitle: 'Interstate Armored Car Hijacking',
    crimeType: 'Armed Carjacking & Extortion',
    location: 'Mumbai-Pune Expressway Toll Gate',
    suspectsInvolved: [
      { id: 'sus-2', name: 'Rajesh Malhotra', alias: 'Shadow', isRepeatOffender: true, appearanceCount: 3 }
    ],
    summary: 'Armed gang intercepted commercial cash transport van; disabled GPS trackers with signal jammers.',
    historicalConnectionNote: 'Signal jammer frequency signature matched equipment seized later in 2021.'
  },
  {
    id: 'tl-4',
    year: 2021,
    date: '18 JUL 2021',
    caseId: 'FIR-2021-312',
    caseTitle: 'Central Bank Armored Truck Robbery',
    crimeType: 'Armed Robbery & Conspiracy',
    location: 'Connaught Place Outer Ring, New Delhi',
    suspectsInvolved: [
      { id: 'sus-1', name: 'Vikram Singh', alias: 'Viper', isRepeatOffender: true, appearanceCount: 4 },
      { id: 'sus-4', name: 'Devraj Naik', alias: 'Ghost', isRepeatOffender: false, appearanceCount: 1 }
    ],
    summary: 'Heist of ₹12.5 Cr in bullion and currency during high-noon transfer. Black SUV used in escape matched plate DL-01-AX-9901.',
    historicalConnectionNote: 'Historical Connection Found: Vikram Singh appeared in 3 previous multi-state robbery investigations.'
  },
  {
    id: 'tl-5',
    year: 2024,
    date: '11 FEB 2024',
    caseId: 'FIR-2024-520',
    caseTitle: 'Metro Extortion & Protection Syndicate Racket',
    crimeType: 'Organized Extortion',
    location: 'Mumbai Central Transport Terminal',
    suspectsInvolved: [
      { id: 'sus-2', name: 'Rajesh Malhotra', alias: 'Shadow', isRepeatOffender: true, appearanceCount: 3 },
      { id: 'sus-5', name: 'Karan Sharma', alias: 'Blade', isRepeatOffender: false, appearanceCount: 2 }
    ],
    summary: 'Systematic coercion of transport contractors across Western Railway logistics lines.',
    historicalConnectionNote: 'Funds traced directly into digital shell wallets created by Anand Roy.'
  },
  {
    id: 'tl-6',
    year: 2026,
    date: '02 AUG 2026',
    caseId: 'FIR-2026-104',
    caseTitle: 'High-Tech Inter-State Military Grade Arms Supply',
    crimeType: 'Arms Trafficking & Terrorism Supply',
    location: 'Delhi-NCR Highway Highway Checkpoint 4',
    suspectsInvolved: [
      { id: 'sus-1', name: 'Vikram Singh', alias: 'Viper', isRepeatOffender: true, appearanceCount: 4 },
      { id: 'sus-3', name: 'Anand Roy', alias: 'Professor', isRepeatOffender: true, appearanceCount: 3 }
    ],
    summary: 'Seizure of assault rifles and encrypted satellite comms concealed inside customized false-bottom truck containers.',
    historicalConnectionNote: 'Critical Intelligence: Confirms direct operative link between Syndicate Alpha (Vikram) and Shadow Cartel (Anand).'
  }
];

// Gang Communities detected by AI Community Algorithms (Louvain / Girvan-Newman)
export const mockGangClusters: GangCluster[] = [
  {
    id: 'gang-1',
    name: 'Syndicate Alpha',
    codeName: 'ALPHA-NET-01',
    membersCount: 12,
    casesCount: 24,
    locationsCount: 5,
    riskScore: 98,
    threatLevel: 'CRITICAL',
    leader: 'Vikram "Viper" Singh',
    primaryTerritory: 'Delhi-NCR & Northern Transport Corridors',
    keyActivities: ['Military Arms Trafficking', 'High-Value Armored Truck Heists', 'Contract Intimidation'],
    associatedGangs: [
      { gangId: 'gang-3', name: 'Shadow Cartel', relation: 'ALLIED' },
      { gangId: 'gang-2', name: 'Cobra Syndicate', relation: 'RIVAL' }
    ]
  },
  {
    id: 'gang-3',
    name: 'Shadow Cartel',
    codeName: 'SHADOW-CYBER-09',
    membersCount: 18,
    casesCount: 31,
    locationsCount: 8,
    riskScore: 94,
    threatLevel: 'CRITICAL',
    leader: 'Anand "Professor" Roy',
    primaryTerritory: 'Bangalore Tech Corridor, Goa Maritime Ports & Overseas Digital Wallets',
    keyActivities: ['Defi Crypto Heists', 'Hawala Money Laundering', 'Maritime Contraband Infiltration'],
    associatedGangs: [
      { gangId: 'gang-1', name: 'Syndicate Alpha', relation: 'ALLIED' },
      { gangId: 'gang-2', name: 'Cobra Syndicate', relation: 'SUPPLIER' }
    ]
  },
  {
    id: 'gang-2',
    name: 'Cobra Syndicate',
    codeName: 'COBRA-WEST-04',
    membersCount: 8,
    casesCount: 13,
    locationsCount: 4,
    riskScore: 85,
    threatLevel: 'HIGH',
    leader: 'Rajesh "Shadow" Malhotra',
    primaryTerritory: 'Greater Mumbai, Thane & Highway Toll Corridors',
    keyActivities: ['Transport Extortion', 'Cargo Truck Hijacking', 'Protection Rackets'],
    associatedGangs: [
      { gangId: 'gang-1', name: 'Syndicate Alpha', relation: 'RIVAL' },
      { gangId: 'gang-3', name: 'Shadow Cartel', relation: 'SUPPLIER' }
    ]
  }
];

// Sample FIR Document for Upload Pipeline Simulation
export const mockFirUploads: FirDocument[] = [
  {
    id: 'fir-doc-01',
    filename: 'FIR_2026_104_Arms_Trafficking_Burari.pdf',
    fileSize: '4.8 MB',
    uploadDate: '2026-08-26 14:10',
    status: 'COMPLETED',
    currentStep: 5,
    entitiesFound: {
      criminals: [
        { id: 'e-1', type: 'criminal', name: 'Vikram "Viper" Singh', confidence: 99.2, details: 'Named as Primary Conspirator & Cargo Recipient' },
        { id: 'e-2', type: 'criminal', name: 'Devraj Naik', confidence: 94.7, details: 'Identified as Vehicle Driver at Scene' }
      ],
      locations: [
        { id: 'e-3', type: 'location', name: 'Burari Warehousing District', confidence: 98.1, details: 'Primary Stash Location' },
        { id: 'e-4', type: 'location', name: 'Delhi-NCR Toll Gate 4', confidence: 96.5, details: 'Interception Coordinates' }
      ],
      vehicles: [
        { id: 'e-5', type: 'vehicle', name: 'Black SUV DL-01-AX-9901', confidence: 99.8, details: 'Bullet-resistant modified vehicle' },
        { id: 'e-6', type: 'vehicle', name: 'Custom Cargo Container Truck MH-04-CZ-4412', confidence: 95.4, details: 'False floor storage unit' }
      ],
      organizations: [
        { id: 'e-7', type: 'gang', name: 'Syndicate Alpha', confidence: 97.6, details: 'Organized Crime Network tag matched' }
      ],
      crimeTypes: [
        { id: 'e-8', type: 'case', name: 'Inter-state Arms Supply', confidence: 99.0, details: 'Section 25/27 Arms Act, IPC 120B' }
      ]
    }
  }
];

// Pre-packaged Investigation Reports
export const mockInvestigationReports: InvestigationReport[] = [
  {
    id: 'rep-9901',
    caseRef: 'COMBINED-SYNDICATE-2026',
    title: 'Comprehensive Intelligence Assessment: Syndicate Alpha & Shadow Cartel Nexus',
    generatedDate: '2026-08-26 14:45 IST',
    classification: 'TOP SECRET',
    executiveSummary: 'AI Graph Analytics has uncovered a covert operational alliance between Northern armed heist group "Syndicate Alpha" led by Vikram Singh, and Southern cyber/financial entity "Shadow Cartel" led by Anand Roy. Cross-node centrality calculations demonstrate that proceeds from physical armed robberies in Delhi-NCR are systematically routed through Bangalore crypto tumblers and laundered into Goa maritime real estate.',
    mainSuspects: [
      { name: 'Vikram Singh', alias: 'Viper', role: 'Armed Operations & Field Command', riskScore: 96 },
      { name: 'Anand Roy', alias: 'Professor', role: 'Cyber Laundering & Tech Director', riskScore: 92 },
      { name: 'Rajesh Malhotra', alias: 'Shadow', role: 'Western Logistics & Transport Protection', riskScore: 89 }
    ],
    importantConnections: [
      { entityA: 'Vikram Singh (Syndicate Alpha)', entityB: 'Anand Roy (Shadow Cartel)', connectionType: 'Cross-Network Bridge', impact: 'Enables high-speed laundering of heist loot into untraceable digital assets.' },
      { entityA: 'Black SUV (DL-01-AX-9901)', entityB: 'Burari Warehousing District', connectionType: 'Stash Mobility', impact: 'Vehicle observed at 4 distinct crime scenes over 36 months.' }
    ],
    suspiciousPatterns: [
      'Synchronized spikes in local extortion cases within 48 hours of major bullion shipments.',
      'Repeated use of cloned transport manifests registered to defunct maritime export firms in Panaji.',
      'Encrypted satellite communication ping matches recorded near Toll Gate 4 prior to heist operations.'
    ],
    recommendedActions: [
      'Issue Interpol Red Corner notice for Vikram Singh across state borders.',
      'Freeze 14 identified cold storage wallets linked to Anand Roy via Bangalore Cyber Crime Cell.',
      'Deploy tactical surveillance teams at Burari Warehouse Stash Node 4.',
      'Execute joint multi-state raid with Anti-Terrorism Squad (ATS) and Special Cell.'
    ]
  }
];

// Intelligence Database Records
export const mockDatasets: IntelligenceDataset[] = [
  {
    id: 'ds-1',
    name: 'National FIR Repository (2016-2026)',
    recordsCount: 148200,
    fileFormat: 'PDF/FIR',
    lastUpdated: '2026-08-26 13:30',
    qualityScore: 98.4,
    status: 'ACTIVE'
  },
  {
    id: 'ds-2',
    name: 'State Vehicle Registry & ANPR Camera Feed',
    recordsCount: 894000,
    fileFormat: 'CSV',
    lastUpdated: '2026-08-26 14:55',
    qualityScore: 96.8,
    status: 'ACTIVE'
  },
  {
    id: 'ds-3',
    name: 'Interstate Gang Intelligence Database (IGID)',
    recordsCount: 3890,
    fileFormat: 'GRAPH_JSON',
    lastUpdated: '2026-08-25 18:00',
    qualityScore: 99.1,
    status: 'ACTIVE'
  },
  {
    id: 'ds-4',
    name: 'Call Detail Record (CDR) & Cell Tower Logs',
    recordsCount: 2450000,
    fileFormat: 'EXCEL',
    lastUpdated: '2026-08-26 12:15',
    qualityScore: 94.2,
    status: 'INDEXING'
  }
];
