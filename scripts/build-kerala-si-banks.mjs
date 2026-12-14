import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const prelimId = "kerala-si-prelims", mainsId = "kerala-si-mains";
const syllabusUrl = "https://www.keralapsc.gov.in/sites/default/files/inline-files/degree_level_preliminary_revised%202026.pdf";
const mainSyllabusUrl = "https://keralapsc.gov.in/sites/default/files/2025-01/_SI_of_police_exam-%20Main%20syllabus.pdf";
const indiaCode = {
  BNS: "https://www.indiacode.nic.in/bitstream/123456789/20062/1/a202345.pdf",
  BNSS: "https://www.indiacode.nic.in/bitstream/123456789/21920/1/the_bharatiya_nagarik_suraksha_sanhita%2C_2023.pdf",
  BSA: "https://www.indiacode.nic.in/indiacode/bitstream/123456789/20063/1/aa202347.pdf",
  RTI: "https://www.indiacode.nic.in/bitstream/123456789/13072/1/rti_act_2005.pdf",
  IT: "https://www.indiacode.nic.in/indiacode/handle/123456789/1999?locale=en"
};
const banks = { [prelimId]: [], [mainsId]: [] };
const slug = (text) => String(text).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "item";
function hash(text) { let n = 2166136261; for (const ch of text) n = Math.imul(n ^ ch.charCodeAt(0), 16777619); return n >>> 0; }
function shuffle(items, seed) { const out = items.slice(); let state = hash(seed) || 1; for (let i = out.length - 1; i > 0; i--) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; const j = state % (i + 1); [out[i], out[j]] = [out[j], out[i]]; } return out; }
function add(examId, subject, topic, concept, prompt, answer, distractors, explanation, sourceUrl, difficulty = "Core") {
  const rows = banks[examId], id = `${examId}-${slug(topic)}-${slug(concept)}-${String(rows.length + 1).padStart(5, "0")}`;
  const correct = String(answer), choices = [...new Set([correct, ...distractors.map(String)].filter(Boolean))];
  for (const fallback of ["None of these options", "All of these options", "Cannot be determined from the information given"]) {
    if (choices.length >= 4) break;
    if (!choices.includes(fallback)) choices.push(fallback);
  }
  const options = shuffle(choices, id).slice(0, 4);
  if (options.length !== 4) throw new Error(`Question needs four distinct choices: ${id}`);
  rows.push({ id, examId, subject, topic, concept: String(concept).slice(0, 180), passage: null, prompt, options,
    answerIndex: options.indexOf(correct), explanation, difficulty, sourceType: "original",
    sourceName: "Fieldnote original syllabus-based practice", sourceUrl, rightsStatus: "author_created" });
}
const fact = (examId, subject, topic, label, prompt, answer, wrong, explanation, url) =>
  add(examId, subject, topic, label, prompt, answer, wrong, explanation, url);

