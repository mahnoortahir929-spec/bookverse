export const CATEGORIES = [
  {
    slug: 'romance',
    name: 'Romance',
    description: 'Timeless courtships, contemporary love stories, historical dramas, and tender portraits of human devotion across eras.',
    accent_color: '#8E4A49',
    display_order: 1
  },
  {
    slug: 'fantasy',
    name: 'Fantasy',
    description: 'Mythic realms, enchanted journeys, folklore, dark marvels, and imaginative epics built beyond the boundaries of the map.',
    accent_color: '#5C4D7D',
    display_order: 2
  },
  {
    slug: 'mystery',
    name: 'Mystery',
    description: 'Classic detective investigations, locked-room puzzles, sharp-eyed sleuths, and literary whodunits steeped in intrigue.',
    accent_color: '#34525B',
    display_order: 3
  },
  {
    slug: 'thriller',
    name: 'Thriller',
    description: 'High-stakes espionage, psychological suspense, relentless conspiracies, and taut page-turners built on tension.',
    accent_color: '#6B362C',
    display_order: 4
  },
  {
    slug: 'self-help',
    name: 'Self-Help',
    description: 'Stoic reflections, habit craft, clarity of mind, intentional living, and enduring guides to personal growth.',
    accent_color: '#4F6D4A',
    display_order: 5
  },
  {
    slug: 'science-fiction',
    name: 'Science Fiction',
    description: 'Speculative futures, voyages across space and time, artificial intelligence, dystopian warnings, and scientific wonder.',
    accent_color: '#2F5674',
    display_order: 6
  },
  {
    slug: 'classics',
    name: 'Classics',
    description: 'Enduring literary masterworks and public-domain cornerstones that continue to shape world literature.',
    accent_color: '#84643E',
    display_order: 7
  },
  {
    slug: 'horror',
    name: 'Horror',
    description: 'Gothic castles, supernatural hauntings, uncanny tales, and psychological dread drawn from shadow and folklore.',
    accent_color: '#43383E',
    display_order: 8
  },
  {
    slug: 'business-finance',
    name: 'Business & Finance',
    description: 'Foundational economics, entrepreneurship, strategic thinking, investing wisdom, and the art of leadership.',
    accent_color: '#6E5A38',
    display_order: 9
  },
  {
    slug: 'biography-memoir',
    name: 'Biography & Memoir',
    description: 'First-hand chronicles, historical lives, courageous testimonies, and intimate portraits of remarkable individuals.',
    accent_color: '#5B6251',
    display_order: 10
  }
];

