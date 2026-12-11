-- TechKnots Tamil Nadu Expansion Tracker
-- Migration 0004: Real Tamil Nadu Colleges & Universities Directory Seed (All 38 Districts)
-- All seeded colleges start cleanly at Stage 1 (Not Contacted), MoU Not Signed, Value ₹0.

INSERT INTO public.institutions (
  district_id, name, institution_type, contact_person, designation,
  pipeline_stage, mou_status, coe_status, programmes_conducted, est_value_inr
)
SELECT v.district_id, v.name, v.institution_type, 'Principal / Placement Office', 'Academic Office',
       1, 'not_signed', 'none', 0, 0
FROM (VALUES
  -- Ariyalur
  ('ariyalur', 'University College of Engineering, Ariyalur (Anna University)', 'Engineering College'),
  ('ariyalur', 'Government Arts College, Ariyalur', 'Arts & Science'),
  ('ariyalur', 'Government Polytechnic College, Ariyalur', 'Polytechnic'),
  -- Chengalpattu
  ('chengalpattu', 'Mohammed Sathak A.J. College of Engineering', 'Engineering College'),
  ('chengalpattu', 'SRM Institute of Science and Technology (Kattankulathur)', 'Deemed University'),
  ('chengalpattu', 'SSN College of Engineering', 'Engineering College'),
  ('chengalpattu', 'Hindustan Institute of Technology and Science', 'Deemed University'),
  ('chengalpattu', 'B.S. Abdur Rahman Crescent Institute of Science and Technology', 'Deemed University'),
  -- Chennai
  ('chennai', 'College of Engineering, Guindy (Anna University)', 'State University'),
  ('chennai', 'Madras Institute of Technology (Anna University)', 'Engineering College'),
  ('chennai', 'Loyola-ICAM College of Engineering and Technology', 'Engineering College'),
  ('chennai', 'Sathyabama Institute of Science and Technology', 'Deemed University'),
  ('chennai', 'Vel Tech Rangarajan Dr. Sagunthala R&D Institute', 'Deemed University'),
  -- Coimbatore
  ('coimbatore', 'PSG College of Technology', 'Engineering College'),
  ('coimbatore', 'Coimbatore Institute of Technology (CIT)', 'Engineering College'),
  ('coimbatore', 'Kumaraguru College of Technology (KCT)', 'Engineering College'),
  ('coimbatore', 'Sri Krishna College of Engineering and Technology', 'Engineering College'),
  ('coimbatore', 'Amrita Vishwa Vidyapeetham (Coimbatore)', 'Deemed University'),
  -- Cuddalore
  ('cuddalore', 'Annamalai University (Faculty of Engineering & Technology)', 'State University'),
  ('cuddalore', 'University College of Engineering, Panruti', 'Engineering College'),
  ('cuddalore', 'CK College of Engineering and Technology', 'Engineering College'),
  -- Dharmapuri
  ('dharmapuri', 'Government College of Engineering, Dharmapuri', 'Engineering College'),
  ('dharmapuri', 'Government Arts College, Dharmapuri', 'Arts & Science'),
  ('dharmapuri', 'Jayalakshmi Institute of Technology, Thoppur', 'Engineering College'),
  -- Dindigul
  ('dindigul', 'University College of Engineering, Dindigul', 'Engineering College'),
  ('dindigul', 'PSNA College of Engineering and Technology', 'Engineering College'),
  ('dindigul', 'Gandhigram Rural Institute', 'Deemed University'),
  -- Erode
  ('erode', 'Kongu Engineering College', 'Engineering College'),
  ('erode', 'Government College of Engineering, Erode (IRTT)', 'Engineering College'),
  ('erode', 'Bannari Amman Institute of Technology', 'Engineering College'),
  ('erode', 'Nandha Engineering College', 'Engineering College'),
  -- Kallakurichi
  ('kallakurichi', 'Dr. R.K. Shanmugam College of Arts and Science', 'Arts & Science'),
  ('kallakurichi', 'Maha Barathi Engineering College', 'Engineering College'),
  ('kallakurichi', 'Government Polytechnic College, Kallakurichi', 'Polytechnic'),
  -- Kancheepuram
  ('kancheepuram', 'University College of Engineering, Kancheepuram', 'Engineering College'),
  ('kancheepuram', 'Sri Venkateswara College of Engineering (SVCE)', 'Engineering College'),
  ('kancheepuram', 'Saveetha Engineering College', 'Engineering College'),
  ('kancheepuram', 'Rajalakshmi Engineering College', 'Engineering College'),
  -- Kanyakumari
  ('kanyakumari', 'University College of Engineering, Nagercoil', 'Engineering College'),
  ('kanyakumari', 'Noorul Islam Centre for Higher Education', 'Deemed University'),
  ('kanyakumari', 'St. Xavier''s Catholic College of Engineering', 'Engineering College'),
  -- Karur
  ('karur', 'M. Kumarasamy College of Engineering', 'Engineering College'),
  ('karur', 'V.S.B. Engineering College', 'Engineering College'),
  ('karur', 'Government Arts College, Karur', 'Arts & Science'),
  -- Krishnagiri
  ('krishnagiri', 'Government College of Engineering, Bargur', 'Engineering College'),
  ('krishnagiri', 'Adhiyamaan College of Engineering, Hosur', 'Engineering College'),
  ('krishnagiri', 'Er. Perumal Manimekalai College of Engineering', 'Engineering College'),
  -- Madurai
  ('madurai', 'Thiagarajar College of Engineering (TCE)', 'Engineering College'),
  ('madurai', 'Velammal College of Engineering and Technology', 'Engineering College'),
  ('madurai', 'Kamaraj College of Engineering and Technology', 'Engineering College'),
  ('madurai', 'The American College, Madurai', 'Arts & Science'),
  -- Mayiladuthurai
  ('mayiladuthurai', 'A.V.C. College of Engineering', 'Engineering College'),
  ('mayiladuthurai', 'A.V.C. College (Autonomous), Mayiladuthurai', 'Arts & Science'),
  ('mayiladuthurai', 'Dharmapuram Adhinam Arts College', 'Arts & Science'),
  -- Nagapattinam
  ('nagapattinam', 'University College of Engineering, Thirukkuvalai', 'Engineering College'),
  ('nagapattinam', 'E.G.S. Pillay Engineering College', 'Engineering College'),
  ('nagapattinam', 'Sir Issac Newton College of Engineering and Technology', 'Engineering College'),
  -- Namakkal
  ('namakkal', 'K.S. Rangasamy College of Technology', 'Engineering College'),
  ('namakkal', 'Mahendra Engineering College', 'Engineering College'),
  ('namakkal', 'Paavai Engineering College', 'Engineering College'),
  ('namakkal', 'Muthayammal Engineering College', 'Engineering College'),
  -- Nilgiris
  ('nilgiris', 'CSI College of Engineering, Ketti', 'Engineering College'),
  ('nilgiris', 'Government Arts College, Udhagamandalam', 'Arts & Science'),
  ('nilgiris', 'Government Polytechnic College, Udhagamandalam', 'Polytechnic'),
  -- Perambalur
  ('perambalur', 'Roever Engineering College', 'Engineering College'),
  ('perambalur', 'Dhanalakshmi Srinivasan Engineering College', 'Engineering College'),
  ('perambalur', 'Government Polytechnic College, Perambalur', 'Polytechnic'),
  -- Pudukkottai
  ('pudukkottai', 'Mookambigai College of Engineering', 'Engineering College'),
  ('pudukkottai', 'Mount Zion College of Engineering and Technology', 'Engineering College'),
  ('pudukkottai', 'Sudharsan Engineering College', 'Engineering College'),
  -- Ramanathapuram
  ('ramanathapuram', 'University College of Engineering, Ramanathapuram', 'Engineering College'),
  ('ramanathapuram', 'Syed Ammal Engineering College', 'Engineering College'),
  ('ramanathapuram', 'Mohamed Sathak Engineering College, Kilakarai', 'Engineering College'),
  -- Ranipet
  ('ranipet', 'C. Abdul Hakeem College of Engineering and Technology', 'Engineering College'),
  ('ranipet', 'Kingston Engineering College', 'Engineering College'),
  ('ranipet', 'Ranipet Engineering College', 'Engineering College'),
  -- Salem
  ('salem', 'Government College of Engineering, Salem', 'Engineering College'),
  ('salem', 'Sona College of Technology', 'Engineering College'),
  ('salem', 'Knowledge Institute of Technology (KIOT)', 'Engineering College'),
  ('salem', 'Vinayaka Mission''s Kirupananda Variyar Engineering College', 'Deemed University'),
  -- Sivaganga
  ('sivaganga', 'Alagappa Chettiar Government College of Engineering and Technology', 'Engineering College'),
  ('sivaganga', 'Alagappa University, Karaikudi', 'State University'),
  ('sivaganga', 'K.L.N. College of Engineering', 'Engineering College'),
  -- Tenkasi
  ('tenkasi', 'J.P. College of Engineering', 'Engineering College'),
  ('tenkasi', 'Sardar Raja College of Engineering', 'Engineering College'),
  ('tenkasi', 'Sri Parasakthi College for Women, Courtallam', 'Arts & Science'),
  -- Thanjavur
  ('thanjavur', 'SASTRA Deemed University', 'Deemed University'),
  ('thanjavur', 'Periyar Maniammai Institute of Science & Technology', 'Deemed University'),
  ('thanjavur', 'Government College of Engineering, Thanjavur', 'Engineering College'),
  -- Theni
  ('theni', 'Nadar Saraswathi College of Engineering and Technology', 'Engineering College'),
  ('theni', 'Bharath Niketan Engineering College', 'Engineering College'),
  ('theni', 'Cardamom Planters'' Association College, Bodinayakanur', 'Arts & Science'),
  -- Thoothukudi
  ('thoothukudi', 'University V.O.C. College of Engineering, Thoothukudi', 'Engineering College'),
  ('thoothukudi', 'National Engineering College, Kovilpatti', 'Engineering College'),
  ('thoothukudi', 'Dr. Sivanthi Aditanar College of Engineering, Tiruchendur', 'Engineering College'),
  -- Tiruchirappalli
  ('tiruchirappalli', 'National Institute of Technology (NIT Tiruchirappalli)', 'State University'),
  ('tiruchirappalli', 'University College of Engineering, BIT Campus (Tiruchirappalli)', 'Engineering College'),
  ('tiruchirappalli', 'Saranathan College of Engineering', 'Engineering College'),
  ('tiruchirappalli', 'K. Ramakrishnan College of Engineering', 'Engineering College'),
  -- Tirunelveli
  ('tirunelveli', 'Government College of Engineering, Tirunelveli', 'Engineering College'),
  ('tirunelveli', 'Francis Xavier Engineering College', 'Engineering College'),
  ('tirunelveli', 'PSN College of Engineering and Technology', 'Engineering College'),
  -- Tirupathur
  ('tirupathur', 'Sacred Heart College (Autonomous), Tirupathur', 'Arts & Science'),
  ('tirupathur', 'Priyadarshini Engineering College, Vaniyambadi', 'Engineering College'),
  ('tirupathur', 'Bharathidasan Engineering College, Nattrampalli', 'Engineering College'),
  -- Tiruppur
  ('tiruppur', 'Government Arts College, Udumalpet', 'Arts & Science'),
  ('tiruppur', 'Angel College of Engineering and Technology', 'Engineering College'),
  ('tiruppur', 'Builders Engineering College, Kangayam', 'Engineering College'),
  -- Tiruvallur
  ('tiruvallur', 'Velammal Engineering College', 'Engineering College'),
  ('tiruvallur', 'R.M.K. Engineering College', 'Engineering College'),
  ('tiruvallur', 'Prathyusha Engineering College', 'Engineering College'),
  ('tiruvallur', 'Panimalar Engineering College', 'Engineering College'),
  -- Tiruvannamalai
  ('tiruvannamalai', 'Arunai Engineering College', 'Engineering College'),
  ('tiruvannamalai', 'S.K.P. Engineering College', 'Engineering College'),
  ('tiruvannamalai', 'University College of Engineering, Arni', 'Engineering College'),
  -- Tiruvarur
  ('tiruvarur', 'Central University of Tamil Nadu, Thiruvarur', 'State University'),
  ('tiruvarur', 'A.R.J. College of Engineering and Technology', 'Engineering College'),
  ('tiruvarur', 'Thiru. Vi. Ka. Government Arts College', 'Arts & Science'),
  -- Vellore
  ('vellore', 'Vellore Institute of Technology (VIT)', 'Deemed University'),
  ('vellore', 'Thanthai Periyar Government Institute of Technology', 'Engineering College'),
  ('vellore', 'Kingston Engineering College, Vellore', 'Engineering College'),
  -- Viluppuram
  ('viluppuram', 'University College of Engineering, Tindivanam', 'Engineering College'),
  ('viluppuram', 'University College of Engineering, Villupuram', 'Engineering College'),
  ('viluppuram', 'Mailam Engineering College', 'Engineering College'),
  -- Virudhunagar
  ('virudhunagar', 'Mepco Schlenk Engineering College, Sivakasi', 'Engineering College'),
  ('virudhunagar', 'Kalasalingam Academy of Research and Education', 'Deemed University'),
  ('virudhunagar', 'AAA College of Engineering and Technology', 'Engineering College')
) AS v(district_id, name, institution_type)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.institutions i
  WHERE i.district_id = v.district_id
    AND lower(i.name) = lower(v.name)
);