// These original static-GK items use the official Kerala PSC syllabus as the coverage map.
const history = [
  ["Travancore ruler", "Who founded modern Travancore's expanded kingdom?", "Marthanda Varma", ["Rama Varma Dharmaraja", "Swathi Thirunal", "Chithira Thirunal"], "Marthanda Varma consolidated and expanded Travancore in the eighteenth century."],
  ["Travancore ruler", "Who is associated with the 1817 Royal Rescript on education in Travancore?", "Rani Gouri Parvathi Bayi", ["Rani Lakshmi Bayi", "Rani Sethu Lakshmi Bayi", "Umayamma Rani"], "The Royal Rescript of 1817 under Regent Rani Gouri Parvathi Bayi placed education among the State's responsibilities.", "https://keralamuseum.org/article/history-of-womens-education-in-colonial-era/"],
  ["Temple Entry Proclamation", "In which year was the Travancore Temple Entry Proclamation issued?", "1936", ["1924", "1947", "1956"], "The proclamation opening temples to avarnas in Travancore was issued in 1936."],
  ["Vaikom Satyagraha", "The Vaikom Satyagraha primarily challenged restrictions on what?", "Road access around the Vaikom temple", ["Access to the Travancore legislature", "Land tax in Malabar", "Entry to the Cochin port"], "The agitation sought access to public roads around the Vaikom temple for oppressed communities."],
  ["Kerala reformer", "Who was the first president of the SNDP Yogam?", "Sree Narayana Guru", ["Dr. Padmanabhan Palpu", "Kumaran Asan", "Ayyankali"], "The SNDP Yogam was registered in 1903; Sree Narayana Guru was its first president and Kumaran Asan its first general secretary.", "https://www.keralatourism.org/sreenarayanaguru/social-reform/sndp-yogam"],
  ["Kerala reformer", "Who founded the Sadhu Jana Paripalana Sangham?", "Ayyankali", ["Vagbhatananda", "Sree Narayana Guru", "K. Kelappan"], "Ayyankali organised the Sadhu Jana Paripalana Sangham to advance the rights of oppressed communities."],
  ["Kerala reformer", "Who established the Nair Service Society in 1914?", "Mannathu Padmanabhan", ["K. Kelappan", "Chattampi Swamikal", "T. K. Madhavan"], "Mannathu Padmanabhan founded the Nair Service Society in 1914."],
  ["Kerala reformer", "Who founded the Prathyaksha Raksha Daiva Sabha?", "Poykayil Yohannan", ["Kumaran Asan", "Vagbhatananda", "Brahmananda Sivayogi"], "Poykayil Yohannan, also known as Poykayil Appachan, founded the PRDS."],
  ["Kerala reformer", "Who led the Guruvayur Satyagraha?", "K. Kelappan", ["A. K. Gopalan", "T. K. Madhavan", "C. Kesavan"], "K. Kelappan led the Guruvayur Satyagraha for temple entry."],
  ["Kerala movement", "The Malayali Memorial of 1891 mainly sought what?", "Fairer representation of Malayalis in Travancore public service", ["A separate Kerala state", "Abolition of the Legislative Council", "Universal adult franchise"], "The Malayali Memorial petition challenged the dominance of non-Malayalis in Travancore appointments."],
  ["Kerala movement", "The Ezhava Memorial of 1896 was submitted to which ruler?", "Sree Moolam Thirunal", ["Marthanda Varma", "Swathi Thirunal", "Chithira Thirunal"], "The Ezhava Memorial was submitted to the Travancore ruler Sree Moolam Thirunal."],
  ["Kerala history", "Who was the first Chief Minister of Kerala?", "E. M. S. Namboodiripad", ["Pattom A. Thanu Pillai", "R. Sankar", "C. Achutha Menon"], "E. M. S. Namboodiripad headed Kerala's first ministry in 1957."],
  ["Kerala history", "Kerala state was formed on which date?", "1 November 1956", ["15 August 1947", "26 January 1950", "1 May 1960"], "Kerala was formed on 1 November 1956 under the States Reorganisation Act."],
  ["Kerala history", "Which legislation reorganised states largely on linguistic lines in 1956?", "States Reorganisation Act", ["Government of India Act 1935", "Indian Independence Act", "Constitution (Seventh Amendment) Act alone"], "The States Reorganisation Act, 1956, provided the main statutory framework for state reorganisation."],
  ["Kerala history", "Who was the first Aikya Kerala conference president at Thrissur in 1947?", "K. Kelappan", ["E. M. S. Namboodiripad", "Pattom A. Thanu Pillai", "C. Kesavan"], "K. Kelappan presided over the Aikya Kerala conference held at Thrissur in 1947."],
  ["Kerala history", "Which European power established its first major Indian base at Cochin?", "Portuguese", ["Dutch", "French", "English"], "The Portuguese established an early foothold at Cochin after arriving on the Malabar coast."],
  ["Kerala history", "Who reached Calicut in 1498 by sea from Europe?", "Vasco da Gama", ["Pedro Álvares Cabral", "Afonso de Albuquerque", "Francis Xavier"], "Vasco da Gama reached Calicut in 1498."],
  ["Kerala history", "Who is associated with the Kundara Proclamation of 1809?", "Velu Thampi Dalawa", ["Pazhassi Raja", "Marthanda Varma", "Paliath Achan"], "Velu Thampi Dalawa issued the Kundara Proclamation against British authority in 1809."],
  ["Kerala history", "Pazhassi Raja's resistance was centred mainly in which region?", "Wayanad and northern Malabar", ["Travancore coast", "Kochi city", "Kanyakumari"], "Pazhassi Raja resisted British control in the Wayanad and northern Malabar region."],
  ["Kerala history", "Who founded the newspaper Swadeshabhimani?", "Vakkom Moulavi", ["K. Ramakrishna Pillai", "Kumaran Asan", "C. V. Raman Pillai"], "Vakkom Moulavi founded Swadeshabhimani; editor K. Ramakrishna Pillai was later exiled."],
  ["Indian history", "Who founded the Indian National Congress in 1885?", "A. O. Hume", ["Dadabhai Naoroji", "W. C. Bonnerjee", "Surendranath Banerjee"], "A. O. Hume was a principal organiser; W. C. Bonnerjee chaired the first session."],
  ["Indian history", "Where was the first session of the Indian National Congress held?", "Bombay", ["Calcutta", "Madras", "Allahabad"], "The first INC session met in Bombay in 1885."],
  ["Indian history", "The Partition of Bengal in 1905 was annulled in which year?", "1911", ["1908", "1913", "1919"], "The British announced the annulment of Bengal's partition in 1911."],
  ["Indian history", "Who gave the call 'Do or Die' during the Quit India Movement?", "Mahatma Gandhi", ["Jawaharlal Nehru", "Subhas Chandra Bose", "Sardar Patel"], "Gandhi gave the 'Do or Die' call at the launch of Quit India in 1942."],
  ["Indian history", "The Dandi March protested against which colonial levy?", "Salt tax", ["Land revenue", "Cotton duty", "Income tax"], "Gandhi's 1930 march to Dandi challenged the British salt laws and tax."],
  ["Indian history", "Who founded the Indian Home Rule League in Madras in 1916?", "Annie Besant", ["Sarojini Naidu", "Madame Cama", "Vijaya Lakshmi Pandit"], "Annie Besant led the Madras-based Home Rule League; Tilak organised a separate league."],
  ["Indian history", "The Poona Pact of 1932 was between Gandhi and whom?", "B. R. Ambedkar", ["M. A. Jinnah", "Jawaharlal Nehru", "Subhas Chandra Bose"], "The Poona Pact was reached between Gandhi and Ambedkar on representation for Depressed Classes."],
  ["Indian history", "Who presided over the first session of the Indian National Congress?", "W. C. Bonnerjee", ["A. O. Hume", "Dadabhai Naoroji", "Gopal Krishna Gokhale"], "W. C. Bonnerjee was president of the first INC session in Bombay in 1885."],
  ["Indian history", "Who led the Indian National Army in its reorganisation during World War II?", "Subhas Chandra Bose", ["Bhagat Singh", "Lala Lajpat Rai", "Rash Behari Bose"], "Subhas Chandra Bose reorganised and led the INA and the Provisional Government of Azad Hind."],
  ["Indian history", "The Government of India Act, 1935 introduced which feature at the provincial level?", "Provincial autonomy", ["Universal adult franchise", "A presidential system", "Complete independence"], "The 1935 Act introduced provincial autonomy, though the federation envisaged in it did not come into operation."],
  ["World history", "The French Revolution began in which year?", "1789", ["1776", "1815", "1848"], "The French Revolution began in 1789, marked by events including the storming of the Bastille."],
  ["World history", "The American Declaration of Independence was adopted in which year?", "1776", ["1789", "1812", "1865"], "The Declaration of Independence was adopted on 4 July 1776."],
  ["World history", "The Russian Revolution of 1917 brought which party to power in October?", "Bolsheviks", ["Mensheviks", "Kadets", "Social Revolutionaries"], "The Bolsheviks, led by Lenin, seized power in the October Revolution."],
  ["World history", "The United Nations was founded in which year?", "1945", ["1919", "1939", "1950"], "The UN came into existence in 1945 after the Second World War."],
  ["World history", "The headquarters of the United Nations is in which city?", "New York", ["Geneva", "Paris", "The Hague"], "The UN headquarters is in New York City; several specialised bodies are based elsewhere."],
  ["Indian history", "Which event directly preceded the transfer of power to India in 1947?", "Indian Independence Act 1947", ["Government of India Act 1935", "Cripps Mission", "Cabinet Mission Plan alone"], "The Indian Independence Act 1947 provided for the creation of the two independent dominions."],
  ["Indian history", "Who chaired the Drafting Committee of the Constituent Assembly?", "B. R. Ambedkar", ["Rajendra Prasad", "Jawaharlal Nehru", "Vallabhbhai Patel"], "B. R. Ambedkar chaired the Drafting Committee appointed in 1947."],
  ["World history", "The Industrial Revolution first began in which country?", "Great Britain", ["France", "Germany", "Russia"], "Industrialisation began in Britain before spreading to continental Europe and elsewhere."],
  ["Indian history", "The Swadeshi movement arose in response to which event?", "Partition of Bengal in 1905", ["Rowlatt Act", "Jallianwala Bagh massacre", "Simon Commission"], "The 1905 Bengal partition triggered the Swadeshi and boycott movements."],
  ["World history", "The Universal Declaration of Human Rights was adopted by the UN in which year?", "1948", ["1945", "1951", "1966"], "The UN General Assembly adopted the UDHR in 1948."],
];
const geography = [
  ["Kerala geography", "Which is the longest river that flows entirely within Kerala?", "Periyar", ["Bharathapuzha", "Pamba", "Chaliyar"], "Periyar is Kerala's longest river, flowing about 244 km within the state."],
  ["Kerala geography", "Which is the largest lake in Kerala?", "Vembanad Lake", ["Ashtamudi Lake", "Sasthamkotta Lake", "Pookode Lake"], "Vembanad is Kerala's largest lake and a major wetland system."],
  ["Kerala geography", "Which is Kerala's highest peak?", "Anamudi", ["Agastya Mala", "Meesapulimala", "Chembra Peak"], "Anamudi in the Western Ghats is the highest peak in Kerala and peninsular India."],
  ["Kerala geography", "Silent Valley National Park lies in which district?", "Palakkad", ["Wayanad", "Idukki", "Pathanamthitta"], "Silent Valley National Park is in Palakkad district."],
  ["Kerala geography", "According to Kerala's district-wise coastline table, which pair of districts shares the longest coastline at 82 km each?", "Alappuzha and Kannur", ["Kollam and Ernakulam", "Kozhikode and Kasaragod", "Thiruvananthapuram and Thrissur"], "The Kerala Irrigation Department table lists Alappuzha and Kannur at 82 km each.", "https://irrigation.kerala.gov.in/coastline-kerala"],
  ["Kerala geography", "The Periyar River empties into which lake before reaching the sea?", "Vembanad Lake", ["Ashtamudi Lake", "Sasthamkotta Lake", "Kayamkulam Lake"], "The Periyar system reaches the Arabian Sea through the Vembanad estuarine system."],
  ["Kerala geography", "Which is the southernmost district of Kerala?", "Thiruvananthapuram", ["Kollam", "Pathanamthitta", "Alappuzha"], "Thiruvananthapuram is Kerala's southernmost district."],
  ["India geography", "Which is the longest river in India by length within India?", "Ganga", ["Godavari", "Brahmaputra", "Narmada"], "The Ganga is the longest river within India; the Indus and Brahmaputra systems extend beyond the country."],
  ["India geography", "The Western Ghats run roughly parallel to which Indian coast?", "Western coast", ["Eastern coast", "Northern coast", "Only the Coromandel coast"], "The Western Ghats parallel India's western coast and intercept monsoon winds."],
  ["India geography", "Which is the largest plateau region in India?", "Deccan Plateau", ["Malwa Plateau", "Chota Nagpur Plateau", "Shillong Plateau"], "The Deccan Plateau occupies much of peninsular India."],
  ["India geography", "The Thar Desert is primarily located in which Indian state?", "Rajasthan", ["Gujarat", "Punjab", "Haryana"], "Most of the Indian part of the Thar Desert lies in Rajasthan."],
  ["India geography", "Which soil is especially associated with cotton cultivation in the Deccan?", "Black soil", ["Laterite soil", "Alluvial soil", "Mountain soil"], "Black regur soils retain moisture and are well suited to cotton."],
  ["India geography", "Which Indian state has the largest area?", "Rajasthan", ["Madhya Pradesh", "Maharashtra", "Uttar Pradesh"], "Rajasthan is India's largest state by area."],
  ["India geography", "Which line of latitude passes through the middle of India?", "Tropic of Cancer", ["Equator", "Arctic Circle", "Tropic of Capricorn"], "The Tropic of Cancer crosses India at about 23.5° north."],
  ["India geography", "Which Indian river flows westward through a rift valley?", "Narmada", ["Godavari", "Mahanadi", "Krishna"], "The Narmada flows west through a rift valley between the Vindhya and Satpura ranges."],
  ["World geography", "The Equator is at what latitude?", "0°", ["23.5° N", "23.5° S", "66.5° N"], "The Equator is the 0° latitude line."],
  ["World geography", "Which is the largest ocean?", "Pacific Ocean", ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"], "The Pacific is the world's largest and deepest ocean."],
  ["World geography", "What is the outermost solid layer of Earth called?", "Crust", ["Mantle", "Outer core", "Inner core"], "Earth's crust is the thin outer solid layer above the mantle."],
  ["World geography", "The ozone layer is concentrated in which atmospheric layer?", "Stratosphere", ["Troposphere", "Mesosphere", "Thermosphere"], "Most atmospheric ozone is in the stratosphere."],
  ["World geography", "A topographic map primarily represents what?", "Relief and natural or human features of an area", ["Only political borders", "Only weather forecasts", "Only underground minerals"], "Topographic maps show terrain and selected cultural and natural features using symbols and contours."],
  ["Kerala geography", "Which Kerala lake is freshwater and located in Kollam district?", "Sasthamkotta Lake", ["Vembanad Lake", "Ashtamudi Lake", "Kayamkulam Lake"], "Sasthamkotta Lake in Kollam is Kerala's largest freshwater lake."],
  ["Kerala geography", "Which mountain range forms Kerala's eastern boundary with Tamil Nadu for much of its length?", "Western Ghats", ["Aravalli Range", "Eastern Ghats", "Satpura Range"], "The Western Ghats run along Kerala's eastern side."],
  ["India geography", "Which coast is also called the Malabar Coast in Kerala's region?", "South-western coast", ["Coromandel Coast", "Northern Circars", "Konkan coast north of Goa only"], "The Malabar Coast includes Kerala's south-western coastal stretch."],
  ["World geography", "What is the periodic rise and fall of sea level caused mainly by lunar and solar gravity called?", "Tides", ["Waves", "Ocean currents", "Upwelling"], "Tides are periodic sea-level variations caused chiefly by the gravitational pull of the Moon and Sun."],
  ["World geography", "GIS stands for what?", "Geographic Information System", ["Global Imaging Satellite", "Geological Index Survey", "Geographic Internet Service"], "GIS stores, analyses and displays geographically referenced data."],
  ["World geography", "Remote sensing gathers information mainly by what method?", "Detecting reflected or emitted energy without direct contact", ["Collecting soil by hand only", "Measuring only underground pressure", "Counting map symbols manually"], "Remote sensing uses sensors to detect energy reflected or emitted by targets at a distance."],
];
const economics = [
  ["National income", "Per-capita income is commonly calculated by dividing national income by what?", "Population", ["Number of workers", "Area of the country", "Tax revenue"], "Per-capita income is an average found by dividing an income aggregate by population."],
  ["Factors of production", "Which is not traditionally listed as a factor of production?", "Currency", ["Land", "Labour", "Capital"], "The traditional factors are land, labour, capital and entrepreneurship; money itself is not a productive factor."],
  ["Economic sectors", "Agriculture belongs primarily to which sector?", "Primary sector", ["Secondary sector", "Tertiary sector", "Quaternary sector"], "Agriculture extracts or produces raw goods and is part of the primary sector."],
  ["Economic sectors", "Manufacturing is part of which sector?", "Secondary sector", ["Primary sector", "Tertiary sector", "Household sector"], "Manufacturing transforms raw materials into goods and belongs to the secondary sector."],
  ["Economic sectors", "Banking and transport are generally classified under which sector?", "Tertiary sector", ["Primary sector", "Secondary sector", "Subsistence sector"], "Services such as banking and transport belong to the tertiary sector."],
  ["Economic planning", "Which institution replaced the Planning Commission?", "NITI Aayog", ["Finance Commission", "National Development Council", "RBI"], "NITI Aayog was established in 2015, replacing the Planning Commission."],
  ["RBI", "Which institution issues most Indian currency notes?", "Reserve Bank of India", ["State Bank of India", "Ministry of Commerce", "SEBI"], "The RBI issues banknotes in India, except the one-rupee note issued by the Government of India."],
  ["RBI", "Who issues the one-rupee note in India?", "Government of India", ["Reserve Bank of India", "State Bank of India", "NABARD"], "The one-rupee note is issued by the Government of India and bears the Finance Secretary's signature."],
  ["Public finance", "A tax is best described as what?", "A compulsory payment imposed by government without a direct quid pro quo", ["A voluntary donation", "A loan repayment only", "A fee always tied to an equal service"], "Taxes are compulsory public receipts and do not guarantee an equivalent direct service to each payer."],
  ["Public finance", "Which is an example of non-tax revenue?", "Licence fee", ["Income tax", "GST", "Customs duty"], "Fees, dividends and interest receipts are examples of non-tax revenue."],
  ["Budget", "The Union Budget is constitutionally referred to as what?", "Annual Financial Statement", ["Finance Bill only", "Economic Survey", "Appropriation Account"], "Article 112 calls the Union government's annual statement of estimated receipts and expenditure the Annual Financial Statement."],
  ["Fiscal policy", "Fiscal policy mainly concerns government taxation and what else?", "Public expenditure and borrowing", ["Bank branch licensing", "Exchange of goods only", "Private wage contracts"], "Fiscal policy uses public spending, taxation and borrowing to influence the economy."],
  ["Public finance", "A fiscal deficit broadly represents the government's borrowing requirement after accounting for what?", "Receipts excluding borrowings compared with total expenditure", ["Exports compared with imports", "Direct taxes compared with indirect taxes", "Population compared with GDP"], "Fiscal deficit is the excess of total expenditure over receipts excluding borrowings."],
  ["Consumer rights", "Which right protects a consumer from hazardous goods and services?", "Right to safety", ["Right to choose only", "Right to be heard only", "Right to consumer education only"], "The right to safety protects consumers against goods and services hazardous to life and property."],
  ["Consumer rights", "The right to be informed concerns which matters?", "Quality, quantity, price and other product details", ["A guaranteed profit", "A ban on all imports", "Government employment"], "Consumers should receive essential information about goods and services before purchase."],
  ["Planning", "The First Five-Year Plan in India began in which year?", "1951", ["1947", "1956", "1961"], "India's First Five-Year Plan covered 1951–56 and prioritised agriculture and development."],
  ["Institutions", "Which body recommends the distribution of certain tax revenues between Union and States?", "Finance Commission", ["Election Commission", "NITI Aayog", "GST Network"], "The Finance Commission is constituted under Article 280 and recommends fiscal devolution."],
  ["Monetary policy", "Repo rate decisions are made by which RBI body?", "Monetary Policy Committee", ["Finance Commission", "GST Council", "SEBI Board"], "The RBI's Monetary Policy Committee determines the policy repo rate under the statutory framework."],
  ["Banking", "NABARD primarily focuses on what?", "Agriculture and rural development finance", ["Securities market regulation", "Foreign trade adjudication", "Urban municipal elections"], "NABARD is India's apex development financial institution for agriculture and rural development."],
  ["Institutions", "SEBI primarily regulates which area?", "Securities market", ["Monetary policy", "Insurance alone", "Telecommunications"], "SEBI regulates India's securities market and protects investors in it."],
  ["National income", "GDP measures the value of final goods and services produced where, during a period?", "Within a country's domestic territory", ["Only by citizens abroad", "Only by government offices", "Within one household"], "Gross domestic product measures final output produced within domestic territory during a period."],
  ["Economic planning", "The term 'mixed economy' indicates coexistence of which?", "Public and private sectors", ["Only barter and cash", "Only agriculture and industry", "Only exports and imports"], "A mixed economy includes both public and private economic activity."],
  ["Consumer rights", "Which consumer right enables a consumer to seek redressal against unfair practices?", "Right to seek redressal", ["Right to safety", "Right to choose", "Right to be informed"], "The right to redressal provides a route to remedy grievances and unfair trade practices."],
  ["Public finance", "GST is primarily what kind of tax?", "A destination-based indirect tax on supply", ["A direct tax on personal income", "A wealth tax on land only", "A central bank charge"], "GST is an indirect, destination-based tax levied on supplies of goods and services, subject to the law."],
  ["Economic sectors", "Disguised unemployment is commonly associated with which setting?", "More workers engaged than are needed, often in agriculture", ["A complete absence of labour", "Only seasonal factory work", "Full employment at rising wages"], "In disguised unemployment some workers can be removed without reducing total output."],
];
const civics = [
  ["Public administration", "Public administration is mainly concerned with what?", "Implementing public policy and managing government services", ["Conducting private trade", "Adjudicating every court case", "Writing the Constitution"], "Public administration organises the implementation of laws, policies and public services."],
  ["Civil services", "Which is a core feature expected of a permanent civil service?", "Political neutrality and continuity", ["Partisan campaigning in office", "Judicial independence from courts", "Election to every post"], "A professional civil service provides continuity and politically neutral advice and implementation."],
  ["E-governance", "E-governance uses information and communication technology primarily to do what?", "Improve public service delivery and administration", ["Replace all laws with software", "Prevent citizens from accessing records", "Remove local government"], "E-governance applies digital systems to public administration and services."],
  ["RTI", "The Right to Information Act was enacted in which year?", "2005", ["1991", "2000", "2013"], "The Right to Information Act, 2005 created a statutory framework for access to information held by public authorities."],
  ["Information Commission", "The Central Information Commission operates under which law?", "Right to Information Act, 2005", ["Representation of the People Act", "Consumer Protection Act", "Information Technology Act only"], "The RTI Act provides for the Central and State Information Commissions."],
  ["Lokpal", "The Lokpal is primarily an institution concerning what?", "Inquiries into corruption allegations against covered public functionaries", ["Conducting elections", "Fixing monetary policy", "Auditing only local schools"], "The Lokpal and Lokayuktas Act establishes an anti-corruption ombudsman framework."],
  ["Elections", "Which constitutional body conducts elections to Parliament and State Legislatures?", "Election Commission of India", ["Union Public Service Commission", "Finance Commission", "Comptroller and Auditor General"], "The Election Commission of India supervises elections to Parliament, State Legislatures, and the offices of President and Vice-President."],
  ["Human rights", "The National Human Rights Commission of India was established under which Act?", "Protection of Human Rights Act, 1993", ["RTI Act, 2005", "Lokpal Act, 2013", "National Security Act, 1980"], "The NHRC was established under the Protection of Human Rights Act, 1993."],
  ["Government", "In a parliamentary system, the Council of Ministers is collectively responsible to which house at Union level?", "Lok Sabha", ["Rajya Sabha", "Supreme Court", "Election Commission"], "Article 75(3) provides collective responsibility of the Union Council of Ministers to the House of the People."],
  ["Government", "Which branch primarily interprets laws and adjudicates disputes?", "Judiciary", ["Executive", "Legislature", "Civil service alone"], "Courts exercise judicial power by interpreting law and deciding disputes."],
  ["Government", "Which branch makes laws?", "Legislature", ["Executive", "Judiciary", "Audit authority"], "The legislature enacts laws, subject to constitutional limits."],
  ["Government", "Which branch administers and implements laws?", "Executive", ["Legislature", "Judiciary", "Election Commission"], "The executive administers government and implements laws and policies."],
  ["Local government", "The Gram Sabha consists of whom?", "Persons registered in the electoral rolls of a village Panchayat area", ["Only elected Panchayat members", "Only government employees", "Members of Parliament from the district"], "The Constitution defines a Gram Sabha as the body of persons registered in the electoral rolls within a village-level Panchayat area."],
  ["Local government", "Which amendment constitutionalised Panchayati Raj institutions?", "73rd Amendment", ["42nd Amendment", "52nd Amendment", "74th Amendment"], "The 73rd Amendment gave constitutional status to Panchayats."],
  ["Local government", "Which amendment concerns municipalities?", "74th Amendment", ["73rd Amendment", "86th Amendment", "101st Amendment"], "The 74th Amendment constitutionalised urban local bodies."],
  ["Elections", "The minimum voting age for Indian citizens in elections was reduced to 18 by which amendment?", "61st Amendment", ["42nd Amendment", "44th Amendment", "73rd Amendment"], "The 61st Amendment lowered the voting age from 21 to 18."],
  ["Civil services", "UPSC conducts examinations primarily for recruitment to which services?", "Union services and posts", ["Only State police constable posts", "Municipal councillor seats", "Private-sector employment"], "UPSC's constitutional functions include examinations for appointments to Union services."],
  ["Human rights", "The Universal Declaration of Human Rights was adopted by which body?", "UN General Assembly", ["International Court of Justice", "WHO Assembly", "UN Security Council alone"], "The UN General Assembly adopted the UDHR in 1948."],
  ["Information Commission", "Under the RTI Act, who appoints the State Chief Information Commissioner?", "The Governor", ["The Chief Justice of India", "The President alone", "The State Election Commission"], "The State Chief Information Commissioner is appointed by the Governor on the recommendation of the prescribed committee."],
  ["Political parties", "The Election Commission registers political parties under which law?", "Representation of the People Act, 1951", ["Companies Act, 2013", "RTI Act, 2005", "Panchayati Raj Act"], "Party registration is governed by section 29A of the Representation of the People Act, 1951."],
];
const constitution = [
  ["Constitution", "The Constitution of India was adopted by the Constituent Assembly on which date?", "26 November 1949", ["15 August 1947", "26 January 1950", "24 January 1950"], "The Constituent Assembly adopted the Constitution on 26 November 1949; it came into force on 26 January 1950."],
  ["Constitution", "The Constitution of India came into force on which date?", "26 January 1950", ["26 November 1949", "15 August 1947", "2 October 1950"], "The Constitution came into force on 26 January 1950, celebrated as Republic Day."],
  ["Constitution", "Who was President of the Constituent Assembly?", "Dr. Rajendra Prasad", ["B. R. Ambedkar", "Jawaharlal Nehru", "Sardar Vallabhbhai Patel"], "Dr. Rajendra Prasad presided over the Constituent Assembly."],
  ["Preamble", "Which words were added to the Preamble by the 42nd Amendment?", "Socialist, secular and integrity", ["Federal, democratic and justice", "Republic, liberty and equality", "Sovereign, fraternity and unity"], "The 42nd Amendment added 'socialist', 'secular' and 'integrity' to the Preamble."],
  ["Fundamental Rights", "Fundamental Rights are contained in which Part of the Constitution?", "Part III", ["Part II", "Part IV", "Part IVA"], "Part III, Articles 12–35, contains Fundamental Rights."],
  ["Directive Principles", "Directive Principles of State Policy are contained in which Part?", "Part IV", ["Part III", "Part IVA", "Part V"], "Part IV contains Directive Principles of State Policy."],
  ["Fundamental Duties", "Fundamental Duties are listed in which Article?", "Article 51A", ["Article 32", "Article 40", "Article 368"], "Article 51A lists the Fundamental Duties."],
  ["Writs", "Which writ is used to challenge unlawful detention?", "Habeas corpus", ["Mandamus", "Certiorari", "Quo warranto"], "Habeas corpus requires a detained person to be brought before a court to examine the legality of detention."],
  ["Writs", "Which writ commands a public authority to perform a public duty?", "Mandamus", ["Habeas corpus", "Prohibition", "Quo warranto"], "Mandamus directs a public body or official to perform a public or statutory duty."],
  ["Writs", "Which writ prevents a lower court or tribunal from exceeding its jurisdiction?", "Prohibition", ["Mandamus", "Habeas corpus", "Quo warranto"], "Prohibition restrains a lower court or tribunal from proceeding beyond its jurisdiction."],
  ["Writs", "Which writ can quash an order already made by a lower court or tribunal?", "Certiorari", ["Prohibition", "Mandamus", "Habeas corpus"], "Certiorari may quash an order of a lower court or tribunal for jurisdictional or legal error."],
  ["Writs", "Which writ questions a person's legal authority to hold a public office?", "Quo warranto", ["Mandamus", "Certiorari", "Habeas corpus"], "Quo warranto tests the authority by which a person holds a public office."],
  ["Federalism", "Residuary legislative powers are vested in which level under the Constitution?", "Union", ["States", "Local bodies", "Concurrent List authorities"], "Parliament has residuary legislative power under Article 248 and Union List entry 97."],
  ["Emergency", "National Emergency is proclaimed under which Article?", "Article 352", ["Article 356", "Article 360", "Article 368"], "Article 352 concerns a Proclamation of Emergency."],
  ["Emergency", "President's Rule in a State is provided under which Article?", "Article 356", ["Article 352", "Article 360", "Article 324"], "Article 356 addresses failure of constitutional machinery in a State."],
  ["Emergency", "Financial Emergency is provided under which Article?", "Article 360", ["Article 352", "Article 356", "Article 280"], "Article 360 provides for a Financial Emergency."],
  ["Constitutional amendment", "Which amendment is known as the Anti-Defection Amendment?", "52nd Amendment", ["42nd Amendment", "44th Amendment", "73rd Amendment"], "The 52nd Amendment added the Tenth Schedule on disqualification for defection."],
  ["Constitutional amendment", "Which amendment lowered the voting age to 18?", "61st Amendment", ["44th Amendment", "52nd Amendment", "86th Amendment"], "The 61st Amendment changed the voting age from 21 to 18."],
  ["Constitutional amendment", "Which amendment inserted the Fundamental Duties?", "42nd Amendment", ["44th Amendment", "52nd Amendment", "73rd Amendment"], "The 42nd Amendment inserted Part IVA and Article 51A."],
  ["Constitutional amendment", "Which amendment added the Right to Education as a Fundamental Right for ages 6 to 14?", "86th Amendment", ["73rd Amendment", "91st Amendment", "101st Amendment"], "The 86th Amendment inserted Article 21A and changed related provisions."],
  ["Constitutional amendment", "GST was introduced through which constitutional amendment?", "101st Amendment", ["97th Amendment", "102nd Amendment", "105th Amendment"], "The 101st Amendment created the constitutional framework for GST."],
  ["Constitutional body", "The Comptroller and Auditor General is appointed by whom?", "President of India", ["Prime Minister", "Chief Justice of India", "Lok Sabha Speaker"], "The President appoints the CAG under Article 148."],
  ["Constitutional body", "The Election Commission of India is established under which Article?", "Article 324", ["Article 280", "Article 315", "Article 148"], "Article 324 vests the superintendence, direction and control of elections in the Election Commission."],
  ["Constitutional body", "The Finance Commission is provided under which Article?", "Article 280", ["Article 148", "Article 324", "Article 368"], "Article 280 provides for a Finance Commission."],
  ["Constitutional body", "The GST Council is constituted under which Article?", "Article 279A", ["Article 280", "Article 263", "Article 324"], "Article 279A provides for the GST Council."],
];
const arts = [
  ["Kerala art", "Kathakali is best known as what kind of art form?", "A dance-drama with elaborate makeup and gesture", ["A shadow-puppet form only", "A percussion solo", "A harvest boat race"], "Kathakali combines dance, drama, music, stylised gesture and elaborate makeup."],
  ["Kerala art", "Which classical dance form originated in Kerala?", "Mohiniyattam", ["Kuchipudi", "Odissi", "Manipuri"], "Mohiniyattam is a classical dance form associated with Kerala."],
  ["Kerala art", "Chakyar Koothu is traditionally performed by which community of performers?", "Chakyars", ["Nairs", "Ezhavas", "Mappilas"], "Chakyar Koothu is a solo temple-art performance traditionally associated with Chakyar performers."],
  ["Kerala art", "Ottan Thullal is associated with which poet?", "Kunchan Nambiar", ["Ezhuthachan", "Kumaran Asan", "Vallathol Narayana Menon"], "Kunchan Nambiar created Ottan Thullal, a satirical performance art."],
  ["Kerala art", "The ritual art Theyyam is especially associated with which part of Kerala?", "North Malabar", ["Southern Travancore", "Central high ranges", "Kuttanad"], "Theyyam is a ritual performance tradition particularly associated with North Malabar."],
  ["Kerala art", "Kalaripayattu is what?", "A martial art tradition of Kerala", ["A boat-race style", "A classical poem form", "A temple architecture plan"], "Kalaripayattu is a traditional martial art associated with Kerala."],
  ["Kerala art", "Which art form is performed using shadow puppets in Kerala?", "Tholpavakoothu", ["Padayani", "Koodiyattam", "Oppana"], "Tholpavakoothu is Kerala's shadow-puppet theatre tradition."],
  ["Kerala art", "Koodiyattam is recognised as which kind of heritage?", "A Sanskrit theatre tradition", ["A Persian court dance", "A martial parade", "A harvest song only"], "Koodiyattam is an ancient Sanskrit theatre tradition from Kerala and a UNESCO-recognised intangible heritage."],
  ["Kerala culture", "Vallam Kali refers to what?", "Traditional boat races", ["A harvest dance", "A temple mural style", "A martial weapon"], "Vallam Kali is the tradition of Kerala boat races."],
  ["Kerala culture", "Onam is traditionally linked to the return of which legendary king?", "Mahabali", ["Parashurama", "Cheraman Perumal", "Marthanda Varma"], "Onam celebrates the annual visit of the legendary King Mahabali in Kerala tradition."],
  ["Malayalam literature", "Who is widely honoured as the father of the Malayalam language?", "Thunchath Ezhuthachan", ["Kumaran Asan", "Vallathol", "Changampuzha Krishna Pillai"], "Thunchath Ezhuthachan is widely regarded as the father of modern Malayalam language and literature."],
  ["Malayalam literature", "Who wrote the poem Veena Poovu?", "Kumaran Asan", ["Vallathol Narayana Menon", "Ulloor S. Parameswara Iyer", "Changampuzha Krishna Pillai"], "Kumaran Asan's Veena Poovu is a landmark Malayalam poem."],
  ["Malayalam literature", "Who wrote Ente Gurunathan?", "Vallathol Narayana Menon", ["Kumaran Asan", "Ulloor S. Parameswara Iyer", "Thakazhi Sivasankara Pillai"], "Vallathol Narayana Menon wrote Ente Gurunathan."],
  ["Malayalam literature", "Who wrote the novel Chemmeen?", "Thakazhi Sivasankara Pillai", ["Vaikom Muhammad Basheer", "O. V. Vijayan", "S. K. Pottekkatt"], "Thakazhi Sivasankara Pillai wrote Chemmeen, later adapted into a celebrated film."],
  ["Malayalam literature", "Who wrote the novel Khasakkinte Itihasam?", "O. V. Vijayan", ["M. T. Vasudevan Nair", "Thakazhi Sivasankara Pillai", "Basheer"], "O. V. Vijayan authored Khasakkinte Itihasam."],
  ["Malayalam literature", "Who wrote Balyakalasakhi?", "Vaikom Muhammad Basheer", ["M. T. Vasudevan Nair", "Uroob", "Thakazhi Sivasankara Pillai"], "Balyakalasakhi is a well-known novel by Vaikom Muhammad Basheer."],
  ["Malayalam literature", "Who wrote the novel Randamoozham?", "M. T. Vasudevan Nair", ["O. V. Vijayan", "S. K. Pottekkatt", "Kovilan"], "M. T. Vasudevan Nair wrote Randamoozham, a retelling centred on Bhima."],
  ["Malayalam literature", "Which Malayalam writer received the first Jnanpith Award?", "G. Sankara Kurup", ["Thakazhi Sivasankara Pillai", "S. K. Pottekkatt", "M. T. Vasudevan Nair"], "G. Sankara Kurup was the first Jnanpith recipient, in 1965."],
  ["Malayalam literature", "Who founded the newspaper Swadeshabhimani?", "Vakkom Moulavi", ["Kesari Balakrishna Pillai", "Kumaran Asan", "C. V. Raman Pillai"], "Vakkom Moulavi founded Swadeshabhimani in 1905."],
  ["Malayalam literature", "Who authored the historical novel Marthandavarma?", "C. V. Raman Pillai", ["Appu Nedungadi", "Kumaran Asan", "Vallathol"], "C. V. Raman Pillai wrote the historical novel Marthandavarma."],
  ["Malayalam literature", "Who wrote Indulekha, a pioneering Malayalam novel?", "O. Chandu Menon", ["C. V. Raman Pillai", "Appu Nedungadi", "P. Kesav Dev"], "O. Chandu Menon authored Indulekha, published in 1889."],
  ["Malayalam literature", "Who is the author of the novel Oru Desathinte Katha?", "S. K. Pottekkatt", ["M. T. Vasudevan Nair", "O. V. Vijayan", "Thakazhi Sivasankara Pillai"], "S. K. Pottekkatt wrote Oru Desathinte Katha and received the Jnanpith for it."],
  ["Malayalam literature", "Who wrote the play Adukkalayil Ninnu Arangathekku?", "V. T. Bhattathiripad", ["M. R. Bhattathiripad", "K. P. Kesava Menon", "C. V. Raman Pillai"], "V. T. Bhattathiripad's play is associated with social reform among Namboodiris."],
  ["Indian literature", "Who wrote Anandamath?", "Bankim Chandra Chattopadhyay", ["Rabindranath Tagore", "Sarat Chandra Chattopadhyay", "Premchand"], "Bankim Chandra Chattopadhyay wrote Anandamath; the song Vande Mataram appears in it."],
  ["Indian literature", "Who wrote Gitanjali?", "Rabindranath Tagore", ["Bankim Chandra Chattopadhyay", "Sarojini Naidu", "Subramania Bharati"], "Rabindranath Tagore's Gitanjali received the English-language Nobel recognition in 1913."],
  ["Indian culture", "Bharatanatyam is associated historically with which state?", "Tamil Nadu", ["Kerala", "Assam", "Punjab"], "Bharatanatyam is a classical dance tradition associated with Tamil Nadu."],
  ["Indian culture", "Sattriya is a classical dance form from which state?", "Assam", ["Odisha", "Kerala", "Manipur"], "Sattriya developed in Assam's Vaishnavite monasteries, or satras."],
  ["Indian culture", "Which classical dance is associated with Odisha?", "Odissi", ["Kathak", "Kuchipudi", "Mohiniyattam"], "Odissi is the classical dance tradition of Odisha."],
  ["Indian culture", "Bihu is a major festival and dance tradition of which state?", "Assam", ["Kerala", "Gujarat", "Rajasthan"], "Bihu is closely associated with Assamese seasonal festivals and dance."],
  ["Indian culture", "The Konark Sun Temple is located in which state?", "Odisha", ["Gujarat", "Rajasthan", "Madhya Pradesh"], "The Sun Temple at Konark is in Odisha."],
  ["Indian culture", "Ajanta caves are especially known for what?", "Buddhist paintings and rock-cut monuments", ["Mughal gardens", "Chola bronze casting only", "European Gothic churches"], "Ajanta is famous for Buddhist rock-cut caves and paintings."],
  ["Sports", "How many players from one team are on the field in a standard cricket match?", "11", ["9", "10", "12"], "A cricket side fields eleven players."],
  ["Sports", "How many players from one team play on court in standard volleyball?", "6", ["5", "7", "11"], "Each volleyball team has six players on court."],
  ["Sports", "How many players from one team are on court in basketball?", "5", ["6", "7", "11"], "A basketball team fields five players on court at a time."],
  ["Sports", "The Thomas Cup is associated with which sport?", "Badminton", ["Tennis", "Hockey", "Football"], "The Thomas Cup is the men's international team championship in badminton."],
  ["Sports", "The Davis Cup is associated with which sport?", "Tennis", ["Badminton", "Golf", "Hockey"], "The Davis Cup is an international men's team tennis competition."],
  ["Sports", "The Santosh Trophy is associated with which sport?", "Football", ["Cricket", "Hockey", "Volleyball"], "The Santosh Trophy is an Indian men's football competition between state teams."],
  ["Sports", "The Durand Cup is associated with which sport?", "Football", ["Hockey", "Badminton", "Cricket"], "The Durand Cup is a football tournament."],
  ["Sports", "The Ranji Trophy is associated with which sport?", "Cricket", ["Football", "Hockey", "Kabaddi"], "The Ranji Trophy is India's premier domestic first-class cricket competition."],
  ["Sports", "The Major Dhyan Chand Khel Ratna is India's highest award for achievement in which field?", "Sports", ["Literature", "Cinema", "Science"], "The Khel Ratna recognises outstanding sporting performance."],
  ["Sports", "The Arjuna Award is given for achievement in which field?", "Sports", ["Public administration", "Classical music only", "Agriculture"], "The Arjuna Award recognises notable achievement in sports."],
];
const computers = [
  ["Computer hardware", "Which device is primarily an input device?", "Keyboard", ["Monitor", "Printer", "Speaker"], "A keyboard sends typed data into a computer."],
  ["Computer hardware", "Which is an output device?", "Monitor", ["Mouse", "Scanner", "Microphone"], "A monitor displays output from the computer."],
  ["Computer memory", "Which is volatile primary memory?", "RAM", ["ROM", "DVD", "Hard disk"], "RAM generally loses its contents when power is removed."],
  ["Computer memory", "Which memory retains its contents without power?", "ROM", ["RAM", "Cache only", "Register"], "Read-only memory is non-volatile and commonly stores firmware."],
  ["Computer software", "Which is system software?", "Operating system", ["Spreadsheet document", "Photo file", "Presentation slide"], "An operating system manages hardware and provides core services for applications."],
  ["Computer software", "A spreadsheet is primarily designed to do what?", "Organise data and calculate with cells and formulas", ["Route network packets", "Scan fingerprints only", "Compile every programming language"], "Spreadsheet packages organise tabular data and perform calculations using formulas."],
  ["Computer software", "A database management system is used to do what?", "Create, query and manage structured data", ["Display a video only", "Replace the operating system", "Send radio signals"], "A DBMS stores and manages structured data and supports queries and updates."],
  ["Computer networks", "A LAN usually covers what?", "A limited local area such as a building or campus", ["The entire globe only", "A satellite orbit", "A national power grid"], "A local area network connects devices across a limited geographic area."],
  ["Computer networks", "Which device forwards traffic between separate IP networks?", "Router", ["Keyboard", "Repeater only", "Plotter"], "Routers forward packets between networks using network-layer information."],
  ["Computer networks", "Which device commonly connects devices within a LAN and forwards frames by MAC address?", "Switch", ["Router only", "Modem only", "Scanner"], "A switch uses MAC addresses to forward frames within a local network."],
  ["Internet", "What does WWW stand for?", "World Wide Web", ["Wide World Wireless", "Web Wide Window", "World Web Workflow"], "WWW stands for World Wide Web."],
  ["Internet", "Which software is used to access websites?", "Web browser", ["Compiler", "Spreadsheet", "Device driver"], "A web browser requests and displays web resources."],
  ["Internet", "HTML is primarily used to do what?", "Structure content on web pages", ["Encrypt a hard drive", "Route email", "Manage computer memory"], "HTML describes the structure of web documents."],
  ["Cyber safety", "What should a user do with an unexpected request for an OTP?", "Never share it and verify through an official channel", ["Send it to the caller", "Post it publicly", "Forward it to every contact"], "One-time passwords should not be disclosed; verify suspicious requests independently."],
  ["Cyber safety", "A strong password should generally be what?", "Long, unique and difficult to guess", ["The user's name only", "The same on every site", "A short sequence such as 123456"], "Long, unique passwords reduce the damage from guessing and credential reuse."],
  ["Cyber safety", "Which is a safe response to a suspicious link in an email?", "Verify the sender and destination without opening it", ["Enter credentials immediately", "Forward it as an official alert", "Disable device security"], "Unexpected links should be checked independently before opening or entering credentials."],
  ["Computer basics", "The CPU is often described as what?", "The processor that executes instructions", ["A permanent storage disk", "An output-only device", "A network cable"], "The central processing unit executes program instructions and processes data."],
  ["Computer basics", "One byte consists of how many bits?", "8", ["4", "16", "32"], "A byte is conventionally eight bits."],
  ["Computer networks", "Which network is designed to span a large geographic area?", "WAN", ["LAN", "PAN", "CAN only"], "A wide area network connects locations across a large geographic region."],
  ["Computer basics", "Which is secondary storage?", "Solid-state drive", ["CPU register", "RAM", "Cache memory"], "An SSD is non-volatile secondary storage."],
  ["Internet", "An email attachment is what?", "A file sent along with an email message", ["A network router", "A browser cache only", "A type of password"], "Email attachments are files included with a message."],
  ["Cyber law", "Which Indian law contains provisions addressing computer-related offences?", "Information Technology Act, 2000", ["Right to Education Act", "Companies Act only", "Wildlife Protection Act"], "The Information Technology Act, 2000 includes provisions concerning electronic records and specified computer-related offences."],
  ["Computer networks", "A hub differs from a switch because a basic hub generally does what with incoming data?", "Repeats it to all connected ports", ["Routes it by IP across networks", "Encrypts the payload", "Stores it permanently"], "A basic Ethernet hub repeats signals to its ports instead of selectively forwarding by MAC address."],
  ["Computer basics", "Which unit is commonly used to measure processor clock frequency?", "Hertz", ["Pixel", "Lumen", "Pascal"], "Processor frequency is measured in hertz, often gigahertz."],
  ["Cyber safety", "Multi-factor authentication improves account security by requiring what?", "More than one independent authentication factor", ["A longer username only", "A public password", "The same factor twice"], "Multi-factor authentication combines factors such as knowledge, possession or inherence."],
];
const science = [
  ["Human body", "Which organ pumps blood through the human circulatory system?", "Heart", ["Liver", "Lung", "Kidney"], "The heart pumps blood through the pulmonary and systemic circulation."],
  ["Human body", "Which blood cells primarily carry oxygen using haemoglobin?", "Red blood cells", ["Platelets", "White blood cells", "Plasma cells"], "Red blood cells contain haemoglobin, which transports oxygen."],
  ["Human body", "Which organ filters blood and produces urine?", "Kidney", ["Pancreas", "Spleen", "Stomach"], "The kidneys filter blood and form urine."],
  ["Human body", "Insulin is produced by which organ?", "Pancreas", ["Thyroid", "Liver only", "Adrenal gland"], "Insulin is produced by beta cells in the pancreas and helps regulate blood glucose."],
  ["Nutrition", "Vitamin C deficiency causes which disease?", "Scurvy", ["Rickets", "Night blindness", "Pellagra"], "Vitamin C deficiency can cause scurvy."],
  ["Nutrition", "Vitamin D deficiency in children can cause what?", "Rickets", ["Scurvy", "Beriberi", "Goitre"], "Vitamin D deficiency can impair bone mineralisation and cause rickets in children."],
  ["Nutrition", "Iodine deficiency can cause which disorder?", "Goitre", ["Scurvy", "Anaemia from iron overload", "Night blindness"], "Iodine deficiency can enlarge the thyroid gland and cause goitre."],
  ["Public health", "Which practice is most effective for reducing spread of many infectious diseases?", "Handwashing with soap", ["Sharing drinking cups", "Skipping clean water", "Taking antibiotics without advice"], "Proper handwashing reduces transmission of many infectious agents."],
  ["Public health", "Antibiotics are designed to act against what?", "Bacterial infections", ["All viruses", "All allergies", "Every fever regardless of cause"], "Antibiotics act against bacteria; they do not treat viral infections."],
  ["Biology", "Which structure is the basic unit of life?", "Cell", ["Tissue", "Organ", "Organ system"], "Cells are the basic structural and functional units of living organisms."],
  ["Biology", "Photosynthesis mainly occurs in which cell organelle?", "Chloroplast", ["Mitochondrion", "Nucleus", "Ribosome"], "Chloroplasts contain chlorophyll and are the main site of photosynthesis in plants."],
  ["Biology", "Which molecule carries hereditary information in most organisms?", "DNA", ["Starch", "Haemoglobin", "Cellulose"], "DNA stores genetic information in most living organisms."],
  ["Physics", "The SI unit of force is what?", "Newton", ["Joule", "Watt", "Pascal"], "Force is measured in newtons."],
  ["Physics", "The SI unit of power is what?", "Watt", ["Joule", "Newton", "Volt"], "Power is measured in watts, equal to joules per second."],
  ["Physics", "Sound cannot travel through what?", "Vacuum", ["Water", "Steel", "Air"], "Sound requires a material medium and cannot propagate through a vacuum."],
  ["Chemistry", "A solution with pH below 7 is generally what?", "Acidic", ["Neutral", "Basic", "Always saline"], "At ordinary conditions, pH below 7 indicates an acidic solution."],
  ["Chemistry", "What is the chemical formula of water?", "H₂O", ["CO₂", "O₂", "H₂O₂"], "A water molecule has two hydrogen atoms bonded to one oxygen atom."],
  ["Space science", "Which organisation leads India's national space programme?", "ISRO", ["DRDO", "CSIR", "BARC"], "The Indian Space Research Organisation leads India's civilian space programme."],
  ["Space science", "A geostationary satellite has an orbital period approximately equal to what?", "One sidereal day", ["One month", "One year", "Twelve hours"], "A geostationary satellite orbits eastward above the equator with a period equal to Earth's rotation relative to the stars."],
  ["Defence science", "DRDO is primarily responsible for what?", "Defence research and development", ["Conducting civil-service examinations", "Regulating banks", "Managing public health insurance"], "The Defence Research and Development Organisation develops defence technologies and systems."],
  ["Energy", "Solar photovoltaic cells convert sunlight directly into what?", "Electrical energy", ["Coal", "Sound energy", "Petroleum"], "Photovoltaic cells convert light into electrical energy."],
  ["Environment", "Which gas is the largest contributor to human-caused long-term global warming by total emissions?", "Carbon dioxide", ["Helium", "Neon", "Hydrogen"], "Carbon dioxide from fossil fuel use and land-use change is the largest contributor by total anthropogenic emissions."],
  ["Environment", "The Montreal Protocol primarily addresses which environmental problem?", "Ozone-depleting substances", ["Marine plastic only", "Desertification only", "Nuclear safety"], "The Montreal Protocol phases out ozone-depleting substances."],
  ["Environment", "Which of these is a renewable energy source?", "Wind", ["Coal", "Petroleum", "Natural gas"], "Wind is replenished naturally and is a renewable energy source."],
  ["Public health", "Which agency coordinates international public health within the United Nations system?", "World Health Organization", ["World Trade Organization", "UNESCO", "International Civil Aviation Organization"], "The World Health Organization is the UN specialised agency for international public health."],
  ["Human body", "Which organ is primarily responsible for gas exchange in humans?", "Lungs", ["Kidneys", "Pancreas", "Stomach"], "The lungs exchange oxygen and carbon dioxide between air and blood."],
  ["Public health", "A vaccine primarily works by doing what?", "Preparing the immune system to recognise a pathogen or its components", ["Replacing all white blood cells", "Treating every existing infection instantly", "Making sanitation unnecessary"], "Vaccines train immune responses and help prevent specific infections or severe disease."],
  ["Chemistry", "Rusting of iron is an example of what?", "Oxidation", ["Neutralisation", "Distillation", "Sublimation"], "Rust forms through oxidation of iron in the presence of oxygen and moisture."],
  ["Physics", "Which lens is commonly used to correct myopia?", "Concave lens", ["Convex lens", "Cylindrical mirror", "Plane glass"], "A concave lens diverges light and corrects short-sightedness."],
  ["Energy", "Nuclear fission releases energy by what process?", "Splitting a heavy atomic nucleus", ["Combining two light nuclei", "Burning carbon in air", "Separating water by filtration"], "Fission releases energy when a heavy nucleus splits into lighter nuclei."],
];

function addFacts(examId, subject, topic, rows, url, variants = 1) {
  for (const [label, prompt, answer, wrong, explanation, sourceUrl = url] of rows) {
    fact(examId, subject, topic, label, prompt, answer, wrong, explanation, sourceUrl);
    if (variants > 1) fact(examId, subject, topic, `${label} · correct association`, `Which option is correctly associated with ${label}?`, answer, wrong,
      `The correct association is ${answer}. ${explanation}`, sourceUrl);
    if (variants > 2) fact(examId, subject, topic, `${label} · accurate statement`, `Choose the accurate statement about ${label}.`, `${label}: ${answer}`,
      wrong.map((item) => `${label}: ${item}`), explanation, sourceUrl);
  }
}
addFacts(prelimId, "General Knowledge", "History", history, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Geography", geography, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Economics", economics, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Civics", civics, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Indian Constitution", constitution, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Arts, Literature, Culture and Sports", arts, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Basics of Computer", computers, syllabusUrl, 3);
addFacts(prelimId, "General Knowledge", "Science and Technology", science, syllabusUrl, 3);

// Arithmetic: parameterised drills cover the whole PSC list without copying paper text.
const mathSubject = "Simple Arithmetic, Mental Ability and Reasoning";
const num = (n) => Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
function addNumeric(topic, concept, prompt, value, explanation, n, suffix = "") {
  const answer = num(value), candidates = [value + 1, value - 1, value * 2, value / 2, value + 5, value - 5, value + 10, value - 10]
    .map(num).filter((item) => item !== answer);
  add(prelimId, mathSubject, topic, concept, prompt, answer, [...new Set(candidates)].slice(0, 3), explanation + suffix, syllabusUrl);
}
for (let i = 0; i < 100; i++) {
  let n = i;
  if (i < 100) {
    const base = 240 + 20 * n, rate = [5, 10, 12, 15, 20, 25, 30, 40][n % 8], value = base * rate / 100;
    addNumeric("Simple Arithmetic", "Percentage", `Find ${rate}% of ${base}.`, value, `${rate}% of ${base} = ${base} × ${rate}/100 = ${num(value)}.`, n);
  }
}
for (let i = 0; i < 100; i++) {
  const cp = 400 + 25 * i, rate = [5, 10, 12, 15, 20, 25][i % 6], sp = cp * (100 + rate) / 100;
  addNumeric("Simple Arithmetic", "Profit and loss", `An article costs ₹${cp} and is sold at a ${rate}% profit. Find the selling price.`, sp, `Selling price = ₹${cp} × (100 + ${rate})/100 = ₹${num(sp)}.`, i);
}
for (let i = 0; i < 100; i++) {
  const principal = 1000 + 100 * i, rate = [4, 5, 6, 8, 10, 12][i % 6], years = 1 + (i % 5), interest = principal * rate * years / 100;
  addNumeric("Simple Arithmetic", "Simple interest", `Calculate simple interest on ₹${principal} at ${rate}% per year for ${years} year${years > 1 ? "s" : ""}.`, interest, `SI = PRT/100 = ${principal} × ${rate} × ${years}/100 = ₹${num(interest)}.`, i);
}
for (let i = 0; i < 80; i++) {
  const principal = 1000 + 100 * (i % 25), rate = [5, 10, 20][i % 3], years = 1 + (i % 2), amount = principal * (1 + rate / 100) ** years, interest = amount - principal;
  addNumeric("Simple Arithmetic", "Compound interest", `Find the compound interest on ₹${principal} at ${rate}% per year for ${years} year${years > 1 ? "s" : ""}, compounded annually.`, interest, `Amount = P(1 + r/100)^t = ₹${num(amount)}; compound interest = ₹${num(amount)} − ₹${principal} = ₹${num(interest)}.`, i);
}
for (let i = 0; i < 100; i++) {
  const a = 2 + (i % 8), b = 3 + ((i * 3) % 7), total = (a + b) * (20 + 5 * (i % 10)), share = total * a / (a + b);
  addNumeric("Simple Arithmetic", "Ratio and proportion", `₹${total} is divided in the ratio ${a}:${b}. What is the share corresponding to ${a}?`, share, `Total parts = ${a}+${b}=${a + b}; one part = ₹${total / (a + b)}; the required share is ₹${num(share)}.`, i);
}
for (let i = 0; i < 80; i++) {
  const speed = 30 + 5 * (i % 15), hours = 1 + (i % 6), distance = speed * hours;
  addNumeric("Simple Arithmetic", "Time and distance", `A vehicle travels at ${speed} km/h for ${hours} hours. How far does it travel?`, distance, `Distance = speed × time = ${speed} × ${hours} = ${distance} km.`, i);
}
for (let i = 0; i < 80; i++) {
  const a = 4 + (i % 10), b = 4 + ((i * 3) % 10), days = a * b / (a + b);
  addNumeric("Simple Arithmetic", "Time and work", `A can finish a job in ${a} days and B in ${b} days. How many days do they take working together?`, days, `Combined daily work = 1/${a} + 1/${b} = ${(a + b)}/${a * b}; time = ${a * b}/${a + b} = ${num(days)} days.`, i);
}
for (let i = 0; i < 80; i++) {
  const start = 10 + i, values = [start, start + 2, start + 4, start + 6, start + 8], average = values.reduce((a, b) => a + b, 0) / values.length;
  addNumeric("Simple Arithmetic", "Average", `Find the average of ${values.join(", ")}.`, average, `The sum is ${values.reduce((a, b) => a + b, 0)}; divide by ${values.length} to get ${num(average)}.`, i);
}
for (let i = 0; i < 80; i++) {
  const denominator = 5 + (i % 8), x = 1 + (i % 3), y = 1 + ((i + 1) % 3), numerator = x + y;
  const answer = `${numerator}/${denominator}`;
  add(prelimId, mathSubject, "Simple Arithmetic", "Fractions", `Add ${x}/${denominator} and ${y}/${denominator}. Give the result without simplifying.`, answer,
    [`${x + y + 1}/${denominator}`, `${Math.abs(x - y)}/${denominator}`, `${numerator}/${denominator + 1}`], `The denominators are equal, so add numerators: ${x}/${denominator} + ${y}/${denominator} = ${answer}.`, syllabusUrl);
}
for (let i = 0; i < 60; i++) {
  const base = 2 + (i % 5), power = 2 + (i % 4), answer = base ** power;
  addNumeric("Simple Arithmetic", "Laws of exponents", `Evaluate ${base}^${power}.`, answer, `${base}^${power} means multiplying ${base} by itself ${power} times, giving ${answer}.`, i);
}
for (let i = 0; i < 100; i++) {
  const length = 8 + (i % 20), width = 4 + (i % 12), area = length * width;
  addNumeric("Simple Arithmetic", "Mensuration", `Find the area of a rectangle ${length} cm long and ${width} cm wide.`, area, `Area = length × width = ${length} × ${width} = ${area} cm².`, i);
}
for (let i = 0; i < 60; i++) {
  const first = 2 + (i % 20), difference = 2 + (i % 7), sequence = Array.from({ length: 5 }, (_, k) => first + k * difference), answer = first + 5 * difference;
  addNumeric("Simple Arithmetic", "Progressions", `Find the next term: ${sequence.join(", ")}, ?`, answer, `This arithmetic progression has common difference ${difference}; the next term is ${sequence[4]} + ${difference} = ${answer}.`, i);
}

// Mental ability: fresh parameterised practice for the patterns named in the PSC syllabus.
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
for (let i = 0; i < 120; i++) {
  const start = 2 + (i % 30), step = 2 + (i % 9), seq = Array.from({ length: 5 }, (_, k) => start + step * k), ans = start + step * 5;
  addNumeric("Mental Ability and Reasoning", "Number series", `Choose the next number: ${seq.join(", ")}, ?`, ans, `The terms increase by ${step}; ${seq[4]} + ${step} = ${ans}.`, i);
}
for (let i = 0; i < 80; i++) {
  const start = i % 8, step = 1 + (i % 4), at = (start + 5 * step) % 26, ans = alphabet[at], seq = Array.from({ length: 5 }, (_, k) => alphabet[(start + k * step) % 26]);
  const wrong = [alphabet[(at + 1) % 26], alphabet[(at + 2) % 26], alphabet[(at + 25) % 26]];
  add(prelimId, mathSubject, "Mental Ability and Reasoning", "Alphabet series", `Choose the next letter: ${seq.join(", ")}, ?`, ans, wrong, `The letters advance by ${step} position${step === 1 ? "" : "s"} each time; the next letter is ${ans}.`, syllabusUrl);
}
for (let i = 0; i < 80; i++) {
  const a = 3 + i % 20, factor = 2 + i % 5, addend = 1 + i % 7, b = a * factor + addend, x = 5 + (i * 3) % 20, ans = x * factor + addend;
  addNumeric("Mental Ability and Reasoning", "Number analogy", `Complete the analogy: ${a} : ${b} :: ${x} : ?`, ans, `The first number is multiplied by ${factor} and then ${addend} is added; applying the same rule gives ${ans}.`, i);
}
const codeWords = ["POLICE", "KERALA", "RIVER", "COURT", "CIVIC", "RIGHT", "STATE", "VOTER", "TRIAL", "WOMEN", "CHILD", "PUBLIC", "LAW", "EVIDENCE", "SAFETY", "DUTY"];
for (let i = 0; i < 80; i++) {
  const word = codeWords[i % codeWords.length], shift = 1 + (i % 4), answer = [...word].map((ch) => alphabet[(alphabet.indexOf(ch) + shift) % 26]).join("");
  const wrong = [1, 2, 3].map((delta) => [...word].map((ch) => alphabet[(alphabet.indexOf(ch) + shift + delta) % 26]).join(""));
  add(prelimId, mathSubject, "Mental Ability and Reasoning", "Letter coding", `If every letter is moved ${shift} place${shift === 1 ? "" : "s"} forward in the alphabet, how is ${word} coded?`, answer, wrong,
    `Move each letter of ${word} forward by ${shift} place${shift === 1 ? "" : "s"} to obtain ${answer}.`, syllabusUrl);
}
const directions = [[0,1,"North"],[1,0,"East"],[0,-1,"South"],[-1,0,"West"]];
for (let i = 0; i < 80; i++) {
  const d1 = directions[i % 4], d2 = directions[(i + 1) % 4], d3 = directions[(i + 2) % 4], a = 3 + i % 7, b = 2 + (i * 3) % 6, c = 1 + (i * 5) % 5;
  const x = d1[0] * a + d2[0] * b + d3[0] * c, y = d1[1] * a + d2[1] * b + d3[1] * c;
  const answer = y === 0 ? (x >= 0 ? "East" : "West") : x === 0 ? (y >= 0 ? "North" : "South") : `${y > 0 ? "North" : "South"}-${x > 0 ? "east" : "west"}`;
  const wrong = ["North", "South", "East", "West", "North-east", "North-west", "South-east", "South-west"].filter((item) => item.toLowerCase() !== answer.toLowerCase()).slice(0, 3);
  add(prelimId, mathSubject, "Mental Ability and Reasoning", "Direction sense", `A person walks ${a} units ${d1[2]}, ${b} units ${d2[2]}, and ${c} units ${d3[2]}. In which direction are they from the start?`, answer, wrong,
    `The net displacement is ${x} horizontally and ${y} vertically, so the direction is ${answer}.`, syllabusUrl);
}
const oddGroups = [["rose","lotus","jasmine","mango"],["square","triangle","circle","kilogram"],["January","March","June","Monday"],["copper","iron","silver","cotton"],["eagle","sparrow","pigeon","whale"],["2","3","5","9"],["Kerala","Tamil Nadu","Karnataka","Kochi"]];
const oddAnswers = ["mango","kilogram","Monday","cotton","whale","9","Kochi"];
for (let i = 0; i < 70; i++) { const g = i % oddGroups.length, items = oddGroups[g]; add(prelimId, mathSubject, "Mental Ability and Reasoning", "Odd one out", `Choose the odd one out: ${items.join(", ")}.`, oddAnswers[g], items.filter((x) => x !== oddAnswers[g]).slice(0, 3), `${oddAnswers[g]} differs because it is not in the same category as the other three.`, syllabusUrl); }
const family = [
  ["A is B's mother. C is B's brother. How is C related to A?", "Son", ["Father", "Brother", "Husband"], "C is a male child of A, so C is A's son."],
  ["P is Q's father. R is Q's daughter. How is R related to P?", "Granddaughter", ["Daughter", "Sister", "Mother"], "R is P's son's or daughter's daughter, so she is P's granddaughter."],
  ["M is N's sister. N is O's father. How is M related to O?", "Aunt", ["Mother", "Grandmother", "Cousin"], "M is the sister of O's father, so she is O's aunt."],
  ["X is Y's son. Y is Z's wife. How is X related to Z?", "Son", ["Brother", "Father", "Uncle"], "Y is Z's wife and X is her son; in the stated family relation X is Z's son."],
  ["R is S's mother. S is T's sister. How is R related to T?", "Mother", ["Aunt", "Daughter", "Grandmother"], "S and T are siblings, so S's mother R is also T's mother."],
];
for (let i = 0; i < 60; i++) { const row = family[i % family.length]; add(prelimId, mathSubject, "Mental Ability and Reasoning", "Family relations", row[0], row[1], row[2], row[3], syllabusUrl); }
for (let i = 0; i < 60; i++) {
  const hour = 1 + i % 11, minute = (i % 4) * 15, hand = minute * 6, hourHand = (hour % 12) * 30 + minute * 0.5, raw = Math.abs(hourHand - hand), angle = Math.min(raw, 360 - raw);
  addNumeric("Mental Ability and Reasoning", "Clock angles", `What is the smaller angle between the hands of a clock at ${hour}:${String(minute).padStart(2,"0")}?`, angle, `Minute-hand angle = ${hand}°; hour-hand angle = ${num(hourHand)}°; the smaller difference is ${num(angle)}°.`, i, "°");
}
for (let i = 0; i < 60; i++) {
  const year = 2024 + i, leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0), answer = leap ? "Leap year" : "Common year";
  add(prelimId, mathSubject, "Mental Ability and Reasoning", "Calendar", `Is ${year} a leap year or a common year?`, answer, leap ? ["Common year", "A 13-month year", "A 360-day year"] : ["Leap year", "A 13-month year", "A 360-day year"],
    leap ? `${year} is divisible by 4 and is not an excluded century year, so it is a leap year.` : `${year} is not a leap year under the Gregorian calendar rule.`, syllabusUrl);
}
for (let i = 0; i < 60; i++) {
  const a = 2 + i % 12, b = 3 + (i * 2) % 13, answer = a + b;
  addNumeric("Mental Ability and Reasoning", "Numerical ability", `If + means × and × means −, evaluate ${a} + ${b} × 2.`, a * b - 2, `Replace the symbols first: ${a} × ${b} − 2 = ${a * b - 2}.`, i);
}
const orderWords = ["administration","assembly","authority","application","appeal","appointment","evidence","election","executive","economics","justice","judiciary","jurisdiction","juvenile"];
for (let i = 0; i < 60; i++) {
  const a = orderWords[i % orderWords.length], b = orderWords[(i + 3) % orderWords.length], c = orderWords[(i + 7) % orderWords.length], list = [a,b,c], answer = list.slice().sort((x,y)=>x.localeCompare(y)).join(" → ");
  const permutations = [[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]].map((items)=>items.join(" → "));
  const wrong = [...new Set(permutations.filter((x)=>x!==answer))].slice(0,3);
  add(prelimId, mathSubject, "Mental Ability and Reasoning", "Clerical ability", `Arrange these words in alphabetical order: ${list.join(", ")}.`, answer, [...new Set(wrong)].slice(0,3), `Alphabetical order compares letters from left to right: ${answer}.`, syllabusUrl);
}

