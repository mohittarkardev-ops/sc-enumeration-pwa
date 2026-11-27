// जनगणना एवं जातिगत सर्वेक्षण प्रपत्र - मानक कोड सूची (Official se.census.gov.in Aligned Bilingual Codes)

export const RELATIONSHIP_CODES = [
  { code: 1, label: "01 - मुखिया (Head)" },
  { code: 2, label: "02 - पति / पत्नी (Spouse)" },
  { code: 3, label: "03 - बेटा / बेटी (Son / Daughter)" },
  { code: 4, label: "04 - पुत्रवधू - बेटे की पत्नी (Daughter-in-law)" },
  { code: 5, label: "05 - दामाद - बेटी का पति (Son-in-law)" },
  { code: 6, label: "06 - पोता / पोती - बेटे का बेटा / बेटी (Grandchild - Son's side)" },
  { code: 7, label: "07 - नाती / नातिन - बेटी का बेटा / बेटी (Grandchild - Daughter's side)" },
  { code: 8, label: "08 - पोते की पत्नी (Grandson's wife - Son's side)" },
  { code: 9, label: "09 - पोती का पति (Granddaughter's husband - Son's side)" },
  { code: 10, label: "10 - नाती की पत्नी (Grandson's wife - Daughter's side)" },
  { code: 11, label: "11 - नातिन का पति (Granddaughter's husband - Daughter's side)" },
  { code: 12, label: "12 - माता-पिता - पिता / माता (Parents)" },
  { code: 13, label: "13 - भाई / बहन (Brother / Sister)" },
  { code: 14, label: "14 - भाई की पत्नी - भाभी (Brother's wife)" },
  { code: 15, label: "15 - बहन का पति - जीजा (Sister's husband)" },
  { code: 16, label: "16 - भतीजा / भतीजी (Brother's son / daughter)" },
  { code: 17, label: "17 - भांजा / भांजी (Sister's son / daughter)" },
  { code: 18, label: "18 - दादा / दादी (Paternal Grandparents)" },
  { code: 19, label: "19 - नाना / नानी (Maternal Grandparents)" },
  { code: 20, label: "20 - ससुर / सास - पति के पिता / माता (Husband's Parents)" },
  { code: 21, label: "21 - देवर-जेठ / ननद (Husband's Brother / Sister)" },
  { code: 22, label: "22 - ससुर / सास - पत्नी के पिता / माता (Wife's Parents)" },
  { code: 23, label: "23 - साला / साली (Wife's Brother / Sister)" },
  { code: 24, label: "24 - चाचा-ताऊ / बुआ (Father's Brother / Sister)" },
  { code: 25, label: "25 - चाची / ताई (Father's Brother's wife)" },
  { code: 26, label: "26 - फूफा (Father's Sister's husband)" },
  { code: 27, label: "27 - मामा / मौसी (Mother's Brother / Sister)" },
  { code: 28, label: "28 - मामी (Mother's Brother's wife)" },
  { code: 29, label: "29 - मौसा (Mother's Sister's husband)" },
  { code: 30, label: "30 - अन्य रिश्तेदार - पुरुष / महिला (Other Relative)" },
  { code: 31, label: "31 - घरेलू नौकर - पुरुष / महिला (Domestic Help)" },
  { code: 32, label: "32 - अन्य गैर संबंधित व्यक्ति / आगंतुक / मेहमान (Unrelated / Visitor)" }
];

export const NATIONALITY_CODES = [
  "भारत",
  "अफ़गानिस्तान",
  "ऑस्ट्रेलिया",
  "बांग्लादेश",
  "भूटान",
  "कनाडा",
  "चीन",
  "फ़िजी",
  "फ्रांस",
  "जर्मनी",
  "इंडोनेशिया",
  "ईरान",
  "इराक",
  "जापान",
  "कजाकिस्तान",
  "केन्या",
  "कुवैत",
  "मलेशिया",
  "मालदीव",
  "मॉरीशस",
  "म्यांमार",
  "नेपाल",
  "नाइजीरिया",
  "पाकिस्तान",
  "पुर्तगाल",
  "सऊदी अरब",
  "सिंगापुर",
  "श्रीलंका",
  "तुर्की",
  "यू.एस.ए. (U.S.A.)",
  "युगांडा",
  "यू.के. (UK)",
  "संयुक्त अरब अमीरात",
  "वियतनाम",
  "जाम्बिया",
  "कोई अन्य देश (कृपया निर्दिष्ट करें)"
];

export const OUTSIDE_INDIA_COUNTRY_CODES = NATIONALITY_CODES.slice(1);

export const GENDER_CODES = [
  { code: 1, label: "1 - पुरुष (Male)", short: "पु. (M)" },
  { code: 2, label: "2 - स्त्री / महिला (Female)", short: "महि. (F)" },
  { code: 3, label: "3 - ट्रांसजेंडर व्यक्ति (Transgender)", short: "ट्रांस (T)" }
];

