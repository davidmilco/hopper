import type {
  ChainNode,
  ChainStep,
  ConnectionCheckResult,
  DataProvider,
  FilterMode,
  HintSuggestion,
  MediaItem,
  PersonItem,
} from '../types';

interface DemoCredit {
  mediaId: string;
  personId: string;
  role?: string;
}

const DEMO_MEDIA: MediaItem[] = [
  { kind: 'media', id: 'movie:27205', tmdbId: 27205, mediaType: 'movie', title: 'Inception', year: '2010', accentColor: '#3b82f6' },
  { kind: 'media', id: 'movie:155', tmdbId: 155, mediaType: 'movie', title: 'The Dark Knight', year: '2008', accentColor: '#6366f1' },
  { kind: 'media', id: 'movie:872585', tmdbId: 872585, mediaType: 'movie', title: 'Oppenheimer', year: '2023', accentColor: '#f97316' },
  { kind: 'media', id: 'movie:24428', tmdbId: 24428, mediaType: 'movie', title: 'The Avengers', year: '2012', accentColor: '#ef4444' },
  { kind: 'media', id: 'movie:680', tmdbId: 680, mediaType: 'movie', title: 'Pulp Fiction', year: '1994', accentColor: '#eab308' },
  { kind: 'media', id: 'tv:2316', tmdbId: 2316, mediaType: 'tv', title: 'The Office', year: '2005', accentColor: '#0ea5e9' },
  { kind: 'media', id: 'movie:447332', tmdbId: 447332, mediaType: 'movie', title: 'A Quiet Place', year: '2018', accentColor: '#64748b' },
  { kind: 'media', id: 'tv:8592', tmdbId: 8592, mediaType: 'tv', title: 'Parks and Recreation', year: '2009', accentColor: '#22c55e' },
  { kind: 'media', id: 'movie:118340', tmdbId: 118340, mediaType: 'movie', title: 'Guardians of the Galaxy', year: '2014', accentColor: '#a855f7' },
  { kind: 'media', id: 'movie:18785', tmdbId: 18785, mediaType: 'movie', title: 'The Hangover', year: '2009', accentColor: '#f59e0b' },
  { kind: 'media', id: 'tv:1396', tmdbId: 1396, mediaType: 'tv', title: 'Breaking Bad', year: '2008', accentColor: '#16a34a' },
  { kind: 'media', id: 'tv:60059', tmdbId: 60059, mediaType: 'tv', title: 'Better Call Saul', year: '2015', accentColor: '#d97706' },
  { kind: 'media', id: 'tv:82856', tmdbId: 82856, mediaType: 'tv', title: 'The Mandalorian', year: '2019', accentColor: '#0284c7' },
  { kind: 'media', id: 'tv:100088', tmdbId: 100088, mediaType: 'tv', title: 'The Last of Us', year: '2023', accentColor: '#65a30d' },
  { kind: 'media', id: 'tv:1399', tmdbId: 1399, mediaType: 'tv', title: 'Game of Thrones', year: '2011', accentColor: '#dc2626' },
  { kind: 'media', id: 'movie:120', tmdbId: 120, mediaType: 'movie', title: 'The Lord of the Rings: The Fellowship of the Ring', year: '2001', accentColor: '#ca8a04' },
  { kind: 'media', id: 'movie:603', tmdbId: 603, mediaType: 'movie', title: 'The Matrix', year: '1999', accentColor: '#10b981' },
  { kind: 'media', id: 'movie:245891', tmdbId: 245891, mediaType: 'movie', title: 'John Wick', year: '2014', accentColor: '#8b5cf6' },
  { kind: 'media', id: 'movie:557', tmdbId: 557, mediaType: 'movie', title: 'Spider-Man', year: '2002', accentColor: '#ef4444' },
  { kind: 'media', id: 'movie:244786', tmdbId: 244786, mediaType: 'movie', title: 'Whiplash', year: '2014', accentColor: '#f59e0b' },
  { kind: 'media', id: 'movie:361743', tmdbId: 361743, mediaType: 'movie', title: 'Top Gun: Maverick', year: '2022', accentColor: '#ea580c' },
  { kind: 'media', id: 'tv:1104', tmdbId: 1104, mediaType: 'tv', title: 'Mad Men', year: '2007', accentColor: '#b91c1c' },
  { kind: 'media', id: 'tv:66732', tmdbId: 66732, mediaType: 'tv', title: 'Stranger Things', year: '2016', accentColor: '#e11d48' },
  { kind: 'media', id: 'movie:438631', tmdbId: 438631, mediaType: 'movie', title: 'Dune', year: '2021', accentColor: '#d97706' },
  { kind: 'media', id: 'tv:85552', tmdbId: 85552, mediaType: 'tv', title: 'Euphoria', year: '2019', accentColor: '#c026d3' },
  { kind: 'media', id: 'tv:95396', tmdbId: 95396, mediaType: 'tv', title: 'Severance', year: '2022', accentColor: '#0d9488' },
  { kind: 'media', id: 'movie:414906', tmdbId: 414906, mediaType: 'movie', title: 'The Batman', year: '2022', accentColor: '#dc2626' },
  { kind: 'media', id: 'movie:157336', tmdbId: 157336, mediaType: 'movie', title: 'Interstellar', year: '2014', accentColor: '#2563eb' },
  { kind: 'media', id: 'movie:286217', tmdbId: 286217, mediaType: 'movie', title: 'The Martian', year: '2015', accentColor: '#ea580c' },
  { kind: 'media', id: 'movie:546554', tmdbId: 546554, mediaType: 'movie', title: 'Knives Out', year: '2019', accentColor: '#b45309' },
  { kind: 'media', id: 'movie:106646', tmdbId: 106646, mediaType: 'movie', title: 'The Wolf of Wall Street', year: '2013', accentColor: '#eab308' },
  { kind: 'media', id: 'movie:346698', tmdbId: 346698, mediaType: 'movie', title: 'Barbie', year: '2023', accentColor: '#ec4899' },
  { kind: 'media', id: 'tv:4589', tmdbId: 4589, mediaType: 'tv', title: 'Arrested Development', year: '2003', accentColor: '#f59e0b' },
  { kind: 'media', id: 'tv:69740', tmdbId: 69740, mediaType: 'tv', title: 'Ozark', year: '2017', accentColor: '#0369a1' },
  { kind: 'media', id: 'movie:8363', tmdbId: 8363, mediaType: 'movie', title: 'Superbad', year: '2007', accentColor: '#ef4444' },
  { kind: 'media', id: 'movie:313369', tmdbId: 313369, mediaType: 'movie', title: 'La La Land', year: '2016', accentColor: '#7c3aed' },
  { kind: 'media', id: 'movie:278', tmdbId: 278, mediaType: 'movie', title: 'The Shawshank Redemption', year: '1994', accentColor: '#475569' },
  { kind: 'media', id: 'movie:489', tmdbId: 489, mediaType: 'movie', title: 'Good Will Hunting', year: '1997', accentColor: '#059669' },
];