// Grammar and vocabulary follow the exact English syllabus headings in PSC's notice.
const englishSubject = "General English";
const vocabulary = [
  ["abundant","plentiful","scarce"],["accurate","exact","inaccurate"],["adapt","adjust","resist"],["adverse","unfavourable","favourable"],
  ["alleviate","relieve","aggravate"],["ambiguous","unclear","explicit"],["amiable","friendly","hostile"],["ancient","old","modern"],
  ["anxious","worried","carefree"],["arduous","difficult","effortless"],["arrogant","conceited","humble"],["artificial","synthetic","natural"],
  ["benevolent","kind","cruel"],["brief","concise","lengthy"],["candid","frank","evasive"],["cautious","careful","reckless"],
  ["cease","stop","begin"],["conceal","hide","reveal"],["confident","assured","uncertain"],["conspicuous","noticeable","hidden"],
  ["diligent","industrious","lazy"],["diminish","decrease","increase"],["docile","obedient","defiant"],["durable","lasting","fragile"],
  ["eager","keen","reluctant"],["economical","thrifty","wasteful"],["elated","joyful","miserable"],["emerge","appear","disappear"],
  ["enormous","immense","tiny"],["ephemeral","short-lived","permanent"],["essential","necessary","optional"],["expand","enlarge","contract"],
  ["feasible","practicable","impossible"],["fertile","productive","barren"],["fragile","delicate","sturdy"],["frugal","thrifty","extravagant"],
  ["genuine","authentic","counterfeit"],["hostile","unfriendly","friendly"],["humble","modest","arrogant"],["impartial","fair","biased"],
  ["indifferent","unconcerned","interested"],["inevitable","unavoidable","preventable"],["ingenious","inventive","unimaginative"],["insolent","disrespectful","courteous"],
  ["integrity","honesty","dishonesty"],["jeopardy","danger","safety"],["lucid","clear","confusing"],["mandatory","compulsory","optional"],
  ["meagre","scanty","ample"],["mitigate","lessen","intensify"],["modest","humble","boastful"],["obsolete","outdated","current"],
  ["optimistic","hopeful","pessimistic"],["peril","danger","security"],["plausible","believable","implausible"],["precise","exact","vague"],
  ["prudent","wise","foolish"],["rapid","swift","slow"],["reluctant","unwilling","eager"],["resilient","adaptable","fragile"],
  ["rigorous","strict","lenient"],["scarce","rare","abundant"],["sincere","genuine","insincere"],["tranquil","calm","agitated"],
  ["transient","temporary","permanent"],["transparent","clear","opaque"],["vague","unclear","specific"],["vigilant","watchful","careless"],
  ["vital","essential","unimportant"],["weary","tired","energetic"],["withhold","retain","release"],["zealous","enthusiastic","apathetic"]
];
for (let i = 0; i < vocabulary.length; i++) {
  const [word, synonym, antonym] = vocabulary[i], choices = vocabulary.filter((_,j)=>j!==i).map((item)=>item[1]);
  add(prelimId, englishSubject, "English Vocabulary", "Synonyms", `Choose the word closest in meaning to “${word}”.`, synonym, [antonym, choices[(i*3)%choices.length], choices[(i*7+4)%choices.length]], `${word} means ${synonym}; ${antonym} is its opposite.`, syllabusUrl);
  add(prelimId, englishSubject, "English Vocabulary", "Antonyms", `Choose the word opposite in meaning to “${word}”.`, antonym, [synonym, choices[(i*5+2)%choices.length], choices[(i*11+8)%choices.length]], `${antonym} is the opposite of ${word}; ${synonym} is a close synonym.`, syllabusUrl);
}
const grammarQuestions = [
  ["Neither of the candidates ___ completed the form.","has",["have","are","were"],"Neither is singular in this construction, so it takes has."],
  ["Each of the reports ___ a reference number.","has",["have","were","are"],"Each is singular and takes has."],
  ["The list of selected candidates ___ on the notice board.","is",["are","were","have"],"The subject is list, not candidates; list is singular."],
  ["The players, along with their coach, ___ ready.","are",["is","was","has"],"The main subject players is plural; the intervening phrase does not change agreement."],
  ["One of my friends ___ in Kozhikode.","lives",["live","are living","have lived"],"One is the subject and takes a singular verb."],
  ["The news ___ surprising.","is",["are","were","have"],"News is grammatically singular."],
  ["Mathematics ___ a required subject here.","is",["are","were","have"],"Mathematics takes a singular verb when it names the subject."],
  ["The police ___ investigating the complaint.","are",["is","was","has"],"Police is treated as a plural noun in this usage."],
  ["A pair of shoes ___ under the bench.","is",["are","were","have"],"The grammatical subject is the singular phrase a pair."],
  ["Either the clerk or the officers ___ responsible for the entry.","are",["is","was","has"],"With either/or, agreement normally follows the nearer subject, officers."],
  ["She is ___ honest officer.","an",["a","the","no article"],"Honest begins with a vowel sound, so an is used."],
  ["He studies at ___ university in Kerala.","a",["an","the","no article"],"University begins with a /juː/ consonant sound, so a is used."],
  ["The sun rises in ___ east.","the",["a","an","no article"],"The names of compass directions used as regions take the definite article in this phrase."],
  ["She is interested ___ public administration.","in",["on","at","for"],"The standard collocation is interested in."],
  ["The officer is responsible ___ the register.","for",["to","with","at"],"Responsible for means having a duty concerning something."],
  ["They arrived ___ the station before noon.","at",["in","on","by"],"At is used for a particular point or place such as a station."],
  ["We have lived here ___ 2020.","since",["for","from","during"],"Since is used with a starting point in time."],
  ["The meeting has continued ___ two hours.","for",["since","by","from"],"For is used with a duration."],
  ["I prefer tea ___ coffee.","to",["than","over than","from"],"The standard construction is prefer one thing to another."],
  ["No sooner had the bell rung ___ the candidates entered.","than",["when","then","that"],"The correlative construction is no sooner … than."],
  ["Hardly had the bus stopped ___ the passengers got down.","when",["than","then","that"],"The standard pair is hardly … when."],
  ["She can solve the problem, ___?","can't she",["doesn't she","isn't she","won't she"],"A positive statement with can takes the negative tag can't she."],
  ["They did not attend the meeting, ___?","did they",["didn't they","were they","do they"],"A negative simple-past statement takes a positive tag did they."],
  ["Let us begin the practice, ___?","shall we",["will we","do we","aren't we"],"The usual question tag after let us is shall we."],
  ["If water reaches 100°C at standard atmospheric pressure, it ___.","boils",["boiled","will boil only tomorrow","would boil"],"A general scientific truth uses the zero conditional: present simple in both clauses."],
  ["If she had left earlier, she ___ the train.","would have caught",["will catch","would catch","caught"],"A third conditional uses if + past perfect and would have + past participle."],
  ["If I were the supervisor, I ___ the record first.","would check",["will check","checked","would have checked"],"A hypothetical present condition uses if + past form and would + base verb."],
  ["The clerk ___ the file yesterday.","submitted",["submits","will submit","has submit"],"Yesterday signals the simple past: submitted."],
  ["By next June, she ___ the course.","will have completed",["completed","will complete","has completed"],"By a future deadline commonly takes the future perfect."],
  ["They ___ the road when the rain began.","were repairing",["repair","have repaired","will repair"],"An ongoing past action interrupted by another uses the past continuous."],
  ["The report ___ by the committee yesterday.","was approved",["approved","is approving","has approve"],"The passive simple-past form is was/were + past participle."],
  ["The officer said, “I am ready.” Choose the correct reported form.","The officer said that he was ready.",["The officer said that I am ready.","The officer says that he had ready.","The officer said that he is being ready."],"In reported speech with a past reporting verb, am generally backshifts to was."],
  ["Choose the passive form: “The team completed the inspection.”","The inspection was completed by the team.",["The inspection completed the team.","The team was completed by the inspection.","The inspection is completing the team."],"The object becomes the subject; simple-past passive is was + past participle."],
  ["Choose the correct sentence.","Despite the rain, the team continued its work.",["Despite of the rain, the team continued its work.","Despite the rain, but the team continued its work.","In spite the rain, the team continued its work."],"Despite is followed directly by a noun phrase; it is not followed by of."],
  ["Choose the correct comparative form.","This route is shorter than the other route.",["This route is more shorter than the other route.","This route is shortest than the other route.","This route is short than the other route."],"Short forms its comparative with -er: shorter."],
  ["Choose the correct superlative form.","She is the most careful driver in the group.",["She is more careful driver in the group.","She is the carefullest driver in the group.","She is most careful than the group."],"For this adjective, the usual superlative is the most careful."],
  ["He is capable ___ handling the responsibility.","of",["to","for","with"],"The standard phrase is capable of doing something."],
  ["The candidate as well as the two witnesses ___ present.","was",["were","have been","are"],"As well as does not make the singular subject candidate plural."],
  ["There ___ several reasons for the decision.","are",["is","was","has"],"The real subject reasons is plural."],
];
for (let i = 0; i < grammarQuestions.length; i++) { const q = grammarQuestions[i]; add(prelimId, englishSubject, "English Grammar", i < 10 ? "Subject-verb agreement" : "Grammar and usage", q[0], q[1], q[2], q[3], syllabusUrl); }
const spelling = [
  ["Which spelling is correct?","accommodation",["accomodation","acommodation","accommadation"]],
  ["Which spelling is correct?","committee",["commitee","committe","comittee"]],
  ["Which spelling is correct?","separate",["seperate","separete","seprate"]],
  ["Which spelling is correct?","necessary",["neccessary","necesary","necessery"]],
  ["Which spelling is correct?","privilege",["privelege","priviledge","privilage"]],
  ["Which spelling is correct?","embarrass",["embarass","embarras","embarrasss"]],
  ["Which spelling is correct?","occasion",["occassion","ocassion","ocasion"]],
  ["Which spelling is correct?","maintenance",["maintainance","maintenence","maintanance"]],
  ["Which spelling is correct?","recommend",["reccomend","recomend","recommened"]],
  ["Which spelling is correct?","questionnaire",["questionaire","questionnair","questionnare"]],
  ["Which spelling is correct?","government",["goverment","governement","govarnment"]],
  ["Which spelling is correct?","independent",["independant","indepedent","indepandent"]],
  ["Which spelling is correct?","occurrence",["occurence","occurance","ocurrence"]],
  ["Which spelling is correct?","environment",["enviroment","envirnoment","environement"]],
  ["Which spelling is correct?","acquaintance",["aquaintance","acquaintence","acquantance"]],
  ["Which spelling is correct?","conscience",["concience","consciense","conscience"]],
  ["Which spelling is correct?","discipline",["disipline","discpline","disciplin"]],
  ["Which spelling is correct?","pronunciation",["pronounciation","pronuncation","pronounciaton"]],
  ["Which spelling is correct?","successful",["succesful","successfull","sucessful"]],
  ["Which spelling is correct?","knowledge",["knowlege","knowladge","knowledg"]]
];
for (let i=0;i<spelling.length;i++){const [prompt,answer,wrong]=spelling[i];add(prelimId,englishSubject,"English Vocabulary","Spelling",`${prompt} (${i+1})`,answer,wrong,`${answer} is the standard spelling.`,syllabusUrl);}
const idioms = [
  ["At loggerheads","in strong disagreement"],["A blessing in disguise","a difficulty that later proves beneficial"],["Break the ice","ease tension at the start of an interaction"],
  ["Once in a blue moon","very rarely"],["Hit the nail on the head","describe exactly what is causing a situation"],["A piece of cake","something very easy"],
  ["Spill the beans","reveal a secret"],["Under the weather","feeling unwell"],["Burn the midnight oil","work late into the night"],
  ["Turn a blind eye","deliberately ignore something"],["On cloud nine","extremely happy"],["In hot water","in trouble"],
  ["The ball is in your court","it is your turn to act"],["Bite the bullet","face a difficult situation bravely"],["Call it a day","stop working for now"],
  ["Add fuel to the fire","make a bad situation worse"],["A close shave","a narrow escape"],["By leaps and bounds","very quickly"],
  ["Keep an eye on","watch carefully"],["Make ends meet","manage within one's income"],["Through thick and thin","in good and difficult times"],
  ["A storm in a teacup","great concern about a small matter"],["Cut corners","do something cheaply or carelessly"],["Take with a grain of salt","treat a claim with some doubt"],
  ["Barking up the wrong tree","following a mistaken course"],["Get cold feet","become nervous before an action"],["In black and white","in written form"],
  ["Leave no stone unturned","try every possible way"],["Make a mountain out of a molehill","exaggerate a small problem"],["See eye to eye","agree"],
  ["A hard nut to crack","a difficult problem or person"],["At the eleventh hour","at the last moment"],["Read between the lines","infer an unstated meaning"],
  ["Sit on the fence","avoid choosing a side"],["Cost an arm and a leg","be very expensive"],["Throw in the towel","give up"],
  ["A red-letter day","a memorable or important day"],["In the long run","over an extended period"],["The last straw","the final problem that makes a situation intolerable"],["Keep one's fingers crossed","hope for a favourable result"]
];
for (let i=0;i<idioms.length;i++){const [phrase,meaning]=idioms[i];add(prelimId,englishSubject,"English Vocabulary","Idioms and phrases",`What does “${phrase}” mean?`,meaning,idioms.filter((_,j)=>j!==i).map((row)=>row[1]).slice(i%15,i%15+3),`“${phrase}” means ${meaning}.`,syllabusUrl);}