export const GUTENBERG_ANCHORS = [
  // Category 1: Romance (6)
  { category: 'romance', gutenbergId: 1342, title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, genre: 'Historical Romance', description: 'Elizabeth Bennet and Fitzwilliam Darcy navigate wit, class expectations, and unspoken affection in Regency England.' },
  { category: 'romance', gutenbergId: 1260, title: 'Jane Eyre', author: 'Charlotte Brontë', year: 1847, genre: 'Gothic Romance', description: 'An orphaned governess claims her independence and confronts dark secrets inside Thornfield Hall while falling for Edward Rochester.' },
  { category: 'romance', gutenbergId: 768, title: 'Wuthering Heights', author: 'Emily Brontë', year: 1847, genre: 'Gothic Romance', description: 'On the windswept Yorkshire moors, the tempestuous bond between Catherine Earnshaw and Heathcliff spans two generations.' },
  { category: 'romance', gutenbergId: 161, title: 'Sense and Sensibility', author: 'Jane Austen', year: 1811, genre: 'Regency Romance', description: 'Sisters Elinor and Marianne Dashwood balance restraint and passion while seeking love and security after losing their family estate.' },
  { category: 'romance', gutenbergId: 105, title: 'Persuasion', author: 'Jane Austen', year: 1817, genre: 'Second-Chance Romance', description: 'Years after turning away Captain Wentworth, Anne Elliot discovers whether constancy and growth can restore a lost love.' },
  { category: 'romance', gutenbergId: 158, title: 'Emma', author: 'Jane Austen', year: 1815, genre: 'Classic Romance', description: 'Bright, meddling Emma Woodhouse plays matchmaker in Highbury while overlooking the clearest affection standing beside her.' },

  // Category 2: Fantasy (5)
  { category: 'fantasy', gutenbergId: 11, title: "Alice's Adventures in Wonderland", author: 'Lewis Carroll', year: 1865, genre: 'Portal Fantasy', description: 'Following a hurried White Rabbit underground, Alice encounters curious logic, eccentric royalty, and dreamlike marvels.' },
  { category: 'fantasy', gutenbergId: 55, title: 'The Wonderful Wizard of Oz', author: 'L. Frank Baum', year: 1900, genre: 'Fairy Tale Fantasy', description: 'Swept away by a cyclone to the Land of Oz, Dorothy gathers unlikely companions on the yellow brick road toward the Emerald City.' },
  { category: 'fantasy', gutenbergId: 16, title: 'Peter Pan', author: 'J. M. Barrie', year: 1911, genre: 'Mythic Fantasy', description: 'Wendy and her brothers soar past the stars to Neverland alongside Peter Pan, Tinker Bell, and the relentless Captain Hook.' },
  { category: 'fantasy', gutenbergId: 12, title: 'Through the Looking-Glass', author: 'Lewis Carroll', year: 1871, genre: 'Whimsical Fantasy', description: 'Stepping beyond the parlor mirror, Alice crosses a living chessboard inhabited by poetic creatures and inverted riddles.' },
  { category: 'fantasy', gutenbergId: 325, title: 'Phantastes', author: 'George MacDonald', year: 1858, genre: 'High Fantasy', description: 'On his twenty-first birthday, Anodos enters Fairy Land—an allegorical forest of enchanted knights, shadows, and transformation.' },

  // Category 3: Mystery (5)
  { category: 'mystery', gutenbergId: 1661, title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', year: 1892, genre: 'Detective Fiction', description: 'Twelve celebrated cases showcasing Sherlock Holmes and Dr. Watson as they unravel deception across Victorian London.' },
  { category: 'mystery', gutenbergId: 2852, title: 'The Hound of the Baskervilles', author: 'Arthur Conan Doyle', year: 1902, genre: 'Gothic Mystery', description: 'An ancestral curse and a spectral beast haunt Dartmoor until Sherlock Holmes arrives to separate superstition from crime.' },
  { category: 'mystery', gutenbergId: 244, title: 'A Study in Scarlet', author: 'Arthur Conan Doyle', year: 1887, genre: 'Classic Whodunit', description: 'The first meeting of Holmes and Watson opens with a baffling London murder whose origins stretch across the American frontier.' },
  { category: 'mystery', gutenbergId: 863, title: 'The Mysterious Affair at Styles', author: 'Agatha Christie', year: 1920, genre: 'Golden Age Mystery', description: 'In Agatha Christie’s debut novel, detective Hercule Poirot investigates the poisoning of a wealthy heiress at a country manor.' },
  { category: 'mystery', gutenbergId: 155, title: 'The Moonstone', author: 'Wilkie Collins', year: 1868, genre: 'Victorian Mystery', description: 'When a prized Indian diamond vanishes from an English country house, multiple narrators piece together the truth.' },

  // Category 4: Thriller (5)
  { category: 'thriller', gutenbergId: 558, title: 'The Thirty-Nine Steps', author: 'John Buchan', year: 1915, genre: 'Espionage Thriller', description: 'Wrongly accused of murder, Richard Hannay flees across the Scottish Highlands while racing to expose a foreign plot.' },
  { category: 'thriller', gutenbergId: 974, title: 'The Secret Agent', author: 'Joseph Conrad', year: 1907, genre: 'Political Thriller', description: 'A double agent caught in London’s shadowy political underworld faces escalating pressure from both handlers and conscience.' },
  { category: 'thriller', gutenbergId: 2360, title: 'The Riddle of the Sands', author: 'Erskine Childers', year: 1903, genre: 'Spy Thriller', description: 'Two Englishmen sailing the treacherous Frisian coast uncover a hidden naval conspiracy threatening Britain.' },
  { category: 'thriller', gutenbergId: 1695, title: 'The Man Who Was Thursday', author: 'G. K. Chesterton', year: 1908, genre: 'Psychological Thriller', description: 'An undercover poet infiltrates a secret council of anarchists named after days of the week—where no one is who they appear to be.' },
  { category: 'thriller', gutenbergId: 1184, title: 'The Count of Monte Cristo', author: 'Alexandre Dumas', year: 1844, genre: 'Revenge Thriller', description: 'Betrayed and imprisoned for fourteen years, Edmond Dantès escapes to orchestrate an intricate reckoning against his enemies.' },

  // Category 5: Self-Help (5)
  { category: 'self-help', gutenbergId: 2680, title: 'Meditations', author: 'Marcus Aurelius', year: 180, genre: 'Stoic Philosophy', description: 'Private journals of a Roman emperor offering timeless counsel on equanimity, duty, clarity, and resilience under adversity.' },
  { category: 'self-help', gutenbergId: 4507, title: 'As a Man Thinketh', author: 'James Allen', year: 1903, genre: 'Mindset & Habits', description: 'A concise classic examining how disciplined thought shapes character, daily habits, serenity, and personal destiny.' },
  { category: 'self-help', gutenbergId: 16643, title: 'Self-Reliance', author: 'Ralph Waldo Emerson', year: 1841, genre: 'Personal Growth', description: 'Emerson’s luminous essay calling readers to trust their own judgment, cultivate integrity, and resist hollow conformity.' },
  { category: 'self-help', gutenbergId: 2274, title: 'How to Live on 24 Hours a Day', author: 'Arnold Bennett', year: 1910, genre: 'Productivity', description: 'A witty, practical guide to reclaiming spare hours each morning and evening for reading, reflection, and meaningful growth.' },
  { category: 'self-help', gutenbergId: 45109, title: 'The Enchiridion', author: 'Epictetus', year: 135, genre: 'Stoic Practice', description: 'A pocket manual on distinguishing what lies within our control from what does not—foundational guidance for calm living.' },

  // Category 6: Science Fiction (5)
  { category: 'science-fiction', gutenbergId: 35, title: 'The Time Machine', author: 'H. G. Wells', year: 1895, genre: 'Time Travel', description: 'A Victorian inventor journeys hundreds of thousands of years ahead to witness the fragile twilight of human civilization.' },
  { category: 'science-fiction', gutenbergId: 36, title: 'The War of the Worlds', author: 'H. G. Wells', year: 1898, genre: 'Alien Invasion', description: 'Towering Martian tripods descend on southern England in one of the earliest and most gripping accounts of first contact.' },
  { category: 'science-fiction', gutenbergId: 164, title: 'Twenty Thousand Leagues Under the Sea', author: 'Jules Verne', year: 1870, genre: 'Scientific Adventure', description: 'Aboard Captain Nemo’s electric submarine Nautilus, Professor Aronnax traverses uncharted trenches and sunken wonders.' },
  { category: 'science-fiction', gutenbergId: 5230, title: 'The Invisible Man', author: 'H. G. Wells', year: 1897, genre: 'Sci-Fi Thriller', description: 'A brilliant scientist achieves optical invisibility only to discover the isolating and dangerous toll of unbounded power.' },
  { category: 'science-fiction', gutenbergId: 18857, title: 'Journey to the Center of the Earth', author: 'Jules Verne', year: 1864, genre: 'Expedition Sci-Fi', description: 'Guided by an encrypted Icelandic manuscript, explorers descend into a subterranean realm of prehistoric seas and marvels.' },

  // Category 7: Classics (12)
  { category: 'classics', gutenbergId: 2701, title: 'Moby-Dick', author: 'Herman Melville', year: 1851, genre: 'Epic Novel', description: 'Sailor Ishmael voyages aboard the Pequod as Captain Ahab pursues an obsessive reckoning with the great white whale.' },
  { category: 'classics', gutenbergId: 64317, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', year: 1925, genre: 'American Classic', description: 'Amid the glittering estates of 1920s Long Island, Jay Gatsby chases an elusive dream of reinvention and lost love.' },
  { category: 'classics', gutenbergId: 1400, title: 'Great Expectations', author: 'Charles Dickens', year: 1861, genre: 'Bildungsroman', description: 'Young Pip rises from a blacksmith’s forge into London society, learning the true measure of gratitude and gentlemanly character.' },
  { category: 'classics', gutenbergId: 98, title: 'A Tale of Two Cities', author: 'Charles Dickens', year: 1859, genre: 'Historical Classic', description: 'Set between London and revolutionary Paris, a sweeping story of resurrection, sacrifice, and justice amid turmoil.' },
  { category: 'classics', gutenbergId: 2554, title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', year: 1866, genre: 'Psychological Classic', description: 'Impoverished former student Raskolnikov wrestles with guilt, morality, and redemption on the streets of St. Petersburg.' },
  { category: 'classics', gutenbergId: 174, title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', year: 1890, genre: 'Philosophical Novel', description: 'A gilded youth stays untouched by age and excess while a hidden portrait bears every mark of his moral decline.' },
  { category: 'classics', gutenbergId: 514, title: 'Little Women', author: 'Louisa May Alcott', year: 1868, genre: 'Coming-of-Age', description: 'The four March sisters—Meg, Jo, Beth, and Amy—grow toward independence, art, and family devotion in New England.' },
  { category: 'classics', gutenbergId: 1727, title: 'The Odyssey', author: 'Homer', year: -700, genre: 'Ancient Epic', description: 'For ten perilous years after Troy falls, Odysseus navigates gods, sirens, and seas to return home to Ithaca.' },
  { category: 'classics', gutenbergId: 25344, title: 'The Scarlet Letter', author: 'Nathaniel Hawthorne', year: 1850, genre: 'Historical Classic', description: 'In Puritan Boston, Hester Prynne transforms a symbol of public shame into quiet dignity and moral courage.' },
  { category: 'classics', gutenbergId: 120, title: 'Treasure Island', author: 'Robert Louis Stevenson', year: 1883, genre: 'Adventure Classic', description: 'A tavern map launches young Jim Hawkins onto the high seas alongside the unforgettable pirate Long John Silver.' },
  { category: 'classics', gutenbergId: 76, title: 'Adventures of Huckleberry Finn', author: 'Mark Twain', year: 1884, genre: 'American Classic', description: 'Huck and Jim drift down the Mississippi River in a sharp, humane reckoning with freedom and conscience.' },
  { category: 'classics', gutenbergId: 219, title: 'Heart of Darkness', author: 'Joseph Conrad', year: 1899, genre: 'Modernist Novella', description: 'Steamboat captain Marlow travels upriver into the colonial interior, confronting ambition and moral shadow.' },

  // Category 8: Horror (6)
  { category: 'horror', gutenbergId: 345, title: 'Dracula', author: 'Bram Stoker', year: 1897, genre: 'Gothic Horror', description: 'Told through letters and journals, Jonathan Harker and Professor Van Helsing confront an ancient vampire spreading across London.' },
  { category: 'horror', gutenbergId: 84, title: 'Frankenstein', author: 'Mary Shelley', year: 1818, genre: 'Gothic Science Horror', description: 'Victor Frankenstein gives life to a sentient creature—and faces tragic reckoning when creation meets abandonment.' },
  { category: 'horror', gutenbergId: 43, title: 'The Strange Case of Dr. Jekyll and Mr. Hyde', author: 'Robert Louis Stevenson', year: 1886, genre: 'Psychological Horror', description: 'A respected London physician experiments with separating human virtue from impulse, unleashing a terrifying alter ego.' },
  { category: 'horror', gutenbergId: 209, title: 'The Turn of the Screw', author: 'Henry James', year: 1898, genre: 'Ghost Story', description: 'A governess sent to a secluded country estate becomes convinced that restless apparitions threaten the two children in her care.' },
  { category: 'horror', gutenbergId: 10007, title: 'Carmilla', author: 'Sheridan Le Fanu', year: 1872, genre: 'Vampire Gothic', description: 'A young woman living in a lonely Styrian schloss welcomes a mysterious guest whose nocturnal visits grow increasingly uncanny.' },
  { category: 'horror', gutenbergId: 41, title: 'The Legend of Sleepy Hollow', author: 'Washington Irving', year: 1820, genre: 'Supernatural Folklore', description: 'Schoolmaster Ichabod Crane contends with local rivalry and the haunting rider of a quiet Hudson Valley glen.' },

  // Category 9: Business & Finance (5)
  { category: 'business-finance', gutenbergId: 132, title: 'The Art of War', author: 'Sun Tzu', year: -500, genre: 'Strategy & Leadership', description: 'A foundational treatise on strategic positioning, preparation, adaptability, and disciplined leadership.' },
  { category: 'business-finance', gutenbergId: 3300, title: 'The Wealth of Nations', author: 'Adam Smith', year: 1776, genre: 'Economics', description: 'The landmark inquiry into division of labor, trade, pricing, and the economic engines that build lasting prosperity.' },
  { category: 'business-finance', gutenbergId: 6435, title: 'The Principles of Scientific Management', author: 'Frederick Winslow Taylor', year: 1911, genre: 'Operations & Management', description: 'An influential early study on workflow efficiency, measurement, productivity, and modern organizational design.' },
  { category: 'business-finance', gutenbergId: 59844, title: 'The Science of Getting Rich', author: 'Wallace D. Wattles', year: 1910, genre: 'Wealth Mindset', description: 'An early twentieth-century classic framing wealth creation around value, focused effort, and constructive enterprise.' },
  { category: 'business-finance', gutenbergId: 1232, title: 'The Prince', author: 'Niccolò Machiavelli', year: 1532, genre: 'Leadership & Statecraft', description: 'An unsentimental examination of power, decisive governance, alliances, and organizational survival.' },

  // Category 10: Biography & Memoir (5)
  { category: 'biography-memoir', gutenbergId: 23, title: 'Narrative of the Life of Frederick Douglass', author: 'Frederick Douglass', year: 1845, genre: 'Autobiography', description: 'Frederick Douglass’s searing first-person account of literacy, perseverance, and the fight for human freedom.' },
  { category: 'biography-memoir', gutenbergId: 20203, title: 'The Autobiography of Benjamin Franklin', author: 'Benjamin Franklin', year: 1791, genre: 'Autobiography', description: 'The candid self-portrait of a printer, inventor, diplomat, and lifelong learner reflecting on craft and civic virtue.' },
  { category: 'biography-memoir', gutenbergId: 45631, title: 'Twelve Years a Slave', author: 'Solomon Northup', year: 1853, genre: 'Historical Memoir', description: 'Solomon Northup’s unflinching testimony of abduction, endurance, and eventual restoration to freedom.' },
  { category: 'biography-memoir', gutenbergId: 2376, title: 'Up from Slavery', author: 'Booker T. Washington', year: 1901, genre: 'Autobiography', description: 'Booker T. Washington chronicles his path from emancipation to founding the Tuskegee Institute.' },
  { category: 'biography-memoir', gutenbergId: 2397, title: 'The Story of My Life', author: 'Helen Keller', year: 1903, genre: 'Inspirational Memoir', description: 'Helen Keller recounts discovering language with teacher Anne Sullivan and embracing literature and advocacy.' }
];

export const CATEGORY_QUERIES = {
  romance: [
    { q: 'subject:"contemporary romance" language:eng', genre: 'Contemporary Romance' },
    { q: 'subject:"historical romance" language:eng', genre: 'Historical Romance' },
    { q: 'subject:"young adult romance" language:eng', genre: 'Young Adult Romance' },
    { q: 'subject:"romance fiction" language:eng', genre: 'Romantic Fiction' },
    { q: 'subject:"love stories" language:eng', genre: 'Emotional Love Story' }
  ],
  fantasy: [
    { q: 'subject:"epic fantasy" language:eng', genre: 'Epic Fantasy' },
    { q: 'subject:"dark fantasy" language:eng', genre: 'Dark Fantasy' },
    { q: 'subject:"urban fantasy" language:eng', genre: 'Urban Fantasy' },
    { q: 'subject:"high fantasy" language:eng', genre: 'High Fantasy' },
    { q: 'subject:"mythology fiction" language:eng', genre: 'Mythic Fantasy' },
    { q: 'subject:"magic fantasy" language:eng', genre: 'Magical Adventure' }
  ],
  mystery: [
    { q: 'subject:"detective fiction" language:eng', genre: 'Detective Fiction' },
    { q: 'subject:"cozy mystery" language:eng', genre: 'Cozy Mystery' },
    { q: 'subject:"murder mystery" language:eng', genre: 'Crime Mystery' },
    { q: 'subject:"whodunit" language:eng', genre: 'Whodunit' },
    { q: 'subject:"police procedural" language:eng', genre: 'Investigation' },
    { q: 'subject:"mystery fiction" language:eng', genre: 'Classic Mystery' }
  ],
  thriller: [
    { q: 'subject:"psychological thriller" language:eng', genre: 'Psychological Thriller' },
    { q: 'subject:"suspense fiction" language:eng', genre: 'Suspense' },
    { q: 'subject:"spy thriller" language:eng', genre: 'Espionage Thriller' },
    { q: 'subject:"legal thriller" language:eng', genre: 'Crime Thriller' },
    { q: 'subject:"domestic thriller" language:eng', genre: 'Domestic Thriller' },
    { q: 'subject:"action thriller" language:eng', genre: 'Action Thriller' }
  ],
  'self-help': [
    { q: 'subject:"self-help" language:eng', genre: 'Personal Development' },
    { q: 'subject:"personal growth" language:eng', genre: 'Personal Growth' },
    { q: 'subject:"productivity" language:eng', genre: 'Productivity' },
    { q: 'subject:"habits" self-improvement language:eng', genre: 'Habits & Mindset' },
    { q: 'subject:"mindfulness" language:eng', genre: 'Mindfulness' },
    { q: 'subject:"communication skills" language:eng', genre: 'Communication' }
  ],
  'science-fiction': [
    { q: 'subject:"space opera" language:eng', genre: 'Space Exploration' },
    { q: 'subject:"dystopian fiction" language:eng', genre: 'Dystopian Fiction' },
    { q: 'subject:"cyberpunk" language:eng', genre: 'AI & Technology' },
    { q: 'subject:"time travel" fiction language:eng', genre: 'Time Travel' },
    { q: 'subject:"hard science fiction" language:eng', genre: 'Hard Science Fiction' },
    { q: 'subject:"science fiction" language:eng', genre: 'Speculative Fiction' }
  ],
  classics: [
    { q: 'subject:"classic literature" language:eng', genre: 'Classic Literature' },
    { q: 'subject:"19th century fiction" language:eng', genre: '19th-Century Novel' },
    { q: 'subject:"english literature" classic novel language:eng', genre: 'Literary Classic' },
    { q: 'subject:"russian literature" novel language:eng', genre: 'World Classic' },
    { q: 'subject:"american literature" classic novel language:eng', genre: 'American Classic' },
    { q: 'subject:"french literature" classic novel language:eng', genre: 'European Classic' }
  ],
  horror: [
    { q: 'subject:"gothic horror" language:eng', genre: 'Gothic Horror' },
    { q: 'subject:"supernatural fiction" language:eng', genre: 'Supernatural Horror' },
    { q: 'subject:"ghost stories" language:eng', genre: 'Paranormal Fiction' },
    { q: 'subject:"psychological horror" language:eng', genre: 'Psychological Horror' },
    { q: 'subject:"vampire fiction" language:eng', genre: 'Dark Fiction' },
    { q: 'subject:"horror fiction" language:eng', genre: 'Horror Fiction' }
  ],
  'business-finance': [
    { q: 'subject:"entrepreneurship" language:eng', genre: 'Entrepreneurship' },
    { q: 'subject:"personal finance" language:eng', genre: 'Personal Finance' },
    { q: 'subject:"investing" stock market language:eng', genre: 'Investing' },
    { q: 'subject:"business management" language:eng', genre: 'Business Management' },
    { q: 'subject:"marketing strategy" language:eng', genre: 'Marketing' },
    { q: 'subject:"leadership" business language:eng', genre: 'Leadership' },
    { q: 'subject:"economics" language:eng', genre: 'Economics' }
  ],
  'biography-memoir': [
    { q: 'subject:"memoir" language:eng', genre: 'Memoir' },
    { q: 'subject:"autobiography" language:eng', genre: 'Autobiography' },
    { q: 'subject:"biography" history language:eng', genre: 'Historical Biography' },
    { q: 'subject:"biographies" leadership language:eng', genre: 'Inspirational Life' },
    { q: 'subject:"biography" science language:eng', genre: 'Scientific Biography' },
    { q: 'subject:"biography" literature language:eng', genre: 'Literary Biography' }
  ]
};