const DEMO_PEOPLE: PersonItem[] = [
  { kind: 'person', id: 'person:6193', tmdbId: 6193, name: 'Leonardo DiCaprio', knownFor: 'Inception, The Wolf of Wall Street' },
  { kind: 'person', id: 'person:24045', tmdbId: 24045, name: 'Joseph Gordon-Levitt', knownFor: 'Inception, Knives Out' },
  { kind: 'person', id: 'person:2524', tmdbId: 2524, name: 'Tom Hardy', knownFor: 'Inception' },
  { kind: 'person', id: 'person:2037', tmdbId: 2037, name: 'Cillian Murphy', knownFor: 'Oppenheimer, Inception, The Dark Knight' },
  { kind: 'person', id: 'person:3895', tmdbId: 3895, name: 'Michael Caine', knownFor: 'The Dark Knight, Inception, Interstellar' },
  { kind: 'person', id: 'person:3894', tmdbId: 3894, name: 'Christian Bale', knownFor: 'The Dark Knight' },
  { kind: 'person', id: 'person:1810', tmdbId: 1810, name: 'Heath Ledger', knownFor: 'The Dark Knight' },
  { kind: 'person', id: 'person:64', tmdbId: 64, name: 'Gary Oldman', knownFor: 'The Dark Knight, Oppenheimer' },
  { kind: 'person', id: 'person:192', tmdbId: 192, name: 'Morgan Freeman', knownFor: 'The Shawshank Redemption, The Dark Knight' },
  { kind: 'person', id: 'person:5081', tmdbId: 5081, name: 'Emily Blunt', knownFor: 'Oppenheimer, A Quiet Place' },
  { kind: 'person', id: 'person:1892', tmdbId: 1892, name: 'Matt Damon', knownFor: 'Good Will Hunting, The Martian, Oppenheimer' },
  { kind: 'person', id: 'person:3223', tmdbId: 3223, name: 'Robert Downey Jr.', knownFor: 'The Avengers, Oppenheimer' },
  { kind: 'person', id: 'person:1373737', tmdbId: 1373737, name: 'Florence Pugh', knownFor: 'Oppenheimer' },
  { kind: 'person', id: 'person:1893', tmdbId: 1893, name: 'Casey Affleck', knownFor: 'Good Will Hunting, Interstellar, Oppenheimer' },
  { kind: 'person', id: 'person:16828', tmdbId: 16828, name: 'Chris Evans', knownFor: 'The Avengers, Knives Out' },
  { kind: 'person', id: 'person:1245', tmdbId: 1245, name: 'Scarlett Johansson', knownFor: 'The Avengers' },
  { kind: 'person', id: 'person:2231', tmdbId: 2231, name: 'Samuel L. Jackson', knownFor: 'Pulp Fiction, The Avengers' },
  { kind: 'person', id: 'person:8891', tmdbId: 8891, name: 'John Travolta', knownFor: 'Pulp Fiction' },
  { kind: 'person', id: 'person:139', tmdbId: 139, name: 'Uma Thurman', knownFor: 'Pulp Fiction' },
  { kind: 'person', id: 'person:62', tmdbId: 62, name: 'Bruce Willis', knownFor: 'Pulp Fiction' },
  { kind: 'person', id: 'person:4495', tmdbId: 4495, name: 'Steve Carell', knownFor: 'The Office' },
  { kind: 'person', id: 'person:17697', tmdbId: 17697, name: 'John Krasinski', knownFor: 'The Office, A Quiet Place' },
  { kind: 'person', id: 'person:11678', tmdbId: 11678, name: 'Rainn Wilson', knownFor: 'The Office' },
  { kind: 'person', id: 'person:27105', tmdbId: 27105, name: 'Ed Helms', knownFor: 'The Office, The Hangover' },
  { kind: 'person', id: 'person:23659', tmdbId: 23659, name: 'Will Ferrell', knownFor: 'Barbie, The Office' },
  { kind: 'person', id: 'person:17605', tmdbId: 17605, name: 'Idris Elba', knownFor: 'The Office' },
  { kind: 'person', id: 'person:56322', tmdbId: 56322, name: 'Amy Poehler', knownFor: 'Parks and Recreation' },
  { kind: 'person', id: 'person:51663', tmdbId: 51663, name: 'Rashida Jones', knownFor: 'The Office, Parks and Recreation' },
  { kind: 'person', id: 'person:17039', tmdbId: 17039, name: 'Nick Offerman', knownFor: 'Parks and Recreation, The Last of Us' },
  { kind: 'person', id: 'person:73457', tmdbId: 73457, name: 'Chris Pratt', knownFor: 'Parks and Recreation, Guardians of the Galaxy' },
  { kind: 'person', id: 'person:36801', tmdbId: 36801, name: 'Adam Scott', knownFor: 'Parks and Recreation, Severance' },
  { kind: 'person', id: 'person:8691', tmdbId: 8691, name: 'Zoe Saldaña', knownFor: 'Guardians of the Galaxy' },
  { kind: 'person', id: 'person:543530', tmdbId: 543530, name: 'Dave Bautista', knownFor: 'Guardians of the Galaxy, Dune' },
  { kind: 'person', id: 'person:51329', tmdbId: 51329, name: 'Bradley Cooper', knownFor: 'The Hangover, Guardians of the Galaxy' },
  { kind: 'person', id: 'person:58225', tmdbId: 58225, name: 'Zach Galifianakis', knownFor: 'The Hangover' },
  { kind: 'person', id: 'person:17419', tmdbId: 17419, name: 'Bryan Cranston', knownFor: 'Breaking Bad, Better Call Saul' },
  { kind: 'person', id: 'person:84497', tmdbId: 84497, name: 'Aaron Paul', knownFor: 'Breaking Bad, Better Call Saul' },
  { kind: 'person', id: 'person:59410', tmdbId: 59410, name: 'Bob Odenkirk', knownFor: 'Breaking Bad, Better Call Saul' },
  { kind: 'person', id: 'person:4808', tmdbId: 4808, name: 'Giancarlo Esposito', knownFor: 'Breaking Bad, The Mandalorian' },
  { kind: 'person', id: 'person:783', tmdbId: 783, name: 'Jonathan Banks', knownFor: 'Breaking Bad, Better Call Saul' },
  { kind: 'person', id: 'person:1253360', tmdbId: 1253360, name: 'Pedro Pascal', knownFor: 'The Mandalorian, The Last of Us, Game of Thrones' },
  { kind: 'person', id: 'person:1674162', tmdbId: 1674162, name: 'Bella Ramsey', knownFor: 'The Last of Us, Game of Thrones' },
  { kind: 'person', id: 'person:22970', tmdbId: 22970, name: 'Peter Dinklage', knownFor: 'Game of Thrones' },
  { kind: 'person', id: 'person:48', tmdbId: 48, name: 'Sean Bean', knownFor: 'Game of Thrones, Lord of the Rings, The Martian' },
  { kind: 'person', id: 'person:109', tmdbId: 109, name: 'Elijah Wood', knownFor: 'The Lord of the Rings' },
  { kind: 'person', id: 'person:1327', tmdbId: 1327, name: 'Ian McKellen', knownFor: 'The Lord of the Rings' },
  { kind: 'person', id: 'person:1328', tmdbId: 1328, name: 'Sean Astin', knownFor: 'The Lord of the Rings, Stranger Things' },
  { kind: 'person', id: 'person:1331', tmdbId: 1331, name: 'Hugo Weaving', knownFor: 'The Matrix, The Lord of the Rings' },
  { kind: 'person', id: 'person:6384', tmdbId: 6384, name: 'Keanu Reeves', knownFor: 'The Matrix, John Wick' },
  { kind: 'person', id: 'person:2975', tmdbId: 2975, name: 'Laurence Fishburne', knownFor: 'The Matrix' },
  { kind: 'person', id: 'person:5293', tmdbId: 5293, name: 'Willem Dafoe', knownFor: 'Spider-Man, John Wick' },
  { kind: 'person', id: 'person:2219', tmdbId: 2219, name: 'Tobey Maguire', knownFor: 'Spider-Man' },
  { kind: 'person', id: 'person:18999', tmdbId: 18999, name: 'J.K. Simmons', knownFor: 'Spider-Man, Whiplash, La La Land' },
  { kind: 'person', id: 'person:996701', tmdbId: 996701, name: 'Miles Teller', knownFor: 'Whiplash, Top Gun: Maverick' },
  { kind: 'person', id: 'person:500', tmdbId: 500, name: 'Tom Cruise', knownFor: 'Top Gun: Maverick' },
  { kind: 'person', id: 'person:65717', tmdbId: 65717, name: 'Jon Hamm', knownFor: 'Mad Men, Top Gun: Maverick' },
  { kind: 'person', id: 'person:32798', tmdbId: 32798, name: 'Elisabeth Moss', knownFor: 'Mad Men' },
  { kind: 'person', id: 'person:1920', tmdbId: 1920, name: 'Winona Ryder', knownFor: 'Stranger Things' },
  { kind: 'person', id: 'person:35029', tmdbId: 35029, name: 'David Harbour', knownFor: 'Stranger Things' },
  { kind: 'person', id: 'person:1356210', tmdbId: 1356210, name: 'Millie Bobby Brown', knownFor: 'Stranger Things' },
  { kind: 'person', id: 'person:1190668', tmdbId: 1190668, name: 'Timothée Chalamet', knownFor: 'Dune, Interstellar' },
  { kind: 'person', id: 'person:505710', tmdbId: 505710, name: 'Zendaya', knownFor: 'Dune, Euphoria' },
  { kind: 'person', id: 'person:1640', tmdbId: 1640, name: 'Stellan Skarsgård', knownFor: 'Dune, Good Will Hunting' },
  { kind: 'person', id: 'person:1241', tmdbId: 1241, name: 'John Turturro', knownFor: 'Severance, The Batman' },
  { kind: 'person', id: 'person:11288', tmdbId: 11288, name: 'Robert Pattinson', knownFor: 'The Batman' },
  { kind: 'person', id: 'person:37153', tmdbId: 37153, name: 'Zoë Kravitz', knownFor: 'The Batman' },
  { kind: 'person', id: 'person:10297', tmdbId: 10297, name: 'Matthew McConaughey', knownFor: 'Interstellar, The Wolf of Wall Street' },
  { kind: 'person', id: 'person:83002', tmdbId: 83002, name: 'Jessica Chastain', knownFor: 'Interstellar, The Martian' },
  { kind: 'person', id: 'person:1813', tmdbId: 1813, name: 'Anne Hathaway', knownFor: 'Interstellar' },
  { kind: 'person', id: 'person:8784', tmdbId: 8784, name: 'Daniel Craig', knownFor: 'Knives Out' },
  { kind: 'person', id: 'person:224513', tmdbId: 224513, name: 'Ana de Armas', knownFor: 'Knives Out' },
  { kind: 'person', id: 'person:21007', tmdbId: 21007, name: 'Jonah Hill', knownFor: 'Superbad, The Wolf of Wall Street' },
  { kind: 'person', id: 'person:234352', tmdbId: 234352, name: 'Margot Robbie', knownFor: 'Barbie, The Wolf of Wall Street' },
  { kind: 'person', id: 'person:30614', tmdbId: 30614, name: 'Ryan Gosling', knownFor: 'Barbie, La La Land' },
  { kind: 'person', id: 'person:39995', tmdbId: 39995, name: 'Michael Cera', knownFor: 'Superbad, Arrested Development, Barbie' },
  { kind: 'person', id: 'person:23532', tmdbId: 23532, name: 'Jason Bateman', knownFor: 'Arrested Development, Ozark' },
  { kind: 'person', id: 'person:54693', tmdbId: 54693, name: 'Emma Stone', knownFor: 'Superbad, La La Land' },
  { kind: 'person', id: 'person:504', tmdbId: 504, name: 'Tim Robbins', knownFor: 'The Shawshank Redemption' },
  { kind: 'person', id: 'person:2157', tmdbId: 2157, name: 'Robin Williams', knownFor: 'Good Will Hunting' },
  { kind: 'person', id: 'person:880', tmdbId: 880, name: 'Ben Affleck', knownFor: 'Good Will Hunting' },
];