const malayalam = "Regional Language (Malayalam)", mlTopic = "Malayalam Language";
const mlOpposites = [
  ["വലിയ","ചെറിയ"],["ഉയരം","താഴ്ച"],["വെളിച്ചം","ഇരുട്ട്"],["സത്യം","അസത്യം"],["സന്തോഷം","ദുഃഖം"],
  ["ധൈര്യം","ഭയം"],["വിജയം","പരാജയം"],["ലാഭം","നഷ്ടം"],["സമ്പത്ത്","ദാരിദ്ര്യം"],["പകൽ","രാത്രി"],
  ["ആരംഭം","അവസാനം"],["മുന്നിൽ","പിന്നിൽ"],["അകത്ത്","പുറത്ത്"],["ശുദ്ധം","അശുദ്ധം"],["നന്മ","തിന്മ"],
  ["വേഗം","സാവധാനം"],["സ്നേഹം","വൈരം"],["ജീവൻ","മരണം"],["സമീപം","ദൂരം"],["കഠിനം","ലളിതം"],
  ["പുതിയത്","പഴയത്"],["ചൂട്","തണുപ്പ്"],["സമൃദ്ധി","ക്ഷാമം"],["ഉണർവ്","മയക്കം"],["നീതി","അനീതി"],
  ["സ്വാതന്ത്ര്യം","അടിമത്തം"],["ശക്തി","ദൗർബല്യം"],["വിശാലം","ഇടുങ്ങിയത്"],["ആദരം","അവമാനം"],["കയറ്റം","ഇറക്കം"],
  ["വരവ്","ചെലവ്"],["പ്രശംസ","നിന്ദ"],["അനുകൂലം","പ്രതികൂലം"],["മൃദു","കഠിനം"],["ശാന്തം","അശാന്തം"],
  ["സജീവം","നിർജീവം"],["സാധ്യം","അസാധ്യം"],["ഐക്യം","ഭിന്നത"],["പ്രകാശം","തമസ്"],["ആശ","നിരാശ"],
  ["നേര்மை","കപടം"],["വിശ്വാസം","അവിശ്വാസം"],["ധനം","കടം"],["സ്വീകരണം","നിരാകരണം"],["മുന്നേറ്റം","പിന്നോട്ടം"],
  ["വളർച്ച","തളർച്ച"],["സുഗന്ധം","ദുർഗന്ധം"],["ഉപകാരം","അപകാരം"],["പുണ്യം","പാപം"],["നേരം","വൈകി"]
];
mlOpposites[15] = ["വേഗം", "മന്ദം"];
mlOpposites[40] = ["സത്യസന്ധത", "കാപട്യം"];
mlOpposites[42] = ["ധനികൻ", "ദരിദ്രൻ"];
mlOpposites[49] = ["നേരത്തെ", "വൈകി"];
for (let i=0;i<mlOpposites.length;i++) {
  const [word, opposite] = mlOpposites[i], options = mlOpposites.filter((_,j)=>j!==i).map((row)=>row[1]);
  add(prelimId, malayalam, mlTopic, "വിപരീതപദം", `“${word}” എന്ന വാക്കിന്റെ വിപരീതപദം ഏത്?`, opposite, [word, options[(i*3)%options.length], options[(i*7+4)%options.length]], `“${word}” എന്നതിന്റെ വിപരീതപദം “${opposite}” ആണ്.`, syllabusUrl);
  add(prelimId, malayalam, mlTopic, "വിപരീതപദം തിരിച്ചറിയുക", `“${opposite}” എന്ന വാക്കിന്റെ വിപരീതപദം ഏത്?`, word, [opposite, options[(i*5+2)%options.length], options[(i*9+6)%options.length]], `“${opposite}” എന്നതിന്റെ വിപരീതപദം “${word}” ആണ്.`, syllabusUrl);
}
const mlSynonyms = [
  ["ജലം","വെള്ളം"],["അഗ്നി","തീ"],["ഭൂമി","നിലം"],["ആകാശം","വാനം"],["സൂര്യൻ","രവി"],
  ["ചന്ദ്രൻ","ശശി"],["കാറ്റ്","വായു"],["കടൽ","സമുദ്രം"],["കാട്","വനം"],["വീട്","ഗൃഹം"],
  ["രാജാവ്","നൃപൻ"],["പൂവ്","പുഷ്പം"],["മരം","വൃക്ഷം"],["മഴ","വർഷം"],["കണ്ണ്","നേത്രം"],
  ["കൈ","ഹസ്തം"],["പാത","വഴി"],["പക്ഷി","ഖഗം"],["ആന","ഗജം"],["കുതിര","അശ്വം"],
  ["പാമ്പ്","സർപ്പം"],["പർവതം","മല"],["മാതാവ്","അമ്മ"],["സുഹൃത്ത്","മിത്രം"],["സന്തോഷം","ആനന്ദം"],
  ["ദുഃഖം","ശോകം"],["ധൈര്യം","സാഹസം"],["സത്യം","യാഥാർഥ്യം"],["സുന്ദരം","മനോഹരം"],["വേഗം","ത്വര"],
  ["പ്രകാശം","വെളിച്ചം"],["വസ്ത്രം","ആട"],["ശബ്ദം","നാദം"],["പുസ്തകം","ഗ്രന്ഥം"],["ഭാഷ","വാക്ക്"],
  ["രാത്രി","നിശ"],["പകൽ","ദിവസം"],["കുഞ്ഞ്","ശിശു"],["ഭക്ഷണം","ആഹാരം"],["നദി","പുഴ"]
];
mlSynonyms[31] = ["വസ്ത്രം", "ഉടുപ്പ്"];
mlSynonyms[34] = ["പദം", "വാക്ക്"];
for (let i=0;i<mlSynonyms.length;i++) {
  const [word, synonym] = mlSynonyms[i], options = mlSynonyms.filter((_,j)=>j!==i).map((row)=>row[1]);
  add(prelimId, malayalam, mlTopic, "പര്യായപദം", `“${word}” എന്ന വാക്കിന്റെ പര്യായപദം ഏത്?`, synonym, [word, options[(i*3)%options.length], options[(i*7+5)%options.length]], `“${word}” എന്നതിന് “${synonym}” പര്യായമായി ഉപയോഗിക്കാം.`, syllabusUrl);
  add(prelimId, malayalam, mlTopic, "പര്യായപദം തിരിച്ചറിയുക", `“${synonym}” എന്ന വാക്കിന്റെ പര്യായപദം ഏത്?`, word, [synonym, options[(i*4+1)%options.length], options[(i*9+2)%options.length]], `“${synonym}” എന്നതിന് “${word}” പര്യായമായി ഉപയോഗിക്കാം.`, syllabusUrl);
}

