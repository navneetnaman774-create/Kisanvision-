import type { FarmLocation, KvkInfo, LocalizedText, SupportedLanguage } from "../types/kisan";

export interface IndiaStateEntry {
  code: string;
  type: "state" | "ut";
  name: LocalizedText;
  center: [number, number];
  defaultSoil: string;
  regionalCrops: string[];
  districts: string[];
}

export const CROP_LABELS: Record<string, LocalizedText> = {
  paddy: { en: "Paddy (Rice)", hi: "धान", hinglish: "Dhaan (Paddy)" },
  wheat: { en: "Wheat", hi: "गेहूँ", hinglish: "Gehu (Wheat)" },
  maize: { en: "Maize", hi: "मक्का", hinglish: "Makka (Maize)" },
  potato: { en: "Potato", hi: "आलू", hinglish: "Aloo (Potato)" },
  onion: { en: "Onion", hi: "प्याज़", hinglish: "Pyaz (Onion)" },
  tomato: { en: "Tomato", hi: "टमाटर", hinglish: "Tamatar (Tomato)" },
  cotton: { en: "Cotton", hi: "कपास", hinglish: "Kapas (Cotton)" },
  sugarcane: { en: "Sugarcane", hi: "गन्ना", hinglish: "Ganna (Sugarcane)" },
  mustard: { en: "Mustard", hi: "सरसों", hinglish: "Sarson (Mustard)" },
  gram: { en: "Gram (Chana)", hi: "चना", hinglish: "Chana (Gram)" },
  soybean: { en: "Soybean", hi: "सोयाबीन", hinglish: "Soybean" },
  groundnut: { en: "Groundnut", hi: "मूंगफली", hinglish: "Moongfali (Groundnut)" },
  bajra: { en: "Pearl Millet (Bajra)", hi: "बाजरा", hinglish: "Bajra" },
  jowar: { en: "Sorghum (Jowar)", hi: "ज्वार", hinglish: "Jowar" },
  tur: { en: "Pigeon Pea (Arhar/Tur)", hi: "अरहर (तूर)", hinglish: "Arhar / Tur" },
  apple: { en: "Apple", hi: "सेब", hinglish: "Seb (Apple)" },
  tea: { en: "Tea", hi: "चाय", hinglish: "Chai (Tea)" },
  coffee: { en: "Coffee", hi: "कॉफ़ी", hinglish: "Coffee" },
  coconut: { en: "Coconut", hi: "नारियल", hinglish: "Nariyal (Coconut)" },
  banana: { en: "Banana", hi: "केला", hinglish: "Kela (Banana)" },
  turmeric: { en: "Turmeric", hi: "हल्दी", hinglish: "Haldi (Turmeric)" },
  ginger: { en: "Ginger", hi: "अदरक", hinglish: "Adrak (Ginger)" },
  chilli: { en: "Chilli", hi: "मिर्च", hinglish: "Mirch (Chilli)" },
  jute: { en: "Jute", hi: "जूट (पटसन)", hinglish: "Jute (Patsan)" },
  cumin: { en: "Cumin (Jeera)", hi: "जीरा", hinglish: "Jeera (Cumin)" },
  rubber: { en: "Natural Rubber", hi: "रबर", hinglish: "Rubber" },
  cardamom: { en: "Cardamom", hi: "इलायची", hinglish: "Elaichi (Cardamom)" },
  pepper: { en: "Black Pepper", hi: "काली मिर्च", hinglish: "Kali Mirch" },
  saffron: { en: "Saffron", hi: "केसर", hinglish: "Kesar (Saffron)" },
  rajma: { en: "Kidney Bean (Rajma)", hi: "राजमा", hinglish: "Rajma" },
  cashew: { en: "Cashew", hi: "काजू", hinglish: "Kaju (Cashew)" },
  mango: { en: "Mango", hi: "आम", hinglish: "Aam (Mango)" },
  grapes: { en: "Grapes", hi: "अंगूर", hinglish: "Angoor (Grapes)" },
  barley: { en: "Barley (Jau)", hi: "जौ", hinglish: "Jau (Barley)" },
  ragi: { en: "Finger Millet (Ragi)", hi: "रागी (मडुआ)", hinglish: "Ragi (Madua)" },
  pineapple: { en: "Pineapple", hi: "अनानास", hinglish: "Ananas (Pineapple)" },
  orange: { en: "Orange", hi: "संतरा", hinglish: "Santra (Orange)" },
  peas: { en: "Green Peas", hi: "मटर", hinglish: "Matar (Peas)" },
  vegetables: { en: "Seasonal Vegetables", hi: "मौसमी सब्ज़ियाँ", hinglish: "Mausami Sabzi" },
};