export const MARITAL_STATUS_CODES = [
  { code: 1, label: "1 - अविवाहित (Never Married)" },
  { code: 2, label: "2 - वर्तमान में विवाहित (Currently Married)" },
  { code: 3, label: "3 - विधवा / विधुर (Widowed)" },
  { code: 4, label: "4 - संबंध विच्छेदित (Separated)" },
  { code: 5, label: "5 - तलाकशुदा (Divorced)" }
];

export const RELIGION_CODES = [
  { code: 1, label: "1 - हिन्दू / हिंदू (Hindu)" },
  { code: 2, label: "2 - मुस्लिम / मुसलमान (Muslim)" },
  { code: 3, label: "3 - ईसाई (Christian)" },
  { code: 4, label: "4 - सिख / सिक्ख (Sikh)" },
  { code: 5, label: "5 - बौद्ध (Buddhist)" },
  { code: 6, label: "6 - जैन (Jain)" },
  { code: 7, label: "7 - अन्य (Other)" }
];

export const SOCIAL_CATEGORY_CODES = [
  { code: 1, label: "1 - अनुसूचित जाति (SC - Scheduled Caste)" },
  { code: 2, label: "2 - अनुसूचित जनजाति (ST - Scheduled Tribe)" },
  { code: 3, label: "3 - दोनों में नहीं (General / OBC / Other)" }
];

export const DISABILITY_CODES = [
  { code: 1, label: "1 - देखने में (दृष्टिबाधित / Visual)" },
  { code: 2, label: "2 - सुनने में (श्रवणबाधित / Hearing)" },
  { code: 3, label: "3 - बोलने में (वाकबाधित / Speech)" },
  { code: 4, label: "4 - चलने-फिरने में (चलनबाधित / Locomotor)" },
  { code: 5, label: "5 - बौद्धिक दिव्यांगता (Intellectual Disability)" },
  { code: 6, label: "6 - मानसिक रोग (Mental Illness)" },
  { code: 7, label: "7 - तेजाब हमले के कारण (Acid Attack Victim)" },
  { code: 8, label: "8 - पुराने तंत्रिका रोग के कारण (Chronic Neurological)" },
  { code: 9, label: "9 - रक्त विकार के कारण (Blood Disorder)" },
  { code: 10, label: "10 - बहु-दिव्यांगता (Multiple Disabilities)", legacy: true },
  { code: 11, label: "11 - अन्य दिव्यांगता (Any Other)", legacy: true }
];

export const EDUCATION_STATUS_CODES = [
  { code: 1, label: "1 - स्कूल (School)", group: "attending" },
  { code: 2, label: "2 - कॉलेज (College)", group: "attending" },
  { code: 3, label: "3 - व्यावसायिक संस्थान (Vocational)", group: "attending" },
  { code: 4, label: "4 - पेशेवर (Professional)", group: "attending" },
  { code: 5, label: "5 - दिव्यांगजन के लिए विशेष संस्थान (Special Institution)", group: "attending" },
  { code: 6, label: "6 - साक्षरता केंद्र (Literacy Center)", group: "attending" },
  { code: 7, label: "7 - अन्य संस्थान (Other Institution)", group: "attending" },
  { code: 8, label: "8 - पहले कभी शिक्षा ग्रहण की है (Attended before)", group: "not_attending" },
  { code: 9, label: "9 - कभी शिक्षा ग्रहण नहीं की है (Never attended)", group: "not_attending" }
];

export const EDUCATION_LEVEL_CODES = [
  { code: 0, label: "00 - पूर्व-प्राथमिक (Pre-primary)" },
  { code: 1, label: "01 - कक्षा 1 (Class 1)" },
  { code: 2, label: "02 - कक्षा 2 (Class 2)" },
  { code: 3, label: "03 - कक्षा 3 (Class 3)" },
  { code: 4, label: "04 - कक्षा 4 (Class 4)" },
  { code: 5, label: "05 - कक्षा 5 (Class 5)" },
  { code: 6, label: "06 - कक्षा 6 (Class 6)" },
  { code: 7, label: "07 - कक्षा 7 (Class 7)" },
  { code: 8, label: "08 - कक्षा 8 (Class 8)" },
  { code: 9, label: "09 - कक्षा 9 (Class 9)" },
  { code: 10, label: "10 - कक्षा 10 (Class 10)" },
  { code: 11, label: "11 - कक्षा 11 (Class 11)" },
  { code: 12, label: "12 - कक्षा 12 (Class 12)" },
  { code: 13, label: "13 - आई.टी.आई. (ITI)" },
  { code: 14, label: "14 - डिप्लोमा / प्रमाण पत्र (Diploma / Certificate)" },
  { code: 15, label: "15 - स्नातक / पूर्वस्नातक (Graduate)" },
  { code: 16, label: "16 - स्नातकोत्तर डिप्लोमा (PG Diploma)" },
  { code: 17, label: "17 - स्नातकोत्तर / परास्नातक (Post Graduate)" },
  { code: 18, label: "18 - एम.फिल. (M.Phil.)" },
  { code: 19, label: "19 - डॉक्टरेट एवं उच्च (Doctorate / Ph.D)" }
];