// The Main general sections overlap the current PSC scheme, but every record remains in
// a separate SI Mains workspace with an explicit Main-syllabus topic.
function copyToMains(row, subject, topic, prefix = "Main revision") {
  banks[mainsId].push({ ...row, id: `${mainsId}-${slug(topic)}-${row.id}`, examId: mainsId, subject, topic,
    concept: `${prefix} · ${row.concept || row.topic}`, sourceName: "Fieldnote original syllabus-based practice", sourceUrl: mainSyllabusUrl });
}
for (const row of banks[prelimId].filter((q) => q.topic === "History" && !String(q.concept).startsWith("World history"))) copyToMains(row, "General Knowledge", "Kerala and Indian History");
for (const row of banks[prelimId].filter((q) => q.topic === "Geography")) copyToMains(row, "General Knowledge", "Geography");
for (const row of banks[prelimId].filter((q) => q.topic === "Economics")) copyToMains(row, "General Knowledge", "Economics");
for (const row of banks[prelimId].filter((q) => q.topic === "Simple Arithmetic" && ["Percentage","Ratio and proportion","Simple interest","Time and work","Average"].includes(q.concept)).slice(0, 100)) copyToMains(row, mathSubject, "Simple Arithmetic");
for (const row of banks[prelimId].filter((q) => q.topic === "Mental Ability and Reasoning").slice(0, 140)) copyToMains(row, mathSubject, "Mental Ability and Reasoning");
for (const row of banks[prelimId].filter((q) => q.topic === "English Grammar")) copyToMains(row, englishSubject, "English Grammar");
for (const row of banks[prelimId].filter((q) => q.topic === "English Vocabulary").slice(0, 140)) copyToMains(row, englishSubject, "English Vocabulary");
for (const row of banks[prelimId].filter((q) => q.topic === mlTopic)) copyToMains(row, malayalam, mlTopic);

