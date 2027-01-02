/* ============================================================================
   js/spellingEngine.js — Starlight Meadows British English Spelling Engine
   10-level word bank (140 words), kid-safe distractor filtering, smart Mix
   Mode pacing (never >2 identical subjects in a row), hint elimination helper,
   syllable/letter HIT! callouts, and isolated per-word mastery stats.
   ============================================================================ */
window.StarlightSpelling = (function () {
  'use strict';

  const SUBJECT_MODES = ['mix', 'math', 'spelling'];

  // Clean set of common everyday English words used to filter Levels 1-5
  // missing-letter distractors so wrong letters never spell another real word.
  const COMMON_WORDS = new Set([
    'ACE', 'ACT', 'ADD', 'AGE', 'AGO', 'AID', 'AIM', 'AIR', 'ALE', 'ALL', 'AND', 'ANT', 'ANY', 'APE', 'ARC', 'ARE', 'ARK', 'ARM', 'ART', 'ASH', 'ASK', 'ATE', 'AWE', 'AXE',
    'BAD', 'BAG', 'BAN', 'BAR', 'BAT', 'BAY', 'BED', 'BEE', 'BEG', 'BET', 'BIB', 'BID', 'BIG', 'BIN', 'BIT', 'BOA', 'BOB', 'BOG', 'BOO', 'BOP', 'BOW', 'BOX', 'BOY', 'BUD', 'BUG', 'BUN', 'BUS', 'BUT', 'BUY', 'BYE',
    'CAB', 'CAD', 'CAM', 'CAN', 'CAP', 'CAR', 'CAT', 'CAW', 'COB', 'COD', 'COG', 'CON', 'COO', 'COP', 'COT', 'COW', 'COY', 'CRY', 'CUB', 'CUD', 'CUE', 'CUP', 'CUR', 'CUT',
    'DAB', 'DAD', 'DAM', 'DAN', 'DAY', 'DEN', 'DEW', 'DIB', 'DID', 'DIE', 'DIG', 'DIM', 'DIN', 'DIP', 'DOC', 'DOE', 'DOG', 'DON', 'DOT', 'DRY', 'DUB', 'DUD', 'DUE', 'DUG', 'DUN', 'DYE',
    'EAR', 'EAT', 'EBB', 'EEL', 'EGG', 'EGO', 'ELF', 'ELK', 'ELM', 'EMU', 'END', 'ERA', 'EVE', 'EWE', 'EYE',
    'FAB', 'FAD', 'FAN', 'FAR', 'FAT', 'FAX', 'FED', 'FEE', 'FEN', 'FEW', 'FIB', 'FIG', 'FIN', 'FIR', 'FIT', 'FIX', 'FLU', 'FLY', 'FOB', 'FOE', 'FOG', 'FOP', 'FOR', 'FOX', 'FRY', 'FUN', 'FUR',
    'GAB', 'GAG', 'GAL', 'GAP', 'GAS', 'GEL', 'GEM', 'GET', 'GIG', 'GIN', 'GNU', 'GOB', 'GOD', 'GOT', 'GUM', 'GUN', 'GUT', 'GUY', 'GYM',
    'HAD', 'HAG', 'HAM', 'HAP', 'HAS', 'HAT', 'HAW', 'HAY', 'HEM', 'HEN', 'HER', 'HEW', 'HEX', 'HEY', 'HID', 'HIM', 'HIP', 'HIS', 'HIT', 'HOB', 'HOD', 'HOG', 'HOP', 'HOT', 'HOW', 'HUB', 'HUE', 'HUG', 'HUM', 'HUT',
    'ICE', 'ICY', 'ILL', 'IMP', 'INK', 'INN', 'ION', 'IRE', 'IRK', 'IVY',
    'JAB', 'JAG', 'JAM', 'JAR', 'JAW', 'JAY', 'JET', 'JIG', 'JOB', 'JOG', 'JOT', 'JOY', 'JUG', 'JUT',
    'KEG', 'KEN', 'KEY', 'KID', 'KIN', 'KIT',
    'LAB', 'LAC', 'LAD', 'LAG', 'LAP', 'LAW', 'LAX', 'LAY', 'LEA', 'LED', 'LEE', 'LEG', 'LET', 'LID', 'LIE', 'LIP', 'LIT', 'LOB', 'LOG', 'LOP', 'LOT', 'LOW', 'LUG', 'LYE',
    'MAD', 'MAG', 'MAN', 'MAP', 'MAR', 'MAT', 'MAW', 'MAX', 'MAY', 'MEN', 'MET', 'MEW', 'MID', 'MIX', 'MOB', 'MOD', 'MOM', 'MOO', 'MOP', 'MOW', 'MUD', 'MUG', 'MUM',
    'NAB', 'NAG', 'NAP', 'NAY', 'NET', 'NEW', 'NIB', 'NIL', 'NIP', 'NIT', 'NOB', 'NOD', 'NOR', 'NOT', 'NOW', 'NUB', 'NUN', 'NUT',
    'OAF', 'OAK', 'OAR', 'OAT', 'ODD', 'ODE', 'OFF', 'OFT', 'OHM', 'OIL', 'OLD', 'ONE', 'OPT', 'ORB', 'ORE', 'OUR', 'OUT', 'OVA', 'OWE', 'OWL', 'OWN',
    'PAD', 'PAL', 'PAN', 'PAP', 'PAR', 'PAT', 'PAW', 'PAY', 'PEA', 'PEG', 'PEN', 'PEP', 'PER', 'PET', 'PEW', 'PIE', 'PIG', 'PIN', 'PIP', 'PIT', 'PLY', 'POD', 'POI', 'POP', 'POT', 'POW', 'PRO', 'PRY', 'PUB', 'PUG', 'PUN', 'PUP', 'PUS', 'PUT',
    'RAD', 'RAG', 'RAM', 'RAN', 'RAP', 'RAT', 'RAW', 'RAY', 'RED', 'REF', 'REP', 'RIB', 'RID', 'RIG', 'RIM', 'RIP', 'ROB', 'ROD', 'ROE', 'ROT', 'ROW', 'RUB', 'RUE', 'RUG', 'RUM', 'RUN', 'RUT', 'RYE',
    'SAC', 'SAD', 'SAG', 'SAP', 'SAT', 'SAW', 'SAX', 'SAY', 'SEA', 'SEE', 'SET', 'SEW', 'SHE', 'SHY', 'SIB', 'SIN', 'SIP', 'SIR', 'SIS', 'SIT', 'SIX', 'SKI', 'SKY', 'SLY', 'SOB', 'SOD', 'SON', 'SOP', 'SOT', 'SOW', 'SOY', 'SPA', 'SPY', 'STY', 'SUB', 'SUE', 'SUM', 'SUN', 'SUP',
    'TAB', 'TAD', 'TAG', 'TAN', 'TAP', 'TAR', 'TAT', 'TAW', 'TAX', 'TEA', 'TED', 'TEE', 'TEN', 'THE', 'THY', 'TIC', 'TIE', 'TIN', 'TIP', 'TOE', 'TOG', 'TOM', 'TON', 'TOO', 'TOP', 'TOT', 'TOW', 'TOY', 'TRY', 'TUB', 'TUG', 'TUN', 'TWO',
    'URN', 'USE',
    'VAN', 'VAT', 'VET', 'VEX', 'VIA', 'VIE', 'VOW',
    'WAD', 'WAG', 'WAN', 'WAR', 'WAS', 'WAX', 'WAY', 'WEB', 'WED', 'WEE', 'WET', 'WHO', 'WHY', 'WIG', 'WIN', 'WIT', 'WOE', 'WOK', 'WON', 'WOO', 'WOW', 'WRY',
    'YAK', 'YAM', 'YAP', 'YAW', 'YEA', 'YEN', 'YEP', 'YES', 'YET', 'YEW', 'YIN', 'YIP', 'YOU', 'YOW', 'YUM',
    'ZAG', 'ZAP', 'ZED', 'ZEE', 'ZEN', 'ZIG', 'ZIP', 'ZIT', 'ZOO',
    // Common 4-6 letter collision guards for Levels 3-5
    'BACK', 'BAIT', 'BAKE', 'BAND', 'BARD', 'BARE', 'BARK', 'BARN', 'BASH', 'BASK', 'BEAK', 'BEAM', 'BEAN', 'BEAR', 'BEAT', 'BEEN', 'BEER', 'BELL', 'BEND', 'BENT', 'BEST', 'BIKE', 'BILL', 'BIND', 'BIRD', 'BITE', 'BLOW', 'BLUE', 'BOAR', 'BOAT', 'BOIL', 'BOLD', 'BOLT', 'BOND', 'BONE', 'BOOK', 'BOOM', 'BOON', 'BOOR', 'BOOT', 'BORE', 'BORN', 'BOSS', 'BOTH', 'BOUT', 'BOWL', 'BRAG', 'BRAY', 'BRED', 'BREW', 'BRIM', 'BROW', 'BUCK', 'BULB', 'BULK', 'BULL', 'BUMP', 'BUNK', 'BUNT', 'BURN', 'BURP', 'BUSH', 'BUSY', 'BUZZ',
    'CAFE', 'CAGE', 'CAKE', 'CALF', 'CALL', 'CALM', 'CAME', 'CAMP', 'CANE', 'CAPE', 'CARD', 'CARE', 'CARP', 'CART', 'CASE', 'CASH', 'CASK', 'CAST', 'CAVE', 'CELL', 'CHAT', 'CHEF', 'CHEW', 'CHIN', 'CHIP', 'CHOP', 'CLAD', 'CLAM', 'CLAN', 'CLAP', 'CLAW', 'CLAY', 'CLIP', 'CLOG', 'CLUB', 'CLUE', 'COAL', 'COAT', 'CODE', 'COIL', 'COIN', 'COKE', 'COLD', 'COLT', 'COMB', 'COME', 'CONE', 'COOK', 'COOL', 'COOP', 'COPE', 'COPY', 'CORD', 'CORE', 'CORK', 'CORN', 'COST', 'COSY', 'COVE', 'CRAB', 'CRAG', 'CRAM', 'CREW', 'CRIB', 'CROP', 'CROW', 'CUBE', 'CUFF', 'CURL', 'CUTE',
    'DAMP', 'DARE', 'DARK', 'DARN', 'DART', 'DASH', 'DATA', 'DATE', 'DAWN', 'DAYS', 'DEAD', 'DEAF', 'DEAL', 'DEAN', 'DEAR', 'DEBT', 'DECK', 'DEED', 'DEEM', 'DEEP', 'DEER', 'DELI', 'DEMO', 'DENT', 'DENY', 'DESK', 'DIAL', 'DICE', 'DIED', 'DIET', 'DIME', 'DINE', 'DING', 'DINT', 'DIRE', 'DIRT', 'DISC', 'DISH', 'DISK', 'DIVE', 'DOCK', 'DOER', 'DOES', 'DOLE', 'DOLL', 'DOME', 'DONE', 'DOOM', 'DOOR', 'DOPE', 'DORM', 'DOSE', 'DOTE', 'DOUR', 'DOVE', 'DOWN', 'DOZE', 'DRAB', 'DRAG', 'DRAM', 'DRAW', 'DRAY', 'DREW', 'DRIP', 'DROP', 'DRUG', 'DRUM', 'DUAL', 'DUCK', 'DUCT', 'DUDE', 'DUEL', 'DUET', 'DUKE', 'DULL', 'DULY', 'DUMP', 'DUNE', 'DUNG', 'DUNK', 'DUSK', 'DUST', 'DUTY',
    'EACH', 'EARL', 'EARN', 'EASE', 'EAST', 'EASY', 'EAVE', 'ECHO', 'EDDY', 'EDGE', 'EDIT', 'EELS', 'ELSE', 'EMIT', 'ENDS', 'ENVY', 'EPIC', 'EURO', 'EVEN', 'EVER', 'EVIL', 'EXAM', 'EXIT', 'EYED',
    'FACE', 'FACT', 'FADE', 'FAIL', 'FAIN', 'FAIR', 'FAKE', 'FALL', 'FAME', 'FANG', 'FARE', 'FARM', 'FAST', 'FATE', 'FAWN', 'FEAR', 'FEAT', 'FEED', 'FEEL', 'FEET', 'FELL', 'FELT', 'FEND', 'FERN', 'FEST', 'FEUD', 'FILE', 'FILL', 'FILM', 'FIND', 'FINE', 'FINK', 'FIRE', 'FIRM', 'FISH', 'FIST', 'FIVE', 'FIZZ', 'FLAG', 'FLAK', 'FLAN', 'FLAP', 'FLAT', 'FLAW', 'FLAX', 'FLAY', 'FLEA', 'FLED', 'FLEE', 'FLEW', 'FLEX', 'FLIP', 'FLIT', 'FLOE', 'FLOG', 'FLOP', 'FLOW', 'FLUB', 'FLUE', 'FLUX', 'FOAL', 'FOAM', 'FOBS', 'FOES', 'FOGY', 'FOIL', 'FOLD', 'FOLK', 'FOND', 'FONT', 'FOOD', 'FOOL', 'FOOT', 'FORD', 'FORE', 'FORK', 'FORM', 'FORT', 'FOUL', 'FOUR', 'FOWL', 'FRAY', 'FREE', 'FRET', 'FROG', 'FROM', 'FUEL', 'FULL', 'FUME', 'FUND', 'FUNK', 'FURL', 'FURY', 'FUSE', 'FUSS', 'FUZZ',
    'GAIN', 'GAIT', 'GALA', 'GALE', 'GALL', 'GAME', 'GANG', 'GAPE', 'GARB', 'GASH', 'GASP', 'GATE', 'GAVE', 'GAWK', 'GAZE', 'GEAR', 'GEEK', 'GELD', 'GELS', 'GENE', 'GENT', 'GERM', 'GIFT', 'GILD', 'GILL', 'GILT', 'GIRD', 'GIRL', 'GIST', 'GIVE', 'GLAD', 'GLEE', 'GLEN', 'GLIB', 'GLOB', 'GLOM', 'GLOP', 'GLOW', 'GLUE', 'GLUM', 'GLUT', 'GNAT', 'GNAW', 'GOAD', 'GOAL', 'GOAT', 'GOBS', 'GOLD', 'GOLF', 'GONE', 'GONG', 'GOOD', 'GOOF', 'GOON', 'GOOP', 'GORE', 'GORY', 'GOSH', 'GOTH', 'GOUT', 'GOWN', 'GRAB', 'GRAD', 'GRAM', 'GRAY', 'GREW', 'GREY', 'GRID', 'GRIM', 'GRIN', 'GRIP', 'GRIT', 'GROG', 'GROW', 'GRUB', 'GULF', 'GULL', 'GULP', 'GUNK', 'GURU', 'GUSH', 'GUST', 'GUYS', 'GYRO',
    'HACK', 'HAIL', 'HAIR', 'HAKE', 'HALE', 'HALF', 'HALL', 'HALO', 'HALT', 'HAND', 'HANG', 'HANK', 'HARD', 'HARE', 'HARK', 'HARM', 'HARP', 'HASH', 'HASP', 'HAST', 'HATE', 'HATH', 'HAUL', 'HAVE', 'HAWK', 'HAZE', 'HAZY', 'HEAD', 'HEAL', 'HEAP', 'HEAR', 'HEAT', 'HEED', 'HEEL', 'HEFT', 'HEIR', 'HELD', 'HELM', 'HELP', 'HEMP', 'HERB', 'HERD', 'HERE', 'HERO', 'HERS', 'HEWN', 'HICK', 'HIDE', 'HIGH', 'HIKE', 'HILL', 'HILT', 'HIND', 'HINT', 'HIRE', 'HISS', 'HIVE', 'HOAX', 'HOBO', 'HOCK', 'HOED', 'HOLD', 'HOLE', 'HOLY', 'HOME', 'HONE', 'HONK', 'HOOD', 'HOOF', 'HOOK', 'HOOP', 'HOOT', 'HOPE', 'HORN', 'HOSE', 'HOST', 'HOUR', 'HOVE', 'HOWL', 'HUFF', 'HUGE', 'HULA', 'HULK', 'HULL', 'HUMP', 'HUNG', 'HUNK', 'HUNT', 'HURL', 'HURT', 'HUSH', 'HUSK', 'HYMN',
    'LAND', 'LANE', 'LARK', 'LASH', 'LASS', 'LAST', 'LATE', 'LATH', 'LAUD', 'LAVA', 'LAWN', 'LAWS', 'LAZY', 'LEAD', 'LEAF', 'LEAK', 'LEAN', 'LEAP', 'LEEK', 'LEER', 'LEFT', 'LEND', 'LENS', 'LENT', 'LESS', 'LEST', 'LEVY', 'LEWD', 'LIAR', 'LICE', 'LICK', 'LIDO', 'LIED', 'LIEN', 'LIES', 'LIFE', 'LIFT', 'LIKE', 'LILT', 'LILY', 'LIMB', 'LIME', 'LIMP', 'LINE', 'LING', 'LINK', 'LINT', 'LION', 'LISP', 'LIST', 'LITE', 'LIVE', 'LOAD', 'LOAF', 'LOAM', 'LOAN', 'LOBE', 'LOCH', 'LOCK', 'LODE', 'LOFT', 'LOGE', 'LOGO', 'LOIN', 'LONE', 'LONG', 'LOOK', 'LOOM', 'LOON', 'LOOP', 'LOOT', 'LOPE', 'LORD', 'LORE', 'LORN', 'LOSE', 'LOSS', 'LOST', 'LOTH', 'LOTS', 'LOUD', 'LOUT', 'LOVE', 'LUAU', 'LUBE', 'LUCK', 'LUFF', 'LUGE', 'LULL', 'LUMP', 'LUNE', 'LUNG', 'LURE', 'LURK', 'LUSH', 'LUST', 'LUTE', 'LUXE', 'LYNX', 'LYRE',
    'MACE', 'MADE', 'MAGE', 'MAGI', 'MAID', 'MAIL', 'MAIM', 'MAIN', 'MAKE', 'MALE', 'MALL', 'MALT', 'MAMA', 'MANE', 'MANY', 'MARE', 'MARK', 'MARL', 'MARS', 'MART', 'MASH', 'MASK', 'MASS', 'MAST', 'MATE', 'MATH', 'MATT', 'MAUL', 'MAZE', 'MEAD', 'MEAL', 'MEAN', 'MEAT', 'MEEK', 'MEET', 'MELD', 'MELT', 'MEMO', 'MEND', 'MENU', 'MEOW', 'MERE', 'MESA', 'MESH', 'MESS', 'META', 'METE', 'MEWL', 'MICA', 'MICE', 'MIDI', 'MIEN', 'MIFF', 'MIKE', 'MILD', 'MILE', 'MILK', 'MILL', 'MIME', 'MIND', 'MINE', 'MINI', 'MINK', 'MINT', 'MINX', 'MIRE', 'MIRK', 'MISS', 'MIST', 'MITE', 'MITT', 'MOAN', 'MOAT', 'MOCK', 'MODE', 'MOIL', 'MOLD', 'MOLE', 'MOLL', 'MOLT', 'MOME', 'MONK', 'MONO', 'MOOD', 'MOOL', 'MOON', 'MOOR', 'MOOT', 'MOPE', 'MORE', 'MORN', 'MOSS', 'MOST', 'MOTE', 'MOTH', 'MOVE', 'MOWN', 'MUCH', 'MUCK', 'MUFF', 'MULE', 'MULL', 'MUMM', 'MUNG', 'MUON', 'MURK', 'MUSE', 'MUSH', 'MUSK', 'MUST', 'MUTE', 'MUTT', 'MYNA', 'MYTH',
    'RAIN', 'RAKE', 'RAMP', 'RANG', 'RANK', 'RANT', 'RARE', 'RASH', 'RASP', 'RATE', 'RAVE', 'RAZE', 'READ', 'REAL', 'REAM', 'REAP', 'REAR', 'REDO', 'REED', 'REEF', 'REEK', 'REEL', 'REIN', 'RELY', 'REND', 'RENT', 'REST', 'RHEA', 'RICE', 'RICH', 'RICK', 'RIDE', 'RIFE', 'RIFF', 'RIFT', 'RILE', 'RILL', 'RIME', 'RIND', 'RING', 'RINK', 'RIOT', 'RIPE', 'RISE', 'RISK', 'RITE', 'ROAD', 'ROAM', 'ROAN', 'ROAR', 'ROBE', 'ROCK', 'RODE', 'ROIL', 'ROLE', 'ROLL', 'ROMP', 'ROOD', 'ROOF', 'ROOK', 'ROOM', 'ROOT', 'ROPE', 'ROPY', 'ROSE', 'ROSY', 'ROTE', 'ROUT', 'ROVE', 'RUBY', 'RUCK', 'RUDE', 'RUED', 'RUFF', 'RUIN', 'RULE', 'RUMP', 'RUNE', 'RUNG', 'RUNT', 'RUSE', 'RUSH', 'RUSK', 'RUST', 'RUTH',
    'SAIL', 'SAKE', 'SALE', 'SALT', 'SAME', 'SAND', 'SANE', 'SANG', 'SANK', 'SARI', 'SASH', 'SATE', 'SAVE', 'SAWN', 'SCAB', 'SCAD', 'SCAM', 'SCAN', 'SCAR', 'SCAT', 'SCOW', 'SCUD', 'SCUM', 'SEAL', 'SEAM', 'SEAR', 'SEAT', 'SECT', 'SEED', 'SEEK', 'SEEM', 'SEEN', 'SEEP', 'SEER', 'SELF', 'SELL', 'SEMI', 'SEND', 'SENT', 'SEPT', 'SERE', 'SERF', 'SEWN', 'SHAD', 'SHAG', 'SHAH', 'SHAM', 'SHAW', 'SHAY', 'SHED', 'SHIM', 'SHIN', 'SHIP', 'SHIV', 'SHOD', 'SHOE', 'SHOO', 'SHOP', 'SHOT', 'SHOW', 'SHUN', 'SHUT', 'SICK', 'SIDE', 'SIFT', 'SIGH', 'SIGN', 'SILK', 'SILL', 'SILO', 'SILT', 'SINE', 'SING', 'SINK', 'SIRE', 'SITE', 'SITH', 'SIZE', 'SKEW', 'SKID', 'SKIM', 'SKIN', 'SKIP', 'SKIT', 'SLAB', 'SLAG', 'SLAM', 'SLAP', 'SLAT', 'SLAW', 'SLAY', 'SLED', 'SLEW', 'SLID', 'SLIM', 'SLIP', 'SLIT', 'SLOB', 'SLOE', 'SLOG', 'SLOP', 'SLOT', 'SLOW', 'SLUB', 'SLUE', 'SLUG', 'SLUM', 'SLUR', 'SMOG', 'SMUG', 'SMUT', 'SNAG', 'SNAP', 'SNIP', 'SNIT', 'SNOB', 'SNOG', 'SNOT', 'SNOW', 'SNUB', 'SNUG', 'SOAK', 'SOAP', 'SOAR', 'SOCK', 'SODA', 'SOFA', 'SOFT', 'SOIL', 'SOLD', 'SOLE', 'SOLO', 'SOME', 'SONG', 'SOON', 'SOOT', 'SOPE', 'SORE', 'SORT', 'SOUL', 'SOUP', 'SOUR', 'SOWN', 'SPAM', 'SPAN', 'SPAR', 'SPAS', 'SPAT', 'SPAY', 'SPEC', 'SPED', 'SPEW', 'SPIN', 'SPIT', 'SPOT', 'SPRY', 'SPUD', 'SPUN', 'SPUR', 'STAB', 'STAG', 'STAR', 'STAT', 'STAY', 'STEM', 'STEP', 'STEW', 'STIR', 'STOP', 'STOW', 'STUB', 'STUD', 'STUN', 'STYE', 'SUCH', 'SUCK', 'SUDS', 'SUED', 'SUET', 'SUIT', 'SULK', 'SUMO', 'SUMP', 'SUNG', 'SUNK', 'SURE', 'SURF', 'SWAB', 'SWAG', 'SWAM', 'SWAN', 'SWAP', 'SWAT', 'SWAY', 'SWIG', 'SWIM', 'SWOB', 'SWOP', 'SWUM', 'SYNC',
    'TREE', 'TREK', 'TREY', 'TRIG', 'TRIM', 'TRIO', 'TRIP', 'TROD', 'TROT', 'TROW', 'TROY', 'TRUE', 'TSAR', 'TUBA', 'TUBE', 'TUCK', 'TUFA', 'TUFF', 'TUFT', 'TULE', 'TUNA', 'TUNE', 'TURF', 'TURK', 'TURN', 'TUSH', 'TUSK', 'TUTU', 'TWAE', 'TWAS', 'TWEE', 'TWIG', 'TWIN', 'TWIT', 'TYKE', 'TYPE', 'TYPO', 'TYRE',
    'BREAD', 'BROAD', 'BREED', 'BRUSH', 'BLUSH', 'CRUSH', 'CHAIR', 'CHOIR', 'CHEST', 'CREST', 'CHESS', 'CLOUD', 'CLOUT', 'CROWN', 'CLOWN', 'DROWN', 'FROWN', 'GROWN', 'HOUSE', 'HORSE', 'MOUSE', 'LOUSE', 'LIGHT', 'NIGHT', 'RIGHT', 'SIGHT', 'FIGHT', 'MIGHT', 'TIGHT', 'BIGHT', 'WIGHT', 'MAGIC', 'MANIC', 'PLANT', 'PLANE', 'PLANK', 'PLANS', 'SHARK', 'SHARP', 'SHARD', 'SHARE', 'SHIRK', 'SHEEP', 'SLEEP', 'SWEEP', 'STEEP', 'CREEP', 'SHEET', 'SHEER', 'SHELL', 'SHALL', 'SMELL', 'SPELL', 'SWELL', 'SMILE', 'SLIME', 'STILE', 'WHILE', 'SNAIL', 'SNARL', 'SWORD', 'SWORE', 'SWORN', 'TIGER', 'TIMER', 'TILER', 'TRAIN', 'TRAIL', 'TRAIT', 'BRAIN', 'DRAIN', 'GRAIN', 'WORLD', 'WOULD', 'APPLE', 'AMPLE', 'APPLY', 'DRAG', 'DRAGON',
  ]);

  const VOWELS = ['A', 'E', 'I', 'O', 'U'];
  const SAFE_LETTERS = ['A', 'E', 'I', 'O', 'U', 'Y', 'R', 'L', 'N', 'S', 'T', 'M', 'P', 'B', 'D', 'G', 'K', 'C', 'F', 'H', 'W'];
  const VOWEL_TEAMS = ['AI', 'AE', 'EA', 'EE', 'EI', 'IE', 'OA', 'OO', 'OU', 'OI', 'AU', 'AY', 'EY'];
  const CONSONANT_TEAMS = ['GH', 'SH', 'CH', 'TH', 'WH', 'PH', 'CK', 'NG', 'TR', 'DR', 'BR', 'CR', 'SN', 'SM', 'ST', 'SP', 'SW', 'PL', 'CL'];

  // 10-Level Curated British English Word Bank (14 words/level = 140 words)
  // Levels 1-5: 'missing' (1 letter for Lv1-4, 1-2 letters for Lv5)
  // Levels 6-10: 'choose' (4-choice full word with curated misspellings)
  const WORD_BANK = {
    1: [
      { word: 'CAT', maskStart: 1, maskLen: 1, syllables: ['CAT'], clue: 'A furry pet that says meow!', abstract: false, visual: { type: 'emoji', value: '🐱' } },
      { word: 'DOG', maskStart: 1, maskLen: 1, syllables: ['DOG'], clue: 'A loyal pet that wags its tail and barks!', abstract: false, visual: { type: 'emoji', value: '🐶' } },
      { word: 'SUN', maskStart: 1, maskLen: 1, syllables: ['SUN'], clue: 'The bright yellow star shining in the daytime sky!', abstract: false, visual: { type: 'emoji', value: '☀️' } },
      { word: 'BUS', maskStart: 1, maskLen: 1, syllables: ['BUS'], clue: 'A big vehicle that takes lots of people to school!', abstract: false, visual: { type: 'emoji', value: '🚌' } },
      { word: 'PIG', maskStart: 1, maskLen: 1, syllables: ['PIG'], clue: 'A pink farm animal that says oink!', abstract: false, visual: { type: 'emoji', value: '🐷' } },
      { word: 'HAT', maskStart: 1, maskLen: 1, syllables: ['HAT'], clue: 'Something cosy you wear on top of your head!', abstract: false, visual: { type: 'emoji', value: '🎩' } },
      { word: 'BED', maskStart: 1, maskLen: 1, syllables: ['BED'], clue: 'The comfy place where you sleep at night!', abstract: false, visual: { type: 'emoji', value: '🛏️' } },
      { word: 'CUP', maskStart: 1, maskLen: 1, syllables: ['CUP'], clue: 'You pour warm cocoa or milk into this to drink!', abstract: false, visual: { type: 'emoji', value: '☕' } },
      { word: 'MUM', maskStart: 1, maskLen: 1, syllables: ['MUM'], clue: 'A loving mother who cares for you!', abstract: false, visual: { type: 'emoji', value: '👩' } },
      { word: 'BUG', maskStart: 1, maskLen: 1, syllables: ['BUG'], clue: 'A tiny little insect crawling on a leaf!', abstract: false, visual: { type: 'emoji', value: '🐞' } },
      { word: 'FOX', maskStart: 1, maskLen: 1, syllables: ['FOX'], clue: 'A clever orange animal with a fluffy bushy tail!', abstract: false, visual: { type: 'sprite', key: 'monster_fox', fallbackEmoji: '🦊' } },
      { word: 'PEN', maskStart: 1, maskLen: 1, syllables: ['PEN'], clue: 'You hold this to write with ink on paper!', abstract: false, visual: { type: 'emoji', value: '🖊️' } },
      { word: 'BOX', maskStart: 1, maskLen: 1, syllables: ['BOX'], clue: 'A square container for packing toys or gifts!', abstract: false, visual: { type: 'emoji', value: '📦' } },
      { word: 'HEN', maskStart: 1, maskLen: 1, syllables: ['HEN'], clue: 'A mother chicken that lays eggs on the farm!', abstract: false, visual: { type: 'emoji', value: '🐔' } },
    ],
    2: [
      { word: 'BEE', maskStart: 0, maskLen: 1, syllables: ['BEE'], clue: 'A stripy yellow insect that buzzes and makes honey!', abstract: false, visual: { type: 'emoji', value: '🐝' } },
      { word: 'EGG', maskStart: 0, maskLen: 1, syllables: ['EGG'], clue: 'A smooth oval shell that a baby chick hatches from!', abstract: false, visual: { type: 'emoji', value: '🥚' } },
      { word: 'ANT', maskStart: 0, maskLen: 1, syllables: ['ANT'], clue: 'A tiny strong insect that marches in a line!', abstract: false, visual: { type: 'emoji', value: '🐜' } },
      { word: 'KEY', maskStart: 0, maskLen: 1, syllables: ['KEY'], clue: 'You turn this in a lock to open a treasure chest!', abstract: false, visual: { type: 'emoji', value: '🔑' } },
      { word: 'CAR', maskStart: 1, maskLen: 1, syllables: ['CAR'], clue: 'A four-wheeled vehicle that drives along the road!', abstract: false, visual: { type: 'emoji', value: '🚗' } },
      { word: 'OWL', maskStart: 0, maskLen: 1, syllables: ['OWL'], clue: 'A wise night bird that says hoot-hoot!', abstract: false, visual: { type: 'sprite', key: 'npc_owl', fallbackEmoji: '🦉' } },
      { word: 'BAT', maskStart: 0, maskLen: 1, syllables: ['BAT'], clue: 'A flying creature that sleeps upside down in a cave!', abstract: false, visual: { type: 'sprite', key: 'monster_bat', fallbackEmoji: '🦇' } },
      { word: 'COW', maskStart: 0, maskLen: 1, syllables: ['COW'], clue: 'A spotted farm animal that says moo and gives milk!', abstract: false, visual: { type: 'emoji', value: '🐮' } },
      { word: 'MAP', maskStart: 0, maskLen: 1, syllables: ['MAP'], clue: 'A drawing that shows roads, islands, and treasure!', abstract: false, visual: { type: 'emoji', value: '🗺️' } },
      { word: 'ICE', maskStart: 0, maskLen: 1, syllables: ['ICE'], clue: 'Frozen water that feels chilly and slippery!', abstract: false, visual: { type: 'emoji', value: '🧊' } },
      { word: 'GEM', maskStart: 0, maskLen: 1, syllables: ['GEM'], clue: 'A sparkling jewel found inside a treasure cave!', abstract: false, visual: { type: 'emoji', value: '💎' } },
      { word: 'WEB', maskStart: 0, maskLen: 1, syllables: ['WEB'], clue: 'A silky net that a spider weaves!', abstract: false, visual: { type: 'emoji', value: '🕸️' } },
      { word: 'JAM', maskStart: 0, maskLen: 1, syllables: ['JAM'], clue: 'Sweet fruity spread you put on warm toast!', abstract: false, visual: { type: 'emoji', value: '🍓' } },
      { word: 'NUT', maskStart: 0, maskLen: 1, syllables: ['NUT'], clue: 'A crunchy treat squirrels love to hide in trees!', abstract: false, visual: { type: 'emoji', value: '🌰' } },
    ],
    3: [
      { word: 'FROG', maskStart: 2, maskLen: 1, syllables: ['FROG'], clue: 'A green pond hopper that says ribbit!', abstract: false, visual: { type: 'sprite', key: 'monster_frog', fallbackEmoji: '🐸' } },
      { word: 'FISH', maskStart: 1, maskLen: 1, syllables: ['FISH'], clue: 'A scaly swimmer with fins that lives in water!', abstract: false, visual: { type: 'emoji', value: '🐟' } },
      { word: 'DUCK', maskStart: 1, maskLen: 1, syllables: ['DUCK'], clue: 'A pond bird with webbed feet that says quack!', abstract: false, visual: { type: 'emoji', value: '🦆' } },
      { word: 'STAR', maskStart: 2, maskLen: 1, syllables: ['STAR'], clue: 'A twinkling light high up in the night sky!', abstract: false, visual: { type: 'emoji', value: '⭐' } },
      { word: 'BOOK', maskStart: 2, maskLen: 1, syllables: ['BOOK'], clue: 'Filled with pages of stories and pictures to read!', abstract: false, visual: { type: 'emoji', value: '📖' } },
      { word: 'CAKE', maskStart: 1, maskLen: 1, syllables: ['CAKE'], clue: 'A sweet baked treat with candles on your birthday!', abstract: false, visual: { type: 'emoji', value: '🎂' } },
      { word: 'TREE', maskStart: 2, maskLen: 1, syllables: ['TREE'], clue: 'A tall plant with a wooden trunk and green leaves!', abstract: false, visual: { type: 'emoji', value: '🌳' } },
      { word: 'MILK', maskStart: 1, maskLen: 1, syllables: ['MILK'], clue: 'A creamy white drink that helps bones grow strong!', abstract: false, visual: { type: 'emoji', value: '🥛' } },
      { word: 'SEAL', maskStart: 2, maskLen: 1, syllables: ['SEAL'], clue: 'A playful arctic swimmer with whiskers and flippers!', abstract: false, visual: { type: 'sprite', key: 'monster_seal', fallbackEmoji: '🦭' } },
      { word: 'BEAR', maskStart: 2, maskLen: 1, syllables: ['BEAR'], clue: 'A big furry woodland animal that loves honey!', abstract: false, visual: { type: 'emoji', value: '🐻' } },
      { word: 'BOAT', maskStart: 2, maskLen: 1, syllables: ['BOAT'], clue: 'It floats across rivers and lakes on the water!', abstract: false, visual: { type: 'emoji', value: '⛵' } },
      { word: 'HAND', maskStart: 1, maskLen: 1, syllables: ['HAND'], clue: 'At the end of your arm with five waving fingers!', abstract: false, visual: { type: 'emoji', value: '✋' } },
      { word: 'DRUM', maskStart: 2, maskLen: 1, syllables: ['DRUM'], clue: 'A musical instrument you tap to make a beat!', abstract: false, visual: { type: 'emoji', value: '🥁' } },
      { word: 'LEAF', maskStart: 2, maskLen: 1, syllables: ['LEAF'], clue: 'A flat green part growing on a tree branch!', abstract: false, visual: { type: 'emoji', value: '🍃' } },
    ],
    4: [
      { word: 'BIRD', maskStart: 1, maskLen: 1, syllables: ['BIRD'], clue: 'A feathered friend with wings that sings in the trees!', abstract: false, visual: { type: 'emoji', value: '🐦' } },
      { word: 'LION', maskStart: 1, maskLen: 1, syllables: ['LI', 'ON'], clue: 'A big wild cat with a golden mane that roars!', abstract: false, visual: { type: 'emoji', value: '🦁' } },
      { word: 'SHIP', maskStart: 2, maskLen: 1, syllables: ['SHIP'], clue: 'A huge vessel that sails across the deep ocean!', abstract: false, visual: { type: 'emoji', value: '🚢' } },
      { word: 'RAIN', maskStart: 2, maskLen: 1, syllables: ['RAIN'], clue: 'Water drops falling from clouds onto umbrellas!', abstract: false, visual: { type: 'emoji', value: '🌧️' } },
      { word: 'MOON', maskStart: 2, maskLen: 1, syllables: ['MOON'], clue: 'It glows softly in the night sky beside the stars!', abstract: false, visual: { type: 'emoji', value: '🌙' } },
      { word: 'GREY', maskStart: 2, maskLen: 1, syllables: ['GREY'], clue: 'The British English colour made by mixing black and white!', abstract: true, visual: { type: 'emoji', value: '🐘' } },
      { word: 'BREAD', maskStart: 2, maskLen: 1, syllables: ['BREAD'], clue: 'A warm baked loaf you slice for sandwiches and toast!', abstract: false, visual: { type: 'emoji', value: '🍞' } },
      { word: 'CROWN', maskStart: 2, maskLen: 1, syllables: ['CROWN'], clue: 'A shiny golden headpiece worn by a king or queen!', abstract: false, visual: { type: 'emoji', value: '👑' } },
      { word: 'CLOUD', maskStart: 3, maskLen: 1, syllables: ['CLOUD'], clue: 'A fluffy white puff floating high up in the sky!', abstract: false, visual: { type: 'emoji', value: '☁️' } },
      { word: 'CHAIR', maskStart: 3, maskLen: 1, syllables: ['CHAIR'], clue: 'A piece of furniture with four legs that you sit on!', abstract: false, visual: { type: 'emoji', value: '🪑' } },
      { word: 'SMILE', maskStart: 2, maskLen: 1, syllables: ['SMILE'], clue: 'The happy curve on your face when you feel joyful!', abstract: false, visual: { type: 'emoji', value: '😊' } },
      { word: 'HOUSE', maskStart: 2, maskLen: 1, syllables: ['HOUSE'], clue: 'A cosy home with a roof, door, and windows!', abstract: false, visual: { type: 'emoji', value: '🏠' } },
      { word: 'SHELL', maskStart: 2, maskLen: 1, syllables: ['SHELL'], clue: 'A pretty hard home found along a sandy beach!', abstract: false, visual: { type: 'emoji', value: '🐚' } },
      { word: 'SHOE', maskStart: 2, maskLen: 1, syllables: ['SHOE'], clue: 'You slip this onto your foot before going outside!', abstract: false, visual: { type: 'emoji', value: '👟' } },
    ],
    5: [
      { word: 'TRAIN', maskStart: 2, maskLen: 2, syllables: ['TRAIN'], clue: 'It rolls along railway tracks saying choo-choo!', abstract: false, visual: { type: 'emoji', value: '🚂' } },
      { word: 'APPLE', maskStart: 1, maskLen: 2, syllables: ['AP', 'PLE'], clue: 'A crisp red or green fruit that grows on orchard trees!', abstract: false, visual: { type: 'emoji', value: '🍎' } },
      { word: 'SHARK', maskStart: 0, maskLen: 2, syllables: ['SHARK'], clue: 'A speedy ocean fish with a tall fin on its back!', abstract: false, visual: { type: 'emoji', value: '🦈' } },
      { word: 'SHEEP', maskStart: 2, maskLen: 2, syllables: ['SHEEP'], clue: 'A woolly farm animal that says baa!', abstract: false, visual: { type: 'emoji', value: '🐑' } },
      { word: 'TIGER', maskStart: 1, maskLen: 1, syllables: ['TI', 'GER'], clue: 'A powerful orange big cat with bold black stripes!', abstract: false, visual: { type: 'emoji', value: '🐯' } },
      { word: 'SWORD', maskStart: 2, maskLen: 1, syllables: ['SWORD'], clue: 'A gleaming blade carried by a brave Star Knight!', abstract: false, visual: { type: 'emoji', value: '⚔️' } },
      { word: 'DRAGON', maskStart: 4, maskLen: 1, syllables: ['DRAG', 'ON'], clue: 'A winged storybook creature like Sparky that breathes sparkles!', abstract: false, visual: { type: 'sprite', key: 'pet_dragon', fallbackEmoji: '🐉' } },
      { word: 'SNAIL', maskStart: 2, maskLen: 2, syllables: ['SNAIL'], clue: 'A gentle garden crawler carrying a spiral shell!', abstract: false, visual: { type: 'sprite', key: 'monster_snail', fallbackEmoji: '🐌' } },
      { word: 'MAGIC', maskStart: 3, maskLen: 1, syllables: ['MA', 'GIC'], clue: 'Sparkling wizard power that makes wonderful spells happen!', abstract: true, visual: { type: 'emoji', value: '🪄' } },
      { word: 'PLANT', maskStart: 0, maskLen: 2, syllables: ['PLANT'], clue: 'Something green that grows in soil with sun and water!', abstract: false, visual: { type: 'emoji', value: '🪴' } },
      { word: 'LIGHT', maskStart: 2, maskLen: 2, syllables: ['LIGHT'], clue: 'A bright glow that helps you see in the dark!', abstract: true, visual: { type: 'emoji', value: '💡' } },
      { word: 'WORLD', maskStart: 1, maskLen: 1, syllables: ['WORLD'], clue: 'Our whole planet Earth with all its oceans and lands!', abstract: true, visual: { type: 'emoji', value: '🌍' } },
      { word: 'BRUSH', maskStart: 3, maskLen: 2, syllables: ['BRUSH'], clue: 'You use this to paint pictures or tidy your hair!', abstract: false, visual: { type: 'emoji', value: '🖌️' } },
      { word: 'CHEST', maskStart: 0, maskLen: 2, syllables: ['CHEST'], clue: 'A wooden treasure box filled with gold coins!', abstract: false, visual: { type: 'sprite', key: 'prop_chest', fallbackEmoji: '🧰' } },
    ],
    6: [
      { word: 'PENCIL', wrong: ['PENSIL', 'PENCEL', 'PENCL'], syllables: ['PEN', 'CIL'], clue: 'A wooden drawing tool with graphite inside!', abstract: false, visual: { type: 'emoji', value: '✏️' } },
      { word: 'RABBIT', wrong: ['RABIT', 'RABBTT', 'RABBET'], syllables: ['RAB', 'BIT'], clue: 'A fluffy hopper with long ears that loves carrots!', abstract: false, visual: { type: 'emoji', value: '🐰' } },
      { word: 'TURTLE', wrong: ['TURTEL', 'TERTLE', 'TURTUL'], syllables: ['TUR', 'TLE'], clue: 'A gentle reptile with a strong shell on its back!', abstract: false, visual: { type: 'emoji', value: '🐢' } },
      { word: 'MONKEY', wrong: ['MUNKEY', 'MONKY', 'MONKAY'], syllables: ['MON', 'KEY'], clue: 'A cheeky jungle climber with a curly tail!', abstract: false, visual: { type: 'emoji', value: '🐒' } },
      { word: 'FLOWER', wrong: ['FLOUR', 'FLOWAR', 'FLOUER'], syllables: ['FLOW', 'ER'], clue: 'A colourful blossom with soft petals in a meadow!', abstract: false, visual: { type: 'emoji', value: '🌸' } },
      { word: 'BANANA', wrong: ['BANANNA', 'BANNANA', 'BANENA'], syllables: ['BA', 'NA', 'NA'], clue: 'A curved yellow fruit you peel before eating!', abstract: false, visual: { type: 'emoji', value: '🍌' } },
      { word: 'CASTLE', wrong: ['CASSEL', 'CASTEL', 'CASSLE'], syllables: ['CAS', 'TLE'], clue: 'A grand stone fortress with tall towers and flags!', abstract: false, visual: { type: 'emoji', value: '🏰' } },
      { word: 'WINTER', wrong: ['WINTAR', 'WINNTER', 'WENTER'], syllables: ['WIN', 'TER'], clue: 'The chilly season of snowmen and cosy scarves!', abstract: true, visual: { type: 'emoji', value: '❄️' } },
      { word: 'SUMMER', wrong: ['SUMER', 'SUMMAR', 'SOMMER'], syllables: ['SUM', 'MER'], clue: 'The warm sunny season for picnics and beaches!', abstract: true, visual: { type: 'emoji', value: '🌻' } },
      { word: 'BOTTLE', wrong: ['BOTEL', 'BOTTEL', 'BOTLE'], syllables: ['BOT', 'TLE'], clue: 'A handy container that holds water or juice!', abstract: false, visual: { type: 'emoji', value: '🍼' } },
      { word: 'MARKET', wrong: ['MARKIT', 'MARKAT', 'MARCKET'], syllables: ['MAR', 'KET'], clue: 'A lively place with stalls selling fruit and treats!', abstract: false, visual: { type: 'emoji', value: '🧺' } },
      { word: 'PLANET', wrong: ['PLANIT', 'PLANNIT', 'PLANAT'], syllables: ['PLAN', 'ET'], clue: 'A giant world like Earth orbiting around a star!', abstract: false, visual: { type: 'emoji', value: '🪐' } },
      { word: 'PUPPY', wrong: ['PUPY', 'PUPPEY', 'POPPY'], syllables: ['PUP', 'PY'], clue: 'A playful baby dog with tiny paws!', abstract: false, visual: { type: 'emoji', value: '🐶' } },
      { word: 'BUTTON', wrong: ['BUTON', 'BUTTEN', 'BOTTON'], syllables: ['BUT', 'TON'], clue: 'A small round fastener on a coat or cardigan!', abstract: false, visual: { type: 'emoji', value: '🔘' } },
    ],
    7: [
      { word: 'SCHOOL', wrong: ['SKOOL', 'SHOOL', 'SCHOL'], syllables: ['SCHOOL'], clue: 'The friendly place where you learn with teachers and classmates!', abstract: false, visual: { type: 'emoji', value: '🏫' } },
      { word: 'FRIEND', wrong: ['FREND', 'FREIND', 'FRIND'], syllables: ['FRIEND'], clue: 'Someone kind you love to play and share adventures with!', abstract: true, visual: { type: 'emoji', value: '🤝' } },
      { word: 'COLOUR', wrong: ['COLER', 'CULLOR', 'COLUR'], syllables: ['COL', 'OUR'], clue: 'Red, blue, and gold are each a bright British English ____!', abstract: true, visual: { type: 'emoji', value: '🎨' } },
      { word: 'BISCUIT', wrong: ['BISKIT', 'BISCUT', 'BISKWIT'], syllables: ['BIS', 'CUIT'], clue: 'A crunchy baked tea-time treat in British English!', abstract: false, visual: { type: 'emoji', value: '🍪' } },
      { word: 'WINDOW', wrong: ['WINDO', 'WINNDOW', 'WENDOW'], syllables: ['WIN', 'DOW'], clue: 'A glass opening in a wall that lets daylight inside!', abstract: false, visual: { type: 'emoji', value: '🪟' } },
      { word: 'GARDEN', wrong: ['GARDIN', 'GARDON', 'GARRDEN'], syllables: ['GAR', 'DEN'], clue: 'A sunny outdoor patch where flowers and veggies grow!', abstract: false, visual: { type: 'emoji', value: '🌷' } },
      { word: 'ORANGE', wrong: ['ORENGE', 'ORANJ', 'ORINGE'], syllables: ['OR', 'ANGE'], clue: 'A juicy round citrus fruit and a bright sunset shade!', abstract: false, visual: { type: 'emoji', value: '🍊' } },
      { word: 'PENGUIN', wrong: ['PENGWIN', 'PINGUIN', 'PENGUN'], syllables: ['PEN', 'GUIN'], clue: 'A tuxedoed snow bird that waddles and slides on ice!', abstract: false, visual: { type: 'sprite', key: 'monster_penguin', fallbackEmoji: '🐧' } },
      { word: 'ANIMAL', wrong: ['ANIMEL', 'ANAMAL', 'ANIMLE'], syllables: ['AN', 'I', 'MAL'], clue: 'Any living creature such as a fox, whale, or owl!', abstract: true, visual: { type: 'emoji', value: '🐾' } },
      { word: 'FAMILY', wrong: ['FAMLY', 'FAMELY', 'FAMILLY'], syllables: ['FAM', 'I', 'LY'], clue: 'The people who love you and belong together at home!', abstract: true, visual: { type: 'emoji', value: '👨‍👩‍👧' } },
      { word: 'DOCTOR', wrong: ['DOCTER', 'DOKTOR', 'DOCTAR'], syllables: ['DOC', 'TOR'], clue: 'A caring helper who checks on you when you feel poorly!', abstract: false, visual: { type: 'emoji', value: '🩺' } },
      { word: 'ROCKET', wrong: ['ROKET', 'ROCKIT', 'ROCCET'], syllables: ['ROCK', 'ET'], clue: 'A speedy spaceship that blasts off toward the stars!', abstract: false, visual: { type: 'emoji', value: '🚀' } },
      { word: 'CENTRE', wrong: ['SENTER', 'CENTAR', 'SENTRE'], syllables: ['CEN', 'TRE'], clue: 'The exact middle spot of a circle or town (British spelling)!', abstract: true, visual: { type: 'emoji', value: '🎯' } },
      { word: 'AUTUMN', wrong: ['AUTUM', 'AWTUMN', 'ORTUMN'], syllables: ['AU', 'TUMN'], clue: 'The season when crunchy orange leaves fall from trees!', abstract: true, visual: { type: 'emoji', value: '🍂' } },
    ],
    8: [
      { word: 'RAINBOW', wrong: ['RAINBO', 'RANEBOW', 'RAINBOAW'], syllables: ['RAIN', 'BOW'], clue: 'A magical colourful arch across the sky after rain!', abstract: false, visual: { type: 'emoji', value: '🌈' } },
      { word: 'MUSHROOM', wrong: ['MUSHRUM', 'MUSHROM', 'MUSROOM'], syllables: ['MUSH', 'ROOM'], clue: 'A spotted woodland fungus that pops up in shady forests!', abstract: false, visual: { type: 'sprite', key: 'boss_mushroom_king', fallbackEmoji: '🍄' } },
      { word: 'CRYSTAL', wrong: ['CRISTAL', 'CRYSTEL', 'KRYSTAL'], syllables: ['CRYS', 'TAL'], clue: 'A clear sparkling gem that shimmers in glowing caves!', abstract: false, visual: { type: 'emoji', value: '💎' } },
      { word: 'KITCHEN', wrong: ['KICHEN', 'KITCHIN', 'KITSHEN'], syllables: ['KITCH', 'EN'], clue: 'The cosy room where tasty meals and cakes are cooked!', abstract: false, visual: { type: 'emoji', value: '🍳' } },
      { word: 'WEATHER', wrong: ['WETHER', 'WEATHAR', 'WEAHTER'], syllables: ['WEATH', 'ER'], clue: 'Whether it is sunny, rainy, windy, or snowy outside!', abstract: true, visual: { type: 'emoji', value: '⛅' } },
      { word: 'BASKET', wrong: ['BASKIT', 'BASKAT', 'BASCKET'], syllables: ['BAS', 'KET'], clue: 'A woven carrier for picnics, apples, or fresh bread!', abstract: false, visual: { type: 'emoji', value: '🧺' } },
      { word: 'GIRAFFE', wrong: ['GIRAFE', 'JIRAFFE', 'GIRAF'], syllables: ['GI', 'RAFFE'], clue: 'The tallest spotted animal with a super-long neck!', abstract: false, visual: { type: 'emoji', value: '🦒' } },
      { word: 'DOLPHIN', wrong: ['DOLFIN', 'DOLPHEN', 'DOLFEN'], syllables: ['DOL', 'PHIN'], clue: 'A clever smiling ocean swimmer that leaps over waves!', abstract: false, visual: { type: 'emoji', value: '🐬' } },
      { word: 'CHICKEN', wrong: ['CHIKEN', 'CHICKIN', 'CHICKAN'], syllables: ['CHICK', 'EN'], clue: 'A clucking farmyard bird with soft feathers!', abstract: false, visual: { type: 'emoji', value: '🐔' } },
      { word: 'FEATHER', wrong: ['FETHER', 'FEATHAR', 'FETHAR'], syllables: ['FEATH', 'ER'], clue: 'A light fluffy plume that helps a bird fly!', abstract: false, visual: { type: 'emoji', value: '🪶' } },
      { word: 'BLANKET', wrong: ['BLANKIT', 'BLANCKET', 'BLENKET'], syllables: ['BLAN', 'KET'], clue: 'A soft warm cover to snuggle under at bedtime!', abstract: false, visual: { type: 'emoji', value: '🛏️' } },
      { word: 'LANTERN', wrong: ['LANTURN', 'LANTRAN', 'LANTARN'], syllables: ['LAN', 'TERN'], clue: 'A glowing portable lamp you carry on evening walks!', abstract: false, visual: { type: 'emoji', value: '🏮' } },
      { word: 'JOURNEY', wrong: ['JURNEY', 'JOURNY', 'JORNEY'], syllables: ['JOUR', 'NEY'], clue: 'A long exciting trip from one place to another!', abstract: true, visual: { type: 'emoji', value: '🧭' } },
      { word: 'PUMPKIN', wrong: ['PUMKIN', 'PUMPKEN', 'PUMPKYN'], syllables: ['PUMP', 'KIN'], clue: 'A big round orange squash harvested in autumn!', abstract: false, visual: { type: 'emoji', value: '🎃' } },
    ],
    9: [
      { word: 'KNIGHT', wrong: ['NITE', 'KNITE', 'KNIHT'], syllables: ['KNIGHT'], clue: 'A brave hero in shining armour with a silent K!', abstract: false, visual: { type: 'sprite', key: 'hero_swordsman', fallbackEmoji: '🛡️' } },
      { word: 'ISLAND', wrong: ['ILAND', 'ISSLAND', 'EYELAND'], syllables: ['IS', 'LAND'], clue: 'A piece of land surrounded by water, with a silent S!', abstract: false, visual: { type: 'emoji', value: '🏝️' } },
      { word: 'ELEPHANT', wrong: ['ELEFANT', 'ELIPHANT', 'ELEPHENT'], syllables: ['EL', 'E', 'PHANT'], clue: 'A gentle grey giant with big ears and a long trunk!', abstract: false, visual: { type: 'emoji', value: '🐘' } },
      { word: 'BUTTERFLY', wrong: ['BUTERFLY', 'BUTTERFLI', 'BUTTAFLY'], syllables: ['BUT', 'TER', 'FLY'], clue: 'A fluttering garden insect with painted wings!', abstract: false, visual: { type: 'emoji', value: '🦋' } },
      { word: 'UMBRELLA', wrong: ['UMBRELA', 'UMBRALLA', 'UNBRELLA'], syllables: ['UM', 'BREL', 'LA'], clue: 'You pop this open overhead to stay dry in the rain!', abstract: false, visual: { type: 'emoji', value: '☂️' } },
      { word: 'DINOSAUR', wrong: ['DINOSOR', 'DINASAUR', 'DINOSAWR'], syllables: ['DI', 'NO', 'SAUR'], clue: 'A mighty ancient creature that roamed Earth long ago!', abstract: false, visual: { type: 'sprite', key: 'pet_dino', fallbackEmoji: '🦕' } },
      { word: 'MOUNTAIN', wrong: ['MOUNTIN', 'MOUTAIN', 'MOUNTIAN'], syllables: ['MOUN', 'TAIN'], clue: 'A towering rocky peak reaching high into the clouds!', abstract: false, visual: { type: 'emoji', value: '⛰️' } },
      { word: 'CHOCOLATE', wrong: ['CHOCLATE', 'CHOCOLAT', 'CHOKOLATE'], syllables: ['CHOC', 'O', 'LATE'], clue: 'A sweet cocoa treat loved in bars and hot drinks!', abstract: false, visual: { type: 'emoji', value: '🍫' } },
      { word: 'TREASURE', wrong: ['TRESURE', 'TREASHUR', 'TREAZUR'], syllables: ['TREA', 'SURE'], clue: 'Sparkling gold coins and gems hidden in a chest!', abstract: false, visual: { type: 'emoji', value: '💰' } },
      { word: 'FAVOURITE', wrong: ['FAVRITE', 'FAVURITE', 'FAVORET'], syllables: ['FA', 'VOU', 'RITE'], clue: 'The one you love the very most (British spelling)!', abstract: true, visual: { type: 'emoji', value: '💖' } },
      { word: 'CALENDAR', wrong: ['CALENDER', 'CALANDAR', 'CALINDAR'], syllables: ['CAL', 'EN', 'DAR'], clue: 'A chart that shows all twelve months and special days!', abstract: false, visual: { type: 'emoji', value: '📅' } },
      { word: 'SQUIRREL', wrong: ['SQUIREL', 'SQURREL', 'SQUIRRAL'], syllables: ['SQUIR', 'REL'], clue: 'A nimble tree climber with a fluffy tail who gathers acorns!', abstract: false, visual: { type: 'emoji', value: '🐿️' } },
      { word: 'OCTOPUS', wrong: ['OCTAPUS', 'OCTOPUSS', 'OKTOPUS'], syllables: ['OC', 'TO', 'PUS'], clue: 'A clever sea creature with eight wiggly arms!', abstract: false, visual: { type: 'emoji', value: '🐙' } },
      { word: 'KANGAROO', wrong: ['KANGAROW', 'KANGEROO', 'CANGAROO'], syllables: ['KAN', 'GA', 'ROO'], clue: 'A bouncy jumper that carries its baby in a cosy pouch!', abstract: false, visual: { type: 'emoji', value: '🦘' } },
    ],
    10: [
      { word: 'ADVENTURE', wrong: ['ADVENTUR', 'ADVENTCHER', 'ADVANTURE'], syllables: ['AD', 'VEN', 'TURE'], clue: 'An exciting quest full of discovery and fun!', abstract: true, visual: { type: 'emoji', value: '🗺️' } },
      { word: 'HOSPITAL', wrong: ['HOSPITEL', 'HOSPTIAL', 'HOSPITOL'], syllables: ['HOS', 'PI', 'TAL'], clue: 'A caring building where doctors and nurses help people heal!', abstract: false, visual: { type: 'emoji', value: '🏥' } },
      { word: 'BREAKFAST', wrong: ['BREKFAST', 'BREAKFEST', 'BRAKEFAST'], syllables: ['BREAK', 'FAST'], clue: 'The yummy morning meal that gives you energy for the day!', abstract: false, visual: { type: 'emoji', value: '🥞' } },
      { word: 'STRAWBERRY', wrong: ['STRAWBERY', 'STAWBERRY', 'STROBERRY'], syllables: ['STRAW', 'BER', 'RY'], clue: 'A sweet red summer berry dotted with tiny seeds!', abstract: false, visual: { type: 'emoji', value: '🍓' } },
      { word: 'WATERMELON', wrong: ['WATERMELEN', 'WOTERMELON', 'WATERMLLON'], syllables: ['WA', 'TER', 'MELON'], clue: 'A giant green summer fruit that is pink and juicy inside!', abstract: false, visual: { type: 'emoji', value: '🍉' } },
      { word: 'HELICOPTER', wrong: ['HELICOPTAR', 'HELCOPTER', 'HELACOPTER'], syllables: ['HEL', 'I', 'COPTER'], clue: 'A flying machine with big spinning blades on top!', abstract: false, visual: { type: 'emoji', value: '🚁' } },
      { word: 'FIREWORKS', wrong: ['FIRWORKS', 'FIREWURKS', 'FIERWORKS'], syllables: ['FIRE', 'WORKS'], clue: 'Sparkling bursts of colour that light up celebration skies!', abstract: false, visual: { type: 'emoji', value: '🎆' } },
      { word: 'PLAYGROUND', wrong: ['PLAYGROWND', 'PLAIGROUND', 'PLAYGRUND'], syllables: ['PLAY', 'GROUND'], clue: 'A fun outdoor park with swings, slides, and climbing frames!', abstract: false, visual: { type: 'emoji', value: '🛝' } },
      { word: 'WATERFALL', wrong: ['WATERFAL', 'WOTERFALL', 'WATERFAUL'], syllables: ['WA', 'TER', 'FALL'], clue: 'A rushing stream of sparkling water tumbling down a cliff!', abstract: false, visual: { type: 'emoji', value: '🌊' } },
      { word: 'ASTRONAUT', wrong: ['ASTRONAWT', 'ASTONAUT', 'ASTRANAUT'], syllables: ['AS', 'TRO', 'NAUT'], clue: 'A brave space explorer who travels beyond the stars!', abstract: false, visual: { type: 'emoji', value: '👩‍🚀' } },
      { word: 'CROCODILE', wrong: ['CROCADILE', 'CROCODIL', 'CROCKODILE'], syllables: ['CROC', 'O', 'DILE'], clue: 'A scaly river reptile with a long snout and snappy grin!', abstract: false, visual: { type: 'emoji', value: '🐊' } },
      { word: 'DIFFERENT', wrong: ['DIFERENT', 'DIFFRENT', 'DIFFARENT'], syllables: ['DIF', 'FER', 'ENT'], clue: 'Not the same — each snowflake has its own unique shape!', abstract: true, visual: { type: 'emoji', value: '🔀' } },
      { word: 'BUMBLEBEE', wrong: ['BUMBELBEE', 'BUMBLEBE', 'BUMBLBEE'], syllables: ['BUM', 'BLE', 'BEE'], clue: 'A fuzzy buzzing pollinator that visits meadow blossoms!', abstract: false, visual: { type: 'emoji', value: '🐝' } },
      { word: 'LIGHTHOUSE', wrong: ['LITEHOUSE', 'LIGHTHOUS', 'LIGTHOUSE'], syllables: ['LIGHT', 'HOUSE'], clue: 'A tall seaside tower that shines a beam to guide ships safely!', abstract: false, visual: { type: 'emoji', value: '🗼' } },
    ],
  };

  let recentSubjects = [];
  let recentWords = [];

  function getStorage() {
    return typeof window !== 'undefined' && window.StarlightStorage ? window.StarlightStorage : null;
  }

  function clampLevel(lvl) {
    const n = Number(lvl);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(10, Math.round(n)));
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getSettings() {
    const store = getStorage();
    const raw = store && store.getSave && store.getSave().spelling ? store.getSave().spelling : null;
    const subjectMode = raw && SUBJECT_MODES.includes(raw.subjectMode) ? raw.subjectMode : 'mix';
    const rawOverride = raw ? raw.levelOverride : null;
    const levelOverride =
      rawOverride != null && Number.isInteger(Number(rawOverride)) && Number(rawOverride) >= 1 && Number(rawOverride) <= 10
        ? Number(rawOverride)
        : null;
    return { subjectMode, levelOverride };
  }

  function getSubjectMode() {
    return getSettings().subjectMode;
  }

  function setSubjectMode(mode) {
    const clean = SUBJECT_MODES.includes(mode) ? mode : 'mix';
    const store = getStorage();
    if (store && store.updateSection) {
      store.updateSection('spelling', (draft) => {
        draft.subjectMode = clean;
      });
    }
    return clean;
  }

  function getLevelOverride() {
    return getSettings().levelOverride;
  }

  function setLevelOverride(levelOrNull) {
    const clean =
      levelOrNull === null || levelOrNull === '' || levelOrNull === 'auto'
        ? null
        : clampLevel(levelOrNull);
    const store = getStorage();
    if (store && store.updateSection) {
      store.updateSection('spelling', (draft) => {
        draft.levelOverride = clean;
      });
    }
    return clean;
  }

  function getEffectiveLevel(mathSessionLevel) {
    const override = getLevelOverride();
    if (override != null) return override;
    return clampLevel(mathSessionLevel || 1);
  }

  function getWordsForLevel(level) {
    const lvl = clampLevel(level);
    return (WORD_BANK[lvl] || WORD_BANK[1]).map((entry) => ({
      ...entry,
      level: lvl,
      mode: lvl <= 5 ? 'missing' : 'choose',
      syllables: entry.syllables.slice(),
      visual: { ...entry.visual },
    }));
  }

  function getAllWords() {
    const out = [];
    for (let lvl = 1; lvl <= 10; lvl++) {
      out.push(...getWordsForLevel(lvl));
    }
    return out;
  }

  function buildMaskedDisplay(word, maskStart, maskLen) {
    const chars = word.split('');
    const parts = [];
    for (let i = 0; i < chars.length; i++) {
      if (i >= maskStart && i < maskStart + maskLen) {
        parts.push('_');
      } else {
        parts.push(chars[i]);
      }
    }
    return parts.join(' ');
  }

  function isRealWordCollision(word, maskStart, maskLen, candidate) {
    const testWord = word.slice(0, maskStart) + candidate + word.slice(maskStart + maskLen);
    if (testWord === word) return true;
    return COMMON_WORDS.has(testWord);
  }

  function buildMissingDistractors(entry) {
    const word = entry.word;
    const maskStart = Number.isInteger(entry.maskStart) ? entry.maskStart : 1;
    const maskLen = Math.max(1, Math.min(2, Number(entry.maskLen) || 1));
    const answer = word.slice(maskStart, maskStart + maskLen);
    const chosen = [];
    const seen = new Set([answer]);

    if (maskLen === 1) {
      const answerIsVowel = VOWELS.includes(answer);
      const primaryPool = answerIsVowel ? shuffle(VOWELS) : shuffle(SAFE_LETTERS.filter((c) => !VOWELS.includes(c)));
      const secondaryPool = shuffle(SAFE_LETTERS);

      // Pass 1: same phonetic class, zero real-word collisions
      for (const ch of primaryPool) {
        if (chosen.length >= 3) break;
        if (seen.has(ch)) continue;
        if (!isRealWordCollision(word, maskStart, maskLen, ch)) {
          seen.add(ch);
          chosen.push(ch);
        }
      }
      // Pass 2: broader kid-friendly letters, still zero real-word collisions
      for (const ch of secondaryPool) {
        if (chosen.length >= 3) break;
        if (seen.has(ch)) continue;
        if (!isRealWordCollision(word, maskStart, maskLen, ch)) {
          seen.add(ch);
          chosen.push(ch);
        }
      }
      // Pass 3: absolute fallback to guarantee 4 unique choices
      for (const ch of SAFE_LETTERS) {
        if (chosen.length >= 3) break;
        if (seen.has(ch)) continue;
        seen.add(ch);
        chosen.push(ch);
      }
    } else {
      const isVowelTeam = answer.split('').every((c) => VOWELS.includes(c));
      const primary = isVowelTeam ? shuffle(VOWEL_TEAMS) : shuffle(CONSONANT_TEAMS);
      const secondary = isVowelTeam ? shuffle(CONSONANT_TEAMS) : shuffle(VOWEL_TEAMS);
      const allTeams = primary.concat(secondary);

      for (const team of allTeams) {
        if (chosen.length >= 3) break;
        if (seen.has(team) || team.length !== maskLen) continue;
        if (!isRealWordCollision(word, maskStart, maskLen, team)) {
          seen.add(team);
          chosen.push(team);
        }
      }
      for (const team of allTeams) {
        if (chosen.length >= 3) break;
        if (seen.has(team) || team.length !== maskLen) continue;
        seen.add(team);
        chosen.push(team);
      }
    }

    return chosen.slice(0, 3);
  }

  function buildFullWordDistractors(entry) {
    const word = entry.word;
    const chosen = [];
    const seen = new Set([word]);

    if (Array.isArray(entry.wrong)) {
      for (const w of entry.wrong) {
        const clean = String(w || '').toUpperCase().trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          chosen.push(clean);
        }
        if (chosen.length >= 3) break;
      }
    }

    // Algorithmic fallback if fewer than 3 curated misspellings exist
    const fallbackMutations = [
      word.length > 4 ? word.slice(0, 2) + word.slice(3) : word + 'E',
      word.replace(/E$/, '') + 'A',
      word.length > 3 ? word[0] + word[2] + word[1] + word.slice(3) : word + 'S',
      word + 'E',
    ];
    for (const m of fallbackMutations) {
      if (chosen.length >= 3) break;
      if (m && !seen.has(m)) {
        seen.add(m);
        chosen.push(m);
      }
    }
    return chosen.slice(0, 3);
  }

  function titleCaseWord(word) {
    if (!word) return '';
    return word[0].toUpperCase() + word.slice(1).toLowerCase();
  }

  function buildConfirmSpeech(word) {
    const clean = String(word || '').toUpperCase().trim();
    const nice = titleCaseWord(clean);
    if (!clean) return '';
    if (clean.length <= 6) {
      return `${clean.split('').join(', ')} — ${nice}!`;
    }
    return `Well done! ${nice}!`;
  }

  function pickEntryForLevel(level, opts) {
    const options = opts || {};
    const list = WORD_BANK[level] || WORD_BANK[1];
    if (options.forcedWord) {
      const target = String(options.forcedWord).toUpperCase().trim();
      const exact = list.find((e) => e.word === target);
      if (exact) return exact;
      for (let l = 1; l <= 10; l++) {
        const hit = (WORD_BANK[l] || []).find((e) => e.word === target);
        if (hit) return hit;
      }
    }

    // Avoid immediate repeats using recentWords ring buffer
    const avoid = new Set(recentWords.slice(-6));
    let pool = list.filter((e) => !avoid.has(e.word));
    if (pool.length === 0) pool = list.slice();

    // Gentle spaced review: if player has missed words at this level, bias 35% toward one of them
    const store = getStorage();
    const wordStats =
      store && store.getSave && store.getSave().spelling && store.getSave().spelling.wordStats
        ? store.getSave().spelling.wordStats
        : {};
    const weakPool = pool.filter((e) => {
      const st = wordStats[e.word];
      return st && st.misses > 0 && st.streak < 2;
    });
    if (weakPool.length > 0 && Math.random() < 0.35) {
      return weakPool[Math.floor(Math.random() * weakPool.length)];
    }

    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generateSpellingProblem(level, opts) {
    const lvl = clampLevel(level);
    const entry = pickEntryForLevel(lvl, opts);
    const actualLevel = Number.isInteger(entry.level) ? entry.level : lvl;
    const mode = actualLevel <= 5 ? 'missing' : 'choose';

    let answer;
    let promptDisplay;
    let distractors;
    let maskStart = null;
    let maskLen = null;

    if (mode === 'missing') {
      maskStart = Number.isInteger(entry.maskStart) ? entry.maskStart : 1;
      maskLen = Math.max(1, Math.min(2, Number(entry.maskLen) || 1));
      answer = entry.word.slice(maskStart, maskStart + maskLen);
      promptDisplay = buildMaskedDisplay(entry.word, maskStart, maskLen);
      distractors = buildMissingDistractors(entry);
    } else {
      answer = entry.word;
      promptDisplay = 'Spell this word!';
      distractors = buildFullWordDistractors(entry);
    }

    const choices = shuffle([answer].concat(distractors));
    recentWords.push(entry.word);
    if (recentWords.length > 16) recentWords.shift();

    const niceWord = titleCaseWord(entry.word);
    const speechText = entry.abstract
      ? `${niceWord}. ${entry.clue}`
      : `${niceWord}`;

    return {
      subject: 'spelling',
      ruleId: `spell_lv${actualLevel}`,
      level: actualLevel,
      mode,
      word: entry.word,
      maskStart,
      maskLen,
      prompt: promptDisplay,
      promptDisplay,
      choices,
      answer,
      visual: { ...entry.visual },
      clue: entry.clue,
      abstract: !!entry.abstract,
      syllables: entry.syllables.slice(),
      speechText,
      confirmSpeech: buildConfirmSpeech(entry.word),
      hint: {
        title: `🔤 Spelling Clue · Level ${actualLevel}`,
        subtitle: entry.clue,
        footer: mode === 'missing'
          ? `Listen carefully to "${niceWord}" and fill the blank!`
          : `Listen carefully to "${niceWord}" and spot the right spelling!`,
        isSpelling: true,
        word: entry.word,
        clue: entry.clue,
      },
    };
  }

  // Smart Mix Pacing: alternates naturally and NEVER deals >2 identical subjects consecutively
  function pickNextSubject(subjectMode, recentHistory) {
    const mode = SUBJECT_MODES.includes(subjectMode) ? subjectMode : getSubjectMode();
    if (mode === 'math') return 'math';
    if (mode === 'spelling') return 'spelling';

    const hist = Array.isArray(recentHistory) ? recentHistory : recentSubjects;
    const len = hist.length;
    if (len >= 2 && hist[len - 1] === hist[len - 2]) {
      return hist[len - 1] === 'math' ? 'spelling' : 'math';
    }
    if (len >= 1) {
      const last = hist[len - 1];
      // Strong natural alternation (70% flip, 30% repeat — capped at 2 by rule above)
      return Math.random() < 0.7 ? (last === 'math' ? 'spelling' : 'math') : last;
    }
    return Math.random() < 0.5 ? 'math' : 'spelling';
  }

  function recordSubjectPick(subject) {
    if (subject !== 'math' && subject !== 'spelling') return;
    recentSubjects.push(subject);
    if (recentSubjects.length > 12) recentSubjects.shift();
  }

  function getRecentSubjects() {
    return recentSubjects.slice();
  }

  function resetSubjectHistory() {
    recentSubjects = [];
  }

  // Hint elimination helper: picks at most 1 active wrong choice index while
  // NEVER removing the correct answer and ALWAYS leaving >= 2 active choices.
  function pickHintEliminationIndex(choices, answer, disabledIndices) {
    if (!Array.isArray(choices) || choices.length < 3) return -1;
    const disabled = new Set(Array.isArray(disabledIndices) ? disabledIndices : []);
    const activeIndices = [];
    const wrongActive = [];
    for (let i = 0; i < choices.length; i++) {
      if (disabled.has(i)) continue;
      activeIndices.push(i);
      if (choices[i] !== answer) wrongActive.push(i);
    }
    // Must leave at least 2 active choices after removing 1
    if (activeIndices.length <= 2 || wrongActive.length === 0) return -1;
    return wrongActive[Math.floor(Math.random() * wrongActive.length)];
  }

  // Build HIT! combat callouts preserving strength-scaled tap caps (2-5 taps).
  // 1-syllable words spell letters -> full word (e.g. C! -> A! -> T! -> CAT! ✨).
  // Multi-syllable words cycle syllables -> full word (e.g. DRAG! -> ON! -> DRAGON! ✨).
  function buildSpellingHitCallouts(word, syllables, maxTaps) {
    const cleanWord = String(word || 'STAR').toUpperCase().trim();
    const cap = Math.max(2, Math.min(5, Math.round(Number(maxTaps) || 3)));
    const syls = Array.isArray(syllables) && syllables.length > 0
      ? syllables.map((s) => String(s).toUpperCase().trim()).filter(Boolean)
      : [cleanWord];

    const units = syls.length <= 1 ? cleanWord.split('') : syls;
    const preSlots = cap - 1;
    const callouts = [];

    if (units.length >= preSlots) {
      for (let slot = 0; slot < preSlots; slot++) {
        const start = Math.floor((slot * units.length) / preSlots);
        const end = Math.max(start + 1, Math.floor(((slot + 1) * units.length) / preSlots));
        const chunk = units.slice(start, end).join('-');
        callouts.push(`${chunk}!`);
      }
    } else {
      for (let i = 0; i < units.length; i++) {
        callouts.push(`${units[i]}!`);
      }
      const cheers = [`${cleanWord}!`, `${cleanWord}!!`, `GO ${cleanWord}!`];
      let cIdx = 0;
      while (callouts.length < preSlots) {
        callouts.push(cheers[cIdx % cheers.length]);
        cIdx += 1;
      }
    }
    callouts.push(`${cleanWord}! ✨`);
    return callouts;
  }

  // Record per-word spelling stats strictly inside save.spelling (never touches Math mastery!)
  function recordSpellingResult(word, correct, usedHint) {
    const cleanWord = String(word || '').toUpperCase().trim();
    if (!cleanWord) return null;
    const store = getStorage();
    if (!store || !store.updateSection) return null;
    let updatedEntry = null;
    store.updateSection('spelling', (draft) => {
      if (!draft.wordStats || typeof draft.wordStats !== 'object') draft.wordStats = {};
      const cur = draft.wordStats[cleanWord] || { correct: 0, misses: 0, streak: 0 };
      if (correct) {
        cur.correct += 1;
        cur.streak = usedHint ? Math.max(1, cur.streak) : cur.streak + 1;
        draft.totalAnswered = (Number(draft.totalAnswered) || 0) + 1;
      } else {
        cur.misses += 1;
        cur.streak = 0;
      }
      draft.wordStats[cleanWord] = cur;
      updatedEntry = { ...cur };
    });
    return updatedEntry;
  }

  function getWordStats() {
    const store = getStorage();
    const sp = store && store.getSave && store.getSave().spelling;
    return sp && sp.wordStats ? JSON.parse(JSON.stringify(sp.wordStats)) : {};
  }

  function getPhonicsChunks(wordEntry) {
    const word = String(
      typeof wordEntry === 'string'
        ? wordEntry
        : (wordEntry && (wordEntry.word || wordEntry.answer)) || ''
    ).toUpperCase().trim();
    if (!word) return [];
    const rawSyls = wordEntry && Array.isArray(wordEntry.syllables)
      ? wordEntry.syllables.map((s) => String(s || '').toUpperCase().trim()).filter(Boolean)
      : [];
    if (rawSyls.length >= 2 && rawSyls.join('') === word) {
      return rawSyls;
    }
    if (word.length <= 1) return [word];
    let firstVowel = -1;
    for (let i = 0; i < word.length; i++) {
      if (VOWELS.includes(word[i]) || (i > 0 && word[i] === 'Y')) {
        firstVowel = i;
        break;
      }
    }
    if (firstVowel > 0 && firstVowel < word.length) {
      return [word.slice(0, firstVowel), word.slice(firstVowel)];
    }
    const splitAt = Math.max(1, Math.min(word.length - 1, Math.floor(word.length / 2)));
    return [word.slice(0, splitAt), word.slice(splitAt)];
  }

  function getWeakWords() {
    const stats = getWordStats();
    const list = [];
    Object.keys(stats).forEach((word) => {
      const s = stats[word];
      if (!s || (Number(s.misses) || 0) <= 0) return;
      if ((Number(s.streak) || 0) >= 2 && (Number(s.correct) || 0) > (Number(s.misses) || 0)) return;
      list.push({
        word,
        misses: Number(s.misses) || 0,
        correct: Number(s.correct) || 0,
        streak: Number(s.streak) || 0,
      });
    });
    return list.sort((a, b) => {
      if (a.streak !== b.streak) return a.streak - b.streak;
      return b.misses - a.misses;
    });
  }

  function getTotalAnswered() {
    const store = getStorage();
    const sp = store && store.getSave && store.getSave().spelling;
    return sp ? Number(sp.totalAnswered) || 0 : 0;
  }

  return {
    SUBJECT_MODES,
    WORD_BANK,
    COMMON_WORDS,
    getSettings,
    getSubjectMode,
    setSubjectMode,
    getLevelOverride,
    setLevelOverride,
    getEffectiveLevel,
    getWordsForLevel,
    getAllWords,
    generateSpellingProblem,
    pickNextSubject,
    recordSubjectPick,
    getRecentSubjects,
    resetSubjectHistory,
    pickHintEliminationIndex,
    buildSpellingHitCallouts,
    getPhonicsChunks,
    buildConfirmSpeech,
    recordSpellingResult,
    getWordStats,
    getWeakWords,
    getTotalAnswered,
  };
})();