export const SOIL_LABELS: Record<string, LocalizedText> = {
  alluvial: { en: "Alluvial Loam", hi: "जलोढ़ दोमट मिट्टी", hinglish: "Jalodh Domat Mitti" },
  black: { en: "Black Cotton Soil", hi: "काली मिट्टी", hinglish: "Kali Mitti" },
  red: { en: "Red Loamy Soil", hi: "लाल दोमट मिट्टी", hinglish: "Lal Domat Mitti" },
  sandy: { en: "Sandy Loam", hi: "बलुई दोमट मिट्टी", hinglish: "Balui Domat Mitti" },
  clay: { en: "Clay Loam", hi: "चिकनी दोमट मिट्टी", hinglish: "Chikni Domat Mitti" },
  mountain: { en: "Mountain / Hill Soil", hi: "पहाड़ी मिट्टी", hinglish: "Pahadi Mitti" },
  laterite: { en: "Laterite Soil", hi: "लैटेराइट मिट्टी", hinglish: "Laterite Mitti" },
};

export const INDIA_STATES_AND_UTS: IndiaStateEntry[] = [
  // 28 STATES
  {
    code: "AP",
    type: "state",
    name: { en: "Andhra Pradesh", hi: "आंध्र प्रदेश", hinglish: "Andhra Pradesh" },
    center: [15.9129, 79.74],
    defaultSoil: "red",
    regionalCrops: ["paddy", "chilli", "cotton", "groundnut", "banana", "turmeric", "mango"],
    districts: [
      "Alluri Sitharama Raju", "Anakapalli", "Ananthapuramu", "Annamayya", "Bapatla",
      "Chittoor", "Dr. B.R. Ambedkar Konaseema", "East Godavari", "Eluru", "Guntur",
      "Kakinada", "Krishna", "Kurnool", "Nandyal", "NTR", "Palnadu",
      "Parvathipuram Manyam", "Prakasam", "Sri Potti Sriramulu Nellore", "Sri Sathya Sai",
      "Srikakulam", "Tirupati", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa",
    ],
  },
  {
    code: "AR",
    type: "state",
    name: { en: "Arunachal Pradesh", hi: "अरुणाचल प्रदेश", hinglish: "Arunachal Pradesh" },
    center: [28.218, 94.7278],
    defaultSoil: "mountain",
    regionalCrops: ["paddy", "maize", "ginger", "orange", "cardamom", "ragi"],
    districts: [
      "Anjaw", "Bichom", "Changlang", "Dibang Valley", "East Kameng", "East Siang",
      "Kamle", "Keyi Panyor", "Kra Daadi", "Kurung Kumey", "Lepa Rada", "Lohit",
      "Longding", "Lower Dibang Valley", "Lower Siang", "Lower Subansiri", "Namsai",
      "Pakke-Kessang", "Papum Pare", "Shi Yomi", "Siang", "Tawang", "Tirap",
      "Upper Siang", "Upper Subansiri", "West Kameng", "West Siang",
    ],
  },
  {
    code: "AS",
    type: "state",
    name: { en: "Assam", hi: "असम", hinglish: "Assam" },
    center: [26.2006, 92.9376],
    defaultSoil: "alluvial",
    regionalCrops: ["tea", "paddy", "jute", "mustard", "banana", "ginger", "potato"],
    districts: [
      "Bajali", "Baksa", "Barpeta", "Biswanath", "Bongaigaon", "Cachar", "Charaideo",
      "Chirang", "Darrang", "Dhemaji", "Dhubri", "Dibrugarh", "Dima Hasao", "Goalpara",
      "Golaghat", "Hailakandi", "Hojai", "Jorhat", "Kamrup", "Kamrup Metropolitan",
      "Karbi Anglong", "Karimganj", "Kokrajhar", "Lakhimpur", "Majuli", "Morigaon",
      "Nagaon", "Nalbari", "Sivasagar", "Sonitpur", "South Salmara-Mankachar", "Tamulpur",
      "Tinsukia", "Udalguri", "West Karbi Anglong",
    ],
  },
  {
    code: "BR",
    type: "state",
    name: { en: "Bihar", hi: "बिहार", hinglish: "Bihar" },
    center: [25.0961, 85.3131],
    defaultSoil: "alluvial",
    regionalCrops: ["paddy", "wheat", "maize", "potato", "mustard", "gram", "onion", "tomato"],
    districts: [
      "Araria", "Arwal", "Aurangabad", "Banka", "Begusarai", "Bhagalpur", "Bhojpur",
      "Buxar", "Darbhanga", "East Champaran", "Gaya", "Gopalganj", "Jamui", "Jehanabad",
      "Kaimur", "Katihar", "Khagaria", "Kishanganj", "Lakhisarai", "Madhepura", "Madhubani",
      "Munger", "Muzaffarpur", "Nalanda", "Nawada", "Patna", "Purnia", "Rohtas", "Saharsa",
      "Samastipur", "Saran", "Sheikhpura", "Sheohar", "Sitamarhi", "Siwan", "Supaul",
      "Vaishali", "West Champaran",
    ],
  },
  {
    code: "CG",
    type: "state",
    name: { en: "Chhattisgarh", hi: "छत्तीसगढ़", hinglish: "Chhattisgarh" },
    center: [21.2787, 81.8661],
    defaultSoil: "red",
    regionalCrops: ["paddy", "maize", "gram", "soybean", "tur", "wheat", "tomato"],
    districts: [
      "Balod", "Baloda Bazar", "Balrampur", "Bastar", "Bemetara", "Bijapur", "Bilaspur",
      "Dantewada", "Dhamtari", "Durg", "Gariaband", "Gaurela-Pendra-Marwahi",
      "Janjgir-Champa", "Jashpur", "Kabirdham", "Kanker", "Khairagarh-Chhuikhadan-Gandai",
      "Kondagaon", "Korba", "Koriya", "Mahasamund", "Manendragarh-Chirmiri-Bharatpur",
      "Mohla-Manpur-Ambagarh Chowki", "Mungeli", "Narayanpur", "Raigarh", "Raipur",
      "Rajnandgaon", "Sakti", "Sarangarh-Bilaigarh", "Sukma", "Surajpur", "Surguja",
    ],
  },
  {
    code: "GA",
    type: "state",
    name: { en: "Goa", hi: "गोवा", hinglish: "Goa" },
    center: [15.2993, 74.124],
    defaultSoil: "laterite",
    regionalCrops: ["coconut", "cashew", "paddy", "banana", "mango", "vegetables"],
    districts: ["North Goa", "South Goa"],
  },
  {
    code: "GJ",
    type: "state",
    name: { en: "Gujarat", hi: "गुजरात", hinglish: "Gujarat" },
    center: [22.2587, 71.1924],
    defaultSoil: "black",
    regionalCrops: ["cotton", "groundnut", "cumin", "wheat", "bajra", "onion", "sugarcane"],
    districts: [
      "Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha", "Bharuch", "Bhavnagar",
      "Botad", "Chhota Udaipur", "Dahod", "Dang", "Devbhoomi Dwarka", "Gandhinagar",
      "Gir Somnath", "Jamnagar", "Junagadh", "Kheda", "Kutch", "Mahisagar", "Mehsana",
      "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan", "Porbandar", "Rajkot",
      "Sabarkantha", "Surat", "Surendranagar", "Tapi", "Vadodara", "Valsad",
    ],
  },
  {
    code: "HR",
    type: "state",
    name: { en: "Haryana", hi: "हरियाणा", hinglish: "Haryana" },
    center: [29.0588, 76.0856],
    defaultSoil: "alluvial",
    regionalCrops: ["wheat", "paddy", "mustard", "cotton", "bajra", "sugarcane", "potato"],
    districts: [
      "Ambala", "Bhiwani", "Charkhi Dadri", "Faridabad", "Fatehabad", "Gurugram", "Hisar",
      "Jhajjar", "Jind", "Kaithal", "Karnal", "Kurukshetra", "Mahendragarh", "Nuh",
      "Palwal", "Panchkula", "Panipat", "Rewari", "Rohtak", "Sirsa", "Sonipat", "Yamunanagar",
    ],
  },
  {
    code: "HP",
    type: "state",
    name: { en: "Himachal Pradesh", hi: "हिमाचल प्रदेश", hinglish: "Himachal Pradesh" },
    center: [31.1048, 77.1734],
    defaultSoil: "mountain",
    regionalCrops: ["apple", "maize", "wheat", "potato", "peas", "ginger", "tomato"],
    districts: [
      "Bilaspur", "Chamba", "Hamirpur", "Kangra", "Kinnaur", "Kullu", "Lahaul and Spiti",
      "Mandi", "Shimla", "Sirmaur", "Solan", "Una",
    ],
  },
  {
    code: "JH",
    type: "state",
    name: { en: "Jharkhand", hi: "झारखंड", hinglish: "Jharkhand" },
    center: [23.6102, 85.2799],
    defaultSoil: "red",
    regionalCrops: ["paddy", "maize", "wheat", "potato", "gram", "tomato", "tur"],
    districts: [
      "Bokaro", "Chatra", "Deoghar", "Dhanbad", "Dumka", "East Singhbhum", "Garhwa",
      "Giridih", "Godda", "Gumla", "Hazaribagh", "Jamtara", "Khunti", "Koderma", "Latehar",
      "Lohardaga", "Pakur", "Palamu", "Ramgarh", "Ranchi", "Sahibganj", "Seraikela Kharsawan",
      "Simdega", "West Singhbhum",
    ],
  },
  {
    code: "KA",
    type: "state",
    name: { en: "Karnataka", hi: "कर्नाटक", hinglish: "Karnataka" },
    center: [15.3173, 75.7139],
    defaultSoil: "red",
    regionalCrops: ["coffee", "ragi", "paddy", "sugarcane", "cotton", "jowar", "tomato", "onion"],
    districts: [
      "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar",
      "Chamarajanagar", "Chikkaballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
      "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar",
      "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga", "Tumakuru",
      "Udupi", "Uttara Kannada", "Vijayanagara", "Vijayapura", "Yadgir",
    ],
  },
  {
    code: "KL",
    type: "state",
    name: { en: "Kerala", hi: "केरल", hinglish: "Kerala" },
    center: [10.8505, 76.2711],
    defaultSoil: "laterite",
    regionalCrops: ["coconut", "rubber", "pepper", "cardamom", "banana", "paddy", "ginger"],
    districts: [
      "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam",
      "Kozhikode", "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram",
      "Thrissur", "Wayanad",
    ],
  },
  {
    code: "MP",
    type: "state",
    name: { en: "Madhya Pradesh", hi: "मध्य प्रदेश", hinglish: "Madhya Pradesh" },
    center: [22.9734, 78.6569],
    defaultSoil: "black",
    regionalCrops: ["soybean", "wheat", "gram", "cotton", "mustard", "onion", "maize"],
    districts: [
      "Agar Malwa", "Alirajpur", "Anuppur", "Ashoknagar", "Balaghat", "Barwani", "Betul",
      "Bhind", "Bhopal", "Burhanpur", "Chhatarpur", "Chhindwara", "Damoh", "Datia", "Dewas",
      "Dhar", "Dindori", "Guna", "Gwalior", "Harda", "Indore", "Jabalpur", "Jhabua", "Katni",
      "Khandwa", "Khargone", "Maihar", "Mandla", "Mandsaur", "Mauganj", "Morena",
      "Narmadapuram", "Narsinghpur", "Neemuch", "Niwari", "Pandhurna", "Panna", "Raisen",
      "Rajgarh", "Ratlam", "Rewa", "Sagar", "Satna", "Sehore", "Seoni", "Shahdol", "Shajapur",
      "Sheopur", "Shivpuri", "Sidhi", "Singrauli", "Tikamgarh", "Ujjain", "Umaria", "Vidisha",
    ],
  },
  {
    code: "MH",
    type: "state",
    name: { en: "Maharashtra", hi: "महाराष्ट्र", hinglish: "Maharashtra" },
    center: [19.7515, 75.7139],
    defaultSoil: "black",
    regionalCrops: ["cotton", "sugarcane", "soybean", "onion", "grapes", "jowar", "tomato", "tur"],
    districts: [
      "Ahilyanagar", "Akola", "Amravati", "Beed", "Bhandara", "Buldhana", "Chandrapur",
      "Chhatrapati Sambhajinagar", "Dharashiv", "Dhule", "Gadchiroli", "Gondia", "Hingoli",
      "Jalgaon", "Jalna", "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur",
      "Nanded", "Nandurbar", "Nashik", "Palghar", "Parbhani", "Pune", "Raigad", "Ratnagiri",
      "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha", "Washim", "Yavatmal",
    ],
  },
  {
    code: "MN",
    type: "state",
    name: { en: "Manipur", hi: "मणिपुर", hinglish: "Manipur" },
    center: [24.6637, 93.9063],
    defaultSoil: "mountain",
    regionalCrops: ["paddy", "pineapple", "ginger", "orange", "maize", "vegetables"],
    districts: [
      "Bishnupur", "Chandel", "Churachandpur", "Imphal East", "Imphal West", "Jiribam",
      "Kakching", "Kamjong", "Kangpokpi", "Noney", "Pherzawl", "Senapati", "Tamenglong",
      "Tengnoupal", "Thoubal", "Ukhrul",
    ],
  },
  {
    code: "ML",
    type: "state",
    name: { en: "Meghalaya", hi: "मेघालय", hinglish: "Meghalaya" },
    center: [25.467, 91.3662],
    defaultSoil: "laterite",
    regionalCrops: ["turmeric", "ginger", "pineapple", "paddy", "potato", "orange"],
    districts: [
      "East Garo Hills", "East Jaintia Hills", "East Khasi Hills", "Eastern West Khasi Hills",
      "North Garo Hills", "Ri-Bhoi", "South Garo Hills", "South West Garo Hills",
      "South West Khasi Hills", "West Garo Hills", "West Jaintia Hills", "West Khasi Hills",
    ],
  },
  {
    code: "MZ",
    type: "state",
    name: { en: "Mizoram", hi: "मिज़ोरम", hinglish: "Mizoram" },
    center: [23.1645, 92.9376],
    defaultSoil: "mountain",
    regionalCrops: ["paddy", "ginger", "turmeric", "banana", "maize", "orange"],
    districts: [
      "Aizawl", "Champhai", "Hnahthial", "Khawzawl", "Kolasib", "Lawngtlai", "Lunglei",
      "Mamit", "Saiha", "Saitual", "Serchhip",
    ],
  },
  {
    code: "NL",
    type: "state",
    name: { en: "Nagaland", hi: "नागालैंड", hinglish: "Nagaland" },
    center: [26.1584, 94.5624],
    defaultSoil: "mountain",
    regionalCrops: ["paddy", "maize", "chilli", "ginger", "pineapple", "soybean"],
    districts: [
      "Chumoukedima", "Dimapur", "Kiphire", "Kohima", "Longleng", "Mokokchung", "Mon",
      "Niuland", "Noklak", "Peren", "Phek", "Shamator", "Tseminyu", "Tuensang", "Wokha",
      "Zunheboto",
    ],
  },
  {
    code: "OD",
    type: "state",
    name: { en: "Odisha", hi: "ओडिशा", hinglish: "Odisha" },
    center: [20.9517, 85.0985],
    defaultSoil: "red",
    regionalCrops: ["paddy", "turmeric", "groundnut", "maize", "coconut", "jute", "vegetables"],
    districts: [
      "Angul", "Balangir", "Balasore", "Bargarh", "Bhadrak", "Boudh", "Cuttack", "Deogarh",
      "Dhenkanal", "Gajapati", "Ganjam", "Jagatsinghpur", "Jajpur", "Jharsuguda", "Kalahandi",
      "Kandhamal", "Kendrapara", "Kendujhar", "Khordha", "Koraput", "Malkangiri", "Mayurbhanj",
      "Nabarangpur", "Nayagarh", "Nuapada", "Puri", "Rayagada", "Sambalpur", "Subarnapur",
      "Sundargarh",
    ],
  },
  {
    code: "PB",
    type: "state",
    name: { en: "Punjab", hi: "पंजाब", hinglish: "Punjab" },
    center: [31.1471, 75.3412],
    defaultSoil: "alluvial",
    regionalCrops: ["wheat", "paddy", "cotton", "maize", "potato", "sugarcane", "mustard"],
    districts: [
      "Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib", "Fazilka", "Ferozepur",
      "Gurdaspur", "Hoshiarpur", "Jalandhar", "Kapurthala", "Ludhiana", "Malerkotla", "Mansa",
      "Moga", "Pathankot", "Patiala", "Rupnagar", "Sahibzada Ajit Singh Nagar", "Sangrur",
      "Shahid Bhagat Singh Nagar", "Sri Muktsar Sahib", "Tarn Taran",
    ],
  },
  {
    code: "RJ",
    type: "state",
    name: { en: "Rajasthan", hi: "राजस्थान", hinglish: "Rajasthan" },
    center: [27.0238, 74.2179],
    defaultSoil: "sandy",
    regionalCrops: ["bajra", "mustard", "gram", "cumin", "wheat", "cotton", "groundnut"],
    districts: [
      "Ajmer", "Alwar", "Anupgarh", "Balotra", "Banswara", "Baran", "Barmer", "Beawar",
      "Bharatpur", "Bhilwara", "Bikaner", "Bundi", "Chittorgarh", "Churu", "Dausa", "Deeg",
      "Dholpur", "Didwana-Kuchaman", "Dudu", "Dungarpur", "Gangapur City", "Hanumangarh",
      "Jaipur", "Jaipur Rural", "Jaisalmer", "Jalore", "Jhalawar", "Jhunjhunu", "Jodhpur",
      "Jodhpur Rural", "Karauli", "Kekri", "Khairthal-Tijara", "Kota", "Kotputli-Behror",
      "Nagaur", "Neem Ka Thana", "Pali", "Phalodi", "Pratapgarh", "Rajsamand", "Salumbar",
      "Sanchore", "Sawai Madhopur", "Shahpura", "Sikar", "Sirohi", "Sri Ganganagar", "Tonk",
      "Udaipur",
    ],
  },
  {
    code: "SK",
    type: "state",
    name: { en: "Sikkim", hi: "सिक्किम", hinglish: "Sikkim" },
    center: [27.533, 88.5122],
    defaultSoil: "mountain",
    regionalCrops: ["cardamom", "ginger", "maize", "orange", "paddy", "potato"],
    districts: ["Gangtok", "Gyalshing", "Mangan", "Namchi", "Pakyong", "Soreng"],
  },
  {
    code: "TN",
    type: "state",
    name: { en: "Tamil Nadu", hi: "तमिलनाडु", hinglish: "Tamil Nadu" },
    center: [11.1271, 78.6569],
    defaultSoil: "red",
    regionalCrops: ["paddy", "sugarcane", "banana", "coconut", "turmeric", "groundnut", "cotton"],
    districts: [
      "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
      "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanniyakumari", "Karur",
      "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris",
      "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
      "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
      "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
      "Viluppuram", "Virudhunagar",
    ],
  },
  {
    code: "TS",
    type: "state",
    name: { en: "Telangana", hi: "तेलंगाना", hinglish: "Telangana" },
    center: [18.1124, 79.0193],
    defaultSoil: "black",
    regionalCrops: ["cotton", "paddy", "maize", "turmeric", "chilli", "soybean", "tur"],
    districts: [
      "Adilabad", "Bhadradri Kothagudem", "Hanumakonda", "Hyderabad", "Jagtial", "Jangaon",
      "Jayashankar Bhupalpally", "Jogulamba Gadwal", "Kamareddy", "Karimnagar", "Khammam",
      "Kumuram Bheem Asifabad", "Mahabubabad", "Mahabubnagar", "Mancherial", "Medak",
      "Medchal-Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda", "Narayanpet", "Nirmal",
      "Nizamabad", "Peddapalli", "Rajanna Sircilla", "Rangareddy", "Sangareddy", "Siddipet",
      "Suryapet", "Vikarabad", "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri",
    ],
  },
  {
    code: "TR",
    type: "state",
    name: { en: "Tripura", hi: "त्रिपुरा", hinglish: "Tripura" },
    center: [23.9408, 91.9882],
    defaultSoil: "laterite",
    regionalCrops: ["paddy", "rubber", "pineapple", "tea", "banana", "ginger"],
    districts: [
      "Dhalai", "Gomati", "Khowai", "North Tripura", "Sepahijala", "South Tripura",
      "Unakoti", "West Tripura",
    ],
  },
  {
    code: "UP",
    type: "state",
    name: { en: "Uttar Pradesh", hi: "उत्तर प्रदेश", hinglish: "Uttar Pradesh" },
    center: [26.8467, 80.9462],
    defaultSoil: "alluvial",
    regionalCrops: ["wheat", "sugarcane", "paddy", "potato", "mustard", "mango", "gram"],
    districts: [
      "Agra", "Aligarh", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya", "Ayodhya",
      "Azamgarh", "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda", "Barabanki",
      "Bareilly", "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr", "Chandauli",
      "Chitrakoot", "Deoria", "Etah", "Etawah", "Farrukhabad", "Fatehpur", "Firozabad",
      "Gautam Buddha Nagar", "Ghaziabad", "Ghazipur", "Gonda", "Gorakhpur", "Hamirpur",
      "Hapur", "Hardoi", "Hathras", "Jalaun", "Jaunpur", "Jhansi", "Kannauj", "Kanpur Dehat",
      "Kanpur Nagar", "Kasganj", "Kaushambi", "Kushinagar", "Lakhimpur Kheri", "Lalitpur",
      "Lucknow", "Maharajganj", "Mahoba", "Mainpuri", "Mathura", "Mau", "Meerut", "Mirzapur",
      "Moradabad", "Muzaffarnagar", "Pilibhit", "Pratapgarh", "Prayagraj", "Raebareli",
      "Rampur", "Saharanpur", "Sambhal", "Sant Kabir Nagar", "Shahjahanpur", "Shamli",
      "Shravasti", "Siddharthnagar", "Sitapur", "Sonbhadra", "Sultanpur", "Unnao", "Varanasi",
    ],
  },
  {
    code: "UK",
    type: "state",
    name: { en: "Uttarakhand", hi: "उत्तराखंड", hinglish: "Uttarakhand" },
    center: [30.0668, 79.0193],
    defaultSoil: "mountain",
    regionalCrops: ["wheat", "paddy", "sugarcane", "apple", "rajma", "potato", "ragi"],
    districts: [
      "Almora", "Bageshwar", "Chamoli", "Champawat", "Dehradun", "Haridwar", "Nainital",
      "Pauri Garhwal", "Pithoragarh", "Rudraprayag", "Tehri Garhwal", "Udham Singh Nagar",
      "Uttarkashi",
    ],
  },
  {
    code: "WB",
    type: "state",
    name: { en: "West Bengal", hi: "पश्चिम बंगाल", hinglish: "West Bengal" },
    center: [22.9868, 87.855],
    defaultSoil: "alluvial",
    regionalCrops: ["paddy", "jute", "potato", "tea", "mustard", "mango", "vegetables"],
    districts: [
      "Alipurduar", "Bankura", "Birbhum", "Cooch Behar", "Dakshin Dinajpur", "Darjeeling",
      "Hooghly", "Howrah", "Jalpaiguri", "Jhargram", "Kalimpong", "Kolkata", "Malda",
      "Murshidabad", "Nadia", "North 24 Parganas", "Paschim Bardhaman", "Paschim Medinipur",
      "Purba Bardhaman", "Purba Medinipur", "Purulia", "South 24 Parganas", "Uttar Dinajpur",
    ],
  },

  // 8 UNION TERRITORIES
  {
    code: "AN",
    type: "ut",
    name: {
      en: "Andaman and Nicobar Islands",
      hi: "अंडमान और निकोबार द्वीप समूह",
      hinglish: "Andaman & Nicobar",
    },
    center: [11.7401, 92.6586],
    defaultSoil: "laterite",
    regionalCrops: ["coconut", "paddy", "banana", "pepper", "vegetables"],
    districts: ["Nicobar", "North and Middle Andaman", "South Andaman"],
  },
  {
    code: "CH",
    type: "ut",
    name: { en: "Chandigarh", hi: "चंडीगढ़", hinglish: "Chandigarh" },
    center: [30.7333, 76.7794],
    defaultSoil: "alluvial",
    regionalCrops: ["wheat", "paddy", "potato", "vegetables", "mustard"],
    districts: ["Chandigarh"],
  },
  {
    code: "DN",
    type: "ut",
    name: {
      en: "Dadra and Nagar Haveli and Daman and Diu",
      hi: "दादरा और नगर हवेली एवं दमन और दीव",
      hinglish: "Dadra, Nagar Haveli & Daman Diu",
    },
    center: [20.1809, 73.0169],
    defaultSoil: "black",
    regionalCrops: ["paddy", "ragi", "sugarcane", "mango", "coconut", "vegetables"],
    districts: ["Dadra and Nagar Haveli", "Daman", "Diu"],
  },
  {
    code: "DL",
    type: "ut",
    name: { en: "Delhi", hi: "दिल्ली", hinglish: "Delhi" },
    center: [28.6139, 77.209],
    defaultSoil: "alluvial",
    regionalCrops: ["wheat", "mustard", "vegetables", "tomato", "potato", "paddy"],
    districts: [
      "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi",
      "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi",
      "West Delhi",
    ],
  },
  {
    code: "JK",
    type: "ut",
    name: { en: "Jammu and Kashmir", hi: "जम्मू और कश्मीर", hinglish: "Jammu & Kashmir" },
    center: [33.7782, 76.5762],
    defaultSoil: "mountain",
    regionalCrops: ["apple", "saffron", "paddy", "maize", "wheat", "rajma"],
    districts: [
      "Anantnag", "Bandipora", "Baramulla", "Budgam", "Doda", "Ganderbal", "Jammu",
      "Kathua", "Kishtwar", "Kulgam", "Kupwara", "Poonch", "Pulwama", "Rajouri", "Ramban",
      "Reasi", "Samba", "Shopian", "Srinagar", "Udhampur",
    ],
  },
  {
    code: "LA",
    type: "ut",
    name: { en: "Ladakh", hi: "लद्दाख", hinglish: "Ladakh" },
    center: [34.1526, 77.5771],
    defaultSoil: "mountain",
    regionalCrops: ["barley", "wheat", "peas", "potato", "apple", "vegetables"],
    districts: ["Kargil", "Leh"],
  },
  {
    code: "LD",
    type: "ut",
    name: { en: "Lakshadweep", hi: "लक्षद्वीप", hinglish: "Lakshadweep" },
    center: [10.5667, 72.6417],
    defaultSoil: "sandy",
    regionalCrops: ["coconut", "banana", "vegetables"],
    districts: ["Lakshadweep"],
  },
  {
    code: "PY",
    type: "ut",
    name: { en: "Puducherry", hi: "पुडुचेरी", hinglish: "Puducherry" },
    center: [11.9416, 79.8083],
    defaultSoil: "alluvial",
    regionalCrops: ["paddy", "sugarcane", "coconut", "groundnut", "banana", "cotton"],
    districts: ["Karaikal", "Mahe", "Puducherry", "Yanam"],
  },
];

