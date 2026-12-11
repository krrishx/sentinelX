"""Generate SentinelX Criminal Intelligence Dataset — 1600 rows, 35 features."""
import random, string
from datetime import date, timedelta
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

random.seed(2026)

# ── Reference pools ──────────────────────────────────────────────
FIRST = ["Vikram","Rajesh","Anand","Devraj","Karan","Sameer","Pooja","Arjun","Farooq","Kavita",
         "Rohit","Sunil","Deepak","Amit","Pradeep","Nitin","Manoj","Sanjay","Ramesh","Anil",
         "Naveen","Vishal","Pankaj","Gaurav","Abhishek","Ravi","Harsh","Yogesh","Dinesh","Ashok",
         "Neha","Priya","Sunita","Rekha","Meena","Savita","Geeta","Lakshmi","Anjali","Divya"]
LAST = ["Singh","Malhotra","Roy","Naik","Sharma","Khan","Deshmukh","Singhania","Ahmed","Nair",
        "Yadav","Verma","Gupta","Joshi","Patel","Chauhan","Mishra","Dubey","Pandey","Reddy",
        "Tiwari","Saxena","Bhatt","Iyer","Menon","Das","Bose","Pillai","Choudhary","Thakur"]
ALIAS = ["Viper","Shadow","Professor","Ghost","Blade","Scorpion","Queenpin","Hawkeye","Czar",
         "Falcon","Don","Tiger","Cobra","Jackal","Raven","Panther","Wolf","Fox","Hyena","Shark",
         "Bull","Eagle","Crow","Mongoose","Bear","Lynx","Puma","Raptor","Mamba","Venom",""]
CRIMES = ["Armed Robbery","Drug Trafficking","Money Laundering","Cyber Fraud","Extortion",
          "Illegal Arms Smuggling","Kidnapping","Murder","Human Trafficking","Counterfeiting",
          "Vehicle Theft","Burglary","Assault","Forgery","Organized Crime","Terror Financing",
          "Gold Smuggling","Land Grabbing","Contract Killing","Crypto Heist","Hawala Operations",
          "Racketeering","Identity Theft","Bank Fraud","Wildlife Smuggling"]
SEVERITY = {"Armed Robbery":7,"Drug Trafficking":8,"Money Laundering":7,"Cyber Fraud":6,
            "Extortion":6,"Illegal Arms Smuggling":8,"Kidnapping":9,"Murder":10,
            "Human Trafficking":9,"Counterfeiting":5,"Vehicle Theft":4,"Burglary":4,
            "Assault":5,"Forgery":4,"Organized Crime":8,"Terror Financing":10,
            "Gold Smuggling":5,"Land Grabbing":5,"Contract Killing":10,"Crypto Heist":7,
            "Hawala Operations":7,"Racketeering":6,"Identity Theft":5,"Bank Fraud":6,
            "Wildlife Smuggling":6}
LOCS = ["North Delhi","South Delhi","West Mumbai","East Mumbai","Bangalore","Kolkata","Chennai",
        "Hyderabad","Pune","Ahmedabad","Jaipur","Lucknow","Chandigarh","Noida","Gurugram",
        "Patna","Bhopal","Indore","Nagpur","Varanasi","Surat","Visakhapatnam","Kochi","Goa",
        "Dehradun","Ranchi","Guwahati","Amritsar","Jodhpur","Coimbatore"]
GANGS = ["Syndicate Alpha","Cobra Syndicate","Shadow Cartel","Red Tiger Clan","Iron Fist Network",
         "Black Lotus Triad","Golden Hawk Mafia","Silver Fox Ring","Venom Brotherhood",
         "Phoenix Syndicate","Lone Wolf","Independent","Unknown Affiliation","Delta Force Gang",
         "Neptune Ring","Omega Cartel"]
REL_TYPES = ["OPERATES_WITH","FINANCES","COMMANDS","SUPPLIES_WEAPONS","CYBER_COLLUSION",
             "LAUNDERS_FOR","LOGISTICS_LINK","COMMUNICATION_LINK","FAMILY_TIE","INFORMANT"]