export const EDUCATION_SUBJECT_CODES = [
  { code: 1, label: "1 - कला / सामाजिक विज्ञान (Arts / Social Science)" },
  { code: 2, label: "2 - विज्ञान (Science)" },
  { code: 3, label: "3 - वाणिज्य (Commerce)" },
  { code: 4, label: "4 - अभियांत्रिकी एवं प्रौद्योगिकी (Engineering & Tech)" },
  { code: 5, label: "5 - सूचना प्रौद्योगिकी एवं कंप्यूटर (IT & Computer)" },
  { code: 6, label: "6 - भाषा (Language)" },
  { code: 7, label: "7 - चिकित्सा विज्ञान (Medical Science)" },
  { code: 8, label: "8 - शिक्षा (Education)" },
  { code: 9, label: "9 - प्रबंधन (Management)" },
  { code: 10, label: "10 - विधि (Law)" },
  { code: 11, label: "11 - कृषि एवं संबंधित विषय (Agriculture & Allied)" },
  { code: 12, label: "12 - अन्य (Other)" }
];

export const WORK_LAST_YEAR_CODES = [
  { code: 1, label: "1 - दीर्घकालिक कर्मी (6 माह अथवा उससे अधिक कार्य)" },
  { code: 2, label: "2 - अल्पकालिक कर्मी (3 से 6 माह कार्य)" },
  { code: 3, label: "3 - अर्ध-अल्पकालिक कर्मी (3 माह से कम कार्य)" },
  { code: 4, label: "4 - गैर-कर्मी (कोई काम नहीं किया)" }
];

export const ECONOMIC_ACTIVITY_CODES = [
  { code: 1, label: "1 - काश्तकार / कृषक (Cultivator)" },
  { code: 2, label: "2 - खेतिहर मजदूर (Agricultural Labourer)" },
  { code: 3, label: "3 - पारिवारिक उद्योग कर्मी (Household Industry)" },
  { code: 4, label: "4 - अन्य: वृक्षारोपण, पशुपालन, वानिकी, मत्स्य, शिकार आदि" },
  { code: 5, label: "5 - अन्य: विनिर्माण कार्यकलाप (Manufacturing)" },
  { code: 6, label: "6 - अन्य: निर्माण कार्यकलाप (Construction)" },
  { code: 7, label: "7 - अन्य: सेवा कार्यकलाप (Services)" },
  { code: 8, label: "8 - अन्य कार्यकलाप (Other Activities)" }
];

export const WORKER_CLASS_CODES = [
  { code: 1, label: "1 - नियोक्ता / मालिक (Employer)" },
  { code: 2, label: "2 - कर्मचारी (Employee)" },
  { code: 3, label: "3 - एकल कर्मी (Single Worker)" },
  { code: 4, label: "4 - पारिवारिक कर्मी (Family Worker)" }
];

export const NON_ECONOMIC_ACTIVITY_CODES = [
  { code: 1, label: "1 - विद्यार्थी (Student)" },
  { code: 2, label: "2 - गृह कार्य (Household Duties)" },
  { code: 3, label: "3 - आश्रित (Dependent)" },
  { code: 4, label: "4 - पेंशनभोगी (Pensioner)" },
  { code: 5, label: "5 - किरायाभोगी (Rentier)" },
  { code: 6, label: "6 - अन्य (Other)" }
];

export const COMMUTE_MODE_CODES = [
  { code: 0, label: "0 - कोई यात्रा नहीं (Work from Home)" },
  { code: 1, label: "1 - पैदल (On foot)" },
  { code: 2, label: "2 - साइकिल (Bicycle)" },
  { code: 3, label: "3 - मोपेड / स्कूटर / बाइक (Two Wheeler)" },
  { code: 4, label: "4 - कार / जीप / वैन (Four Wheeler)" },
  { code: 5, label: "5 - टेम्पो / ऑटो / ई-रिक्शा (Auto / E-Rickshaw)" },
  { code: 6, label: "6 - बस (Bus)" },
  { code: 7, label: "7 - ट्रेन / मेट्रो (Train / Metro)" },
  { code: 8, label: "8 - जल परिवहन (Water Transport)" },
  { code: 9, label: "9 - अन्य (Other)" }
];

export const MIGRATION_REASON_CODES = [
  { code: 1, label: "1 - कामकाज / रोजगार (Work / Employment)" },
  { code: 2, label: "2 - व्यापार (Business)" },
  { code: 3, label: "3 - शिक्षा (Education)" },
  { code: 4, label: "4 - विवाह (Marriage)" },
  { code: 5, label: "5 - जन्म के पश्चात (Moved after birth)" },
  { code: 6, label: "6 - परिवार के साथ (Moved with household)" },
  { code: 7, label: "7 - प्राकृतिक आपदाएं (Natural Calamities)" },
  { code: 8, label: "8 - कोई अन्य (Any Other)" }
];

export const HOUSEHOLD_TYPE_CODES = [
  { code: 1, label: "1 - सामान्य परिवार (Normal Household)" },
  { code: 2, label: "2 - संस्थागत परिवार (Institutional Household)" },
  { code: 3, label: "3 - बेघर परिवार (Houseless Household)" }
];
