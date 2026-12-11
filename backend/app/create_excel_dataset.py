import os
import random
import datetime
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Set deterministic seed for reproducibility
random.seed(42)

MAX_DATE = datetime.date(2026, 9, 30)
MIN_DATE = datetime.date(2010, 1, 1)

def random_date(start_date, end_date):
    if start_date > end_date:
        start_date, end_date = end_date, start_date
    delta_days = (end_date - start_date).days
    if delta_days <= 0:
        return start_date
    return start_date + datetime.timedelta(days=random.randint(0, delta_days))

# Data pools
FIRST_NAMES_MALE = [
    "Aarav", "Kabir", "Vikram", "Rohan", "Sanjay", "Amit", "Devendra", "Rajesh", "Sunil", "Manish",
    "Pankaj", "Ashok", "Deepak", "Rakesh", "Vijay", "Manoj", "Ajay", "Suresh", "Dinesh", "Ramesh",
    "Gaurav", "Harish", "Mukesh", "Naveen", "Pawan", "Sachin", "Vikas", "Vinod", "Anil", "Arun",
    "Balwant", "Chandan", "Dharmendra", "Girish", "Hemant", "Imran", "Javed", "Kamal", "Lalit", "Mahesh",
    "Nitin", "Omkar", "Pradeep", "Qasim", "Ranjit", "Satish", "Tarun", "Umesh", "Vivek", "Wasim",
    "Yogesh", "Zameer", "Farooq", "Tariq", "Gurcharan", "Harpreet", "Jaswinder", "Kuldeep", "Manpreet", "Navjot"
]

FIRST_NAMES_FEMALE = [
    "Pooja", "Sunita", "Reena", "Anjali", "Kavita", "Suman", "Meena", "Rani", "Geeta", "Seema",
    "Shabana", "Rubina", "Parveen", "Nasreen", "Rekha", "Simran", "Preeti", "Mamta", "Pinky", "Monika"
]

LAST_NAMES = [
    "Sharma", "Verma", "Singh", "Kumar", "Gupta", "Yadav", "Patel", "Mishra", "Pandey", "Khan",
    "Ansari", "Qureshi", "Malik", "Choudhary", "Thakur", "Reddy", "Nair", "Das", "Banerjee", "Chatterjee",
    "Ghosh", "Saha", "Bose", "Dutta", "Mukherjee", "Roy", "Sengupta", "Chakraborty", "Bhattacharya", "Jha",
    "Tiwari", "Shukla", "Dubey", "Upadhyay", "Tripathi", "Pathak", "Pandit", "Dwivedi", "Awasthi", "Chaubey",
    "Garg", "Bansal", "Goel", "Mittal", "Agrawal", "Jindal", "Singhal", "Kansal", "Bhatia", "Kapoor",
    "Malhotra", "Khurana", "Sethi", "Kohli", "Arora", "Chopra", "Suri", "Grover", "Sawhney", "Tandon"
]

ALIASES = [
    "Bhaiya", "Chhota", "Ustad", "Doctor", "Panditji", "Master", "Shooter", "Captain", "Sultan", "Nawab",
    "Badshah", "Tiger", "Toofan", "Rocket", "Bullet", "Sniper", "Commander", "Chacha", "Mama", "Guru",
    "Khalifa", "Don", "Boss", "Sethji", "Lala", "Munna", "Guddu", "Kallu", "Bablu", "Raju",
    "Bittu", "Monu", "Sonu", "Pappu", "Tinku", "Bunty", "Goldy", "Rocky", "Rambo", "Cobra",
    "Viper", "Panther", "Phantom", "Ghost", "Shadow", "Hawk", "Eagle", "Falcon", "Wolf", "Fox",
    "Cheetah", "Lion", "Jaguar", "Hunter", "Stalker", "Striker", "Storm", "Cyclone", "Thunder", "Blaze",
    "Fire", "Spark", "Razor", "Blade", "Dagger", "Hammer", "Axe", "Iron", "Steel", "Tank",
    "Cipher", "Hacker", "Byte", "Matrix", "Proxy", "Ghost-Net", "Zero", "Nexus", "Vector", "Apex",
    "Hawala King", "Carrier", "Courier", "Logistics", "Pilot", "Driver", "Transporter", "Smuggler", "Trader", "Broker",
    "Finance", "Banker", "Accountant", "Treasurer", "Auditor", "Cashier", "Dealer", "Supplier", "Agent", "Fixer"
]