export const DEFAULT_LOCATION: FarmLocation = {
  stateCode: "BR",
  stateName: "Bihar",
  district: "Gaya",
  latitude: 24.7969,
  longitude: 85.0039,
  soilType: "alluvial",
};

export function findStateByCode(code: string): IndiaStateEntry {
  return (
    INDIA_STATES_AND_UTS.find((s) => s.code === code) ??
    INDIA_STATES_AND_UTS.find((s) => s.code === "BR")!
  );
}

export function matchStateByName(rawName: string): IndiaStateEntry | null {
  const q = rawName.trim().toLowerCase();
  if (!q) return null;
  for (const s of INDIA_STATES_AND_UTS) {
    if (
      s.name.en.toLowerCase() === q ||
      s.name.hinglish.toLowerCase() === q ||
      s.name.hi === rawName.trim() ||
      s.name.en.toLowerCase().includes(q) ||
      q.includes(s.name.en.toLowerCase())
    ) {
      return s;
    }
  }
  if (q.includes("orissa")) return findStateByCode("OD");
  if (q.includes("pondicherry")) return findStateByCode("PY");
  if (q.includes("jammu")) return findStateByCode("JK");
  if (q.includes("andaman")) return findStateByCode("AN");
  if (q.includes("dadra") || q.includes("daman")) return findStateByCode("DN");
  return null;
}