STATUSES = ["ACTIVE","SURVEILLANCE","DETAINED","ABSCONDING","MOST WANTED","RELEASED ON BAIL",
            "UNDER INVESTIGATION"]
GENDERS = ["Male","Male","Male","Male","Male","Female","Female","Female"]
EDUCATION = ["Illiterate","Primary","Secondary","Higher Secondary","Graduate","Post-Graduate","Unknown"]
BLOOD_GROUPS = ["A+","A-","B+","B-","O+","O-","AB+","AB-"]

def rand_date(start_year=2015, end_year=2026):
    s = date(start_year,1,1); e = date(end_year,12,31)
    return s + timedelta(days=random.randint(0,(e-s).days))

def rand_phone():
    return f"+91-{random.randint(70000,99999)}{random.randint(10000,99999)}"

def rand_plate():
    st = random.choice(["DL","MH","KA","TN","UP","HR","RJ","GJ","MP","WB","AP","TS"])
    return f"{st}-{random.randint(1,99):02d}-{random.choice(string.ascii_uppercase)}{random.choice(string.ascii_uppercase)}-{random.randint(1000,9999)}"

def row(i):
    is_king = random.random() < 0.06
    is_high = random.random() < 0.25 or is_king
    is_bridge = random.random() < 0.12

    age = random.randint(18,65)
    gender = random.choice(GENDERS)
    education = random.choice(EDUCATION)
    blood_group = random.choice(BLOOD_GROUPS)
    height_cm = random.randint(155,195)
    weight_kg = random.randint(50,110)
    has_tattoo = random.randint(0,1)
    has_scar = random.randint(0,1)

    dc = round(random.uniform(0.7,0.98) if is_king else random.uniform(0.4,0.8) if is_bridge else random.uniform(0.01,0.65),4)
    bc = round(random.uniform(0.6,0.99) if is_bridge else random.uniform(0.5,0.95) if is_king else random.uniform(0.0,0.6),4)
    cc = round(random.uniform(0.1,0.9),4)
    ec = round(random.uniform(0.6,1.0) if is_king else random.uniform(0.0,0.7),4)
    pr = round(random.uniform(0.05,0.2) if is_king else random.uniform(0.001,0.08),6)

    cases = random.randint(6,20) if is_king else random.randint(3,12) if is_high else random.randint(0,5)
    assoc = random.randint(10,40) if is_king else random.randint(5,20) if is_high else random.randint(0,10)
    convictions = random.randint(2,12) if is_high else random.randint(0,4)
    years = random.randint(8,30) if is_king else random.randint(0,18)
    states = random.randint(3,10) if is_king else random.randint(1,5)
    enc_comms = random.randint(15,100) if is_high else random.randint(0,20)
    burners = random.randint(5,25) if is_high else random.randint(0,8)
    sus_trans = random.randint(15,80) if is_king else random.randint(0,20)
    wealth = round(random.uniform(100,5000) if is_king else random.uniform(20,800) if is_high else random.uniform(0,200),2)
    comm_size = random.randint(3,20)
    comm_risk = round(random.uniform(60,95) if is_king else random.uniform(20,80),2)
    is_leader = 1 if is_king else (1 if random.random()<0.04 else 0)
    intl = 1 if random.random()<(0.6 if is_king else 0.12) else 0
    political = 1 if random.random()<(0.4 if is_king else 0.06) else 0
    repeat = 1 if convictions>=2 else 0
    warrants = 1 if random.random()<(0.5 if is_high else 0.08) else 0
    abscond = 1 if random.random()<(0.3 if is_high else 0.04) else 0

    crime = random.choice(CRIMES)
    sev = SEVERITY.get(crime,5)
    crime2 = random.choice(CRIMES) if random.random()<0.5 else ""
    loc = random.choice(LOCS)
    loc2 = random.choice(LOCS) if states>2 else ""
    gang = random.choice(GANGS)
    status = random.choice(STATUSES)
    rel_type = random.choice(REL_TYPES)

    first_fir_date = rand_date(2015,2024)
    last_fir_date = rand_date(first_fir_date.year,2026)
    arrest_count = random.randint(0,convictions+2)
    bail_count = random.randint(0,arrest_count)
    weapons_seized = random.randint(0,8) if is_high else random.randint(0,2)
    vehicles_linked = random.randint(0,5)
    phone_numbers = random.randint(1,burners+2)
    bank_accounts = random.randint(1,6) if is_high else random.randint(1,3)
    social_media = random.randint(0,5)
    safe_houses = random.randint(1,6) if is_king else random.randint(0,2)

    # Risk score
    risk = (dc*8 + bc*10 + ec*5 + min(pr*100,5) + min(cases,10)*1.2 + min(assoc,15)*0.4
            + convictions*2.5 + min(years,15)*0.3 + sev*1.2 + states*0.8
            + min(enc_comms,30)*0.05 + burners*0.3 + min(sus_trans,20)*0.15
            + intl*3 + political*2 + repeat*4 + warrants*5 + abscond*6
            + is_leader*4 + comm_risk*0.05 + random.gauss(0,3))
    risk = max(1,min(100,round(risk)))

    name = f"{random.choice(FIRST)} {random.choice(LAST)}"
    alias = random.choice(ALIAS)

    return [
        f"S{i:04d}", name, alias, age, gender, education, blood_group, height_cm, weight_kg,
        has_tattoo, has_scar, loc, loc2, gang, status,
        crime, crime2, sev, rel_type,
        dc, bc, cc, ec, pr,
        cases, assoc, convictions, years, states,
        enc_comms, burners, sus_trans, wealth,
        comm_size, comm_risk, is_leader,
        intl, political, repeat, warrants, abscond,
        arrest_count, bail_count, weapons_seized, vehicles_linked,
        phone_numbers, bank_accounts, social_media, safe_houses,
        first_fir_date.isoformat(), last_fir_date.isoformat(),
        rand_phone(), rand_plate() if vehicles_linked>0 else "",
        risk
    ]