GANGS = [
    "D-Company Syndicate", "Bishnoi Crime Network", "Bambambai Cartel", "Purvanchal Mafia", "Gawli Gang",
    "Chhota Rajan Faction", "Neeraj Bawana Syndicate", "Kala Jathedi Network", "Subhash Thakur Syndicate",
    "Mukhtar Syndicate Network", "Atiq Legacy Syndicate", "Sundar Bhati Gang", "Tillu Tajpuria Faction",
    "Lawrence-Brar Global Syndicate", "Irfan Chhenu Syndicate", "Hashim Baba Syndicate", "Eastern Coal Mafia",
    "North-East Extortion Syndicate", "Southern Sand Mafia", "Cross-Border Narcotic Ring", "Cyber Syndicate 404",
    "Independent Operative"
]

CRIME_TYPES = [
    "Narcotics Trafficking", "Extortion & Protection Racket", "Contract Killing / Homicide", "Arms Smuggling",
    "Money Laundering & Hawala", "Cyber Financial Fraud", "Kidnapping for Ransom", "Illegal Sand & Coal Mining",
    "Human Trafficking", "Terror Financing", "Counterfeit Currency Distribution", "Organized Vehicle Theft",
    "Illegal Real Estate Land Grabbing", "Illegal Sports Betting & Match Fixing", "Forgery & Fake Identity Syndicate"
]

RELATIONSHIP_TYPES = [
    "COMMANDS", "FINANCES", "OPERATES_WITH", "FAMILY_TIE", "SUPPLIES_WEAPONS", "CYBER_COLLUSION",
    "LAUNDERS_FOR", "LOGISTICS_SUPPORT", "LEGAL_SHIELD", "POLITICAL_PATRONAGE", "CORRUPT_CONTACT",
    "HARBORS_FUGITIVE", "CO-ACCUSED", "RIVAL_OPERATIVE"
]

EVIDENCE_SOURCES = [
    "CDR_ANALYSIS", "INTERCEPTED_COMMS", "CONFESSION_RECORD", "FINANCIAL_TRAIL", "PHYSICAL_SURVEILLANCE",
    "CYBER_FORENSICS", "CONFIDENTIAL_INFORMANT", "SEIZED_DIGITAL_DEVICE", "CCTV_SURVEILLANCE"
]