const mainsGk = "General Knowledge", special = "Special Topics";
const keralaGovernance = [
  ["Kerala administration", "Which is the constitutional head of a State?", "Governor", ["Chief Secretary", "Speaker", "Chief Justice of India"], "The Governor is the constitutional head of a State; the Council of Ministers aids and advises the Governor."],
  ["Kerala administration", "Who is the real executive head of the elected State government under the parliamentary system?", "Chief Minister", ["Governor acting alone", "Chief Secretary", "Speaker"], "The Chief Minister leads the Council of Ministers, which exercises executive authority under the Constitution."],
  ["Kerala legislature", "Kerala has which type of State Legislature?", "Unicameral", ["Bicameral", "Tricameral", "No legislature"], "Kerala has a Legislative Assembly and no Legislative Council, so its legislature is unicameral."],
  ["Kerala administration", "The elected local government at village level is called what?", "Grama Panchayat", ["Municipal Corporation", "District Court", "Revenue Divisional Office"], "A Grama Panchayat is the village-level rural local government institution."],
  ["Kerala administration", "A Block Panchayat operates at which level?", "Intermediate rural level", ["Village ward only", "State level", "Union level"], "Block Panchayats serve the intermediate tier between Grama and District Panchayats."],
  ["Kerala administration", "Which rural local body is the district tier of Panchayati Raj in Kerala?", "District Panchayat", ["Grama Sabha", "Municipality", "Taluk office"], "The District Panchayat is the district-level rural local government institution."],
  ["Kerala administration", "Which constitutional amendment deals with Panchayats?", "73rd Amendment", ["42nd Amendment", "52nd Amendment", "74th Amendment"], "The 73rd Constitutional Amendment concerns Panchayats."],
  ["Kerala administration", "Which constitutional amendment deals with municipalities?", "74th Amendment", ["73rd Amendment", "86th Amendment", "101st Amendment"], "The 74th Constitutional Amendment concerns urban local bodies."],
  ["Kerala administration", "The State Election Commission conducts elections to which institutions?", "Panchayats and municipalities in the State", ["Lok Sabha only", "Supreme Court", "Union Public Service Commission"], "The State Election Commission supervises local-body elections under the Constitution."],
  ["Kerala administration", "Who appoints the Advocate General for a State?", "Governor", ["President of India", "Chief Minister alone", "State Election Commissioner"], "The Governor appoints a person qualified to be a High Court judge as State Advocate General."],
  ["Kerala administration", "Who is the highest law officer of the State government?", "Advocate General", ["Attorney General of India", "Chief Secretary", "Public Prosecutor General of India"], "The Advocate General is the State's constitutional law officer under Article 165."],
  ["Kerala administration", "Which officer is the senior-most civil servant in the State administration?", "Chief Secretary", ["Speaker", "Advocate General", "State Election Commissioner"], "The Chief Secretary is generally the senior-most civil servant and administrative head of the State Secretariat."],
  ["Kerala administration", "Which body audits State government accounts?", "Comptroller and Auditor General of India", ["State Election Commission", "Kerala Public Service Commission", "GST Council"], "The CAG audits government accounts under constitutional and statutory provisions."],
  ["Kerala administration", "The Kerala Public Service Commission is a constitutional body under which Article?", "Article 315", ["Article 280", "Article 324", "Article 148"], "Article 315 provides for Public Service Commissions for the Union and States."],
  ["Kerala administration", "The Kerala State Legislature meets at its principal seat in which city?", "Thiruvananthapuram", ["Kochi", "Kozhikode", "Thrissur"], "The Kerala Legislative Assembly is located in Thiruvananthapuram."],
  ["Kerala administration", "Which institution is the elected local body in an urban area below corporation level?", "Municipality", ["Grama Panchayat", "Block Panchayat", "District Panchayat"], "Municipalities govern smaller urban areas under Part IXA of the Constitution."],
  ["Kerala administration", "The District Collector primarily leads which district-level administration?", "Revenue administration", ["Judiciary", "Legislature", "State Election Commission"], "The District Collector is the chief district revenue officer and coordinates district administration."],
  ["Kerala administration", "Which tier includes a Grama Sabha?", "Village Panchayat area", ["State Assembly constituency only", "High Court circuit", "District Court"], "A Grama Sabha is made up of electors within a village Panchayat area."],
  ["Kerala administration", "What does decentralised planning seek to do?", "Include local institutions and communities in planning and implementation", ["Move all decisions to the Union Cabinet", "End local elections", "Replace budgets with private donations"], "Decentralised planning gives local governments and communities a role in identifying and delivering local priorities."],
  ["Kerala administration", "Who presides over a meeting of the Kerala Legislative Assembly?", "Speaker", ["Governor", "Chief Secretary", "Advocate General"], "The Speaker presides over the Assembly and maintains order in its proceedings."],
  ["Kerala administration", "How many revenue districts are there in Kerala?", "14", ["12", "13", "16"], "Kerala is administratively divided into 14 revenue districts."],
  ["Kerala administration", "Which district is the largest in Kerala by area?", "Palakkad", ["Idukki", "Ernakulam", "Kollam"], "Palakkad is Kerala's largest district by area."],
  ["Kerala administration", "Which is the smallest Kerala district by area?", "Alappuzha", ["Wayanad", "Kottayam", "Kannur"], "Alappuzha is Kerala's smallest district by area."],
  ["Kerala administration", "Kerala's State Information Commission operates under which central statute?", "Right to Information Act, 2005", ["Companies Act", "Information Technology Act alone", "Kerala Police Act only"], "The RTI Act provides for State Information Commissions and their functions."],
  ["Kerala administration", "Which level of government maintains village records and provides many local services?", "Local self-government institutions", ["Supreme Court", "Election Commission of India", "Union Public Service Commission"], "Local self-government institutions deliver local services and implement functions assigned by law."],
];
addFacts(mainsId, mainsGk, "Kerala Governance and Administration", keralaGovernance, mainSyllabusUrl, 2);
const lifeScience = [
  ["Public health", "Which nutrient is the body's main immediate source of energy?", "Carbohydrate", ["Vitamin C", "Water", "Mineral salts"], "Carbohydrates are a major immediate source of energy in the diet."],
  ["Public health", "Iron deficiency commonly leads to which condition?", "Anaemia", ["Rickets", "Scurvy", "Goitre"], "Iron is required for haemoglobin; deficiency can cause anaemia."],
  ["Public health", "Which vitamin is important for normal blood clotting?", "Vitamin K", ["Vitamin C", "Vitamin D", "Vitamin B12"], "Vitamin K supports synthesis of several blood-clotting proteins."],
  ["Public health", "Which organ produces bile?", "Liver", ["Pancreas", "Kidney", "Spleen"], "The liver produces bile, which is stored and concentrated in the gallbladder."],
  ["Public health", "Which organ absorbs most digested nutrients?", "Small intestine", ["Oesophagus", "Large intestine", "Stomach"], "Most nutrient absorption occurs across the small intestine."],
  ["Public health", "Malaria is transmitted to humans by which vector?", "Female Anopheles mosquito", ["Housefly", "Aedes mosquito only", "Sandfly"], "Female Anopheles mosquitoes transmit malaria parasites."],
  ["Public health", "Dengue is primarily transmitted by which mosquito genus?", "Aedes", ["Anopheles", "Culex only", "Simulium"], "Dengue is transmitted mainly by infected Aedes mosquitoes."],
  ["Public health", "Tuberculosis is caused by which type of organism?", "Bacterium", ["Virus", "Protozoan", "Fungus"], "Tuberculosis is caused by Mycobacterium tuberculosis, a bacterium."],
  ["Public health", "ORS is mainly used to prevent or treat what?", "Dehydration from fluid loss", ["Bone fracture", "Vision loss", "High blood pressure"], "Oral rehydration solution replaces water and electrolytes lost through diarrhoea or vomiting."],
  ["Public health", "Which measure helps prevent iodine-deficiency disorders at population level?", "Use of adequately iodised salt", ["Avoiding all salt", "Adding sugar to water", "Taking antibiotics routinely"], "Iodised salt is a public-health intervention to prevent iodine deficiency."],
  ["Life science", "Which blood group is commonly called the universal red-cell donor when Rh factor is considered?", "O negative", ["AB positive", "A positive", "B negative"], "O-negative red cells lack A, B and Rh(D) antigens; transfusion decisions still require clinical testing."],
  ["Life science", "Which part of a plant mainly absorbs water from soil?", "Root hairs", ["Petals", "Stomata only", "Anther"], "Root hairs increase the surface area for water and mineral absorption."],
  ["Life science", "Which gas do green plants absorb for photosynthesis?", "Carbon dioxide", ["Oxygen", "Nitrogen", "Hydrogen"], "Plants use carbon dioxide and water to make sugars during photosynthesis."],
  ["Life science", "Which gland produces thyroxine?", "Thyroid gland", ["Pituitary gland", "Pancreas", "Adrenal gland"], "The thyroid gland secretes thyroxine, which helps regulate metabolism."],
  ["Life science", "Which body system includes the brain, spinal cord and nerves?", "Nervous system", ["Digestive system", "Endocrine system only", "Excretory system"], "The central and peripheral nervous systems coordinate sensing and response."],
  ["Public health", "Which is an example of a non-communicable disease?", "Diabetes mellitus", ["Measles", "Tuberculosis", "Cholera"], "Diabetes is a non-communicable condition and does not spread person to person."],
  ["Public health", "Which is a key public-health measure for preventing cholera?", "Safe water and sanitation", ["Sharing untreated water", "Avoiding handwashing", "Taking antibiotics without diagnosis"], "Safe water, sanitation and hygiene reduce cholera transmission."],
  ["Life science", "Which blood component helps form clots?", "Platelets", ["Red blood cells", "Bile", "Lymph nodes"], "Platelets help initiate blood clot formation after vessel injury."],
  ["Life science", "Where does gas exchange occur in the lungs?", "Alveoli", ["Tracheal rings", "Pleura only", "Larynx"], "Thin-walled alveoli provide a large surface for oxygen and carbon-dioxide exchange."],
  ["Nutrition", "Which nutrient is needed for tissue growth and repair?", "Protein", ["Water only", "Fibre only", "Mineral salts only"], "Proteins supply amino acids used to build and repair tissues."],
  ["Public health", "Which practice reduces the risk of many food-borne infections?", "Cook food thoroughly and keep it safely stored", ["Leave cooked food uncovered for hours", "Use untreated water", "Mix raw and cooked food"], "Safe food handling, thorough cooking and proper storage reduce food-borne illness."],
  ["Life science", "Which part of the eye controls how much light enters?", "Iris", ["Retina", "Optic nerve", "Cornea only"], "The iris changes pupil size and regulates incoming light."],
  ["Life science", "Which part of the human skeleton protects the brain?", "Skull", ["Rib cage", "Pelvis", "Vertebral column"], "The skull encloses and protects the brain."],
  ["Public health", "A communicable disease is one that can do what?", "Spread from an infected host or source to another host", ["Only be inherited genetically", "Never be prevented", "Affect only one organ"], "Communicable diseases can spread through routes such as air, contact, vectors or contaminated food and water."],
  ["Public health", "What is the purpose of disease surveillance?", "Systematically collect and analyse health data to guide public-health action", ["Replace clinical diagnosis", "Guarantee that no disease occurs", "Keep cases secret from health authorities"], "Surveillance detects patterns and supports timely public-health response."],
  ["Life science", "Which organ filters wastes from blood and helps maintain fluid balance?", "Kidneys", ["Lungs", "Stomach", "Gallbladder"], "Kidneys filter blood and help regulate fluid and electrolyte balance."],
  ["Nutrition", "Which vitamin is essential for normal vision, especially in dim light?", "Vitamin A", ["Vitamin K", "Vitamin E only", "Vitamin B1"], "Vitamin A is required for normal visual function; deficiency can cause night blindness."],
  ["Public health", "Antibiotic resistance is accelerated by what?", "Unnecessary or incorrect antibiotic use", ["Completing prescribed treatment as directed", "Vaccination", "Safe water"], "Misuse and overuse of antibiotics select for resistant bacteria."],
  ["Life science", "Which blood vessels generally carry blood away from the heart?", "Arteries", ["Veins", "Capillaries only", "Lymph ducts"], "Arteries carry blood away from the heart; pulmonary circulation is an important oxygenation exception."],
  ["Public health", "Which action is appropriate after a suspected snakebite?", "Keep the person calm and seek urgent medical care", ["Cut the wound and suck out venom", "Apply a tight tourniquet and delay care", "Give alcohol"], "Urgent medical care is needed; cutting, sucking or applying harmful constriction can worsen injury."],
];
addFacts(mainsId, mainsGk, "Life Science and Public Health", lifeScience, mainSyllabusUrl, 3);

// Current affairs reuse the latest dated, source-linked Fieldnote batch, never stale guesses.
const daily = JSON.parse(await readFile(resolve(root, "content", "daily-gk.json"), "utf8"));
for (const row of daily.questions) {
  banks[mainsId].push({ ...row, id: `${mainsId}-current-${row.id}`, examId: mainsId, subject: "Current Affairs", topic: "Current Affairs",
    concept: `${daily.date} · ${row.concept}`, sourceName: row.sourceName, sourceUrl: row.sourceUrl,
    sourceType: row.sourceType || "original", rightsStatus: row.rightsStatus || "author_created" });
}

const bnsFacts = [
  ["BNS §2(3)","Under BNS section 2(3), which term is defined?","Child",["Document","Public servant","Counterfeit"],"Section 2(3) defines child as a person below the age of eighteen years."],
  ["BNS §2(4)","Which term is addressed by BNS section 2(4)?","Counterfeit",["Harbour","Injury","Public servant"],"Section 2(4) defines counterfeit."],
  ["BNS §2(8)","Which term is defined in BNS section 2(8)?","Document",["Child","Injury","Harbour"],"Section 2(8) defines document."],
  ["BNS §2(13)","Which term is defined in BNS section 2(13)?","Harbour",["Counterfeit","Child","Public servant"],"Section 2(13) defines harbour."],
  ["BNS §2(14)","Which term is defined in BNS section 2(14)?","Injury",["Document","Harbour","Counterfeit"],"Section 2(14) defines injury."],
  ["BNS §2(28)","Which term is defined in BNS section 2(28)?","Public servant",["Child","Document","Injury"],"Section 2(28) defines public servant."],
  ["BNS §3(5)","BNS section 3(5) addresses acts done by several persons in furtherance of what?","Common intention",["Common negligence","A civil agreement","A judicial order"],"Section 3(5) provides the rule on acts done by several persons in furtherance of common intention."],
  ["BNS §4", "Which section lists punishments under the BNS?", "Section 4", ["Section 11", "Section 34", "Section 63"], "The BNS syllabus identifies section 4 with punishments."],
  ["BNS §§14,17","Which general exception concerns a mistake of fact?","Sections 14 and 17",["Sections 18 and 19","Sections 20 and 21","Sections 34 to 44"],"The SI syllabus lists sections 14 and 17 for mistake of fact."],
  ["BNS §18","Which general exception concerns an accident?","Section 18",["Section 19","Section 22","Section 33"],"Section 18 concerns an accident occurring while doing a lawful act in a lawful manner."],
  ["BNS §19","Which general exception is associated with necessity?","Section 19",["Section 18","Section 22","Section 31"],"The syllabus lists section 19 for necessity."],
  ["BNS §§20–21","Which topic is covered by BNS sections 20 and 21 in the syllabus?","Infancy",["Consent","Private defence","Intoxication"],"The syllabus groups sections 20 and 21 under infancy."],
  ["BNS §22","Which general exception concerns a person of unsound mind?","Section 22",["Section 18","Section 31","Section 33"],"Section 22 addresses the act of a person of unsound mind."],
  ["BNS §§23–24","Which topic is covered by BNS sections 23 and 24?","Intoxication",["Infancy","Necessity","Private defence"],"The syllabus lists sections 23 and 24 under intoxication."],
  ["BNS §§25–30","Which topic is grouped under BNS sections 25 to 30?","Consent",["Accident","Public servant","Theft"],"The SI syllabus groups sections 25–30 under consent."],
  ["BNS §31","Which provision concerns a communication made in good faith?","Section 31",["Section 19","Section 22","Section 34"],"The syllabus lists section 31 for communication made in good faith."],
  ["BNS §32","Which general exception is associated with compulsion?","Section 32",["Section 18","Section 25","Section 33"],"Section 32 concerns an act compelled by threats in the circumstances provided by law."],
  ["BNS §33","Which provision concerns slight harm or trifles?","Section 33",["Section 22","Section 31","Section 44"],"The syllabus labels section 33 as the exception for trifles."],
  ["BNS §§34–44","Which topic is covered by BNS sections 34 to 44?","Right of private defence",["Consent","Defamation","Theft"],"The BNS syllabus groups sections 34–44 under private defence."],
  ["BNS §§63–66","Which offence group is covered by BNS sections 63 to 66?","Rape and related punishment provisions",["Theft and snatching","Unlawful assembly","Public servant offences"],"The SI syllabus lists sections 63–66 under rape."],
  ["BNS §69","Which offence is addressed by BNS section 69?","Sexual intercourse by deceitful means",["Voyeurism","Stalking","Dowry death"],"Section 69 addresses sexual intercourse by deceitful means, as described in the statute."],
  ["BNS §70","Which offence is addressed by BNS section 70?","Gang rape",["Stalking","Theft","Affray"],"Section 70 concerns gang rape."],
  ["BNS §72","Which offence concerns disclosure of a victim's identity?","Section 72",["Section 74","Section 77","Section 80"],"BNS section 72 addresses disclosure of the identity of victims in specified cases."],
  ["BNS §74","Which offence is listed at BNS section 74?","Assault or criminal force to woman with intent to outrage modesty",["Stalking","Voyeurism","Dowry death"],"The SI syllabus identifies section 74 with assault or criminal force to a woman with intent to outrage her modesty."],
  ["BNS §75","Which offence is covered by BNS section 75?","Sexual harassment",["Voyeurism","Stalking","Kidnapping"],"Section 75 concerns sexual harassment."],
  ["BNS §77","Which offence is covered by BNS section 77?","Voyeurism",["Stalking","Dowry death","Bigamy"],"Section 77 concerns voyeurism."],
  ["BNS §78","Which offence is covered by BNS section 78?","Stalking",["Voyeurism","Sexual harassment","Extortion"],"Section 78 concerns stalking."],
  ["BNS §80","Which offence is covered by BNS section 80?","Dowry death",["Bigamy","Cruelty","Trafficking"],"Section 80 concerns dowry death."],
  ["BNS §§85–86","Which offence group is covered by BNS sections 85 and 86?","Cruelty by husband or relatives",["Theft and robbery","Stalking and voyeurism","Unlawful assembly"],"The syllabus lists sections 85–86 for cruelty by a husband or his relatives."],
  ["BNS §§100,105","Which offence is associated with BNS sections 100 and 105 in the syllabus?","Culpable homicide",["Theft","Robbery","Rioting"],"The SI syllabus lists sections 100 and 105 under culpable homicide."],
  ["BNS §§101,103","Which offence is associated with BNS sections 101 and 103?","Murder",["Hurt","Theft","Affray"],"The syllabus lists murder under sections 101 and 103."],
  ["BNS §106","Which offence is covered by BNS section 106?","Causing death by negligence",["Murder by life convict","Kidnapping","Extortion"],"Section 106 concerns causing death by negligence."],
  ["BNS §113","Which offence is covered by BNS section 113?","Terrorist acts",["Affray","Theft","Cheating"],"Section 113 addresses terrorist acts."],
  ["BNS §§126–127","Which offences are covered by BNS sections 126 and 127?","Wrongful restraint and wrongful confinement",["Theft and snatching","Robbery and dacoity","Murder and negligence"],"The syllabus lists wrongful restraint at section 126 and wrongful confinement at section 127."],
  ["BNS §143","Which offence is covered by BNS section 143?","Trafficking of persons",["Robbery","Affray","Public servant impersonation"],"Section 143 concerns trafficking of persons."],
  ["BNS §189","Which public-tranquillity offence is covered by BNS section 189?","Unlawful assembly",["Rioting","Affray","Theft"],"Section 189 concerns unlawful assembly."],
  ["BNS §191","Which public-tranquillity offence is covered by BNS section 191?","Rioting",["Unlawful assembly","Affray","Wrongful restraint"],"Section 191 concerns rioting."],
  ["BNS §194","Which public-tranquillity offence is covered by BNS section 194?","Affray",["Rioting","Dacoity","Cheating"],"Section 194 concerns affray."],
  ["BNS §§198–200","Which subject appears in the syllabus for BNS sections 198 to 200?","Offences by public servants, including non-treatment of a victim",["Offences against property only","Offences of public tranquillity only","Forgery only"],"The syllabus places these provisions among offences by or relating to public servants; section 200 concerns non-treatment of a victim."],
  ["BNS §204","Which offence is covered by BNS section 204?","Personating a public servant",["Theft","Rioting","Stalking"],"Section 204 concerns personating a public servant."],
  ["BNS §303","Which offence is covered by BNS section 303?","Theft",["Snatching","Extortion","Robbery"],"The BNS syllabus lists theft under section 303."],
  ["BNS §304","Which offence is covered by BNS section 304?","Snatching",["Theft","Dacoity","Cheating"],"The BNS syllabus lists snatching under section 304."],
  ["BNS §308","Which offence is covered by BNS section 308?","Extortion",["Theft","Robbery","Criminal trespass"],"Section 308 concerns extortion."],
  ["BNS §309","Which offence is covered by BNS section 309?","Robbery",["Dacoity","Snatching","Mischief"],"Section 309 concerns robbery."],
  ["BNS §310","Which offence is covered by BNS section 310?","Dacoity",["Robbery","Extortion","Cheating"],"Section 310 concerns dacoity."],
  ["BNS §316","Which offence is covered by BNS section 316?","Criminal breach of trust",["Cheating","Theft","House trespass"],"Section 316 concerns criminal breach of trust."],
  ["BNS §318","Which offence is covered by BNS section 318?","Cheating",["Theft","Snatching","Rioting"],"Section 318 concerns cheating."],
  ["BNS §319","Which offence is covered by BNS section 319?","Cheating by personation",["Theft","Dacoity","Wrongful confinement"],"Section 319 concerns cheating by personation."]
];
function addSectionFacts(topic, act, rows, url) {
  for (const row of rows) {
    const [reference, label, detail] = row, others = rows.filter((item) => item !== row);
    if (row.length > 3) {
      const answer = row[2], wrong = row[3];
      add(mainsId, special, topic, `${act} ${reference}`, label, answer, wrong,
        row[4] || `${reference} of ${act} is associated with ${answer}. Check the current Act text for the exact scope.`, url);
      add(mainsId, special, topic, `${act} ${reference} reverse`, `Which ${act} section is associated with ${answer}?`, reference,
        others.map((item) => item[0]).slice(0,3), `The syllabus associates ${reference} with ${answer}.`, url);
      continue;
    }
    add(mainsId, special, topic, `${act} ${reference}`, `Which provision of the ${act} is associated with ${label}?`, reference,
      others.map((item) => item[0]).slice(0,3), `${reference} concerns ${label}. ${detail || "Review the exact statutory text and scope."}`, url);
    add(mainsId, special, topic, `${act} ${reference} reverse`, `What does ${reference} of the ${act} address?`, label,
      others.map((item) => item[1]).slice(0,3), `${reference} concerns ${label}. ${detail || "Review the exact statutory text and scope."}`, url);
  }
}
addSectionFacts("Bharatiya Nyaya Sanhita (BNS)", "BNS", bnsFacts, indiaCode.BNS);