export function getRegionalCropsForState(
  stateCode: string,
  lang: SupportedLanguage
): Array<{ key: string; label: string }> {
  const state = findStateByCode(stateCode);
  return state.regionalCrops.map((key) => ({
    key,
    label: CROP_LABELS[key]?.[lang] ?? key,
  }));
}

export function getStateDisplayName(
  stateCode: string,
  lang: SupportedLanguage
): string {
  const state = findStateByCode(stateCode);
  return state.name[lang];
}

export function getLocationLabel(
  loc: FarmLocation,
  lang: SupportedLanguage
): string {
  const stateLabel = getStateDisplayName(loc.stateCode, lang);
  if (loc.village && loc.village.toLowerCase() !== loc.district.toLowerCase()) {
    return `${loc.village}, ${loc.district}, ${stateLabel}`;
  }
  return `${loc.district}, ${stateLabel}`;
}

export function getKvkForLocation(
  loc: FarmLocation,
  lang: SupportedLanguage
): KvkInfo {
  const d = loc.district.toLowerCase();
  const stateName = getStateDisplayName(loc.stateCode, lang);

  if (d === "gaya" && loc.stateCode === "BR") {
    return {
      centerName:
        lang === "hi"
          ? "कृषि विज्ञान केंद्र, मानपुर (गया)"
          : "Krishi Vigyan Kendra, Manpur (Gaya)",
      address:
        lang === "hi"
          ? "मानपुर प्रखंड, गया, बिहार 823003 (बीएयू सबौर)"
          : "Manpur Block, Gaya, Bihar 823003 (BAU Sabour)",
      timings:
        lang === "hi"
          ? "सोम–शनि · सुबह 10:00 – शाम 5:00"
          : "Mon–Sat · 10:00 AM – 5:00 PM",
      services:
        lang === "hi"
          ? "मिट्टी जाँच, फसल रोग क्लिनिक, प्रमाणित बीज और जैविक प्रशिक्षण"
          : "Soil testing, crop disease clinic, certified seeds & organic training",
    };
  }

  return {
    centerName:
      lang === "hi"
        ? `जिला कृषि विज्ञान केंद्र (${loc.district}, ${stateName})`
        : `District Krishi Vigyan Kendra (${loc.district}, ${stateName})`,
    address:
      lang === "hi"
        ? `${loc.district}, ${stateName} — नज़दीकी केंद्र के लिए 1800-180-1551 पर कॉल करें`
        : `${loc.district}, ${stateName} — Call 1800-180-1551 for exact block KVK desk`,
    timings:
      lang === "hi"
        ? "सोम–शनि · सुबह 10:00 – शाम 5:00"
        : "Mon–Sat · 10:00 AM – 5:00 PM",
    services:
      lang === "hi"
        ? "मिट्टी परीक्षण, रोग पहचान, बीज सलाह और सरकारी योजना सहायता"
        : "Soil testing, disease diagnosis, seed guidance & scheme support",
  };
}