LOCATIONS_DATA = [
    ("LOC001", "New Delhi", "Delhi", "Central", "Meeting Point", "High"),
    ("LOC002", "Mumbai", "Maharashtra", "South Mumbai", "Hawala Counter", "High"),
    ("LOC003", "Kolkata", "West Bengal", "Bhowanipore", "Transit Hub", "Moderate"),
    ("LOC004", "Bengaluru", "Karnataka", "Indiranagar", "Cyber Syndicate Hub", "Moderate"),
    ("LOC005", "Hyderabad", "Telangana", "Old City", "Meeting Point", "High"),
    ("LOC006", "Ahmedabad", "Gujarat", "Navrangpura", "Hawala Counter", "High"),
    ("LOC007", "Chennai", "Tamil Nadu", "George Town", "Port Area Hub", "Moderate"),
    ("LOC008", "Lucknow", "Uttar Pradesh", "Hazratganj", "Safehouse", "High"),
    ("LOC009", "Kanpur", "Uttar Pradesh", "Anwarganj", "Arms Cache Hub", "High"),
    ("LOC010", "Patna", "Bihar", "Danapur", "Hideout", "High"),
    ("LOC011", "Varanasi", "Uttar Pradesh", "Cantt", "Transit Hub", "Moderate"),
    ("LOC012", "Jaipur", "Rajasthan", "Mansarovar", "Safehouse", "Moderate"),
    ("LOC013", "Surat", "Gujarat", "Varachha", "Hawala Counter", "Moderate"),
    ("LOC014", "Pune", "Maharashtra", "Shivajinagar", "Meeting Point", "Moderate"),
    ("LOC015", "Nagpur", "Maharashtra", "Sitabuldi", "Transit Hub", "Moderate"),
    ("LOC016", "Indore", "Madhya Pradesh", "Vijay Nagar", "Safehouse", "Moderate"),
    ("LOC017", "Bhopal", "Madhya Pradesh", "TT Nagar", "Hideout", "Moderate"),
    ("LOC018", "Chandigarh", "Punjab", "Sector 17", "Meeting Point", "Moderate"),
    ("LOC019", "Ludhiana", "Punjab", "Model Town", "Arms Cache Hub", "High"),
    ("LOC020", "Amritsar", "Punjab", "Border Zone", "Cross-Border Transit", "Critical"),
    ("LOC021", "Jalandhar", "Punjab", "Cantt", "Transit Hub", "Moderate"),
    ("LOC022", "Meerut", "Uttar Pradesh", "Sotiganj", "Vehicle Chop Shop", "High"),
    ("LOC023", "Ghaziabad", "Uttar Pradesh", "Kavi Nagar", "Hideout", "High"),
    ("LOC024", "Noida", "Uttar Pradesh", "Sector 62", "Cyber Syndicate Hub", "High"),
    ("LOC025", "Gurugram", "Haryana", "Cyber Hub", "Financial Hub", "Moderate"),
    ("LOC026", "Faridabad", "Haryana", "NIT", "Safehouse", "Moderate"),
    ("LOC027", "Prayagraj", "Uttar Pradesh", "Civil Lines", "Meeting Point", "High"),
    ("LOC028", "Gorakhpur", "Uttar Pradesh", "Golghar", "Transit Hub", "High"),
    ("LOC029", "Ranchi", "Jharkhand", "Doranda", "Mining Extortion Hub", "High"),
    ("LOC030", "Dhanbad", "Jharkhand", "Bank More", "Coal Cartel Hub", "Critical"),
    ("LOC031", "Bhubaneswar", "Odisha", "Saheed Nagar", "Transit Hub", "Moderate"),
    ("LOC032", "Guwahati", "Assam", "Paltan Bazaar", "Transit Hub", "High"),
    ("LOC033", "Siliguri", "West Bengal", "Pradhan Nagar", "Cross-Border Transit", "Critical"),
    ("LOC034", "Kochi", "Kerala", "Marine Drive", "Port Area Hub", "Moderate"),
    ("LOC035", "Visakhapatnam", "Andhra Pradesh", "Gajuwaka", "Port Area Hub", "Moderate"),
    ("LOC036", "Goa", "Goa", "Panaji", "Narcotics Distribution", "High"),
    ("LOC037", "Dehradun", "Uttarakhand", "Rajpur Road", "Safehouse", "Low"),
    ("LOC038", "Raipur", "Chhattisgarh", "Pandri", "Transit Hub", "Moderate"),
    ("LOC039", "Jammu", "Jammu and Kashmir", "Gandhi Nagar", "Border Transit", "Critical"),
    ("LOC040", "Srinagar", "Jammu and Kashmir", "Lal Chowk", "Security Sensitive", "Critical")
]

VEHICLE_MODELS = [
    ("Toyota Fortuner", "SUV"), ("Mahindra Scorpio-N", "SUV"), ("Mahindra Thar", "SUV"),
    ("Hyundai Creta", "SUV"), ("Tata Harrier", "SUV"), ("Kia Seltos", "SUV"),
    ("Toyota Innova Crysta", "MUV"), ("Mahindra Bolero", "Utility SUV"), ("Maruti Suzuki Swift", "Hatchback"),
    ("Hyundai i20", "Hatchback"), ("Honda City", "Sedan"), ("Hyundai Verna", "Sedan"),
    ("BMW 5 Series", "Luxury Sedan"), ("Mercedes-Benz E-Class", "Luxury Sedan"), ("Audi A6", "Luxury Sedan"),
    ("Royal Enfield Classic 350", "Motorcycle"), ("Bajaj Pulsar 220", "Motorcycle"), ("KTM Duke 390", "Motorcycle"),
    ("Tata Ace", "Commercial Light Truck"), ("Mahindra Pickup", "Commercial Truck")
]

AGENCIES = [
    "Special Cell / ATS", "State Crime Branch", "Special Task Force (STF)", "Central Bureau of Investigation (CBI)",
    "Enforcement Directorate (ED)", "Narcotics Control Bureau (NCB)", "National Investigation Agency (NIA)",
    "Economic Offences Wing (EOW)", "District Anti-Gang Squad"
]

print("Generating relational intelligence data...")