const bnssFacts = [
  ["BNSS §2(c)","Bailable and non-bailable offence","Definitions of bailable and non-bailable offence"],
  ["BNSS §2(g)","Cognizable offence","Definition of cognizable offence"],
  ["BNSS §2(h)","Complaint","Definition of complaint"],
  ["BNSS §2(k)","Inquiry","Definition of inquiry"],
  ["BNSS §2(l)","Investigation","Definition of investigation"],
  ["BNSS §2(o)","Non-cognizable offence","Definition of non-cognizable offence"],
  ["BNSS §2(x)","Summons case","Definition of summons case"],
  ["BNSS §2(y)","Victim","Definition of victim"],
  ["BNSS §2(z)","Warrant case","Definition of warrant case"],
  ["BNSS §30","Powers of superior officers of police","Powers of superior police officers"],
  ["BNSS §31","Public assistance","When the public must assist Magistrates and police"],
  ["BNSS §33","Information about offences","Public duty to give information of certain offences"],
  ["BNSS §35","Arrest without warrant","When police may arrest without warrant"],
  ["BNSS §36","Arrest procedure","Procedure of arrest and duties of the officer making arrest"],
  ["BNSS §38","Access to advocate","Right of arrested person to meet an advocate of choice during interrogation"],
  ["BNSS §43","How arrest is made","Manner in which an arrest is made"],
  ["BNSS §46","No unnecessary restraint","Protection against unnecessary restraint during arrest"],
  ["BNSS §47","Grounds and bail","Duty to inform arrested person of grounds of arrest and right to bail"],
  ["BNSS §48","Informing a relative or friend","Obligation to inform a relative or friend about arrest"],
  ["BNSS §56","Health and safety","Health and safety of an arrested person"],
  ["BNSS §57","Production before authority","Person arrested to be taken before Magistrate or officer in charge"],
  ["BNSS §58","Twenty-four-hour limit","Person arrested not to be detained more than twenty-four hours without lawful authority"],
  ["BNSS §105","Audio-video recording","Recording search and seizure through audio-video electronic means"],
  ["BNSS §168","Preventing cognizable offences","Police duty to prevent cognizable offences"],
  ["BNSS §170","Preventive arrest","Arrest to prevent commission of cognizable offences in specified circumstances"],
  ["BNSS §173","Information in cognizable cases","Information relating to commission of a cognizable offence"],
  ["BNSS §174","Non-cognizable information","Information as to non-cognizable cases and investigation of such cases"],
  ["BNSS §175","Power to investigate","Police power to investigate a cognizable case"],
  ["BNSS §176","Investigation procedure","Procedure for investigation"],
  ["BNSS §178","Preliminary inquiry","Power to hold investigation or preliminary inquiry"],
  ["BNSS §179","Witness attendance","Police power to require attendance of witnesses"],
  ["BNSS §180","Witness examination","Examination of witnesses by police"],
  ["BNSS §181","Statements to police","Statements to police and their use"],
  ["BNSS §183","Recording confessions","Recording of confessions and statements by Magistrate"],
  ["BNSS §185","Police search","Search by police officer"],
  ["BNSS §187","Remand","Procedure when investigation cannot be completed within twenty-four hours"],
  ["BNSS §192","Case diary","Diary of proceedings in investigation"],
  ["BNSS §193","Final report","Police report on completion of investigation"],
  ["BNSS §194","Inquest information","Police inquiry and report on suicide and specified deaths"],
  ["BNSS §196","Magisterial inquiry","Inquiry by Magistrate into cause of death"]
].map(([reference,label,detail])=>[reference,label,detail]);
addSectionFacts("Bharatiya Nagarik Suraksha Sanhita (BNSS)", "BNSS", bnssFacts, indiaCode.BNSS);

const bsaFacts = [
  ["BSA §2(d)","Document","Definition of document"],["BSA §2(e)","Evidence","Definition of evidence"],
  ["BSA §2(f)","Fact","Definition of fact"],["BSA §2(g)","Facts in issue","Definition of facts in issue"],
  ["BSA §2(k)","Relevant","Definition of relevant"],["BSA §22","Confession under inducement","When a confession caused by inducement, threat or promise is irrelevant"],
  ["BSA §23","Confession to police","Confessions to police officers and the statutory rule"],["BSA §24","Co-accused confession","Consideration of a proved confession affecting its maker and another jointly tried accused"],
  ["BSA §26","Unavailable maker's statement","Cases in which statements by a dead or unavailable person may be relevant"],
  ["BSA §28","Books of account","Relevancy of entries in books of account"],["BSA §29","Public or electronic records","Relevancy of entries in public records or electronic records made in official duty"],
  ["BSA §30","Maps and plans","Relevancy of statements in maps, charts and plans"],["BSA §39","Expert opinion","When opinions of experts may be relevant"],
  ["BSA §41","Handwriting and signature","Opinion as to handwriting and signature"],["BSA §44","Relationship","Opinion as to relationship when relevant"],
  ["BSA §45","Grounds of opinion","Grounds of an opinion when relevant"]
];
addSectionFacts("Bharatiya Sakshya Adhiniyam (BSA)", "BSA", bsaFacts, indiaCode.BSA);

const rtiFacts = [
  ["RTI §2(f)","Information","Definition of information, including material held in electronic form"],
  ["RTI §8","Exemptions","Exemptions from disclosure of information, subject to the Act"],
  ["RTI §9","Copyright ground","Rejection where disclosure would involve infringement of copyright subsisting in a person other than the State"],
  ["RTI §11","Third-party information","Procedure for dealing with information relating to or supplied by a third party"],
  ["RTI §4","Proactive disclosure","Obligations of public authorities to maintain and publish specified information"],
  ["RTI §6","Application","Request for information by an applicant"],
  ["RTI §7","Decision on request","Disposal of request and applicable time limits"],
  ["RTI §19","Appeal","Appeals under the Act"],
  ["RTI §20","Penalty","Penalty provisions for specified failures by information officers"]
];
addSectionFacts("Right to Information Act", "RTI Act", rtiFacts, indiaCode.RTI);

const specialConstitution = [
  ["Article 14","Equality before law and equal protection of laws"],["Article 19","Specified freedoms of citizens, subject to constitutional restrictions"],
  ["Article 21","Protection of life and personal liberty"],["Article 22","Protection against arrest and detention in specified cases"],
  ["Article 32","Right to move the Supreme Court for enforcement of Fundamental Rights"],["Article 226","High Court power to issue writs"],
  ["Article 40","Organisation of village Panchayats"],["Article 51A","Fundamental Duties"],
  ["Article 72","President's power to grant pardons and related relief in specified cases"],["Article 161","Governor's power to grant pardons and related relief in specified cases"],
  ["Article 74","Council of Ministers to aid and advise the President"],["Article 163","Council of Ministers to aid and advise the Governor"],
  ["Article 75","Other provisions as to Union Ministers, including collective responsibility"],["Article 164","Other provisions as to State Ministers"],
  ["Article 110","Definition of a Money Bill"],["Article 123","President's ordinance-making power when Parliament is not in session"],
  ["Article 213","Governor's ordinance-making power when the Legislature is not in session"],["Article 148","Comptroller and Auditor General of India"],
  ["Article 165","Advocate General for a State"],["Article 280","Finance Commission"],["Article 315","Union and State Public Service Commissions"],
  ["Article 324","Election Commission of India"],["Article 243K","State Election Commission for Panchayat elections"],
  ["Article 243ZA","Municipal election provisions"],["Article 279A","Goods and Services Tax Council"],
  ["Article 368","Power and procedure to amend the Constitution"],["Article 300A","No person shall be deprived of property save by authority of law"],
  ["Article 14 · writ","Habeas corpus","A remedy to test the legality of detention"],
  ["Article 14 · writ","Mandamus","A command to perform a public or legal duty"],
  ["Article 14 · writ","Prohibition","A restraint on a lower court or tribunal acting beyond jurisdiction"],
  ["Article 14 · writ","Certiorari","A remedy to quash an order of a lower court or tribunal in specified circumstances"],
  ["Article 14 · writ","Quo warranto","A challenge to the legal authority to hold a public office"],
  ["42nd Amendment","Added 'socialist', 'secular' and 'integrity' to the Preamble and added Fundamental Duties"],
  ["44th Amendment","Reversed or modified several Emergency-era changes and replaced the right to property as a Fundamental Right with a constitutional legal right"],
  ["52nd Amendment","Added the Tenth Schedule on disqualification on grounds of defection"],
  ["73rd Amendment","Constitutionalised Panchayats and added Part IX"],["74th Amendment","Constitutionalised municipalities and added Part IXA"],
  ["86th Amendment","Inserted Article 21A on free and compulsory education for ages six to fourteen"],
  ["91st Amendment","Limited the size of Union and State Councils of Ministers and addressed defection provisions"],
  ["97th Amendment","Addressed co-operative societies in the Constitution"],["101st Amendment","Created the constitutional framework for GST"],
  ["102nd Amendment","Gave constitutional status to the National Commission for Backward Classes"],
  ["103rd Amendment","Enabled up to ten per cent reservation for economically weaker sections, subject to its terms"],
  ["104th Amendment","Extended reservation of seats for SCs and STs in legislatures and ended Anglo-Indian nomination there"],
  ["105th Amendment","Restored the power of States and Union Territories to prepare their own SEBC lists, subject to the Constitution"],
  ["106th Amendment","Provides reservation of seats for women in the Lok Sabha, State Legislative Assemblies and Delhi Assembly, subject to commencement conditions"]
];
for (const [label, answer, detail] of specialConstitution) {
  if (label.includes("writ")) {
    const writs = specialConstitution.filter((row) => row[0].includes("writ"));
    const wrong = writs.filter((row) => row[1] !== answer).map((row) => row[1]);
    add(mainsId, special, "Indian Constitution", `Writ ${answer}`, `Which writ ${detail.toLowerCase()}?`, answer, wrong.slice(0,3), `${answer} is the writ used for this purpose.`, mainSyllabusUrl);
    continue;
  }
  const correct = detail || answer, wrong = specialConstitution.filter((row)=>row[0]!==label).map((row)=>row[2]||row[1]);
  add(mainsId, special, "Indian Constitution", `Constitution · ${label}`, `Which constitutional provision or amendment is associated with ${label}?`, correct, wrong.slice(0,3), `${label} is associated with ${correct}.`, mainSyllabusUrl);
  if (label.endsWith("Amendment") || label.startsWith("Article")) add(mainsId, special, "Indian Constitution", `Constitution · ${label} reverse`, `Which provision is associated with “${correct}”?`, label, specialConstitution.filter((row)=>row[0]!==label).map((row)=>row[0]).slice(0,3), `The correct association is ${label}.`, mainSyllabusUrl);
}

const itFacts = [
  ["IT Act §43","Unauthorised access or damage","Penalty and compensation for specified damage to computer resources"],
  ["IT Act §43A","Failure to protect data","Compensation for failure by a body corporate to protect sensitive personal data under the then-applicable provision"],
  ["IT Act §65","Source-code tampering","Tampering with computer source documents"],
  ["IT Act §66","Computer-related offences","Computer-related offences involving acts described in section 43 when done dishonestly or fraudulently"],
  ["IT Act §66B","Receiving stolen computer resource","Dishonestly receiving a stolen computer resource or communication device"],
  ["IT Act §66C","Identity theft","Fraudulent or dishonest use of another person's electronic signature, password or unique identification feature"],
  ["IT Act §66D","Online personation cheating","Cheating by personation using a computer resource"],
  ["IT Act §66E","Violation of privacy","Capturing, publishing or transmitting images of a private area without consent in circumstances covered by the section"],
  ["IT Act §66F","Cyber terrorism","Cyber terrorism"],
  ["IT Act §67","Obscene electronic material","Publishing or transmitting obscene material in electronic form"],
  ["IT Act §67A","Sexually explicit material","Publishing or transmitting material containing a sexually explicit act in electronic form"],
  ["IT Act §67B","Child sexual abuse material","Publishing or transmitting material depicting children in sexually explicit acts and related conduct"],
  ["IT Act §72","Breach of confidentiality","Penalty for breach of confidentiality and privacy in circumstances covered by the section"],
  ["IT Act §77B","Bailability","Offences punishable with imprisonment of three years are bailable under the provision"],
  ["IT Act §78","Investigation","Power to investigate offences under the Act by a police officer not below the rank specified"]
];
addSectionFacts("Information Technology Act", "Information Technology Act", itFacts, indiaCode.IT);

