export const RELIGIONS = ["Hindu", "Muslim", "Sikh", "Christian", "Unknown"] as const;
export type Religion = (typeof RELIGIONS)[number];

export interface ReligionGuess {
  religion: Religion;
  confidence: "high" | "medium" | "low";
}

const MUSLIM = new Set([
  "mohammad","mohammed","mohd","muhammad","md","ahmad","ahmed","ali","akhtar","akhter","alam","anwar",
  "arif","asif","aslam","ayub","ayyub","azad","aziz","bano","banu","begum","bilal","bushra","faisal","farah",
  "farhan","farida","faruk","farooq","farukh","fatima","fatma","firoz","feroz","gulfsa","gulfsha","habib","hafiz",
  "haider","hamid","hanif","haroon","harun","hasan","hassan","hina","hussain","husain","ibrahim","idris","iliyas",
  "ilyas","imran","irfan","isaak","ishaq","islam","ismail","jaan","jahan","jameel","javed","javed","kalam","karim",
  "kareem","khalid","khan","khatun","mahmood","mehboob","mehraj","mohsin","mubarak","mumtaz","munir","mushtaq",
  "mustafa","nadeem","naeem","najma","nasreen","nasir","naushad","nazia","nazir","noor","parveen","parvez","qadir",
  "rafiq","rafique","rahim","rahman","rashid","raza","razia","rehana","rehman","rizwan","rubina","ruksana","ruksar",
  "rabiya","saba","sabir","sadiq","saeed","saif","sajid","salim","saleem","salma","samad","sami","sana","sarfaraz",
  "shabana","shabbir","shafiq","shahid","shahin","shaheen","shahnaz","shahrukh","shahzeb","shakeel","shakil","shamim",
  "sharif","shoaib","siddiqui","sikander","sohail","suhel","suhail","sultan","tabassum","tahir","talib","tanveer",
  "tariq","wasim","waseem","yaseen","yasin","yusuf","yunus","zafar","zahid","zaheer","zaid","zakir","zara","zeenat",
  "zubair","ansari","sheikh","shaikh","syed","saiyad","pathan","mirza","mansoori","mansuri","idrisi","salmani",
  "abbasi","faridi","saifi","qureshi","quraishi","malik","mallik","sheik",
]);

const SIKH_STRONG = new Set(["kaur"]);
const SIKH_SURNAMES = new Set([
  "gill","sandhu","dhillon","grewal","sidhu","bedi","sodhi","ahluwalia","mann","brar","randhawa","chahal",
  "sekhon","bhullar","grewall","bajwa","virk","dhaliwal","cheema","sangha",
]);

const CHRISTIAN = new Set([
  "john","mary","joseph","thomas","peter","paul","james","michael","george","francis","anthony","antony","xavier",
  "dsouza","souza","fernandes","fernandez","gonsalves","pereira","pinto","rodrigues","sequeira","lobo","almeida",
  "mascarenhas","rebello","gomes","pais","mathew","varghese","kuriakose","philip","stephen","christopher","rosario",
  "rozario","fonseca","menezes","saldanha","britto","baptista","theresa","agnes","rita","clara","margaret",
]);

const HINDU = new Set([
  "kumar","devi","lal","prasad","ram","shankar","krishna","gauri","gaurav","anil","sunil","rakesh","rajesh","suresh",
  "mahesh","ramesh","vijay","ajay","pooja","priya","neha","geeta","sita","radha","shyam","mohan","gopal","hari","om",
  "shiv","vishnu","lakshmi","laxmi","saraswati","chandra","chandrapal","chand","pal","yadav","gupta","sharma","verma",
  "mishra","tiwari","pandey","pandit","dubey","chauhan","rajput","saini","kashyap","prajapati","nishad","kushwaha",
  "maurya","paswan","valmiki","jatav","dhaniram","jagdish","ashish","amit","rohit","rahul","deepak","manoj","sanjay",
  "vikas","vivek","sandeep","arjun","aarti","anita","sunita","kavita","rekha","seema","manju","savita","usha","meena",
  "renu","babu","raju","murari","kishan","kishor","naresh","dinesh","mukesh","jitendra","narendra","rajendra",
  "bharat","shankar","ganesh","mahadev","durga","kali","parvati","sita","ravi","surya","aditya","ankit","ankur",
]);

function tokenize(s: string): string[] {
  return (s || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
}

function any(tokens: string[], set: Set<string>): boolean {
  return tokens.some((t) => set.has(t));
}

export function estimateReligion(nameEn: string, relativeEn = ""): ReligionGuess {
  const own = tokenize(nameEn);
  const rel = tokenize(relativeEn);
  const all = [...own, ...rel];
  if (all.length === 0) return { religion: "Unknown", confidence: "low" };

  if (any(all, SIKH_STRONG) || any(all, SIKH_SURNAMES)) return { religion: "Sikh", confidence: "high" };
  if (any(all, MUSLIM)) {
    const strong = any(own, MUSLIM) && any(rel, MUSLIM);
    return { religion: "Muslim", confidence: strong ? "high" : "medium" };
  }
  if (any(all, CHRISTIAN)) return { religion: "Christian", confidence: "medium" };
  if (any(all, HINDU)) return { religion: "Hindu", confidence: "high" };
  if (all.includes("singh")) return { religion: "Hindu", confidence: "medium" };
  return { religion: "Hindu", confidence: "low" };
}
