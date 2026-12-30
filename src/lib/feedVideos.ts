// Starter videos for the For You page. Each link is checked against YouTube once a day, and
// any that were removed or can't be played on other sites drop out by themselves.

export const SUBJECTS = [
  "Biology", "Chemistry", "Physics", "Math", "Space", "Human body", "Psychology",
  "History", "Economics", "Coding", "Engineering", "English", "Study skills",
] as const;
export type Subject = (typeof SUBJECTS)[number];

export type FeedVideo = { id: string; subject: Subject; title: string; creator: string; short: boolean };

const RAW: Record<Subject, string> = {
  Biology: `
ShEzlXZPpPM|Mitosis|Amoeba Sisters
I-sucvMV0Ng|Meiosis|Amoeba Sisters
L-osEc07vMs|Osmosis and Water Potential|Amoeba Sisters
eJ9Zjc-jdys|Cellular Respiration|Amoeba Sisters
zH7AvcvQ_pQ|Protein Synthesis: Before the Bell Biology|Amoeba Sisters
mSMjwxNK2EU|Transcription and Translation|Amoeba Sisters|s
8IlzKri08kk|Introduction to Cells|Amoeba Sisters
5qSrmeiWsuc|DNA Replication|Amoeba Sisters
qgVFkRn8f10|Enzymes|Amoeba Sisters
oefAI2x2CQM|Protein Synthesis|Amoeba Sisters
i-0rSv6oxSY|Punnett Squares Monohybrid|Amoeba Sisters
CMiPYHNNg28|Photosynthesis|Amoeba Sisters
sQK3Yr4Sc_k|Photosynthesis|CrashCourse
00jbG_cfGuQ|ATP and Respiration|CrashCourse
8kK2zwjRV0M|DNA Structure and Replication|CrashCourse
jAhjPd4uNFY|Genetic Engineering CRISPR|Kurzgesagt
MUWUHf-rzks|Size of Life|Kurzgesagt
qWdq17Uhlxg|Photosynthesis vs Cellular Respiration|Biology|s
RUXclk0NyDc|Do Plants Breathe Photosynthesis Respiration|Biology|s`,
  Chemistry: `
Fb99e-6lNo0|Introduction to Chemical Bonds|Chemistry
S_k0kr2eZSQ|Introduction to Ionic Bonding and Covalent Bonding|The Organic Chemistry Tutor
PKA4CZwbZWU|Ionic vs. Molecular|Tyler DeWitt
OTgpN62ou24|Chemical Bonding Ionic vs. Covalent Bonds|Bozeman
FSyAehMdpyI|The Nucleus|CrashCourse
0RRVV4Diomg|The Periodic Table|CrashCourse
UL1jmJaUkaQ|Stoichiometry|CrashCourse
QiiyvzZBKT8|The Creation of Chemistry|CrashCourse
nuW_VbKdvMI|All about Bromine|NileRed
4rYX4ROqRlg|chemical reaction|NileRed|s
wyTQiKU4d1k|chemical|NileRed|s
fPnwBITSmgU|Atom|TED-Ed
ANi709MYnWg|Orbitals|CrashCourse`,
  Physics: `
p_o4aY7xkXg|What is Gravity|minutephysics
hW7DW9NIO9M|Proof E=mc|minutephysics
gxJ4M7tyLRE|Why is it Dark at Night|minutephysics
DxQK1WDYI_k|Quantum Teleport Schrodinger|minutephysics
DxL2HoqLbyA|The Most Misunderstood Concept in Physics|Veritasium
lcjdwSY2AzM|The Biggest Misconception in Physics|Veritasium
bHIhgxav9LY|The Big Misconception About Electricity|Veritasium
pTn6Ewhb27k|Why No One Has Measured The Speed Of Light|Veritasium
kTXTPe3wahc|Parallel Worlds|Veritasium
ORxKf1FN3ro|black hole|Veritasium|s
ZM8ECpBuQYE|Motion in a Straight Line|CrashCourse
UjaAxUO6-Uw|Schrodinger's cat|TED-Ed
spUNpyF58BY|Fourier Transform|3Blue1Brown
JhHMJCUmq28|Quantum Computers|Kurzgesagt
Da-2h2B4faU|String Theory|Kurzgesagt`,
  Math: `
WUvTyaaNkzM|The essence of calculus|3Blue1Brown
9vKqVkMQHKk|The paradox of the derivative|3Blue1Brown
YG15m2VwSjA|Visualizing the chain rule and product rule|3Blue1Brown
rfG8ce4nNh0|Integration and the fundamental theorem of calculus|3Blue1Brown
fNk_zzaMoSs|Vectors|3Blue1Brown
PFDu9oVAE-g|Eigenvectors and eigenvalues|3Blue1Brown
HEfHFsfGXjs|colliding blocks compute pi|3Blue1Brown
HZGCoVF3YvM|Bayes theorem|3Blue1Brown
NybHckSEQBI|What Is Algebra|Math Antics
l3XzepN03KQ|Solving Basic Equations Part 1|Math Antics
Qyd_v3DGzTM|Solving Basic Equations Part 2|Math Antics
I1u3pM9g9o8|What Are Fractions|Math Antics
YNstP0ESndU|Limits Calculus|The Organic Chemistry Tutor
LKm3JVH5P7o|How To Use The Quadratic Formula|The Organic Chemistry Tutor
094y1Z2wpJg|The Simplest Math Problem No One Can Solve|Veritasium
cUzklzVXJwo|How Imaginary Numbers Were Invented|Veritasium
SzZ6GpcfoQY|Calculating Mean Variance Standard Deviation|StatQuest
vemZtEM63GY|p-values|StatQuest
cGamBAEhml0|Algebraic Techniques in 60 Seconds|Math|s
xhRlxhQCm54|Inverse Functions Explained in 60 Seconds|Math|s`,
  Space: `
e-P5IFTqB98|Black Holes Explained|Kurzgesagt
0FH9cgRhQ-k|The Largest Black Hole in the Universe|Kurzgesagt
udFxKZRyQt4|Neutron Stars|Kurzgesagt
sNhhvQGsMEc|The Fermi Paradox|Kurzgesagt
libKVRa01L8|Solar System|National Geographic
0rHUDWjR5gg|Introduction to Astronomy|CrashCourse
qAqpG2jnyig|The Sun|CrashCourse
Nxxb7bxLXiA|telescope|Space`,
  "Human body": `
lXfEK8G8CUI|The Immune System Explained|Kurzgesagt
PSRJfaAYkW4|How does your immune system work|TED-Ed
ruM4Xxhx32U|How the heart actually pumps blood|TED-Ed
uBGl2BujkPQ|Introduction to Anatomy|CrashCourse
qPix_X-9t7E|The Nervous System|CrashCourse
X9ZZ6tcxArI|The Heart|CrashCourse
foLf5Bi9qXs|How does caffeine keep us awake|TED-Ed
Og5xAdC8EUI|What happens every day when your body digests|TED-Ed
eM2VWspRpfk|A walk through the stages of sleep|TED`,
  Psychology: `
vo4pMVb0R6M|Intro to Psychology|CrashCourse
bSycdIx-C48|How We Make Memories|CrashCourse
rMHus-0wFSo|To Sleep Perchance to Dream|CrashCourse
gedoSfZvBgE|The benefits of a good night's sleep|TED-Ed
yOgAbKJGrTA|How memories form and how we lose them|TED-Ed
2W85Dwxx218|Why do we dream|TED-Ed
UBVV8pch1dM|The Science of Thinking|Veritasium
A3L6OZdnVWE|How sound can hack your memory while you sleep|TED`,
  History: `
dHSQAEam2yc|WW1 Oversimplified Part 1|OverSimplified
Mun1dKkc_As|WW1 Oversimplified Part 2|OverSimplified
8qRZcXIODNU|The French Revolution|OverSimplified
I79TpDe3t2g|The Cold War|OverSimplified
_uk_6vfqwTA|WW2|OverSimplified
gzALIXcY4pg|The American Revolution|OverSimplified
tsxmyL7TUJg|The American Civil War|OverSimplified
Yocja_N5s1I|The Agricultural Revolution|CrashCourse
sohXPx_XZ6Y|Mesopotamia|CrashCourse
rNu8XDBSn10|United Kingdom Great Britain England|CGP Grey
xuCn8ux2gbs|history of the entire world|bill wurtz`,
  Economics: `
g9aDizJpd_s|Supply and Demand|CrashCourse
3ez10ADR_gM|Intro to Economics|CrashCourse
N-2mF0rGgUQ|EconMovies Indiana Jones|Jacob Clifford
sLkUlcsBy0g|Supply and Demand|Jacob Clifford
YuLWX9vcQBo|Double Shifts in Supply and Demand|Jacob Clifford
kuD5QPBcMVM|Shifting Supply and Demand|Jacob Clifford
LwLh6ax0zTE|Demand and Supply|Jacob Clifford
_dNIDo8UFSc|Money Market and FED Tools|Jacob Clifford
PHe0bXAIuk0|How The Economic Machine Works|Ray Dalio`,
  Coding: `
rf60MejMz3E|Recursion in 100 Seconds|Fireship
x7X9w_GIm1s|Python in 100 Seconds|Fireship
DHjqpvDnNGE|JavaScript in 100 Seconds|Fireship
hwP7WQkmECE|Git Explained in 100 Seconds|Fireship
zsjvFFKOm3c|SQL Explained in 100 Seconds|Fireship
zQnBQ4tB3ZA|TypeScript in 100 Seconds|Fireship
RvYYCGs45L4|JavaScript Promise in 100 Seconds|Fireship
ok-plXXHlWw|HTML in 100 Seconds|Fireship
OEV8gHsKqL4|CSS in 100 Seconds|Fireship
Tn6-PIqc4UM|React in 100 Seconds|Fireship
Gjnup-PuquQ|Docker in 100 Seconds|Fireship
rrB13utjYV4|Linux in 100 Seconds|Fireship
aircAruvnKk|what is a neural network|3Blue1Brown
sDv4f4s2SB8|Gradient Descent|StatQuest
O5nskjZ_GoI|Early Computing|CrashCourse`,
  Engineering: `
dX9CGRZwD-w|How are Microchips Made|Branch Education
5f2xOxRGKqk|SSD Store Data|Branch Education
wCu9W9xNwtI|Manual Transmission|Learn Engineering
UchitHGF4n8|Transformer|Learn Engineering
AQqyGNOP_3o|Induction Motor|Learn Engineering
ZSkB3zrU8T4|How car engine works|Engine
_82EnD3EZ1o|How a 4-Cylinder Engine Works|Engine|s`,
  English: `
a1Wb305mP3E|How to Write a Thesis Statement|English
WiKgk7ichCI|How to Write a Thesis Statement in Two Minutes|English
th-zyfvwDdI|How to use a semicolon|TED-Ed
GHnl1O3NGJk|Comma story|TED-Ed
ptM7FzyjtRk|Oxford Comma|TED-Ed
Hhk4N9A0oCA|What makes a hero|TED-Ed
MSYw502dJNY|How and Why We Read|CrashCourse`,
  "Study skills": `
E7CwqNHn_Ns|Taking Notes|CrashCourse
SZbdK5-xB4g|Memory|CrashCourse
4N--zj3zhTs|How Sleep Unlocks the Power of the Brain|TED
f2O6mQkFiiw|How to practice effectively|TED-Ed
MMmOLN5zBLY|The benefits of a bilingual brain|TED-Ed
arj7oStGLkU|Inside the mind of a master procrastinator|TED
kZ1i2ZPjxXU|Can you beat her 3 biology questions|LearnSeek|s
iiHGrpaXHFE|When your friend didn't study|LearnSeek|s
U7LgdDL1E4c|I studied for six hours|LearnSeek|s`,
};

export const FEED_VIDEOS: FeedVideo[] = SUBJECTS.flatMap((subject) =>
  RAW[subject].trim().split("\n").map((line) => {
    const [id, title, creator, s] = line.split("|");
    return { id, subject, title, creator, short: s === "s" };
  }));