const DEMO_CREDITS: DemoCredit[] = [
  // Inception
  { mediaId: 'movie:27205', personId: 'person:6193', role: 'Dom Cobb' },
  { mediaId: 'movie:27205', personId: 'person:24045', role: 'Arthur' },
  { mediaId: 'movie:27205', personId: 'person:2524', role: 'Eames' },
  { mediaId: 'movie:27205', personId: 'person:2037', role: 'Robert Fischer' },
  { mediaId: 'movie:27205', personId: 'person:3895', role: 'Miles' },
  // The Dark Knight
  { mediaId: 'movie:155', personId: 'person:3894', role: 'Bruce Wayne' },
  { mediaId: 'movie:155', personId: 'person:1810', role: 'Joker' },
  { mediaId: 'movie:155', personId: 'person:3895', role: 'Alfred Pennyworth' },
  { mediaId: 'movie:155', personId: 'person:64', role: 'Jim Gordon' },
  { mediaId: 'movie:155', personId: 'person:192', role: 'Lucius Fox' },
  { mediaId: 'movie:155', personId: 'person:2037', role: 'Scarecrow' },
  // Oppenheimer
  { mediaId: 'movie:872585', personId: 'person:2037', role: 'J. Robert Oppenheimer' },
  { mediaId: 'movie:872585', personId: 'person:5081', role: 'Kitty Oppenheimer' },
  { mediaId: 'movie:872585', personId: 'person:1892', role: 'Leslie Groves' },
  { mediaId: 'movie:872585', personId: 'person:3223', role: 'Lewis Strauss' },
  { mediaId: 'movie:872585', personId: 'person:1373737', role: 'Jean Tatlock' },
  { mediaId: 'movie:872585', personId: 'person:64', role: 'Harry S. Truman' },
  { mediaId: 'movie:872585', personId: 'person:1893', role: 'Boris Pash' },
  // The Avengers
  { mediaId: 'movie:24428', personId: 'person:3223', role: 'Tony Stark / Iron Man' },
  { mediaId: 'movie:24428', personId: 'person:16828', role: 'Steve Rogers / Captain America' },
  { mediaId: 'movie:24428', personId: 'person:1245', role: 'Natasha Romanoff' },
  { mediaId: 'movie:24428', personId: 'person:2231', role: 'Nick Fury' },
  // Pulp Fiction
  { mediaId: 'movie:680', personId: 'person:8891', role: 'Vincent Vega' },
  { mediaId: 'movie:680', personId: 'person:2231', role: 'Jules Winnfield' },
  { mediaId: 'movie:680', personId: 'person:139', role: 'Mia Wallace' },
  { mediaId: 'movie:680', personId: 'person:62', role: 'Butch Coolidge' },
  // The Office
  { mediaId: 'tv:2316', personId: 'person:4495', role: 'Michael Scott' },
  { mediaId: 'tv:2316', personId: 'person:17697', role: 'Jim Halpert' },
  { mediaId: 'tv:2316', personId: 'person:11678', role: 'Dwight Schrute' },
  { mediaId: 'tv:2316', personId: 'person:27105', role: 'Andy Bernard' },
  { mediaId: 'tv:2316', personId: 'person:23659', role: 'Deangelo Vickers' },
  { mediaId: 'tv:2316', personId: 'person:17605', role: 'Charles Miner' },
  { mediaId: 'tv:2316', personId: 'person:51663', role: 'Karen Filippelli' },
  // A Quiet Place
  { mediaId: 'movie:447332', personId: 'person:5081', role: 'Evelyn Abbott' },
  { mediaId: 'movie:447332', personId: 'person:17697', role: 'Lee Abbott' },
  // Parks and Recreation
  { mediaId: 'tv:8592', personId: 'person:56322', role: 'Leslie Knope' },
  { mediaId: 'tv:8592', personId: 'person:51663', role: 'Ann Perkins' },
  { mediaId: 'tv:8592', personId: 'person:17039', role: 'Ron Swanson' },
  { mediaId: 'tv:8592', personId: 'person:73457', role: 'Andy Dwyer' },
  { mediaId: 'tv:8592', personId: 'person:36801', role: 'Ben Wyatt' },
  // Guardians of the Galaxy
  { mediaId: 'movie:118340', personId: 'person:73457', role: 'Peter Quill / Star-Lord' },
  { mediaId: 'movie:118340', personId: 'person:8691', role: 'Gamora' },
  { mediaId: 'movie:118340', personId: 'person:543530', role: 'Drax' },
  { mediaId: 'movie:118340', personId: 'person:51329', role: 'Rocket (voice)' },
  // The Hangover
  { mediaId: 'movie:18785', personId: 'person:51329', role: 'Phil Wenneck' },
  { mediaId: 'movie:18785', personId: 'person:27105', role: 'Stu Price' },
  { mediaId: 'movie:18785', personId: 'person:58225', role: 'Alan Garner' },
  // Breaking Bad
  { mediaId: 'tv:1396', personId: 'person:17419', role: 'Walter White' },
  { mediaId: 'tv:1396', personId: 'person:84497', role: 'Jesse Pinkman' },
  { mediaId: 'tv:1396', personId: 'person:59410', role: 'Saul Goodman' },
  { mediaId: 'tv:1396', personId: 'person:4808', role: 'Gus Fring' },
  { mediaId: 'tv:1396', personId: 'person:783', role: 'Mike Ehrmantraut' },
  // Better Call Saul
  { mediaId: 'tv:60059', personId: 'person:59410', role: 'Jimmy McGill' },
  { mediaId: 'tv:60059', personId: 'person:783', role: 'Mike Ehrmantraut' },
  { mediaId: 'tv:60059', personId: 'person:4808', role: 'Gus Fring' },
  { mediaId: 'tv:60059', personId: 'person:17419', role: 'Walter White' },
  { mediaId: 'tv:60059', personId: 'person:84497', role: 'Jesse Pinkman' },
  // The Mandalorian
  { mediaId: 'tv:82856', personId: 'person:1253360', role: 'Din Djarin' },
  { mediaId: 'tv:82856', personId: 'person:4808', role: 'Moff Gideon' },
  // The Last of Us
  { mediaId: 'tv:100088', personId: 'person:1253360', role: 'Joel Miller' },
  { mediaId: 'tv:100088', personId: 'person:1674162', role: 'Ellie' },
  { mediaId: 'tv:100088', personId: 'person:17039', role: 'Bill' },
  // Game of Thrones
  { mediaId: 'tv:1399', personId: 'person:22970', role: 'Tyrion Lannister' },
  { mediaId: 'tv:1399', personId: 'person:1253360', role: 'Oberyn Martell' },
  { mediaId: 'tv:1399', personId: 'person:48', role: 'Ned Stark' },
  { mediaId: 'tv:1399', personId: 'person:1674162', role: 'Lyanna Mormont' },
  // Fellowship of the Ring
  { mediaId: 'movie:120', personId: 'person:109', role: 'Frodo Baggins' },
  { mediaId: 'movie:120', personId: 'person:1327', role: 'Gandalf' },
  { mediaId: 'movie:120', personId: 'person:1328', role: 'Samwise Gamgee' },
  { mediaId: 'movie:120', personId: 'person:48', role: 'Boromir' },
  { mediaId: 'movie:120', personId: 'person:1331', role: 'Elrond' },
  // The Matrix
  { mediaId: 'movie:603', personId: 'person:6384', role: 'Neo' },
  { mediaId: 'movie:603', personId: 'person:2975', role: 'Morpheus' },
  { mediaId: 'movie:603', personId: 'person:1331', role: 'Agent Smith' },
  // John Wick
  { mediaId: 'movie:245891', personId: 'person:6384', role: 'John Wick' },
  { mediaId: 'movie:245891', personId: 'person:5293', role: 'Marcus' },
  // Spider-Man
  { mediaId: 'movie:557', personId: 'person:2219', role: 'Peter Parker' },
  { mediaId: 'movie:557', personId: 'person:5293', role: 'Norman Osborn / Green Goblin' },
  { mediaId: 'movie:557', personId: 'person:18999', role: 'J. Jonah Jameson' },
  // Whiplash
  { mediaId: 'movie:244786', personId: 'person:996701', role: 'Andrew Neiman' },
  { mediaId: 'movie:244786', personId: 'person:18999', role: 'Terence Fletcher' },
  // Top Gun: Maverick
  { mediaId: 'movie:361743', personId: 'person:500', role: 'Pete "Maverick" Mitchell' },
  { mediaId: 'movie:361743', personId: 'person:996701', role: 'Bradley "Rooster" Bradshaw' },
  { mediaId: 'movie:361743', personId: 'person:65717', role: 'Beau "Cyclone" Simpson' },
  // Mad Men
  { mediaId: 'tv:1104', personId: 'person:65717', role: 'Don Draper' },
  { mediaId: 'tv:1104', personId: 'person:32798', role: 'Peggy Olson' },
  // Stranger Things
  { mediaId: 'tv:66732', personId: 'person:1920', role: 'Joyce Byers' },
  { mediaId: 'tv:66732', personId: 'person:35029', role: 'Jim Hopper' },
  { mediaId: 'tv:66732', personId: 'person:1356210', role: 'Eleven' },
  { mediaId: 'tv:66732', personId: 'person:1328', role: 'Bob Newby' },
  // Dune
  { mediaId: 'movie:438631', personId: 'person:1190668', role: 'Paul Atreides' },
  { mediaId: 'movie:438631', personId: 'person:505710', role: 'Chani' },
  { mediaId: 'movie:438631', personId: 'person:543530', role: 'Glossu Rabban' },
  { mediaId: 'movie:438631', personId: 'person:1640', role: 'Baron Harkonnen' },
  // Euphoria
  { mediaId: 'tv:85552', personId: 'person:505710', role: 'Rue Bennett' },
  // Severance
  { mediaId: 'tv:95396', personId: 'person:36801', role: 'Mark Scout' },
  { mediaId: 'tv:95396', personId: 'person:1241', role: 'Irving Bailiff' },
  // The Batman
  { mediaId: 'movie:414906', personId: 'person:11288', role: 'Bruce Wayne / Batman' },
  { mediaId: 'movie:414906', personId: 'person:37153', role: 'Selina Kyle' },
  { mediaId: 'movie:414906', personId: 'person:1241', role: 'Carmine Falcone' },
  // Interstellar
  { mediaId: 'movie:157336', personId: 'person:10297', role: 'Cooper' },
  { mediaId: 'movie:157336', personId: 'person:1813', role: 'Amelia Brand' },
  { mediaId: 'movie:157336', personId: 'person:83002', role: 'Murphy Cooper' },
  { mediaId: 'movie:157336', personId: 'person:3895', role: 'Professor Brand' },
  { mediaId: 'movie:157336', personId: 'person:1892', role: 'Dr. Mann' },
  { mediaId: 'movie:157336', personId: 'person:1190668', role: 'Tom Cooper' },
  { mediaId: 'movie:157336', personId: 'person:1893', role: 'Adult Tom' },
  // The Martian
  { mediaId: 'movie:286217', personId: 'person:1892', role: 'Mark Watney' },
  { mediaId: 'movie:286217', personId: 'person:83002', role: 'Melissa Lewis' },
  { mediaId: 'movie:286217', personId: 'person:48', role: 'Mitch Henderson' },
  // Knives Out
  { mediaId: 'movie:546554', personId: 'person:8784', role: 'Benoit Blanc' },
  { mediaId: 'movie:546554', personId: 'person:16828', role: 'Ransom Drysdale' },
  { mediaId: 'movie:546554', personId: 'person:224513', role: 'Marta Cabrera' },
  { mediaId: 'movie:546554', personId: 'person:24045', role: 'Detective Hardrock (voice)' },
  // The Wolf of Wall Street
  { mediaId: 'movie:106646', personId: 'person:6193', role: 'Jordan Belfort' },
  { mediaId: 'movie:106646', personId: 'person:21007', role: 'Donnie Azoff' },
  { mediaId: 'movie:106646', personId: 'person:234352', role: 'Naomi Lapaglia' },
  { mediaId: 'movie:106646', personId: 'person:10297', role: 'Mark Hanna' },
  // Barbie
  { mediaId: 'movie:346698', personId: 'person:234352', role: 'Barbie' },
  { mediaId: 'movie:346698', personId: 'person:30614', role: 'Ken' },
  { mediaId: 'movie:346698', personId: 'person:23659', role: 'CEO of Mattel' },
  { mediaId: 'movie:346698', personId: 'person:39995', role: 'Allan' },
  // Arrested Development
  { mediaId: 'tv:4589', personId: 'person:23532', role: 'Michael Bluth' },
  { mediaId: 'tv:4589', personId: 'person:39995', role: 'George Michael Bluth' },
  // Ozark
  { mediaId: 'tv:69740', personId: 'person:23532', role: 'Marty Byrde' },
  // Superbad
  { mediaId: 'movie:8363', personId: 'person:21007', role: 'Seth' },
  { mediaId: 'movie:8363', personId: 'person:39995', role: 'Evan' },
  { mediaId: 'movie:8363', personId: 'person:54693', role: 'Jules' },
  // La La Land
  { mediaId: 'movie:313369', personId: 'person:30614', role: 'Sebastian' },
  { mediaId: 'movie:313369', personId: 'person:54693', role: 'Mia' },
  { mediaId: 'movie:313369', personId: 'person:18999', role: 'Bill' },
  // The Shawshank Redemption
  { mediaId: 'movie:278', personId: 'person:504', role: 'Andy Dufresne' },
  { mediaId: 'movie:278', personId: 'person:192', role: 'Red' },
  // Good Will Hunting
  { mediaId: 'movie:489', personId: 'person:1892', role: 'Will Hunting' },
  { mediaId: 'movie:489', personId: 'person:2157', role: 'Sean Maguire' },
  { mediaId: 'movie:489', personId: 'person:880', role: 'Chuckie Sullivan' },
  { mediaId: 'movie:489', personId: 'person:1640', role: 'Gerald Lambeau' },
  { mediaId: 'movie:489', personId: 'person:1893', role: 'Morgan O\'Mally' },
];