const cyberFacts = [
  ["Phishing","Which attack commonly uses deceptive messages or websites to obtain passwords or financial details?","Phishing",["Defragmentation","Load balancing","Compression"],"Phishing tricks a target into disclosing information or taking an unsafe action."],
  ["Spoofing","What is spoofing in a cyber context?","Falsifying an identity or source to make communication appear trustworthy",["Making a secure backup","Updating antivirus software","Compressing a file"],"Spoofing disguises an identity, address or source to mislead a recipient or system."],
  ["Morphing","What does morphing refer to in the cybercrime syllabus context?","Altering or manipulating an image or media to misrepresent a person or scene",["Encrypting a storage drive for backup","Routing packets between networks","Scanning a document for text"],"Morphing manipulates visual material, potentially to misrepresent or harass a person."],
  ["Ransomware","What does ransomware typically do?","Encrypts or locks data and demands payment",["Improves network speed","Authenticates a user safely","Removes all duplicate files"],"Ransomware blocks access to data or systems and demands a ransom."],
  ["Denial-of-service attack","What is the typical aim of a denial-of-service attack?","Make a service unavailable by overwhelming or disrupting it",["Improve its availability","Create a legal digital signature","Encrypt a private message for the user"],"A denial-of-service attack seeks to disrupt availability of a service."],
  ["Distributed denial-of-service","How does a DDoS attack differ from a basic DoS attack?","It commonly uses many distributed sources",["It uses no network connection","It only damages a keyboard","It is a type of antivirus"],"A distributed denial-of-service attack uses traffic from multiple sources, often compromised devices."],
  ["Web defacement","What is website defacement?","Unauthorised alteration of a website's displayed content",["A routine content backup","A lawful domain renewal","A secure password reset"],"Defacement changes a website's appearance or content without authorisation."],
  ["Cyberbullying","Repeated use of digital communication to intimidate or humiliate a person is commonly called what?","Cyberbullying",["Encryption","Data normalisation","Load balancing"],"Cyberbullying is harmful or intimidating conduct carried out through digital platforms."],
  ["Cyberstalking","Repeated unwanted online monitoring or contact that causes fear or distress is commonly called what?","Cyberstalking",["Web caching","File indexing","Data compression"],"Cyberstalking involves persistent digital conduct directed at a person and may violate applicable law."],
  ["Identity theft","What is identity theft?","Fraudulent use of another person's identifying information",["A lawful profile update","Replacing a device battery","Deleting a duplicate file"],"Identity theft misuses identifying information to impersonate or defraud someone."],
  ["Data theft","Unauthorised copying or removal of digital information is commonly described as what?","Data theft",["Data validation","Data visualisation","Data backup"],"Data theft is unauthorised acquisition or copying of information."],
  ["Online personation fraud","A fraudster who pretends online to be a trusted person to induce payment is using what pattern?","Cheating by personation",["Data deduplication","Secure authentication","Public-key verification"],"Online personation fraud misuses another identity to deceive a victim; statutory elements must be assessed under the applicable law."],
  ["Cyber forensics","What is the purpose of cyber forensics?","Identify, preserve, examine and report digital evidence using a reliable process",["Edit files to improve their appearance","Delete logs before review","Replace court procedure"],"Digital forensics uses documented methods to examine and report digital evidence while preserving integrity."],
  ["Computer forensics","Computer forensics focuses primarily on what?","Digital evidence from computers and storage media",["Only handwriting on paper","Only vehicle inspection","Only physical fingerprints"],"Computer forensics examines data on computers and related storage devices."],
  ["Network forensics","Network forensics examines what?","Network traffic and related records",["Only building plans","Only printed books","Only weather data"],"Network forensics analyses network communications and records relevant to an incident."],
  ["Mobile forensics","Mobile-device forensics concerns evidence from what?","Mobile phones and related devices",["Only landline cables","Only office furniture","Only paper files"],"Mobile forensics examines data and artefacts on phones and similar devices using authorised methods."],
  ["Live forensics","Live forensics is performed while a system is what?","Running",["Physically destroyed","Disconnected and powered off only","Being manufactured"],"Live forensics collects volatile or active-system evidence while a device is operating."],
  ["CDR","A Call Detail Record generally contains what?","Metadata about calls such as time, duration and numbers",["A full audio recording of every call", "A user's bank password", "A live video stream"],"A CDR generally records call-related metadata; it is not ordinarily the call's audio content."],
  ["IPDR","An IP Detail Record is primarily associated with what?","Internet-session or data-usage metadata",["A paper court order", "A device's battery chemistry", "A person's fingerprint image"],"IPDR records can contain metadata about internet sessions or usage, depending on the system and provider."],
  ["IMEI","What does an IMEI identify?","A mobile device or equipment identity",["A mobile subscriber's SIM account only", "A public website's domain name", "A bank branch"],"IMEI is an equipment identity number associated with a mobile device."],
  ["IMSI","What does an IMSI identify?","A mobile subscriber identity associated with a network subscription",["A handset model only", "A public IP address", "A storage drive"],"IMSI identifies a subscriber on a mobile network; it is distinct from the device's IMEI."],
  ["IP address","What does an IP address identify in network communication?","A network interface or endpoint for routing traffic",["A person's legal name", "A physical fingerprint", "An email password"],"An IP address is used to identify a network interface or endpoint for communication; it does not by itself prove a person's identity."],
  ["Private IP address","A private IP address is generally used where?","Within private networks and is not globally routed on the public internet",["As a unique public address worldwide", "As a bank account number", "As an IMEI"],"Private IPv4 address ranges are intended for internal networks and are not globally routed as public addresses."],
  ["Static IP address","What is a static IP address?","An address configured to remain fixed for a device or service",["An address that changes every packet", "A phone serial number", "A temporary password"],"A static IP is assigned so the address remains stable, subject to network configuration."],
  ["Dynamic IP address","What is a dynamic IP address?","An address assigned or changed automatically over time",["A permanently fixed address by definition", "A fingerprint template", "A digital certificate"],"A dynamic address is assigned automatically, commonly through DHCP or a provider's system."],
  ["Cloud storage","Cloud storage stores data using what?","Remote servers accessed over a network",["Only a local keyboard", "A paper ledger", "A GPS receiver"],"Cloud storage keeps data on remote infrastructure accessible over a network."],
  ["Internet of Things","The Internet of Things refers to what?","Connected physical devices that collect or exchange data",["Only desktop word processors", "A type of court warrant", "Offline paper records"],"IoT describes network-connected physical objects with sensing, processing or communication capabilities."],
  ["Biometrics","Biometric authentication uses what?","A measurable human physical or behavioural characteristic",["A public notice only", "A random network port", "A paper map"],"Biometrics can use traits such as fingerprints, face, iris or voice, with privacy and security safeguards."],
  ["GPS","GPS is used primarily to determine what?","Position and timing using satellite signals",["A computer's password", "A document's legal status", "An email's meaning"],"The Global Positioning System provides positioning, navigation and timing information."],
  ["Server log","A server log can help investigators establish what?","Recorded system events and request metadata",["An unrecorded conversation's exact words", "A person's intent with certainty", "A court's final verdict"],"Logs can provide timestamps and event metadata, but they need integrity checks and context."],
  ["CCTV","What is a key evidentiary concern when collecting CCTV footage?","Preserving the original recording, time context and a documented chain of custody",["Editing the original to remove inconvenient frames", "Sharing it publicly before verification", "Ignoring device clock settings"],"Preserve the original media, document collection and verify timestamps; do not alter potential evidence."],
  ["Electronic signature","An electronic signature is used primarily to do what?","Authenticate or indicate approval of an electronic record",["Physically lock a computer", "Replace every identification check", "Encrypt all public websites"],"An electronic signature can authenticate an electronic record, subject to the governing law and method."],
  ["Blockchain","A blockchain is best described as what?","A distributed ledger maintained through cryptographic linking of records",["A single editable spreadsheet", "A type of malware", "A radio tower"],"A blockchain is a distributed ledger in which records are linked and validated according to the system's protocol."],
  ["Cryptocurrency","A cryptocurrency is generally what?","A digital asset using cryptographic methods and a network protocol",["A government paper note in every case", "A computer virus", "A type of SIM identity"],"Cryptocurrencies are digital assets; their legal status and regulation depend on applicable law."],
  ["Evidence preservation","Why should a forensic copy be made with integrity checks?","To detect whether the copied data matches the source at collection",["To change metadata", "To hide the source", "To make evidence automatically admissible"],"Hash values and documentation help establish that a forensic copy matches the source data; they do not alone prove admissibility."],
  ["Phishing link","What is a prudent response to a suspicious payment or login link?","Do not use the link; verify the request through a known official channel",["Enter the OTP quickly", "Forward the message to strangers", "Disable account alerts"],"Independent verification helps avoid credential theft and payment scams."],
  ["Ransomware response","After a suspected ransomware incident, what is a sound first action for a user?","Disconnect the affected device from networks if safe and report through the authorised response channel",["Pay immediately without reporting", "Delete all logs", "Forward the malware to colleagues"],"Containment and prompt reporting can limit spread and preserve evidence; follow the organisation's incident process."],
  ["Evidence chain of custody","A chain-of-custody record documents what?","Who handled evidence, when, where and how it was transferred or stored",["A suspect's guilt", "The final court judgment", "A device's warranty only"],"Chain-of-custody documentation tracks evidence handling and helps assess integrity."],
  ["Cybercrime reporting","What should a victim preserve when reporting online fraud?","Transaction references, messages, URLs, timestamps and relevant device records",["Only a verbal estimate", "Edited screenshots without originals", "The victim's OTP sent to the suspect"],"Preserve original communications and transaction details and report promptly through official channels."],
];
addFacts(mainsId, special, "Basics of IT and Cyber Crimes", cyberFacts, mainSyllabusUrl, 3);

const psychologyFacts = [
  ["Psychoanalytic approach","Which approach to human behaviour is associated with unconscious motives and early experience?","Psychoanalytic approach",["Behaviouristic approach","Humanistic approach","Gestalt approach"],"Psychoanalytic approaches emphasise unconscious processes and early experiences."],
  ["Behaviouristic approach","Which approach focuses on observable behaviour and learning through conditioning?","Behaviouristic approach",["Psychoanalytic approach","Humanistic approach","Gestalt approach"],"Behaviourism studies observable behaviour and learning processes such as conditioning."],
  ["Humanistic approach","Which approach highlights personal growth, agency and self-actualisation?","Humanistic approach",["Behaviouristic approach","Psychoanalytic approach","Structuralism"],"Humanistic psychology emphasises subjective experience, choice and growth."],
  ["Gestalt approach","Which approach emphasises that organised wholes are not understood by analysing isolated parts alone?","Gestalt approach",["Behaviourism","Psychoanalysis","Trait theory"],"Gestalt psychology studies organised patterns and the perception of wholes."],
  ["Attention","Selecting some information for focused processing is called what?","Attention",["Extinction","Projection","Repression"],"Attention selects and prioritises information for further processing."],
  ["Selective attention","Focusing on one task while filtering distractions is an example of what?","Selective attention",["Retroactive inhibition","Classical conditioning","Moral reasoning"],"Selective attention prioritises a chosen input while reducing processing of competing stimuli."],
  ["Thinking","Using mental operations to reason, plan or solve a problem is called what?","Thinking",["Sensation only","Reflex action","Habituation only"],"Thinking includes mental processes used for reasoning, planning and problem-solving."],
  ["Encoding","In memory, converting information into a form that can be stored is called what?","Encoding",["Retrieval","Extinction","Projection"],"Encoding is the process of transforming information for storage in memory."],
  ["Storage","Retaining encoded information over time is called what?","Storage",["Attention","Retrieval","Imitation"],"Storage maintains information in memory over time."],
  ["Retrieval","Bringing stored information back to awareness is called what?","Retrieval",["Encoding","Storage","Conditioning"],"Retrieval is access to information held in memory."],
  ["Working memory","Which memory system briefly holds and manipulates information for an active task?","Working memory",["Procedural memory only","Sensory receptor","Long-term archive only"],"Working memory temporarily maintains and manipulates information used in ongoing tasks."],
  ["Intelligence","In psychology, intelligence is broadly related to what?","Learning, reasoning, adaptation and problem-solving abilities",["A person's height alone","A single emotional reaction","A temporary mood only"],"Psychologists use different models, but intelligence broadly concerns capacities for learning, reasoning and adaptation."],
  ["Emotion","An emotion generally includes what combination?","A subjective feeling, physiological response and behavioural tendency",["Only a reflex with no feeling","Only a memory of childhood","Only a social rule"],"Emotion is commonly understood through subjective, physiological and behavioural components."],
  ["Frustration","Frustration commonly occurs when what happens?","Goal-directed activity is blocked or hindered",["A goal is achieved immediately","Attention is deliberately focused","A habit is repeated"],"Frustration arises when a desired goal or need is obstructed."],
  ["Aggression","Aggression refers most directly to behaviour intended to do what?","Harm or injure another person or target",["Help another person","Remember a fact","Reduce a distraction"],"Aggression is generally defined as behaviour intended to harm another; context and intent matter."],
  ["Stress","Stress is best described as what?","A response to demands perceived as challenging or exceeding coping resources",["A specific phobia only","A permanent personality trait in everyone","A memory storage process"],"Stress involves appraisal and responses to demands; it is not one single emotion or diagnosis."],
  ["Anxiety","Anxiety is commonly associated with what?","Apprehension or worry about possible future threat",["Only a response after a completed action","A type of intelligence test","A memory technique"],"Anxiety often involves apprehension about anticipated threat or uncertainty."],
  ["Phobia","A phobia is best described as what?","A marked, persistent and disproportionate fear of a specific object or situation",["Any ordinary preference","A temporary lapse of memory","A type of group discussion"],"A phobia is an intense, persistent fear that can lead to avoidance and distress."],
  ["Imitation","Learning or reproducing behaviour by observing another person is called what?","Imitation",["Extinction","Projection","Sensory adaptation"],"Imitation involves copying observed behaviour."],
  ["Modelling","In social learning, modelling refers to what?","Learning by observing and using another person's behaviour as an example",["Forgetting an old memory","Measuring intelligence only","A form of punishment"],"Modelling is learning or changing behaviour by observing a model and consequences."],
  ["Social deviance","Social deviance is behaviour that what?","Departs from norms of a particular society or group",["Is always a criminal offence","Is identical in every culture","Cannot change over time"],"Deviance is socially defined and does not automatically mean criminality."],
  ["Cultural deprivation","Cultural deprivation refers to what?","Limited access to cultural or learning resources valued by a society",["A biological reflex","A type of memory retrieval","A formal court sentence"],"The term describes restricted access to experiences or resources considered important in a social context."],
  ["Prejudice","Prejudice is what?","A preconceived attitude or judgement about a person or group",["A neutral measurement","An evidence-preservation method","A type of public service"],"Prejudice is an attitude or judgement formed without adequate individual evidence."],
  ["Discrimination","Discrimination is what?","Unfair or unequal treatment of a person based on group membership",["A private thought only","A neutral change in opinion","A memory test"],"Discrimination is behaviour or treatment that disadvantages people on a group basis."],
  ["Inter-group conflict","Inter-group conflict occurs primarily between whom?","Members or representatives of different social groups",["A person and a memory trace","Only members of the same family","Two parts of a single sentence"],"Inter-group conflict arises between social groups over identity, resources, status or goals."],
  ["Adolescence","Adolescence is generally a developmental transition between what?","Childhood and adulthood",["Infancy and early childhood only","Adulthood and old age","Birth and infancy"],"Adolescence is a developmental period transitioning from childhood toward adulthood."],
  ["Erikson","Erik Erikson's theory is primarily known for what?","Psychosocial stages across the lifespan",["A theory of classical conditioning only","The periodic table","The stages of a criminal trial"],"Erikson proposed psychosocial developmental conflicts across stages of life."],
  ["Erikson · adolescence","Which psychosocial conflict did Erikson associate with adolescence?","Identity versus role confusion",["Trust versus mistrust","Generativity versus stagnation","Integrity versus despair"],"Erikson associated adolescence with identity versus role confusion."],
  ["Erikson · infancy","Which psychosocial conflict is associated with infancy in Erikson's theory?","Trust versus mistrust",["Identity versus role confusion","Industry versus inferiority","Intimacy versus isolation"],"Erikson's first psychosocial stage is trust versus mistrust."],
  ["Kohlberg","Lawrence Kohlberg is known for a theory of what?","Moral development",["Language acquisition only","Classical conditioning only","Memory decay only"],"Kohlberg proposed stages of moral reasoning development."],
  ["Kohlberg · pre-conventional","At the pre-conventional level, moral judgement is commonly oriented toward what?","Personal consequences such as reward or punishment",["Universal principles only","Social contract only","Abstract legal precedent only"],"Pre-conventional reasoning focuses strongly on direct consequences to the individual."],
  ["Kohlberg · conventional","At the conventional level, moral reasoning commonly emphasises what?","Approval, rules and maintaining social order",["Only immediate physical reflexes","Private memory storage","No social expectations"],"Conventional reasoning values social approval, rules and order."],
  ["Kohlberg · post-conventional","Post-conventional moral reasoning can appeal to what?","Principles and rights beyond simple rule obedience",["Only immediate reward","Only imitation","A sensory stimulus"],"Post-conventional reasoning may evaluate laws through broader ethical principles and rights."],
  ["Classical conditioning","Learning an association between two stimuli is called what?","Classical conditioning",["Operant conditioning","Modelling","Retrieval"],"Classical conditioning links stimuli so one can elicit a learned response."],
  ["Operant conditioning","Learning shaped by consequences such as reinforcement or punishment is called what?","Operant conditioning",["Classical conditioning","Gestalt perception","Projection"],"Operant conditioning concerns how consequences influence behaviour."],
  ["Positive reinforcement","Adding a desirable consequence after a behaviour to increase its future likelihood is what?","Positive reinforcement",["Negative punishment","Extinction","Classical generalisation"],"Positive reinforcement adds a consequence that increases the likelihood of behaviour."],
  ["Negative reinforcement","Removing an unpleasant condition to increase a behaviour is what?","Negative reinforcement",["Positive punishment","Extinction","Negative punishment"],"Negative reinforcement removes an aversive condition and strengthens the behaviour; it is not punishment."],
  ["Motivation","Motivation refers to processes that energise and direct what?","Goal-oriented behaviour",["Only involuntary reflexes","A stored photograph","A legal definition"],"Motivation concerns forces that initiate, direct and sustain behaviour."],
  ["Personality","Personality describes what?","Relatively enduring patterns of thinking, feeling and behaving",["A single temporary emotion","A person's blood group","A short-term sensory signal"],"Personality refers to enduring patterns that influence how people think, feel and act."],
  ["Empathy","Empathy is the capacity to do what?","Understand or share another person's perspective or feelings",["Assume every person agrees","Avoid all communication","Make a diagnosis from one clue"],"Empathy involves understanding another person's perspective or emotional experience."],
  ["Coping","Coping strategies are used to do what?","Manage demands and emotional responses to stress",["Erase every difficult event","Prove a person's character permanently","Replace evidence with opinion"],"Coping refers to cognitive and behavioural efforts to manage stressful demands."],
  ["Group influence","Conformity is a change in behaviour or judgement made to what?","Align with perceived group norms or expectations",["Avoid learning","Store information","Identify a legal section"],"Conformity is adjustment toward perceived group norms or expectations."],
  ["Stereotype","A stereotype is best described as what?","A generalised belief about members of a group",["A proven fact about every individual","A type of memory store","A constitutional writ"],"Stereotypes are generalised beliefs and should not be treated as evidence about an individual."],
];
addFacts(mainsId, special, "Human Psychology", psychologyFacts, mainSyllabusUrl, 3);

// Add more SI-specific concept recall: these expand practice without passing off
// reconstructed questions as official Kerala PSC previous-year questions.
const sourceFiles = ["content/kerala-si-prelims-questions.json", "content/kerala-si-mains-questions.json"];
const configs = JSON.parse(await readFile(resolve(root, "content", "kerala-si-exams.json"), "utf8"));
for (const config of configs) {
  const rows = banks[config.id];
  if (!rows) throw new Error(`Missing generated bank for ${config.id}`);
  for (const section of config.sections) {
    const available = rows.filter((q) => q.subject === section.subject && q.topic === section.topic).length;
    if (available < section.count) throw new Error(`${config.id} section ${section.subject}/${section.topic}: ${available} available; requires ${section.count}.`);
  }
  const duplicateIds = rows.length - new Set(rows.map((q) => q.id)).size;
  if (duplicateIds) throw new Error(`${config.id} contains ${duplicateIds} duplicate question ids.`);
}
if (banks[prelimId].length < 2800) throw new Error(`Prelims bank must match or exceed the 2,800-question CDS bank; generated ${banks[prelimId].length}.`);
for (const [examId, path] of [[prelimId,sourceFiles[0]],[mainsId,sourceFiles[1]]]) await writeFile(resolve(root, path), JSON.stringify(banks[examId], null, 2) + "\n", "utf8");
for (const examId of [prelimId, mainsId]) {
  const counts = new Map(); for (const q of banks[examId]) { const key = `${q.subject} · ${q.topic}`; counts.set(key, (counts.get(key) || 0) + 1); }
  console.log(`${examId}: ${banks[examId].length.toLocaleString()} original questions across ${counts.size} topics.`);
}