# 1. GENERATE SUSPECTS (1600 rows)
suspects = []
for i in range(1, 1601):
    s_id = f"S{i:04d}"
    gender = "Female" if random.random() < 0.12 else "Male"
    if gender == "Female":
        fn = random.choice(FIRST_NAMES_FEMALE)
    else:
        fn = random.choice(FIRST_NAMES_MALE)
    ln = random.choice(LAST_NAMES)
    full_name = f"{fn} {ln}"
    
    # 85% have aliases, some have multiple, some None
    if random.random() < 0.88:
        alias = f"{random.choice(ALIASES)} {ln}" if random.random() < 0.35 else random.choice(ALIASES)
    else:
        alias = "None"
        
    age = random.randint(21, 68)
    
    # Enforce years_active <= age - 18 strictly
    max_active = max(1, age - 18)
    years_active = random.randint(1, max_active)
    
    # Calculate valid FIR dates: first_fir_date and last_fir_date
    earliest_fir_year = max(2010, 2026 - years_active)
    first_fir_date = random_date(datetime.date(earliest_fir_year, 1, 1), datetime.date(2025, 6, 1))
    last_fir_date = random_date(first_fir_date, MAX_DATE)
    
    # Strict validation: first_fir_date <= last_fir_date <= MAX_DATE
    assert first_fir_date <= last_fir_date <= MAX_DATE, f"Invalid date for {s_id}"
    
    gang = random.choice(GANGS)
    loc = random.choice(LOCATIONS_DATA)
    loc_id = loc[0]
    
    status_weights = ["Active", "Under Surveillance", "Incarcerated", "Absconding", "On Bail"]
    status_prob = [0.38, 0.28, 0.16, 0.10, 0.08]
    status = random.choices(status_weights, weights=status_prob)[0]
    
    prior_convictions = random.choices([0, 1, 2, 3, 4, 5, 6, 8, 10], weights=[0.35, 0.25, 0.15, 0.10, 0.06, 0.04, 0.03, 0.015, 0.005])[0]
    pending_warrants = random.choices([0, 1, 2, 3, 4], weights=[0.45, 0.30, 0.15, 0.07, 0.03])[0]
    
    blood_group = random.choice(["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"])
    phone_masked = f"+91-{random.randint(70, 99)}******{random.randint(10, 99)}"
    passport_masked = f"{random.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}{random.randint(10, 99)}****{random.randint(1, 9)}" if random.random() < 0.65 else "NOT_ISSUED"
    nationality = "Indian" if random.random() < 0.94 else random.choice(["Nepali", "Bangladeshi", "Pakistani (Declared)", "Myanmar National"])
    
    primary_crime = random.choice(CRIME_TYPES)
    secondary_crime = random.choice(CRIME_TYPES) if random.random() < 0.55 else "None"
    
    suspects.append({
        "suspect_id": s_id,
        "full_name": full_name,
        "alias": alias,
        "age": age,
        "gender": gender,
        "blood_group": blood_group,
        "nationality": nationality,
        "primary_phone_masked": phone_masked,
        "passport_masked": passport_masked,
        "primary_location_id": loc_id,
        "primary_location_city": loc[1],
        "gang_affiliation": gang,
        "primary_crime_specialization": primary_crime,
        "secondary_crime_specialization": secondary_crime,
        "current_status": status,
        "years_active": years_active,
        "prior_convictions_count": prior_convictions,
        "pending_warrants_count": pending_warrants,
        "first_fir_date": first_fir_date.strftime("%Y-%m-%d"),
        "last_fir_date": last_fir_date.strftime("%Y-%m-%d"),
        "data_classification": "RESTRICTED // LAW ENFORCEMENT SENSITIVE"
    })

print(f"Generated {len(suspects)} suspects.")

# 2. GENERATE RELATIONSHIPS (Graph Edges: ~8,200 edges)
# We cluster suspects into gangs / communities so the graph has natural modularity, hubs, and cross-gang bridges!
relationships = []
edge_set = set()
rel_id_counter = 1

# Helper to add edge
def add_rel(src, tgt, r_type, conf, d1, d2, src_ev):
    global rel_id_counter
    if src == tgt:
        return
    pair = tuple(sorted([src, tgt]))
    if (pair, r_type) in edge_set:
        return
    edge_set.add((pair, r_type))
    relationships.append({
        "relationship_id": f"REL{rel_id_counter:06d}",
        "source_suspect_id": src,
        "target_suspect_id": tgt,
        "relationship_type": r_type,
        "confidence_score": round(conf, 2),
        "first_observed_date": d1.strftime("%Y-%m-%d"),
        "last_observed_date": d2.strftime("%Y-%m-%d"),
        "evidence_source": src_ev,
        "verification_status": "VERIFIED" if conf >= 0.75 else "UNCONFIRMED_INTEL"
    })
    rel_id_counter += 1