const mediaById = new Map(DEMO_MEDIA.map((m) => [m.id, m]));
const personById = new Map(DEMO_PEOPLE.map((p) => [p.id, p]));

const creditMap = new Map<string, string>();
const mediaToPeople = new Map<string, string[]>();
const personToMedia = new Map<string, string[]>();

for (const c of DEMO_CREDITS) {
  creditMap.set(`${c.mediaId}|${c.personId}`, c.role ?? '');
  if (!mediaToPeople.has(c.mediaId)) mediaToPeople.set(c.mediaId, []);
  mediaToPeople.get(c.mediaId)!.push(c.personId);
  if (!personToMedia.has(c.personId)) personToMedia.set(c.personId, []);
  personToMedia.get(c.personId)!.push(c.mediaId);
}

function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shortestHops(startMediaId: string, endMediaId: string): number {
  if (startMediaId === endMediaId) return 0;
  const visited = new Set<string>([startMediaId]);
  const queue: Array<{ id: string; depth: number }> = [{ id: startMediaId, depth: 0 }];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const isMedia = !curr.id.startsWith('person:');
    const neighbors = isMedia
      ? (mediaToPeople.get(curr.id) ?? [])
      : (personToMedia.get(curr.id) ?? []);

    for (const next of neighbors) {
      if (next === endMediaId) return (curr.depth + 1) / 2;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push({ id: next, depth: curr.depth + 1 });
      }
    }
  }
  return Infinity;
}