HEADERS = [
    "suspect_id","full_name","alias","age","gender","education","blood_group",
    "height_cm","weight_kg","has_tattoo","has_scar",
    "primary_location","secondary_location","gang_affiliation","current_status",
    "primary_crime","secondary_crime","crime_severity","primary_relationship_type",
    "degree_centrality","betweenness_centrality","closeness_centrality",
    "eigenvector_centrality","pagerank",
    "connected_cases","known_associates","previous_convictions","years_active",
    "states_active_in","encrypted_comms_detected","burner_phones_count",
    "suspicious_transactions","estimated_illegal_wealth_lakhs",
    "community_size","community_avg_risk","is_community_leader",
    "has_international_links","has_political_connections","is_repeat_offender",
    "has_pending_warrants","is_absconding",
    "arrest_count","bail_count","weapons_seized","vehicles_linked",
    "phone_numbers_count","bank_accounts_count","social_media_profiles","safe_houses_count",
    "first_fir_date","last_fir_date",
    "primary_phone","vehicle_plate",
    "risk_score"
]

wb = Workbook()
ws = wb.active
ws.title = "Criminal Intelligence Dataset"

# Header styling
hdr_fill = PatternFill(start_color="1F2937", end_color="1F2937", fill_type="solid")
hdr_font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
thin = Side(style="thin", color="D1D5DB")
border = Border(bottom=thin)

for c, h in enumerate(HEADERS, 1):
    cell = ws.cell(row=1, column=c, value=h)
    cell.fill = hdr_fill
    cell.font = hdr_font
    cell.alignment = Alignment(horizontal="center")
    cell.border = border

# Data rows
for i in range(1, 1601):
    for c, val in enumerate(row(i), 1):
        ws.cell(row=i+1, column=c, value=val)

# Auto-width
for col in ws.columns:
    max_len = max(len(str(cell.value or "")) for cell in col)
    ws.column_dimensions[col[0].column_letter].width = min(max_len + 2, 25)

out = r"c:\Users\KIIT\Documents\SentinelX\backend\ml_models\SentinelX_Criminal_Intelligence_1600.xlsx"
wb.save(out)
print(f"Created {out} — 1600 rows × {len(HEADERS)} columns")