# Group suspects by gang
gang_members = {}
for s in suspects:
    g = s["gang_affiliation"]
    if g not in gang_members:
        gang_members[g] = []
    gang_members[g].append(s["suspect_id"])

# Internal gang command, finance, and operational links
for g, members in gang_members.items():
    if len(members) < 2:
        continue
    # Pick 2-4 key leaders/kingpins in each gang
    leaders = members[:max(1, min(4, len(members) // 10))]
    sub_leaders = members[len(leaders):len(leaders) + max(2, len(members) // 6)]
    foot_soldiers = members[len(leaders) + len(sub_leaders):]
    
    # Leaders command sub-leaders
    for sl in sub_leaders:
        boss = random.choice(leaders)
        d1 = random_date(datetime.date(2018, 1, 1), datetime.date(2023, 1, 1))
        d2 = random_date(d1, MAX_DATE)
        add_rel(boss, sl, "COMMANDS", random.uniform(0.85, 0.99), d1, d2, random.choice(["CDR_ANALYSIS", "INTERCEPTED_COMMS", "CONFESSION_RECORD"]))
        if random.random() < 0.6:
            add_rel(boss, sl, "FINANCES", random.uniform(0.80, 0.95), d1, d2, "FINANCIAL_TRAIL")
            
    # Sub-leaders command and operate with foot soldiers
    for fs in foot_soldiers:
        sl = random.choice(sub_leaders) if sub_leaders else random.choice(leaders)
        d1 = random_date(datetime.date(2020, 1, 1), datetime.date(2024, 1, 1))
        d2 = random_date(d1, MAX_DATE)
        r_type = random.choice(["OPERATES_WITH", "LOGISTICS_SUPPORT", "SUPPLIES_WEAPONS", "LAUNDERS_FOR"])
        add_rel(sl, fs, r_type, random.uniform(0.65, 0.92), d1, d2, random.choice(EVIDENCE_SOURCES))

    # Dense peer links within gang
    for _ in range(len(members) * 3):
        m1, m2 = random.sample(members, 2)
        d1 = random_date(datetime.date(2019, 1, 1), datetime.date(2024, 1, 1))
        d2 = random_date(d1, MAX_DATE)
        r_type = random.choice(["OPERATES_WITH", "CO-ACCUSED", "FAMILY_TIE", "CYBER_COLLUSION"])
        add_rel(m1, m2, r_type, random.uniform(0.55, 0.90), d1, d2, random.choice(EVIDENCE_SOURCES))

# Cross-gang relationships (Arms suppliers, Hawala channels, Cyber collusions, Rivalries)
all_ids = [s["suspect_id"] for s in suspects]
for _ in range(2500):
    s1, s2 = random.sample(all_ids, 2)
    d1 = random_date(datetime.date(2018, 1, 1), datetime.date(2024, 1, 1))
    d2 = random_date(d1, MAX_DATE)
    r_type = random.choice(["SUPPLIES_WEAPONS", "LAUNDERS_FOR", "FINANCES", "CYBER_COLLUSION", "RIVAL_OPERATIVE", "CORRUPT_CONTACT", "HARBORS_FUGITIVE"])
    add_rel(s1, s2, r_type, random.uniform(0.50, 0.92), d1, d2, random.choice(EVIDENCE_SOURCES))

print(f"Generated {len(relationships)} graph edges (relationships).")

# 3. GENERATE CASES (2,200 cases)
cases = []
for i in range(1, 2201):
    c_id = f"CASE{i:05d}"
    c_type = random.choice(CRIME_TYPES)
    loc = random.choice(LOCATIONS_DATA)
    f_date = random_date(datetime.date(2014, 1, 1), MAX_DATE)
    sev = random.choices(["Critical", "High", "Medium", "Low"], weights=[0.20, 0.40, 0.30, 0.10])[0]
    st = random.choices(["Open", "Under Investigation", "Chargesheet Filed", "Under Trial", "Convicted", "Cold Case"], weights=[0.25, 0.30, 0.20, 0.15, 0.07, 0.03])[0]
    fir_num = f"FIR/{f_date.year}/{loc[1][:3].upper()}/{random.randint(101, 9999):04d}"
    agency = random.choice(AGENCIES)
    
    cases.append({
        "case_id": c_id,
        "fir_number": fir_num,
        "case_title": f"State vs. {c_type} Syndicate [{loc[1]}]",
        "crime_category": c_type,
        "severity_level": sev,
        "fir_registration_date": f_date.strftime("%Y-%m-%d"),
        "primary_location_id": loc[0],
        "incident_city": loc[1],
        "case_status": st,
        "lead_investigating_agency": agency
    })

print(f"Generated {len(cases)} cases.")

# 4. GENERATE SUSPECT_CASES (Relational links between suspects and cases: ~5,500 links)
suspect_cases = []
sc_set = set()
sc_counter = 1
ROLES = ["Kingpin / Mastermind", "Lead Shooter / Enforcer", "Financier / Hawala Handler", "Logistics Courier", "Cyber Operator", "Harborer / Safehouse Provider", "Weapons Procurer", "Informant / Accomplice"]

for c in cases:
    # 2 to 6 suspects per case
    n_suspects = random.randint(1, 5)
    sampled_suspects = random.sample(all_ids, n_suspects)
    for s_id in sampled_suspects:
        if (s_id, c["case_id"]) in sc_set:
            continue
        sc_set.add((s_id, c["case_id"]))
        suspect_cases.append({
            "link_id": f"LNK{sc_counter:06d}",
            "suspect_id": s_id,
            "case_id": c["case_id"],
            "accused_role": random.choice(ROLES),
            "charge_status": random.choice(["Named in FIR", "Arrested", "Chargesheeted", "Absconding", "Granted Bail", "Acquitted"]),
            "sections_invoked": random.choice(["IPC 302, 120B, Arms Act", "IPC 420, 467, IT Act 66D", "NDPS Act Sec 21/29", "PMLA Act 2002 Sec 3", "IPC 384, 386, 506", "UAPA Sec 18/20"])
        })
        sc_counter += 1

print(f"Generated {len(suspect_cases)} suspect-case links.")

# 5. GENERATE VEHICLES (~1,800 vehicles)
vehicles = []
STATE_CODES = ["DL", "MH", "UP", "HR", "PB", "GJ", "KA", "TS", "WB", "RJ", "BR", "JH"]
for i in range(1, 1851):
    v_id = f"VEH{i:05d}"
    st_code = random.choice(STATE_CODES)
    dist_code = f"{random.randint(1, 24):02d}"
    plate = f"{st_code}-{dist_code}-**-{random.randint(1000, 9999)}"
    v_model, v_type = random.choice(VEHICLE_MODELS)
    owner = random.choice(all_ids)
    stolen = "YES" if random.random() < 0.18 else "NO"
    reg_date = random_date(datetime.date(2015, 1, 1), MAX_DATE)
    
    vehicles.append({
        "vehicle_id": v_id,
        "owner_suspect_id": owner,
        "masked_plate_number": plate,
        "vehicle_category": v_type,
        "make_and_model": v_model,
        "registration_state": st_code,
        "is_reported_stolen_or_fake_plate": stolen,
        "registration_date": reg_date.strftime("%Y-%m-%d"),
        "gps_tracker_installed": "YES" if random.random() < 0.22 else "NO"
    })

print(f"Generated {len(vehicles)} vehicles.")

# 6. GENERATE PHONES (~2,600 phones)
phones = []
CARRIERS = ["Airtel", "Jio", "Vodafone-Idea", "BSNL", "Foreign eSIM (Thuraya/Matrix)"]
for i in range(1, 2601):
    p_id = f"PHN{i:05d}"
    owner = random.choice(all_ids)
    p_num = f"+91-{random.randint(70, 99)}******{random.randint(10, 99)}"
    carrier = random.choice(CARRIERS)
    burner = "YES" if random.random() < 0.45 else "NO"
    enc_app = "YES" if random.random() < 0.72 else "NO"
    imei_hash = f"IMEI_HASH_{random.randint(100000, 999999):X}{random.randint(1000, 9999)}"
    d1 = random_date(datetime.date(2018, 1, 1), datetime.date(2025, 1, 1))
    d2 = random_date(d1, MAX_DATE)
    
    phones.append({
        "phone_id": p_id,
        "suspect_id": owner,
        "masked_phone_number": p_num,
        "imei_signature_hash": imei_hash,
        "telecom_carrier": carrier,
        "is_burner_device": burner,
        "uses_encrypted_messaging_signal_telegram": enc_app,
        "first_call_tower_date": d1.strftime("%Y-%m-%d"),
        "last_active_tower_date": d2.strftime("%Y-%m-%d")
    })

print(f"Generated {len(phones)} phones.")

# 7. GENERATE FINANCIAL EVENTS (4,200 transactions)
financial_events = []
CHANNELS = ["Hawala Cash Route", "Crypto Tether (USDT)", "Mule Current Account Transfer", "Layered Shell Company NEFT", "Cash Handover / Courier", "Illegal Casino Chips Token"]
for i in range(1, 4201):
    t_id = f"TXN{i:06d}"
    src, tgt = random.sample(all_ids, 2)
    amt = random.choices(
        [random.randint(50000, 500000), random.randint(500000, 2500000), random.randint(2500000, 10000000), random.randint(10000000, 80000000)],
        weights=[0.45, 0.35, 0.15, 0.05]
    )[0]
    chn = random.choice(CHANNELS)
    t_date = random_date(datetime.date(2018, 1, 1), MAX_DATE)
    loc = random.choice(LOCATIONS_DATA)
    fiu_flag = "FLAGGED_SUSPICIOUS" if (amt > 2000000 or chn in ["Hawala Cash Route", "Crypto Tether (USDT)"]) and random.random() < 0.65 else "UNFLAGGED"
    
    financial_events.append({
        "transaction_id": t_id,
        "source_suspect_id": src,
        "target_suspect_id": tgt,
        "amount_inr": amt,
        "transfer_channel": chn,
        "transaction_date": t_date.strftime("%Y-%m-%d"),
        "origin_location_id": loc[0],
        "origin_city": loc[1],
        "fiu_alert_status": fiu_flag
    })

print(f"Generated {len(financial_events)} financial transactions.")

# 8. GENERATE LOCATIONS TABLE (40 rows)
locations_table = []
for loc in LOCATIONS_DATA:
    locations_table.append({
        "location_id": loc[0],
        "city": loc[1],
        "state": loc[2],
        "district_zone": loc[3],
        "infrastructure_type": loc[4],
        "threat_risk_zone": loc[5],
        "jurisdiction_command": f"{loc[1]} Police Commissionerate"
    })

# 9. GENERATE CHRONOLOGICAL EVENTS LOG (~8,500 intelligence events)
events = []
EVT_TYPES = [
    "FIR_REGISTERED", "PHYSICAL_SURVEILLANCE_SIGHTING", "PHONE_INTERCEPT_RECORDED", "SAFEHOUSE_RAID",
    "ARREST_EXECUTED", "BAIL_GRANTED", "WEAPONS_RECOVERY", "HAWALA_TRANSFER_INTERCEPTED", "VEHICLE_CHOPPED_RECOVERED",
    "CROSS_BORDER_INFILTRATION_FLAG", "COURT_HEARING_ATTENDED"
]
for i in range(1, 8501):
    e_id = f"EVT{i:06d}"
    s_id = random.choice(all_ids)
    e_type = random.choice(EVT_TYPES)
    loc = random.choice(LOCATIONS_DATA)
    e_date = random_date(datetime.date(2016, 1, 1), MAX_DATE)
    c_link = random.choice(cases)["case_id"] if random.random() < 0.65 else "NO_DIRECT_CASE"
    
    events.append({
        "event_id": e_id,
        "suspect_id": s_id,
        "event_type": e_type,
        "event_date": e_date.strftime("%Y-%m-%d"),
        "location_id": loc[0],
        "location_city": loc[1],
        "linked_case_id": c_link,
        "operational_summary": f"{e_type.replace('_', ' ').title()} logged for subject {s_id} at {loc[1]} facility."
    })

print(f"Generated {len(events)} operational intelligence events.")

# 10. GENERATE MASTER SUSPECTS SUMMARY (Derived strictly from real graph/relational counts, NO fake formulas or date bugs!)
# Let's count actual relational associates, vehicles, phones, cases, transactions for each suspect
assoc_counts = {s["suspect_id"]: 0 for s in suspects}
for r in relationships:
    assoc_counts[r["source_suspect_id"]] += 1
    assoc_counts[r["target_suspect_id"]] += 1

case_counts = {s["suspect_id"]: 0 for s in suspects}
for sc in suspect_cases:
    case_counts[sc["suspect_id"]] += 1

veh_counts = {s["suspect_id"]: 0 for s in suspects}
for v in vehicles:
    veh_counts[v["owner_suspect_id"]] += 1

phone_counts = {s["suspect_id"]: 0 for s in suspects}
for p in phones:
    phone_counts[p["suspect_id"]] += 1

txn_counts = {s["suspect_id"]: 0 for s in suspects}
txn_volume = {s["suspect_id"]: 0 for s in suspects}
for f in financial_events:
    txn_counts[f["source_suspect_id"]] += 1
    txn_counts[f["target_suspect_id"]] += 1
    txn_volume[f["source_suspect_id"]] += f["amount_inr"]

master_suspects = []
for s in suspects:
    sid = s["suspect_id"]
    master_suspects.append({
        "suspect_id": s["suspect_id"],
        "full_name": s["full_name"],
        "alias": s["alias"],
        "age": s["age"],
        "gender": s["gender"],
        "nationality": s["nationality"],
        "blood_group": s["blood_group"],
        "primary_location_id": s["primary_location_id"],
        "primary_location_city": s["primary_location_city"],
        "gang_affiliation": s["gang_affiliation"],
        "primary_crime_specialization": s["primary_crime_specialization"],
        "secondary_crime_specialization": s["secondary_crime_specialization"],
        "current_status": s["current_status"],
        "years_active": s["years_active"],
        "first_fir_date": s["first_fir_date"],
        "last_fir_date": s["last_fir_date"],
        "prior_convictions_count": s["prior_convictions_count"],
        "pending_warrants_count": s["pending_warrants_count"],
        "confirmed_associates_count": assoc_counts[sid],
        "linked_criminal_cases_count": case_counts[sid],
        "registered_vehicles_count": veh_counts[sid],
        "tracked_phone_numbers_count": phone_counts[sid],
        "financial_transactions_count": txn_counts[sid],
        "total_financial_volume_inr": txn_volume[sid],
        "primary_phone_masked": s["primary_phone_masked"],
        "passport_masked": s["passport_masked"],
        "data_classification": s["data_classification"]
    })

print("Writing all datasets into multi-sheet Excel workbook (.xlsx)...")

wb = openpyxl.Workbook()
# remove default sheet
wb.remove(wb.active)

# Color palettes for sheets
HEADER_FILL = PatternFill(start_color="1F2937", end_color="1F2937", fill_type="solid") # Dark slate
HEADER_FONT = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
CELL_FONT = Font(name="Segoe UI", size=9)
BORDER = Border(
    left=Side(style='thin', color="E5E7EB"),
    right=Side(style='thin', color="E5E7EB"),
    top=Side(style='thin', color="E5E7EB"),
    bottom=Side(style='thin', color="E5E7EB")
)

sheets_to_create = [
    ("Master_Suspects_1600", master_suspects),
    ("Relationships_Graph_Edges", relationships),
    ("Cases", cases),
    ("Suspect_Cases_Links", suspect_cases),
    ("Vehicles", vehicles),
    ("Phones", phones),
    ("Financial_Transactions", financial_events),
    ("Locations", locations_table),
    ("Intelligence_Events", events)
]

for sheet_name, data_list in sheets_to_create:
    ws = wb.create_sheet(title=sheet_name)
    if not data_list:
        continue
    
    headers = list(data_list[0].keys())
    
    # Write headers
    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=False)
        cell.border = BORDER
        
    # Write rows
    for row_idx, record in enumerate(data_list, 2):
        for col_idx, header in enumerate(headers, 1):
            val = record[header]
            cell = ws.cell(row=row_idx, column=col_idx, value=val)
            cell.font = CELL_FONT
            cell.border = BORDER
            if isinstance(val, (int, float)):
                cell.alignment = Alignment(horizontal="right", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center")
                
    # Adjust column widths
    ws.row_dimensions[1].height = 24
    for col_idx, header in enumerate(headers, 1):
        col_letter = get_column_letter(col_idx)
        max_len = max(len(str(header)), max(len(str(row[header])) for row in data_list[:50]))
        ws.column_dimensions[col_letter].width = min(35, max(12, max_len + 3))

# Save output files
output_dir = r"c:\Users\KIIT\Documents\SentinelX"
xlsx_path = os.path.join(output_dir, "SentinelX_Intelligence_Dataset.xlsx")
xls_compat_path = os.path.join(output_dir, "SentinelX_Intelligence_Dataset.xls")

print(f"Saving to {xlsx_path}...")
wb.save(xlsx_path)

# Also create copy at .xls path so whatever file name the user or scripts search for is immediately present
import shutil
shutil.copyfile(xlsx_path, xls_compat_path)

print(f"Dataset successfully created:\n- {xlsx_path}\n- {xls_compat_path}")