export const demoProvider: DataProvider = {
  mode: 'demo',

  async getPair(filter: FilterMode, seed?: string): Promise<[MediaItem, MediaItem]> {
    const pool = DEMO_MEDIA.filter((m) => filter === 'all' || m.mediaType === filter);
    const rng = seed ? seededRandom(seed) : Math.random;

    // Prefer pairs that are 2–4 hops apart so puzzles are genuinely fun
    for (let attempt = 0; attempt < 60; attempt++) {
      const a = pool[Math.floor(rng() * pool.length)];
      const b = pool[Math.floor(rng() * pool.length)];
      if (a.id === b.id) continue;
      const dist = shortestHops(a.id, b.id);
      if (dist >= 2 && dist <= 5) {
        return [a, b];
      }
    }

    // Fallback: any two distinct connected titles
    for (let attempt = 0; attempt < 60; attempt++) {
      const a = pool[Math.floor(rng() * pool.length)];
      const b = pool[Math.floor(rng() * pool.length)];
      if (a.id !== b.id && shortestHops(a.id, b.id) < Infinity) {
        return [a, b];
      }
    }
    return [pool[0], pool[1]];
  },

  async searchPeople(query: string): Promise<PersonItem[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return DEMO_PEOPLE.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
  },

  async searchRolesInMedia(media: MediaItem, query: string): Promise<PersonItem[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const ids = mediaToPeople.get(media.id) ?? [];
    const matches: PersonItem[] = [];
    for (const pid of ids) {
      const role = creditMap.get(`${media.id}|${pid}`) ?? '';
      if (role && role.toLowerCase().includes(q)) {
        const person = personById.get(pid);
        if (person) {
          matches.push({ ...person, matchedCharacter: role });
        }
      }
      if (matches.length >= 8) break;
    }
    return matches;
  },

  async searchMedia(query: string): Promise<MediaItem[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return DEMO_MEDIA.filter((m) => m.title.toLowerCase().includes(q)).slice(0, 8);
  },

  async checkConnection(a: ChainNode, b: ChainNode): Promise<ConnectionCheckResult> {
    if (a.kind === b.kind) return { connected: false };
    const media = a.kind === 'media' ? a : b;
    const person = a.kind === 'person' ? a : b;
    const key = `${media.id}|${person.id}`;
    if (creditMap.has(key)) {
      return { connected: true, role: creditMap.get(key) || undefined };
    }
    return { connected: false };
  },

  async getHints(node: ChainNode, excludeIds: Set<string>): Promise<HintSuggestion[]> {
    if (node.kind === 'media') {
      const ids = (mediaToPeople.get(node.id) ?? []).filter((id) => !excludeIds.has(id));
      return ids
        .slice(0, 3)
        .map((id) => personById.get(id)!)
        .filter(Boolean)
        .map((p) => ({ label: p.name, sublabel: creditMap.get(`${node.id}|${p.id}`) }));
    } else {
      const ids = (personToMedia.get(node.id) ?? []).filter((id) => !excludeIds.has(id));
      return ids
        .slice(0, 3)
        .map((id) => mediaById.get(id)!)
        .filter(Boolean)
        .map((m) => ({ label: m.title, sublabel: `${m.mediaType === 'tv' ? 'TV' : 'Film'} · ${m.year}` }));
    }
  },

  async findBotPath(start: MediaItem, end: MediaItem): Promise<ChainStep[] | null> {
    if (start.id === end.id) return [{ node: start }];
    const parent = new Map<string, string | null>([[start.id, null]]);
    const queue: string[] = [start.id];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === end.id) break;
      const isMedia = !curr.startsWith('person:');
      const neighbors = isMedia
        ? (mediaToPeople.get(curr) ?? [])
        : (personToMedia.get(curr) ?? []);

      for (const next of neighbors) {
        if (!parent.has(next)) {
          parent.set(next, curr);
          if (next === end.id) {
            queue.length = 0;
            break;
          }
          queue.push(next);
        }
      }
    }

    if (!parent.has(end.id)) return null;

    const ids: string[] = [];
    let cur: string | null | undefined = end.id;
    while (cur) {
      ids.push(cur);
      cur = parent.get(cur);
    }
    ids.reverse();

    const steps: ChainStep[] = [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const node: ChainNode | undefined = id.startsWith('person:')
        ? personById.get(id)
        : mediaById.get(id);
      if (!node) return null;
      let role: string | undefined;
      if (i > 0) {
        const prevId = ids[i - 1];
        const key = id.startsWith('person:') ? `${prevId}|${id}` : `${id}|${prevId}`;
        role = creditMap.get(key) || undefined;
      }
      steps.push({ node, role });
    }
    return steps;
  },
};
