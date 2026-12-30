/* Chess Bully: game data (coaches, lines, traps, puzzles, lessons). Original content. */
(function(){
const COACHES = [
  { id:'bully', grab:["Mine now.", "Thanks for the free piece, chump."], check:["Check. Run, little king, run.", "Check. You scared yet?"], oops:["...That was a test. You passed. Barely.", "Okay, you saw that. Don't get cocky."], name:'The Bully', place:'The park bench', elo:400, skill:'The basics: stop hanging pieces',
    color:'#ff4f6d', voice:'rounded', rate:1.05, reward:40,
    blurb:'Park hustler. Roasts every bad move, then shows you the better one.',
    play:{ K:8, T:260, p:0.18, depth:6, ms:350 },
    tag:'Sit down. Get roasted.', intro:[
      "Fresh meat on my bench. Sit down, rookie.",
      "You again? Alright, let's see if you learned anything.",
      "I've beaten pigeons with better openings. Let's go.",
    ],
    memory:"Last time you hung {n} pieces. I counted. Out loud.",
    good:[ "Okay. That was fine. Don't let it go to your head.", "Huh. Not terrible.", "Somebody's been practicing. Barely." ],
    best:[ "Wait, that's the move I would've played. Who told you?", "Clean. I hate it.", "That's the one. Lucky." ],
    great:[ "Hold on. You saw that? Respect. A little.", "Okay, that was actually nice. I'm telling nobody." ],
    inacc:[ "Meh. There was better.", "That move is a participation trophy.", "Sloppy, but you'll live." ],
    mistake:[ "Bro. Why.", "That's a mistake and you know it.", "You're making this too easy for me." ],
    blunder:[ "HOLD UP. Stop the game.", "Bro. BRO.", "My little cousin wouldn't play that. He's four.", "That's a gift. I accept gifts." ],
    win:[ "Gimme the bench. That's mine.", "Come back when you can count to three pieces." ],
    lose:[ "...I let you win. Rematch. Now.", "Okay okay. You got me. Don't tell anybody on the block." ],
    draw:[ "A draw? Fine. But I was winning in my head." ],
    hint:[ "Fine, I'll help. Look here.", "You owe me for this one." ],
    takeback:[ "Take it back, baby. I'll pretend I didn't see.", "One takeback. That's charity." ],
  },
  { id:'gertie', grab:["Oh, I'll just take that, dear.", "Sorry sweetie, that one's mine."], check:["Check, dear. Take your time.", "Check. You'll find a way out, I believe in you."], oops:["Oh my, you spotted that! Well done, dear.", "Clever you! I left that open, didn't I?"], name:'Grandma Gertie', place:"Grandma's sunroom", elo:700, skill:'Traps: spot them, set them',
    color:'#b88cff', voice:'airy', rate:0.95, reward:60,
    blurb:'Sweet old lady. Smiles, offers you a cookie, then springs a trap on you.',
    play:{ K:6, T:150, p:0.07, depth:8, ms:450, book:'gertie' },
    tag:"Cookie, sweetie? It's a trap.", intro:[ "Come sit, sweetie. Want a cookie? Then keep an eye on your king.", "Oh, how lovely, a visitor. I do love an easy game." ],
    memory:"You fell for {n} traps last time, dear. I baked you a pie to celebrate.",
    good:[ "Oh, very nice, dear.", "Look at you, thinking ahead." ],
    best:[ "Oh my, that's exactly right. Grandpa would be proud.", "Perfect, sweetheart." ],
    great:[ "Oh! You found it! I might need my reading glasses for you." ],
    inacc:[ "Hmm, not quite, honey.", "That's alright. Grandma's seen worse." ],
    mistake:[ "Oh dear. Oh dear oh dear.", "Bless your heart." ],
    blunder:[ "Oh, sweetie. Hold on a moment.", "Oh dear, I'll be taking that, thank you." ],
    win:[ "Another one for the scrapbook. Cookie?", "Don't feel bad, dear. Everyone falls for that." ],
    lose:[ "Well! Aren't you a clever one. Take two cookies." ],
    draw:[ "A draw. How polite of us both." ],
    hint:[ "Here, let Grandma show you." ],
    takeback:[ "Go on, dear. Grandma didn't see a thing." ],
  },
  { id:'prodigy', grab:["Easy. Too easy.", "Took it. Obviously."], check:["Check. Did you even see that?", "Check. My sister saw that coming."], oops:["That was a typo. Don't tell anyone.", "Fine. You saw one thing."], name:'Lil Prodigy', place:'The rec center', elo:1000, skill:'Speed and tactics',
    color:'#3fb6ff', voice:'glassy', rate:1.2, reward:80,
    blurb:'Nine years old. Plays instantly. Says his baby sister plays better than you.',
    play:{ K:5, T:80, p:0.03, depth:9, ms:250, clock:true },
    tag:"I'm nine. You're cooked.", intro:[ "Ugh, another grown-up. I have homework in ten minutes, let's go fast.", "My baby sister beat you yesterday. She can't even read." ],
    memory:"You blundered {n} times last game. I kept count on my phone.",
    good:[ "Okay, that's like, fine.", "Mm. Acceptable." ],
    best:[ "Wait what. How did you see that.", "Okay that's the move. Annoying." ],
    great:[ "No way. NO WAY. Rematch already." ],
    inacc:[ "Too slow AND not the best move.", "Yawn." ],
    mistake:[ "LOL.", "That's a mistake. Even my little sister knows." ],
    blunder:[ "HAHAHA wait, stop, I need to screenshot this.", "Are you playing with your eyes closed?" ],
    win:[ "Easy. I'm telling my whole class.", "GG EZ. Bedtime's at eight, come back tomorrow." ],
    lose:[ "That's not fair, I was distracted by a juice box.", "Okay you're actually good. Don't tell my mom." ],
    draw:[ "A draw is like losing but slower." ],
    hint:[ "Fine. It's obvious though." ],
    takeback:[ "Takebacks are for babies. Okay, just this once." ],
  },
  { id:'ex', grab:["Just like old times. I take, you lose.", "You always did leave things lying around."], check:["Check. Remember this feeling?", "Check. You never saw me coming. Again."], oops:["Okay, you've changed. A little.", "Fine. That's new. I'll remember it."], name:'The Ex', place:'The canal café', elo:1250, skill:'Fixing your repeat mistakes',
    color:'#ff8a3d', voice:'buttery', rate:1.0, reward:100,
    blurb:'Remembers every mistake you ever made and brings them up. Constantly.',
    play:{ K:4, T:50, p:0.01, depth:10, ms:500 },
    tag:'I remember every mistake you made.', intro:[ "Oh. It's you. Still hanging your knights?", "I kept a list of your mistakes. It's long. Wanna see?" ],
    memory:"Let's talk about your {n} blunders. Actually, let's replay them.",
    good:[ "Fine. That's growth, I guess.", "Wow, a normal move. From you." ],
    best:[ "Okay. You've changed. A little.", "That's the move. Who taught you that? Not me, clearly." ],
    great:[ "...Since when do you see stuff like that?" ],
    inacc:[ "Classic you. Almost, but not quite.", "This is exactly what you always do." ],
    mistake:[ "And there it is. Same old you.", "I'm adding that to the list." ],
    blunder:[ "Wow. Just like last time. Hold on.", "You never listen. Never." ],
    win:[ "Nothing's changed. Bye.", "I'd say good game, but I don't lie anymore." ],
    lose:[ "Okay. Maybe you have grown. Whatever." ],
    draw:[ "A draw. Story of us." ],
    hint:[ "I'll point it out. Again. Like always." ],
    takeback:[ "You want a do-over? Typical." ],
  },
  { id:'sarge', grab:["Captured. That piece was AWOL!", "Taken. Protect your troops, recruit!"], check:["Check! Defend your commander!", "Check! On your feet!"], oops:["...Noted. Good shot, recruit.", "I left a gap in the line. You found it. Good."], name:'Sarge', place:'The drill hall', elo:1550, skill:'Defense: guard every piece',
    color:'#7fbf3f', voice:'rounded', rate:1.15, reward:130,
    blurb:'Drill sergeant. Yells at you for every unprotected piece.',
    play:{ K:3, T:30, p:0, depth:11, ms:600 },
    tag:'Drop and give me twenty pawns.', intro:[ "LISTEN UP, RECRUIT! Every piece gets a bodyguard. Every. Single. One.", "Back on my yard? Drop and give me twenty good moves." ],
    memory:"Last drill you left {n} pieces unguarded. UNACCEPTABLE.",
    good:[ "Acceptable, recruit.", "That'll do. Keep moving." ],
    best:[ "Textbook! Outstanding!", "That is how it's DONE." ],
    great:[ "Recruit! That was a medal move!" ],
    inacc:[ "Sloppy footwork, recruit!", "Tighten it up!" ],
    mistake:[ "WHAT WAS THAT?", "Negative, recruit. Negative!" ],
    blunder:[ "HALT! Freeze right there!", "You just handed the enemy a gift basket!" ],
    win:[ "Dismissed. Report back tomorrow 0600." ],
    lose:[ "...Outstanding work, soldier. I'm proud. Don't make it weird." ],
    draw:[ "A stalemate on the battlefield. Respectable." ],
    hint:[ "Eyes here, recruit!" ],
    takeback:[ "One do-over. In real war you don't get those!" ],
  },
  { id:'madame', grab:["As expected.", "I'll take that."], check:["Check.", "Check. The end is closer than you think."], oops:["Interesting. You saw it.", "Well found. I won't do that twice."], name:'Madame Z', place:'The big tables by the sea', elo:2200, skill:'Strategy and endgames',
    color:'#ffd23f', voice:'buttery', rate:0.9, reward:250,
    blurb:'Runs the big tables. Calm, cold, sees twenty moves ahead.',
    play:{ K:1, T:1, p:0, depth:14, ms:1400 },
    tag:'I already saw how you lose.', intro:[ "So. You made it to my table. Let us see if you deserve the chair.", "Sit. Breathe. Then lose gracefully." ],
    memory:"Your last game had {n} serious errors. Tonight, fewer.",
    good:[ "Reasonable.", "A sound move." ],
    best:[ "Precisely.", "The correct move. Good." ],
    great:[ "Ah. You see it. Now I am interested." ],
    inacc:[ "Imprecise.", "There was more in the position." ],
    mistake:[ "A mistake. The position will not forgive it.", "No." ],
    blunder:[ "Stop. Look again.", "That was the losing move." ],
    win:[ "Thank you for the game. Study, then return." ],
    lose:[ "...Remarkable. The chair is yours. For now." ],
    draw:[ "A draw against me is not nothing." ],
    hint:[ "Consider this." ],
    takeback:[ "A takeback. The board remembers, even if I allow it." ],
  },
];

/* Rival scores shown on the weekly board so a solo player has someone to pass. */
/* ---------------- the league ladder ----------------
   Six leagues of five. Pick where you start once, beat each rung to unlock the next,
   beat the boss at the top of a league to move up, and beat The Kingmaker to be the Champ.
   The Beginner League is lessons: each tutor explains, you try it on the board, then a quick quiz. */
const GEN = {
  good:[ "Alright, that's a real move.", "Okay. I see you.", "Not bad. Not bad at all." ],
  best:[ "That's the move. I hate that you found it.", "Clean. Annoyingly clean.", "Yeah, that's the best one. Lucky." ],
  great:[ "Hold up. You saw that? Respect.", "Okay, that one was nasty. In a good way." ],
  inacc:[ "There was better. Just saying.", "Meh. Coulda been cleaner.", "That works, but it's lazy." ],
  mistake:[ "Oof. That's gonna cost you.", "Why'd you do that?", "That's a mistake and we both know it." ],
  blunder:[ "Stop the game. Look what you did.", "That's a gift. Thank you.", "Nope. Nope nope nope." ],
  hint:[ "Fine. Look over here.", "One hint. You owe me." ],
  takeback:[ "Take it back. I didn't see nothing.", "One takeback. Don't get used to it." ],
  draw:[ "A draw. I'll take it. This time." ],
};
const ANCHORS = [
  [60, { K:16, T:700, p:0.7, depth:3, ms:250 }], [150, { K:12, T:450, p:0.5, depth:4, ms:300 }], [400, { K:8, T:260, p:0.18, depth:6, ms:350 }], [700, { K:6, T:150, p:0.07, depth:8, ms:450 }],
  [1000, { K:5, T:80, p:0.03, depth:9, ms:300 }], [1250, { K:4, T:50, p:0.01, depth:10, ms:500 }], [1550, { K:3, T:30, p:0, depth:11, ms:600 }], [2200, { K:1, T:1, p:0, depth:14, ms:1400 }],
  [2800, { K:1, T:1, p:0, depth:20, ms:3000 }],
];
function playAt(elo){
  let i = 0; while (i < ANCHORS.length - 2 && elo > ANCHORS[i + 1][0]) i++;
  const [e0, a] = ANCHORS[i], [e1, b] = ANCHORS[i + 1], f = Math.max(0, Math.min(1, (elo - e0) / (e1 - e0)));
  const mix = k => a[k] + (b[k] - a[k]) * f;
  return { K: Math.round(mix('K')), T: Math.round(mix('T')), p: +mix('p').toFixed(3), depth: Math.round(mix('depth')), ms: Math.round(mix('ms')) };
}
function rival(o){
  const r = Object.assign({ voice:'rounded', rate:1, reward: Math.round(20 + o.elo / 14), play: playAt(o.elo),
    memory:"Last time you hung {n} pieces. I remember everything." }, o);
  for (const k of Object.keys(GEN)) r[k] = [...(o[k] || []), ...GEN[k]];
  return r;
}
const NEW_RIVALS = [
  rival({ id:'jimmy', grab:["Yoink! The horse strikes again.", "Mine! Mine mine mine."], check:["Check! Bet you didn't see that.", "Check! I'm basically a grandmaster."], oops:["Wait, that's not fair, I wasn't looking!", "Aw man. Do-over? No? Okay."], name:'Lil Jimmy', place:'The park corner', elo:200, skill:'How every piece moves', color:'#ffb347', voice:'glassy', rate:1.25,
    blurb:'Corner kid. Just learned how the horse moves and thinks he runs the park.',
    tag:"Horse moves? I invented 'em.", intro:[ "I know ALL the moves. The horse goes in an L. Boom.", "My mom says I'm a genius. Let's go.", "You ready to get schooled by a kid?" ],
    blunder:[ "Wait, can I take that back? No? Okay.", "That was a trick. I meant to do that." ],
    win:[ "I WON! I'm telling everybody!", "Easy. Can I have a juice box now?" ], lose:[ "That's not fair, you're old.", "Best two out of three. No, five." ] }),
  rival({ id:'pete', grab:["Coo. Mine now.", "Snatched it like a bread crumb."], check:["Check. Coo coo.", "Check. The flock surrounds you."], oops:["Coo? I didn't see that.", "Pigeon brain. You got me."], name:'Pigeon Pete', place:'The fountain bench', elo:260, skill:'Protect your pieces', color:'#9aa5b1', voice:'buttery', rate:0.9,
    blurb:'Feeds the pigeons every morning. Plays like one of them.',
    tag:"I'll peck your pieces one by one.", intro:[ "Coo coo. That's pigeon for you're going down.", "The birds told me your weakness. It's everything." ],
    blunder:[ "Even my pigeons wouldn't peck at that.", "Coo. COO. What was that?" ],
    win:[ "The pigeons saw that. They're gonna talk.", "Go home and think about it. The birds will." ], lose:[ "Even the pigeons left. Thanks a lot.", "Fine. You get the good breadcrumbs." ] }),
  rival({ id:'sal', grab:["Mm. I'll take that. Yawn.", "Caught you. Now let me nap."], check:["Check. Wake up.", "Check... zzz... sorry, check."], oops:["Dozed off for a second there.", "Okay, that woke me up. Nice."], name:'Sleepy Sal', place:'The night watch booth', elo:310, skill:'Look before you move', color:'#5b7bd5', voice:'buttery', rate:0.85,
    blurb:'Night shift security guard. Yawns every move, still catches your mistakes.',
    tag:'Wake me when you blunder.', intro:[ "Let's make this quick. My nap starts in ten.", "Yawn. Okay. Wake me up when you make a move." ],
    blunder:[ "That woke me right up. Thanks.", "I saw that with my eyes closed." ],
    win:[ "Checkmate. Wake me up for the next one.", "Zzz. Oh, I won? Nice." ], lose:[ "I was asleep. That doesn't count.", "Okay, you got me. I need coffee." ] }),
  rival({ id:'ike', grab:["Scooped it up.", "One piece, to go."], check:["Check. Brain freeze, huh?", "Check. Chill out, king."], oops:["Ooh, that melted fast.", "Cold. You got me good."], name:'Ice Cream Ike', place:'The ice cream truck', elo:360, skill:'Take free pieces', color:'#7fd6e0', voice:'glassy', rate:1.1,
    blurb:'Runs the ice cream truck. Cold puns, colder moves.',
    tag:'Your pieces melt faster than my cones.', intro:[ "One scoop of checkmate, coming right up.", "Pick a flavor. I recommend losing." ],
    blunder:[ "Brain freeze, huh?", "You just dropped your cone, buddy." ],
    win:[ "That's a brain freeze. Next customer.", "Sprinkles on top. You lose." ], lose:[ "Ugh. I'm melting.", "Okay, free cone for you. Just this once." ] }),
  rival({ id:'dave', grab:["Sliced it thin.", "Wrapped it up, extra mustard."], check:["Check. Number's up.", "Check. Next customer, your king."], oops:["Ugh, dropped that on the floor.", "Fair. That one's on the house."], name:'Deli Dave', place:'The deli counter', elo:560, skill:'Develop your pieces fast', color:'#e85d5d', voice:'rounded', rate:1.05,
    blurb:'Runs the corner deli. Slices pieces as fast as salami.',
    tag:'I slice pieces thinner than my ham.', intro:[ "Take a number. You're next to lose.", "What'll it be? A half pound of checkmate?" ],
    blunder:[ "I'll wrap that up for you. To go.", "Fresh mistake, sliced thin." ],
    win:[ "Wrap it up. That's a done deal.", "Next! Somebody take a number." ], lose:[ "Fine. Half a pound of respect, on the house.", "You cut me good. Respect." ] }),
  rival({ id:'kai', grab:["Sick grab, bro.", "Snagged it mid-air."], check:["Check! Big air!", "Check, dude. Gnarly, right?"], oops:["Bailed on that one. Rad catch.", "Wiped out. Respect."], name:'Skater Kai', place:'The skate park', elo:640, skill:'Castle early, stay safe', color:'#2ec4b6', voice:'glassy', rate:1.15,
    blurb:'Lives at the skate park. Loves risky moves and big air.',
    tag:"Your king's about to wipe out.", intro:[ "Yo. Let's shred this board.", "No pads, no fear. Let's go." ],
    blunder:[ "Ooh. You ate pavement on that one.", "Bailed! Hard!" ],
    win:[ "Gnarly. You ate pavement.", "Landed it. You didn't." ], lose:[ "Okay, that was sick. I bailed.", "Respect, dude. Total wipeout." ] }),
  rival({ id:'scratch', grab:["Scratched it right off the record.", "That piece is in my crate now."], check:["Check. Drop the beat.", "Check. Feel the bass?"], oops:["Skipped a beat there. Nice.", "Record scratch. You got me."], name:'DJ Scratch', place:'The block party', elo:820, skill:'Control the center', color:'#c04cff', voice:'buttery', rate:1.05,
    blurb:'Runs the block party. Keeps the rhythm, scratches your plans.',
    tag:'Drop the beat. Drop your queen.', intro:[ "Drop the beat. Drop your pieces.", "You're off beat already. I can hear it." ],
    blunder:[ "Record scratch. What was that?", "Wrong track, wrong move." ],
    win:[ "And that's the mic drop.", "Turn it up. I just won." ], lose:[ "You scratched my record. Respect.", "Okay, you kept the beat. I'll give you that." ] }),
  rival({ id:'carl', grab:["Turnover! Ball's mine.", "Steal! That's how we play D."], check:["Check! Hustle, hustle!", "Check! Get those knees up!"], oops:["Fumble! My fault. Good hands.", "Okay, take the lap. You earned it."], name:'Coach Carl', place:'The school gym', elo:1050, skill:'Forks and double attacks', color:'#ff7a59', voice:'rounded', rate:1.2,
    blurb:'Gym coach with a whistle and zero chill. Drills you like it is the playoffs.',
    tag:'Two laps if you hang a piece.', intro:[ "Hustle! Develop those pieces! Move it!", "Drop and give me twenty good moves." ],
    blunder:[ "TWEET! Foul! What was that?", "That's laps. That's a lot of laps." ],
    win:[ "Laps! Everybody do laps!", "Hit the showers. You're done." ], lose:[ "Good hustle. I'm proud. Don't make it weird.", "That's how we play! Even if I lost!" ] }),
  rival({ id:'pip', grab:["A trivial acquisition.", "Elementary. I'll take that."], check:["Check, as anticipated.", "Check. Consider your options carefully."], oops:["A rare lapse in my reasoning.", "Hm. Correct. You may proceed."], name:'Professor Pip', place:'The old library', elo:1150, skill:'Pins and skewers', color:'#c9a227', voice:'airy', rate:0.95,
    blurb:'Retired professor. Uses big words, sets bigger traps.',
    tag:"Today's lesson: your mistakes.", intro:[ "Ah, a pupil. Today's lesson is humility.", "Do take notes. There will be a quiz. You will fail it." ],
    blunder:[ "Most regrettable. See me after class.", "That move gets a D minus." ],
    win:[ "Class dismissed. Read chapter one again.", "An instructive loss, for you." ], lose:[ "Fascinating. I shall revise my lecture.", "Top marks. I am impressed, quietly." ] }),
  rival({ id:'tony', grab:["Fuggedaboutit, that's mine.", "Extra topping: your piece."], check:["Check! Hot out the oven!", "Check. You want that with a side of mate?"], oops:["Ay, I burned the pizza on that one.", "Okay, okay, nice slice."], name:'Big Tony', place:'The pizza shop', elo:1380, skill:'Trade when you are ahead', color:'#e63946', voice:'rounded', rate:1,
    blurb:'Owns the pizza shop. Big heart, big mouth, big attacks.',
    tag:'Extra cheese. Extra checkmate.', intro:[ "Sit down. Eat something. Then lose.", "Ay, you look hungry. Hungry for a beating?" ],
    blunder:[ "Ay! That's undercooked!", "You just dropped your slice on the floor." ],
    win:[ "That's a whole pie of pain, my friend.", "Fuhgeddaboudit. You're done." ], lose:[ "Ay! You got skills. Free slice.", "Okay, okay. You're family now." ] }),
  rival({ id:'frost', grab:["Mine.", "A clean edge. Taken."], check:["Check.", "Check. Stay calm."], oops:["A rare slip on the ice. Well seen.", "Hm. You found the crack."], name:'The Ice Queen', place:'The frozen lake', elo:1800, skill:'Patience and slow squeezes', color:'#8ecae6', voice:'airy', rate:0.9,
    blurb:'Figure skating champ. Calm, cold, and never in a hurry.',
    tag:"I'll freeze your pieces in place.", intro:[ "Cold board. Colder player.", "Take your time. You will lose either way." ],
    blunder:[ "Thin ice. You just fell through.", "How cold of you. To yourself." ],
    win:[ "Frozen. Next.", "Perfect score. Again." ], lose:[ "Hm. You melted me a little.", "Well played. I felt something. Briefly." ] }),
  rival({ id:'vic', grab:["Smooth. Just like that.", "Don't mind if I do."], check:["Check, my friend.", "Check. Relax, it only gets worse."], oops:["Heh. You got me fair and square.", "Okay, slick. Nice one."], name:'Slick Vic', place:'The rooftop lounge', elo:1780, skill:'Tricks and swindles', color:'#9d4edd', voice:'buttery', rate:1.1,
    blurb:'Smooth talker in shades. Turns lost positions into wins.',
    tag:'Trust me. That pawn is totally free.', intro:[ "You look like you play for fun. Cute.", "Relax. This won't take long." ],
    blunder:[ "Smooth. For me.", "Thank you kindly." ],
    win:[ "Smooth, right? Tell your friends who did it.", "Slick as always." ], lose:[ "Okay, okay. You're slick too.", "Didn't see that coming. And I see everything." ] }),
  rival({ id:'count', grab:["Your piece joins my collection. Mwahaha.", "Taken into the night!"], check:["Check! The darkness closes in!", "Check! Fear the cape!"], oops:["Argh, sunlight! You saw through me.", "Curses! A clever bite."], name:'Count Checkmate', place:'The castle hall', elo:1900, skill:'Attacking the king', color:'#7a1f3d', voice:'airy', rate:0.9,
    blurb:'Dramatic old count in a cape. Lives for the attack, hates sunlight.',
    tag:'I vant to take your king.', intro:[ "Welcome to my castle. You may never leave.", "Ah, a visitor. How delightful. How doomed." ],
    blunder:[ "Mwahaha. A gift for the Count.", "Such a dark choice. I love it." ],
    win:[ "Mwahaha. Another victory for the night.", "Your king is mine. Goodnight." ], lose:[ "Curses! The sun rises on my defeat.", "You have bested the Count. Impressive." ] }),
  rival({ id:'robo', grab:["Piece acquired. Beep.", "Capture complete."], check:["Check. Threat level: high.", "Check. Calculating your doom."], oops:["Error. Error. You found a bug.", "Beep. Unexpected. Recalculating."], name:'Robo-9', place:'The robot lab', elo:2050, skill:'Calculation, deep and cold', color:'#5c677d', voice:'glassy', rate:1.05,
    blurb:'A chess robot built to win. Beeps when you blunder.',
    tag:'Beep. Blunder detected.', intro:[ "BEEP. CALCULATING YOUR LOSS. 99.7 PERCENT.", "HELLO HUMAN. PREPARE FOR DEFEAT." ],
    blunder:[ "ERROR DETECTED. YOURS.", "BEEP BOOP. THANK YOU FOR THE PIECE." ],
    win:[ "TARGET DEFEATED. REBOOTING EGO.", "GAME OVER. INSERT BETTER HUMAN." ], lose:[ "ERROR. HUMAN TOO STRONG. RESPECT DOT EXE.", "SYSTEM FAILURE. YOU ARE IMPRESSIVE." ] }),
  /* ---- Beginner League: tutors who explain, then let you try it, then quiz you ---- */
  rival({ id:'carla', grab:["Stop right there, that piece is mine.", "Crossing over and taking that. Thank you!"], check:["Check! Look both ways, sweetie.", "Check. Hands where I can see them."], oops:["Oops, I didn't look both ways there.", "You caught me. Good eyes!"], name:'Crossing Guard Carla', place:'The park gate', elo:20, skill:'The board, setting up and the pawn', color:'#ff9f1c', voice:'glassy', rate:1.05, reward:25,
    blurb:'Gets kids across the street and beginners across the board. Loud, patient, a little bossy.',
    tag:'Look both ways before you blunder.', intro:[ "Stop! Look both ways! Okay, now look at the board.", "I watch every street crossing. I'll be watching every move you make too." ],
    win:[ "Look at you, all safe and sound.", "Gold star. Don't let it go to your head." ], lose:[ "Back to the curb. Try again." ],
    lesson:{
      slides:[
        { t:'Welcome to chess', s:'Two players, White and Black, 16 pieces each. White goes first.', d:{ fen:'start' } },
        { t:'The board', s:'64 squares. Light square in the bottom-right corner: light on the right.', d:{ hl:'h1', coords:true } },
        { t:'Square names', s:'Files go a to h, ranks go 1 to 8. Every square has a name, like e4.', d:{ hl:'e4', coords:true } },
        { t:'Setting up', s:'Pawns in front. Behind them: rook, knight, bishop, queen, king, bishop, knight, rook. Queen on her own color.', d:{ fen:'start', hl:'d1 d8' } },
        { t:'How you win', s:'Trap the enemy king so he can\'t escape. That\'s checkmate.', d:{ p:'kg8 pf7 pg7 ph7 Re8 Kg1', x:'g8' } },
        { t:'The king', s:'Moves one square any way. Never into danger. Keep him safe.', d:{ p:'Ke4', dots:'d3 e3 f3 d4 f4 d5 e5 f5' } },
      ],
      hunt:true, drills:['king'],
      quiz:[
        { q:'How many squares are on a chess board?', a:['64', '32', '100'] },
        { q:'Who moves first?', a:['White', 'Black', 'Whoever wants to'] },
        { q:'How do you win a game of chess?', a:['Checkmate the enemy king', 'Take every enemy piece', 'Get a piece to the other side'] },
        { q:'How far can the king move?', a:['One square, any direction', 'As far as he likes', 'Two squares and one to the side'] },
      ] } }),
  rival({ id:'mo', grab:["Signed, sealed, captured.", "Special delivery: one of your pieces, to me."], check:["Check. Knock knock, mail's here.", "Check. Your king has a package to sign for."], oops:["Return to sender. I left that open.", "Ah, wrong address. Nice catch."], name:'Mailman Mo', place:'The mail route', elo:40, skill:'The rook, the bishop and the knight', color:'#2f5d9e', voice:'rounded', rate:1, reward:27,
    blurb:'Delivers mail in straight lines, diagonals and the odd L-shaped shortcut. Never late, never lost.',
    tag:'Special delivery: checkmate.', intro:[ "Special delivery: one checkmate, with your name on it.", "I walk this route every day. Straight lines and diagonals, baby." ],
    win:[ "Delivered. Signed, sealed, schooled.", "Package received. You're a natural." ], lose:[ "Return to sender. Try again." ],
    lesson:{
      slides:[
        { t:'Capturing', s:'Land on an enemy piece to take it. Never your own.', d:{ p:'Rd2 nd6', dots:'d3 d4 d5', x:'d6' } },
        { t:'The rook', s:'Straight lines, as far as it likes. Worth 5 pawns.', d:{ p:'Rd4', dots:'d1 d2 d3 d5 d6 d7 d8 a4 b4 c4 e4 f4 g4 h4' } },
        { t:'Blocked', s:'Only the knight jumps. Everyone else stops when something\'s in the way.', d:{ p:'Rd4 Pd6 bg4', dots:'d5 d3 d2 d1 c4 b4 a4 e4 f4', x:'g4' } },
        { t:'The bishop', s:'Diagonals, as far as it likes. Stays on one color. Worth 3.', d:{ p:'Bd4', dots:'a1 b2 c3 e5 f6 g7 h8 a7 b6 c5 e3 f2 g1' } },
        { t:'Two bishops', s:'One rules the light squares, one the dark. A team.', d:{ p:'Bc1 Bf1', hl:'c1 f1' } },
      ],
      drills:['rook', 'bishop'],
      quiz:[
        { q:'How does the rook move?', a:['Straight lines: up, down, left or right', 'Diagonals only', 'One square at a time'] },
        { q:'A bishop starts on a dark square. Where can it go?', a:['Only dark squares, all game', 'It switches color every move', 'Anywhere it likes'] },
        { q:'Which is worth more, a rook or a bishop?', a:['The rook', 'The bishop', 'They are worth the same'] },
      ] } }),
  rival({ id:'fran', grab:["Picked that one fresh.", "Into the basket it goes."], check:["Check. Don't make me get the pitchfork.", "Check. Your king's out of the barn."], oops:["Shoot, I left the gate open.", "Well, the fox got my chicken. Nice."], name:'Farmer Fran', place:'The farm stand', elo:60, skill:'The queen, the king and taking pieces', color:'#3a7d44', voice:'buttery', rate:0.95, reward:29,
    blurb:'Runs the farm stand. Knows queens, knows kings, sells the best peaches in the county.',
    tag:'I grow pawns into queens.', intro:[ "Howdy. Welcome to my farm. Let's see what you've got.", "Pull up a hay bale and let's play." ],
    win:[ "Well butter my biscuit. You got it.", "That's a blue ribbon right there." ], lose:[ "Back to the barn, partner. One more go." ],
    lesson:{
      slides:[
        { t:'The queen', s:'Rook plus bishop: any line, any distance. Worth 9.', d:{ p:'Qd4', dots:'d1 d2 d3 d5 d6 d7 d8 a4 b4 c4 e4 f4 g4 h4 a1 b2 c3 e5 f6 g7 h8 a7 b6 c5 e3 f2 g1' } },
        { t:'Keep her safe', s:'Lose her, likely lose the game. Bring her out after your knights and bishops.' },
        { t:'The knight', s:'Moves in an L: two one way, one to the side. Worth 3.', d:{ p:'Nd4', dots:'c2 e2 b3 f3 b5 f5 c6 e6' } },
        { t:'The jumper', s:'The only piece that jumps. Always lands on the other color.', d:{ p:'Nb1 Pa2 Pb2 Pc2 Pd2', dots:'a3 c3' } },
        { t:'The fork', s:'One knight hitting two pieces at once. Here the rook falls.', d:{ p:'Nc7 ke8 ra8 Kc1', hl:'c7', x:'e8 a8' } },
        { t:'What pieces are worth', s:'Pawn 1, knight 3, bishop 3, rook 5, queen 9. Never trade a big piece for a small one.', d:{ p:'Pa2 Nb1 Bc1 Ra1 Qd1' } },
        { t:'Your first moves', s:'A pawn to the middle, knights and bishops out, then castle. Do that every game.', d:{ p:'Pe4 Nf3 Bc4 Kg1 Rf1 Pf2 Pg2 Ph2', hl:'e4 f3 c4 g1' } },
      ],
      drills:['queen', 'knight'],
      quiz:[
        { q:'How does the queen move?', a:['Like a rook and a bishop together', 'Only in an L', 'One square at a time'] },
        { q:'Which piece can jump over other pieces?', a:['The knight', 'The queen', 'The bishop'] },
        { q:'About how many pawns is a queen worth?', a:['9', '3', '1'] },
      ] } }),
  rival({ id:'benny', grab:["Fresh out of the oven, and into my pocket.", "That piece? Sliced and wrapped."], check:["Check! Piping hot.", "Check. Rise and shine, little king."], oops:["I burned that one. Good grab.", "Ah, I took my eye off the oven."], name:'Baker Benny', place:'The corner bakery', elo:80, skill:'Check, checkmate and castling', color:'#c98b4a', voice:'rounded', rate:1, reward:31,
    blurb:'Up at 4 a.m. baking bread and explaining checkmate to anyone who walks in.',
    tag:"Your king's toast. I baked it myself.", intro:[ "Fresh out the oven: a hot checkmate, just for you.", "Grab a donut. This game has a lot of layers." ],
    win:[ "Now that's baked all the way through.", "Perfect crust. You're ready for a real game." ], lose:[ "Little doughy. Back in the oven." ],
    lesson:{
      slides:[
        { t:'The pawn', s:'One square forward, or two on its first move. Never back. Worth 1.', d:{ p:'Pe2 Pc5', dots:'e3 e4 c6' } },
        { t:'Pawn captures', s:'Pawns take one square diagonally forward. Straight ahead blocks them.', d:{ p:'Pe4 pe5 nd5 bf5', x:'d5 f5' } },
        { t:'Promotion', s:'Reach the last row and become any piece. Usually a queen.', d:{ p:'Pe7', dots:'e8' } },
        { t:'Check', s:'King under attack. Move him, block it, or take the attacker.', d:{ p:'Ke1 re8 Bd2', x:'e1', dots:'e3' } },
        { t:'Checkmate and stalemate', s:'Checkmate: no way out, game over. Stalemate: not in check, but no move you can make, so the game is a draw. Like here.', d:{ p:'ka8 Qb6 Kc1', hl:'a8' } },
        { t:'Castling', s:'Once a game: king slides two toward a rook, rook hops over. Neither can have moved, and no check.', d:{ p:'Kg1 Rf1 Pf2 Pg2 Ph2', hl:'g1 f1' } },
        { t:'En passant', s:'An enemy pawn jumps two and lands beside yours? Take it as if it moved one, right away.', d:{ p:'Pe5 pd5', dots:'d6', x:'d5' } },
        { t:'Other draws', s:'Also a draw: same position three times, too few pieces, 50 quiet moves, or a handshake.' },
      ],
      drills:['pawn'],
      quiz:[
        { q:'How does a pawn capture?', a:['One square diagonally forward', 'Straight ahead', 'Any direction'] },
        { q:'A pawn reaches the last row. What happens?', a:['It becomes a queen, rook, bishop or knight', 'It goes back to the start', 'Nothing'] },
        { q:'You are in check. What do you have to do?', a:['Get out of check right away', 'Nothing, just keep playing', 'Give a check back'] },
        { q:'Not in check, but no move you can make. What is that?', a:['Stalemate, a draw', 'Checkmate, a loss', 'You skip your turn'] },
      ] } }),
  rival({ id:'brick', grab:["You're not on the list. Out.", "That piece got bounced."], check:["Check. Back up, buddy.", "Check. Nobody gets past the door."], oops:["Okay, you slipped past me that time.", "I let that one in. My bad."], name:'Bouncer Brick', place:'The club door', elo:120, skill:'Pawn powers, draws and your first game', color:'#3b3b4f', voice:'rounded', rate:0.9, reward:40,
    blurb:'Big guy at the door of the Rookie League. Teaches the last rules, then you play him for real.',
    tag:"Your king's not on the list.", intro:[ "You wanna get into the Rookie League? Gotta get past me.", "First real game. Get your pieces out, castle, and watch what's hanging." ],
    blunder:[ "I saw that. Everybody saw that.", "That piece was just standing there, man." ],
    win:[ "Not tonight. Come back when you're ready.", "Door's closed, kid." ], lose:[ "Alright, alright. You're on the list. Go on in.", "Respect. Welcome to the Rookie League." ] }),
  /* ---- Master Class: the five above Madame Z ---- */
  rival({ id:'sora', grab:["Patience brings gifts.", "A small gain. Enough."], check:["Check. Breathe.", "Check. Stay centered."], oops:["The student sees the gap. Good.", "A loose stone. You noticed."], name:'Sensei Sora', place:'The mountain dojo', elo:2300, skill:'Endgame technique', color:'#d7263d', voice:'airy', rate:0.9,
    blurb:'Runs a dojo at the top of the mountain. Turns a tiny edge into a win, one quiet move at a time.',
    tag:'Breathe in. Checkmate out.', intro:[ "Bow to the board. Then lose to me.", "The last few moves are where beginners and masters get sorted out." ],
    blunder:[ "The mountain saw that. The mountain is disappointed.", "One careless step. That is all I need." ],
    win:[ "Patience wins. You will learn it someday.", "Again tomorrow. And the day after." ], lose:[ "The student beat the sensei. I bow to you.", "You have earned the black belt of the board." ] }),
  rival({ id:'delphine', grab:["Darling, that piece was beneath you anyway.", "I'll have that, thank you."], check:["Check, darling.", "Check. Do try to keep up."], oops:["How common of me. Well played.", "A rare misstep. Don't get used to it."], name:'Duchess Delphine', place:'The palace ballroom', elo:2400, skill:'Opening preparation', color:'#6a0dad', voice:'airy', rate:0.95,
    blurb:'Old money, sharp mind. Memorized every opening before she could ride a pony.',
    tag:'Darling, that opening? Tacky.', intro:[ "I prepared for you. Twenty moves deep. Darling.", "You'll find I've seen this position before. Many times." ],
    blunder:[ "Oh dear. That's not in any book.", "How very original. And very wrong." ],
    win:[ "Thank you for the lovely evening. You may go.", "Preparation, darling. It wins every time." ], lose:[ "Well. That was not in my notes.", "Bravo. I shall have to study harder." ] }),
  rival({ id:'pops', grab:["I'll take that. Don't worry, you'll get it back in the next game.", "Mine now. Watch how I did that."], check:["Check. Easy now, find the way out.", "Check. Take your time, nobody's rushing you."], oops:["Ha! You got me. Good eye.", "Well look at that. You're learning."], name:'Pops', place:'The stone tables in the park', elo:20, skill:'The board, setting up and the pawn', color:'#2f7d5b', voice:'rounded', rate:.92, reward:25,
    blurb:'Has played at the same stone table in the park for forty years. Knows everybody, and teaches anybody who sits down.',
    tag:'Sit down. I got you.', intro:[ "Pull up a seat. Everybody starts somewhere, and today you start here.", "Forty years at this table. I'll show you everything I know." ],
    blunder:[ "Easy now. Let's look at that one again.", "That happens to everybody. Watch this." ],
    win:[ "Good game. Come back tomorrow, same table.", "You'll get me one of these days." ], lose:[ "Now that's what I'm talking about! Peace!", "Look at you. I taught you too well." ] }),
  rival({ id:'closer', grab:["Acquired.", "Thank you. I'll add that to the portfolio."], check:["Check. Let's talk terms.", "Check. I don't like long meetings."], oops:["Hm. I didn't price that in.", "Noted. You're better than your file says."], name:'The Closer', place:'The skyline lounge', elo:1250, skill:'Fixing your repeat mistakes', color:'#2b3a55', voice:'buttery', rate:.95,
    blurb:'Closes big deals all day, then plays one game at the bar before going home. Calm, sharp, and he never wastes a move.',
    play:{ K:4, T:50, p:0.01, depth:10, ms:500 },
    tag:'Every move is a deal. Make good ones.', intro:[ "I have time for one game. Let's make it count.", "I read people for a living. You're about to give something away." ],
    blunder:[ "That's a bad deal. I'll take it.", "You just gave that away for free." ],
    win:[ "Deal closed. Good doing business with you.", "Come back when you've done your homework." ], lose:[ "Well played. I don't lose many deals.", "You out-negotiated me. That doesn't happen." ] }),
  rival({ id:'vault', grab:["Click. That one was unlocked.", "Thank you. I'll keep it safe."], check:["Check. Hear that click?", "Check. One more turn of the dial."], oops:["Hm. You found a lock I missed.", "Clever. I'll remember that one."], name:'The Locksmith', place:'The bank vault', elo:2100, skill:'Opening up any defense', color:'#3d4a5c', voice:'buttery', rate:0.9,
    blurb:'Calm, polite and never in a hurry. Spent his life learning how every lock works. Now he opens up chess defenses the same way.',
    tag:'Every defense has a combination.', intro:[ "Have a seat. Every position is a lock. Let's find yours.", "Relax. I never rush a lock, and I never rush a game." ],
    blunder:[ "Click. You just told me the combination.", "That door was open the whole time." ],
    win:[ "Opened. Come back when you've changed the code.", "Every lock opens for someone patient." ], lose:[ "Well. That's a lock I couldn't pick.", "You changed the combination on me. Respect." ] }),
  rival({ id:'winters', grab:["Fifty years, and they still leave pieces hanging.", "I'll take that, kid."], check:["Check, young one.", "Check. This table has seen it all."], oops:["Hm. Haven't seen that in years.", "Sharp. My old eyes missed it."], name:'Old Man Winters', place:'The park at dawn', elo:2500, skill:'Positional squeezes', color:'#5b6b7d', voice:'buttery', rate:0.85,
    blurb:'Has played at the same park table for 50 years. The legend says he has never lost there.',
    tag:'I was winning here before you were born.', intro:[ "Sit. Fifty years at this table. Make it interesting.", "I was beating hustlers here before your parents met." ],
    blunder:[ "Heh. Seen that one in 1979. Same result.", "You just gave away the square that matters." ],
    win:[ "Fifty years and counting. Come back next spring.", "The table stays mine." ], lose:[ "Well I'll be. Fifty years, and you did it.", "Shake my hand. You're the real thing." ] }),
  rival({ id:'blitz', grab:["Plundered! Arr!", "Into the treasure chest!"], check:["Check! All hands on deck!", "Check! Prepare to be boarded!"], oops:["Man overboard! Good shot, matey.", "Blast it, a hole in my hull!"], name:'Captain Blitz', place:'The pirate ship', elo:2650, skill:'Calculation under pressure', color:'#1d3557', voice:'rounded', rate:1.15,
    blurb:'Sails the seven seas playing speed chess. Sees ten moves ahead and talks the whole time.',
    tag:'Your king walks the plank.', intro:[ "Arr! Ten moves ahead and counting!", "All hands on deck. This one's gonna be fast." ],
    blunder:[ "Man overboard! Your piece, I mean.", "Arr, you just sprung a leak." ],
    win:[ "Walk the plank, matey!", "Another ship sunk. Full speed ahead!" ], lose:[ "Shiver me timbers. You outsailed me.", "Take the ship. You earned it, captain." ] }),
  rival({ id:'kingmaker', grab:["Taken.", "Every piece falls in time."], check:["Check.", "Check. You know how this ends."], oops:["You saw that. Few do.", "Good. Now show me more."], name:'The Kingmaker', place:'The top of the world', elo:2800, skill:'Everything. Nobody has seen him lose.', color:'#5c1420', voice:'airy', rate:0.85,
    blurb:'The final boss. Every champion had to sit across from him once. Most never came back.',
    tag:'Every king bows to me eventually.', intro:[ "So. You climbed the whole ladder. Sit down.", "Everyone who sits here thinks they are ready." ],
    blunder:[ "That move just ended your story.", "I expected more from someone who made it this far." ],
    win:[ "Come back when you are a legend.", "The crown stays with me. For now." ], lose:[ "It has been a long time. Take the crown, Champ.", "The board has a new king. You." ] }),
];
/* Six levels, Beginner to Master, and one rival in each. Beat that rival 3 times to move up a level.
   Each win makes them play a little harder, inside their level's strength. The Bully waits at the top. */
const SIX = ['pops','gertie','prodigy','closer','frost','bully'];
const WINS_TO_PASS = 3;
// the ten from Dec 22, kept only so old saves can carry over
const LADDER_IDS = ['pops','bully','gertie','prodigy','closer','sarge','frost','vault','winters','kingmaker'];
const LADDER10 = LADDER_IDS.slice();
const LEAGUES = [
  { id:'beginner', name:'Beginner League', short:'Beginner', color:'#5fd3c4', ids:['pops'] },
  { id:'rookie', name:'Rookie League', short:'Rookie', color:'#7fbf3f', ids:['gertie'] },
  { id:'street', name:'Street League', short:'Street', color:'#3fb6ff', ids:['prodigy'] },
  { id:'club', name:'Club League', short:'Club', color:'#b88cff', ids:['closer'] },
  { id:'pro', name:'Pro League', short:'Pro', color:'#ffd23f', ids:['frost'] },
  { id:'master', name:'Master Class', short:'Master', color:'#ff6b3d', ids:['bully'] },
];
// a level's rival plays at the low number on their first game and the high number on their third
const LEAGUE_ELO = { beginner:[20, 560], rookie:[400, 1000], street:[800, 1400], club:[1200, 1800], pro:[1600, 2250], master:[2050, 2850] };
/* the old leagues of five, kept so rivals who left keep their level (hidden, not deleted) and old progress can carry over */
const OLD6 = [
  { id:'beginner', ids:['carla','mo','fran','benny','brick'] },
  { id:'rookie', ids:['jimmy','pete','sal','ike','bully'] },
  { id:'street', ids:['dave','kai','gertie','scratch','prodigy'] },
  { id:'club', ids:['carl','pip','ex','tony','sarge'] },
  { id:'pro', ids:['frost','vic','count','robo','madame'] },
  { id:'master', ids:['sora','delphine','winters','blitz','kingmaker'] },
];
const ALL_COACHES = [...COACHES, ...NEW_RIVALS];
// everyone who isn't one of the six stays in the game files, hidden
{ ALL_COACHES.forEach(c => { if (SIX.includes(c.id)) return; const o = OLD6.find(l => l.ids.includes(c.id)); c.league = 'hidden'; c.tier = o ? o.id : 'club'; c.rung = 0; c.boss = false; });
  COACHES.length = 0; SIX.forEach(id => COACHES.push(ALL_COACHES.find(x => x.id === id))); }
/* Dec 30: the six, each with their own voice. */
const VOICES = {
  pops: { name:'Pops', skill:'Every rule, one step at a time', blurb:'Has played at the same stone table in the park for forty years. Kind, patient, and teaches anybody who sits down.',
    tag:'Sit down. I got you.' },
  gertie: { name:'Grandma Gertie', skill:'Traps: spot them, set them', blurb:'Sweetest grandma on the block. Offers you a cookie, calls you dear, then takes your queen without blinking.',
    tag:"Cookie, dear? Mind your queen.",
    intro:[ "Come sit, sweetie. Want a cookie? Then keep an eye on your king.", "Oh, a visitor! I do love an easy game.", "Sit, dear. Grandma doesn't bite. Much." ],
    blunder:[ "Oh, sweetie. I'll be taking that.", "Bless your heart. That's mine now.", "Oh dear. Grandma saw that from the kitchen." ],
    win:[ "Another one for the scrapbook. Cookie?", "Don't cry, dear. Everyone falls for that.", "Lovely game. For me." ],
    lose:[ "Well! Aren't you a clever one. Take two cookies.", "Hmph. I was going easy. Next time I won't." ] },
  prodigy: { name:'Lil Prodigy', skill:'Speed and tactics', blurb:'Looks like any kid at the rec center. Hoodie, messy hair, plays instantly and never looks up from the board.',
    tag:"I'm thirteen. You're cooked.",
    intro:[ "Ugh, another grown-up. I have homework in ten minutes, let's go fast.", "My mom said I have to be nice. I'm not gonna.", "You can go first. You'll need it." ],
    blunder:[ "HAHA wait, I need to show my friends this.", "Are you playing with your eyes closed?", "Bro. Even my little sister sees that." ],
    win:[ "Easy. I'm telling my whole class.", "GG. Bedtime's at eight, come back tomorrow.", "That's like my fifth win today." ],
    lose:[ "That's not fair, I was thinking about recess.", "Okay you're actually good. Don't tell my mom." ] },
  closer: { name:'The Closer', skill:'Fixing your repeat mistakes', blurb:'Slick salesman with a huge smile and a firm handshake. Sells you a bad move, then thanks you for your business.',
    tag:"Have I got a move for you.",
    intro:[ "Big smile, firm handshake. Let's do a deal, my friend.", "Sit down, sit down! This game is a steal. For me.", "I like you already. That's how I know I'll win." ],
    blunder:[ "Sold! Thank you for your business.", "That's a bad deal, friend. I'll take it.", "Free piece? Love it. No refunds." ],
    win:[ "Deal closed. Pleasure doing business!", "Tell your friends. I've got plenty of games in stock.", "Smile! You still got something out of it. A lesson." ],
    lose:[ "Ha! Good deal for you. Great deal, actually.", "Okay, you out-sold me. That never happens." ] },
  frost: { name:'The Ice Queen', skill:'Patience and slow squeezes', blurb:'Bored before you sit down. Never smiles, never rushes, and wins without looking at you.',
    tag:"Wake me when it's my move.",
    intro:[ "Oh. You again.", "Fine. Sit. Try not to bore me.", "Take your time. You will lose either way." ],
    blunder:[ "Yawn. Taken.", "That was expected.", "How dull. Mine." ],
    win:[ "Frozen. Next.", "That took longer than it should have.", "As I said. Boring." ],
    lose:[ "Hm. You woke me up.", "Well played. I felt something. Briefly." ] },
  bully: { name:'The Bully', skill:'Everything. He runs the whole park.', blurb:'The final boss. Owns the bench at the top of the park, heckles every game you play, and has never lost on his own turf.',
    tag:'Sit down. Get roasted.',
    intro:[ "So you made it all the way up here. Cute. Sit down.", "I watched every game you played to get here. Most of them were ugly.", "This is my bench. You're just visiting." ],
    win:[ "Back to the bottom, chump.", "Gimme the bench. That's mine.", "Come back when you can beat Grandma without crying." ],
    lose:[ "...I let you win. Rematch. Now.", "Okay. Okay. You got me. Don't tell anybody on the block.", "You beat me. On my bench. Ugh. Respect." ] },
};
SIX.forEach(id => { const c = ALL_COACHES.find(x => x.id === id); if (c) Object.assign(c, VOICES[id]); });
/* The Bully watches every game on the way up and has something to say about it. w: you won, l: you lost. */
const HECKLE = {
  pops: { w:[ "You beat a nice old man. Proud of yourself?", "Pops is a teacher, not a fighter. Don't get excited.", "Cool. Now try somebody who isn't on your side." ],
          l:[ "You lost to POPS? He was helping you!", "Pops literally told you the moves. Wow.", "I'm saving this one. For later." ] },
  gertie: { w:[ "Beat Grandma. Want a medal or a cookie?", "Gertie went easy on you. She told me.", "Okay, you didn't fall for the cookie. This time." ],
            l:[ "Grandma got you with the oldest trick there is.", "You lost to a grandma. In a cardigan.", "She baked you a pie and took your queen. Classic." ] },
  prodigy: { w:[ "You beat a kid in a hoodie. The crowd goes mild.", "He had homework. That's the only reason.", "Nice. Now he's crying to his mom about you." ],
             l:[ "A kid in a hoodie just wrecked you.", "He wasn't even looking at the board.", "Lil Prodigy's telling his whole class about you." ] },
  closer: { w:[ "You didn't buy what he was selling. Not bad.", "The Closer got closed. I'll allow it.", "His smile's gone. That's the first time." ],
            l:[ "He sold you a bad move and you paid full price.", "Shook his hand and lost your pieces. Nice.", "Read the fine print next time." ] },
  frost: { w:[ "You beat the Ice Queen. She still looks bored.", "Okay. Now you're getting close to my bench.", "One more level. Then it's me. Be scared." ],
           l:[ "She didn't even look at you. Brutal.", "Frozen solid. I could hear it from here.", "She yawned twice. I counted." ] },
};
// set one rival to their level's strength for win number step (0, 1 or 2): elo, engine, points, clock and lessons follow it
function tune(id, lg, step){
  const c = ALL_COACHES.find(x => x.id === id), [lo, hi] = LEAGUE_ELO[lg] || LEAGUE_ELO.beginner, s = Math.max(0, Math.min(WINS_TO_PASS - 1, step | 0));
  if (c.book === undefined) c.book = (c.play && c.play.book) || null;
  c.elo = Math.round(lo + (hi - lo) * s / (WINS_TO_PASS - 1)); c.play = Object.assign(playAt(c.elo), c.book ? { book: c.book } : {}); c.reward = Math.round(20 + c.elo / 14);
  c.league = lg; c.tier = lg; c.rung = LEAGUES.findIndex(l => l.id === lg) + 1; c.boss = lg === 'master';
  c.tutor = lg === 'beginner' && TUTOR_LESSONS[id] ? TUTOR_LESSONS[id] : undefined;
}
// steps: { beginner: 0..2, rookie: ... } how many times you've beaten each level's rival
function applyLeague(lg, steps){ LEAGUES.forEach(l => tune(l.ids[0], l.id, steps ? steps[l.id] : 0)); }
const RIVALS = Object.fromEntries(COACHES.map(c => [c.id, ({ bully:150, gertie:420, prodigy:800, ex:1250, sarge:1900, madame:3200 })[c.id] || Math.max(5, Math.round(c.elo * c.elo / 1400))]));

const TITLES = [
  [0,'Park Rat'],[100,'Bench Warmer'],[300,'Corner Kid'],[700,'Hustler'],[1500,'Shark'],
  [3000,'Boss of the Block'],[6000,'Park Legend'],[12000,'Grandmaster of the Block'],
];

/* Grandma Gertie's trap book (coach plays these as white when legal). */
const BOOK = { gertie:[ ['e4','Qh5','Bc4','Qxf7#'], ['e4','Bc4','Qh5','Qxf7#'], ['e4','Bc4','Qf3','Qxf7#'] ] };

/* Trap of the day. moves: SAN from the start position. quiz: the index (number of
   moves already played) where the player takes over, playing `side`; the player must
   find each move on their side from there; the other side is auto-played. */
const TRAPS = [
  { name:"Fool's Mate", side:'b', moves:['f3','e5','g4','Qh4#'], quiz:3,
    lesson:"The fastest checkmate there is. White opened the diagonal to their own king. Moving the f and g pawns early is risky." },
  { name:"Scholar's Mate", side:'w', moves:['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#'], quiz:6,
    lesson:"The queen and bishop both hit f7, the square only the king guards. Defend with ...g6 or ...Qe7 when the queen shows up on h5." },
  { name:"Legal's Mate", side:'w', moves:['e4','e5','Nf3','d6','Bc4','Bg4','Nc3','g6','Nxe5','Bxd1','Bxf7+','Ke7','Nd5#'], quiz:8,
    lesson:"White gives up the queen on purpose. The bishop and both knights then mate the king. Grabbing a queen can cost you the game." },
  { name:'Blackburne Shilling', side:'b', moves:['e4','e5','Nf3','Nc6','Bc4','Nd4','Nxe5','Qg5','Nxf7','Qxg2','Rf1','Qxe4+','Be2','Nf3#'], quiz:7,
    lesson:"Black lets White take the e5 pawn, then the queen swoops in on g2 and e4. The knight finishes with mate on f3." },
  { name:'Elephant Trap', side:'b', moves:['d4','d5','c4','e6','Nc3','Nf6','Bg5','Nbd7','cxd5','exd5','Nxd5','Nxd5','Bxd8','Bb4+','Qd2','Bxd2+','Kxd2','Kxd8'], quiz:11,
    lesson:"White grabs the d5 pawn, but Black gives up the queen and gets it back with a check on b4. Black comes out a whole piece ahead." },
  { name:'Lasker Trap', side:'b', moves:['d4','d5','c4','e5','dxe5','d4','e3','Bb4+','Bd2','dxe3','Bxb4','exf2+','Ke2','fxg1=N+'], quiz:11,
    lesson:"The pawn marches all the way and promotes to a knight with check, not a queen. A knight is the right pick here because it gives check." },
  { name:'Englund Gambit Trap', side:'b', moves:['d4','e5','dxe5','Nc6','Nf3','Qe7','Bf4','Qb4+','Bd2','Qxb2','Bc3','Bb4','Qd2','Bxc3','Qxc3','Qc1#'], quiz:7,
    lesson:"The queen check forks the king and the b2 pawn, then the pin on c3 wins everything. The rook on a1 has nowhere to hide." },
  { name:"Noah's Ark Trap", side:'b', moves:['e4','e5','Nf3','Nc6','Bb5','a6','Ba4','d6','d4','b5','Bb3','Nxd4','Nxd4','exd4','Qxd4','c5','Qd5','Be6','Qc6+','Bd7','Qd5','c4'], quiz:15,
    lesson:"Black's pawns surround the bishop on b3 like an ark. It has no squares left and gets trapped." },
  { name:'Fried Liver Attack', side:'w', moves:['e4','e5','Nf3','Nc6','Bc4','Nf6','Ng5','d5','exd5','Nxd5','Nxf7','Kxf7','Qf3+'], quiz:10,
    lesson:"White gives a knight to drag the king out to the middle of the board. With the queen and bishop aiming at it, the king is in big trouble." },
  { name:'Back Rank Blitz', side:'w', fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves:['Rd8#'], quiz:0,
    lesson:"The king is boxed in by its own pawns. One rook check on the back row is mate. Give your king an escape square." },
];

/* Mate-in-one puzzles: any mating move counts. */
const MATE1 = [
  { fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', name:'Back row' },
  { fen:'k7/8/1K6/8/8/8/8/7Q w - - 0 1', name:'King helps' },
  { fen:'6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', name:'Smothered' },
  { fen:'7k/7p/5N2/8/8/8/8/6RK w - - 0 1', name:'Arabian mate' },
  { fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', name:'Weak f7' },
  { fen:'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', name:'Open diagonal' },
  { fen:'1k6/ppp5/8/8/8/8/8/K6R w - - 0 1', name:'Corridor' },
  { fen:'7k/8/6K1/8/8/8/8/Q7 w - - 0 1', name:'Queen and king' },
  { fen:'6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', name:'Rook ladder' },
  { fen:'6k1/5p1p/6pQ/8/8/2B5/5PPP/6K1 w - - 0 1', name:'Backed-up queen' },
  { fen:'3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', name:'Black back row' },
  { fen:'k7/2P5/1K6/8/8/8/8/8 w - - 0 1', name:'Promote and mate' },
  { fen:'5r1k/6pp/8/8/8/8/1Q6/B5K1 w - - 0 1', name:'Long diagonal' },
  { fen:'6k1/6p1/6Kp/8/8/8/8/R7 w - - 0 1', name:'Rook finish' },
];

/* Tactics: engine-checked; the player's move counts if it is as good as the best. */
const TACTICS = [
  { fen:'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', ans:'d5c7', why:'It checks the king and hits the rook at the same time. The king has to move, then you take the rook.', name:'Knight fork', tip:'A knight check that also hits the rook.' },
  { fen:'4q3/8/8/4k3/8/8/8/R6K w - - 0 1', ans:'a1e1', why:'It checks the king. When the king steps aside, you take the queen behind him.', name:'Skewer', tip:'Check the king, then grab what is standing behind him.' },
  { fen:'6k1/5ppp/8/8/8/2q5/5PPP/2R3K1 w - - 0 1', ans:'c1c3', why:'Their queen had no guard, so you just take it.', name:'Free queen', tip:'Is any of their pieces left with nothing guarding it?' },
  { fen:'4k3/pp3ppp/2n5/1B6/3P4/8/PP3PPP/4K3 w - - 0 1', ans:'d4d5', why:'The knight can\'t move without leaving the king in check, so the pawn wins it.', name:'Pin and win', tip:'A pinned piece cannot run. Attack it with a pawn.' },
];

/* Beginner lessons on an empty board: land on every star. */
const LESSONS = [
  { id:'rook', piece:'r', name:'The Rook', start:'a1', stars:['a6','f6','f2'], par:3,
    text:'The rook slides in straight lines, up, down, left and right, as far as it likes.' },
  { id:'bishop', piece:'b', name:'The Bishop', start:'c1', stars:['f4','d6','h2'], par:3,
    text:'The bishop slides on diagonals and stays on the same color square forever.' },
  { id:'queen', piece:'q', name:'The Queen', start:'d1', stars:['d6','h2','b8','e8'], par:4,
    text:'The queen moves like a rook and a bishop combined. She is your strongest piece.' },
  { id:'knight', piece:'n', name:'The Knight', start:'b1', stars:['c3','e4','f6','h7'], par:4,
    text:'The knight jumps in an L: two squares one way, then one to the side. It hops over anything.' },
  { id:'king', piece:'k', name:'The King', start:'e1', stars:['e2','f3','g3'], par:3,
    text:'The king moves one square in any direction. Lose him and you lose the game, so keep him safe.' },
  { id:'pawn', piece:'p', name:'The Pawn', start:'e2', stars:['e4','e6','e8'], par:5,
    text:'Pawns move straight forward one square, or two on their first move. Reach the end and it becomes a queen.' },
];

/* Opening school: book lines with a reason for each of the player's moves. */
const OPENINGS = [
  { id:'italian', name:'Italian Game', side:'w', level:'Beginner',
    moves:['e4','e5','Nf3','Nc6','Bc4','Bc5','c3','Nf6','d3','d6','O-O','O-O'],
    tips:{ e4:'Grab the middle and open a road for your queen and bishop.', Nf3:'Bring out a knight and attack the e5 pawn.',
      Bc4:'The bishop aims at f7, the weakest square near the black king.', c3:'Gets ready to push d4 and own the middle.',
      d3:'Protects e4 and opens the way for your other bishop.', 'O-O':'Castle early: king safe, rook into play.' } },
  { id:'london', name:'London System', side:'w', level:'Beginner',
    moves:['d4','d5','Bf4','Nf6','e3','e6','Nf3','c5','c3','Nc6','Nbd2','Bd6','Bg3','O-O'],
    tips:{ d4:'Take the middle with the pawn in front of your queen.', Bf4:'Get the bishop out before e3 locks it in.',
      e3:'Supports d4 and frees the other bishop.', Nf3:'Bring the knight out toward the middle.', c3:'Backs up d4 so it stays strong.',
      Nbd2:'Bring out the other knight without blocking the c pawn.', Bg3:'Step the bishop back so Black can\'t swap it off.' } },
  { id:'qgd', name:"Queen's Gambit", side:'w', level:'Club',
    moves:['d4','d5','c4','e6','Nc3','Nf6','Bg5','Be7','e3','O-O','Nf3','Nbd7'],
    tips:{ d4:'Claim the center.', c4:'Offer a pawn to pull Black\'s d pawn away from the center.', Nc3:'Add pressure on d5.',
      Bg5:'Pin the knight that defends d5.', e3:'Open a path for the light-squared bishop.', Nf3:'Develop and get ready to castle.' } },
  { id:'sicilian', name:'Sicilian Najdorf', side:'b', level:'Club',
    moves:['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'],
    tips:{ c5:'Fight for d4 from the side and unbalance the game.', d6:'Stop a knight jump to e5 and free the bishop.',
      cxd4:'Trade a side pawn for White\'s center pawn.', Nf6:'Develop with an attack on e4.', a6:'Keep White pieces off b5 and get ready for ...e5 or ...b5.' } },
  { id:'caro', name:'Caro-Kann', side:'b', level:'Club',
    moves:['e4','c6','d4','d5','Nc3','dxe4','Nxe4','Bf5','Ng3','Bg6'],
    tips:{ c6:'Prepare ...d5 with solid support.', d5:'Challenge White\'s center right away.', dxe4:'Take the pawn and free your game.',
      Bf5:'Get the bishop out before ...e6 locks it in.', Bg6:'Keep the bishop on its best diagonal.' } },
];

/* Endgame gym (Madame Z). goal: 'mate' or 'promote'. limit: your moves. */
const ENDGAMES = [
  { id:'kq', name:'Queen mate', fen:'8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal:'mate', limit:15,
    tip:'Use the queen to shrink the box, bring your king up, then mate on the edge. Watch out for stalemate.' },
  { id:'kr', name:'Rook mate', fen:'8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal:'mate', limit:25,
    tip:'Cut the king off with the rook, walk your king over, and push him to the edge one row at a time.' },
  { id:'kp', name:'King and pawn', fen:'4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal:'promote', limit:12,
    tip:'Your king in front of the pawn is the key. Make a queen without letting it get taken.' },
  { id:'lucena', name:'Build a bridge', fen:'3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', goal:'promote', limit:15,
    tip:'The famous Lucena position: get the rook to the fourth row to block the checks, then walk out.' },
];

const TAUNTS = ['Too easy','Nice move','Oops','Check yourself','You got lucky','GG','Rematch?','Thinking...'];

/* Fun facts and true stories about chess and its players. Checked against well-known history. */
const FACTS = [
  { id:'india', tag:'History', t:'Born in India', s:'Chess grew out of a game called chaturanga, played in India around 1,500 years ago. It spread to Persia, then across the Arab world and into Europe.' },
  { id:'shahmat', tag:'History', t:'Where checkmate comes from', s:'The word checkmate comes from Persian. Shah means king, and shah mat roughly means the king is helpless.' },
  { id:'queen', tag:'History', t:'The queen got a power-up', s:'For centuries the queen could only move one square diagonally. In Europe in the late 1400s she got her huge modern powers, and games suddenly got much faster.' },
  { id:'lewis', tag:'History', t:'The Lewis chessmen', s:'About 800 years ago someone carved a set of chess pieces from walrus ivory. They were found on the Scottish island of Lewis in 1831, and most of them are in the British Museum today.' },
  { id:'shannon', tag:'Numbers', t:'More games than atoms', s:'Mathematician Claude Shannon estimated there are about 10 to the power of 120 different ways a chess game can play out. The observable universe has only about 10 to the power of 80 atoms.' },
  { id:'steinitz', tag:'Players', t:'The first world champion', s:'Wilhelm Steinitz became the first official world chess champion in 1886.' },
  { id:'morphy', tag:'Players', t:'Paul Morphy, the shooting star', s:'Paul Morphy from New Orleans sailed to Europe in 1858 and beat the best players there. Then he quit serious chess while he was still in his early twenties.' },
  { id:'capa', tag:'Players', t:'Capablanca learned by watching', s:'José Raúl Capablanca of Cuba learned chess at about age 4 just by watching his father play. He became world champion in 1921.' },
  { id:'menchik', tag:'Players', t:'Vera Menchik', s:'Vera Menchik became the first women\'s world champion in 1927 and kept the title until her death in 1944. She also beat many of the top men of her day.' },
  { id:'tal', tag:'Players', t:'The Magician from Riga', s:'Mikhail Tal won the world championship in 1960 with wild sacrifices that left opponents dizzy. People called him the Magician from Riga.' },
  { id:'fischer', tag:'Players', t:'Bobby Fischer at 14', s:'Bobby Fischer won the US Championship at just 14. In 1972 he beat Boris Spassky in Reykjavik, Iceland, in a match the whole world followed during the Cold War.' },
  { id:'kasparov', tag:'Players', t:'Kasparov at 22', s:'Garry Kasparov became world champion in 1985 at 22, the youngest ever at the time. He stayed number one in the world for about 20 years.' },
  { id:'polgar', tag:'Players', t:'Judit Polgár breaks the record', s:'Judit Polgár became a grandmaster at 15 in 1991, younger than Bobby Fischer had been. She went on to beat several world champions, including Garry Kasparov in 2002.' },
  { id:'ashley', tag:'Players', t:'Maurice Ashley', s:'Maurice Ashley, born in Jamaica and raised in Brooklyn, became the first Black grandmaster in 1999. He later became one of the best-known chess commentators.' },
  { id:'deepblue', tag:'Machines', t:'Deep Blue beats the champ', s:'In 1997 IBM\'s computer Deep Blue beat Garry Kasparov in a six-game match. It was the first time a computer beat a reigning world champion in a match.' },
  { id:'turing', tag:'Machines', t:'Alan Turing\'s paper engine', s:'Around 1950 Alan Turing wrote one of the first chess programs. No computer could run it yet, so he worked out its moves by hand with pencil and paper.' },
  { id:'carlsen', tag:'Players', t:'Magnus Carlsen', s:'Magnus Carlsen of Norway became a grandmaster at 13. His peak rating of 2882, reached in 2014, is the highest ever recorded.' },
  { id:'houyifan', tag:'Players', t:'Hou Yifan at 16', s:'Hou Yifan of China won the women\'s world championship in 2010 at 16, the youngest player ever to win that title.' },
  { id:'gukesh', tag:'Players', t:'The youngest world champion', s:'In 2024 Gukesh Dommaraju of India beat Ding Liren and became the youngest undisputed world champion ever, at 18.' },
  { id:'katwe', tag:'Players', t:'The Queen of Katwe', s:'Phiona Mutesi grew up in Katwe, a poor neighborhood of Kampala, Uganda, and learned chess at a church program. She went on to play for her country, and her story became the 2016 Disney film Queen of Katwe.' },
  { id:'boom', tag:'History', t:'The 2020 chess boom', s:'In 2020, with people stuck at home and the show The Queen\'s Gambit on TV, millions of new players signed up to play chess online.' },
  { id:'blind', tag:'Skills', t:'Playing blindfolded', s:'Strong players can play without seeing the board at all, keeping the whole game in their heads. Some have played many blindfold games at the same time.' },
  { id:'touch', tag:'Rules', t:'Touch it, move it', s:'In serious games, if you touch one of your pieces you have to move it. If you only want to straighten a piece, say "adjust" first.' },
  { id:'stalemate', tag:'Rules', t:'The stalemate fumble', s:'Lots of easy wins turn into draws because the winning side traps the lonely king without giving check. That\'s stalemate. The Bully calls it fumbling at the goal line.' },
];

/* Puzzle of the day: every answer checked by a mate solver (scripts/mate.cjs). easy = mate in one, hard = mate in two with the key moves listed. */
const DAILY = {
  easy: [
    { fen:'3rkr2/8/8/8/8/1Q6/8/6K1 w - - 0 1', name:'Shoulder pads', show:{ mk:{ d8:'bad', f8:'bad', e6:'goal' }, ar:['b3-e6'] }, hint:'His own rooks block his escape. Hit him from the front.' },
    { fen:'5r2/4Nppk/8/8/8/8/6PP/4Q1K1 w - - 0 1', name:"Anastasia's mate", show:{ mk:{ g6:'good', h4:'goal' }, ar:['e7-g6', 'e1-h4'] }, hint:'Your knight already covers g6. Use the open h-file.' },
    { fen:'6k1/5p1p/8/8/8/8/1B6/3R2K1 w - - 0 1', name:'Bishop backup', show:{ mk:{ g7:'good', d8:'goal' }, ar:['b2-g7', 'd1-d8'] }, hint:'The bishop covers g7. The rook finishes on the back row.' },
    { fen:'1k6/8/1K6/8/8/8/8/R6R w - - 0 1', name:'Two rooks', show:{ mk:{ a7:'good', b7:'good', c7:'good', h8:'goal' }, ar:['h1-h8'] }, hint:'Your king guards his escape squares. Slide a rook to the top row.' },
    { fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', name:'Back row', show:{ mk:{ f7:'bad', g7:'bad', h7:'bad', d8:'goal' }, ar:['d1-d8'] }, hint:'His own pawns trap the king. Use the back row.' },
    { fen:'6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', name:'Smothered', show:{ mk:{ g8:'bad', g7:'bad', h7:'bad', f7:'goal' }, ar:['g5-f7'] }, hint:'The king has no room at all. Your knight jumps in.' },
    { fen:'7k/7p/5N2/8/8/8/8/6RK w - - 0 1', name:'Arabian mate', show:{ mk:{ g8:'goal' }, ar:['f6-g8', 'g1-g8'] }, hint:'The knight covers the escape squares. Let the rook check.' },
    { fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', name:'Weak f7', show:{ mk:{ f7:'goal' }, ar:['h5-f7', 'c4-f7', 'e8-f7:bad'] }, hint:'Only the king guards f7. Your queen and bishop both aim there.' },
    { fen:'1k6/ppp5/8/8/8/8/8/K6R w - - 0 1', name:'Corridor', show:{ mk:{ a7:'bad', b7:'bad', c7:'bad', h8:'goal' }, ar:['h1-h8'] }, hint:'His pawns are a wall. Slide to the back row.' },
    { fen:'5r1k/6pp/8/8/8/8/1Q6/B5K1 w - - 0 1', name:'Long diagonal', show:{ mk:{ g7:'goal' }, ar:['a1-g7', 'b2-g7'] }, hint:'Your bishop already aims at g7.' },
  ],
  hard: [
    { fen:'5r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1', name:'Queen sacrifice', keys:['Qg8+'], show:{ mk:{ g8:'goal', f7:'good' }, ar:['b3-g8', 'f8-g8:bad'] }, hint:'Give him your queen so his own rook boxes him in. Then the knight.' },
    { fen:'r4r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1', name:'Smothered again', keys:['Qg8+'], show:{ mk:{ g8:'goal', f7:'good' }, ar:['b3-g8', 'f8-g8:bad'] }, hint:'Same trick, more pieces. Make him take the queen.' },
    { fen:'r2qkb1r/ppp2ppp/2np4/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 1', name:"Légal's trap", keys:['Bxf7+'], show:{ mk:{ d1:'bad', f7:'goal' }, ar:['c4-f7'] }, hint:'Forget the queen he took. Check on f7 and drag the king out.' },
    { fen:'4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1', name:'Opera house', keys:['Qb8+'], show:{ mk:{ b8:'goal', d8:'good' }, ar:['b3-b8', 'd7-b8:bad'] }, hint:'Throw the queen at b8. His knight takes, and the d-file opens.' },
    { fen:'7k/8/8/8/8/8/R7/1R4K1 w - - 0 1', name:'Rook ladder', keys:['Ra7','Rb7'], show:{ mk:{ a7:'goal', b8:'good' }, ar:['a2-a7'] }, hint:'One rook locks a row. Next move the other rook goes to the top.' },
    { fen:'7k/8/5K2/8/8/8/8/1Q6 w - - 0 1', name:'Queen squeeze', keys:['Kg6','Qb7','Qg1'], show:{ mk:{ g8:'bad', h7:'bad', b7:'goal' }, ar:['b1-b7'] }, hint:'Take away his squares first, check second. Watch for stalemate.' },
    { fen:'k7/8/2K5/8/8/8/8/7R w - - 0 1', name:'King and rook', keys:['Kc7','Kb6'], show:{ mk:{ b6:'goal' }, ar:['c6-b6'] }, hint:'Bring your king closer first. The rook can wait.' },
    { fen:'k7/8/8/2K5/8/8/8/1Q6 w - - 0 1', name:'King walk', keys:['Kc6'], show:{ mk:{ c6:'goal' }, ar:['c5-c6'] }, hint:'Your king steps up. Then the queen mates whatever he does.' },
    { fen:'7k/8/8/6K1/8/8/8/R7 w - - 0 1', name:'Face off', keys:['Kg6'], show:{ mk:{ g6:'goal', a8:'good' }, ar:['g5-g6'] }, hint:'Stand your king in front of his. Then the rook mates on the edge.' },
  ],
  right: [ "Okay, okay. Even a broken clock finds mate.", "Fine. You got me today. Tomorrow I'm back.", "Clean. I hate it. See you tomorrow.", "Look at you. Somebody actually studied." ],
  wrong: [ "That's not mate. That's a suggestion.", "Bold. Wrong, but bold.", "My grandma sees that one. Try again.", "The king just laughed at you. Again." ],
};

/* ---- The Beginner League uses the Chess school's own lessons: each tutor hands you three of them, in order.
   Learn and Play share the progress, so a lesson done in one place is done in both. ---- */
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const TUTOR_LESSONS = { pops:['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12', 's13', 's14', 's15'] };
applyLeague('beginner');

/* lesson demos: a step that explains something also acts it out. demo is a list of frames played in a loop:
   m moves pieces ('c1-f4', 'e1-g1 h1-f1', 'xd5' takes a piece off, 'b8=q' turns it into a queen), mk lights squares,
   ar draws arrows, g slides a see-through ghost (a move that isn't allowed), c is the short line under the board. */
const DM_SQ = (pick) => [...'abcdefgh'].flatMap((f, i) => [1,2,3,4,5,6,7,8].filter(r => pick(i, r)).map(r => f + r));
const DM_DARK = DM_SQ((i, r) => (i + r - 1) % 2 === 0), DM_LIGHT = DM_SQ((i, r) => (i + r - 1) % 2 === 1);
const DM_ROW = (...rs) => DM_SQ((i, r) => rs.includes(r)), DM_COL = (f) => DM_SQ((i) => 'abcdefgh'[i] === f);
const DM = (kind, list, extra) => Object.assign(Object.fromEntries((typeof list === 'string' ? list.split(' ') : list).map(q => [q, kind])), extra || {});

/* Chess school: the whole game from zero, one tiny step at a time. The Bully teaches every lesson.
   Step kinds: show (look at an idea on the board), tap, stars, move. Steps with check:true are the lesson's quiz. */
const E8 = '8/8/8/8/8/8/8/8 w - - 0 1';
const SCHOOL = [
  { id:'s1', part:'Beginner', t:'What chess is', sub:'The goal, the board, square names', steps:[
    { k:'show', fen:START, marks:{ e1:'goal', e8:'goal' }, t:"Two armies, one goal", s:"White against Black, 16 pieces each. Trap the other king to win: checkmate.", demo:[
      { mk:DM('good', DM_ROW(1, 2)), c:'White: 16 pieces' },
      { mk:DM('bad', DM_ROW(7, 8)), c:'Black: 16 pieces' },
      { mk:{ e8:'bad' }, ar:[{ from:'e1', to:'e8', kind:'you' }], c:'Trap this king to win', ms:2000 }] },
    { k:'show', fen:E8, marks:{ h1:'good' }, labels:'all', t:"The board", s:"64 squares, 8 rows by 8 columns. A light square sits in your right corner.", demo:[
      { mk:DM('good', DM_ROW(1)), c:'A row: 8 squares across' },
      { mk:DM('good', DM_COL('a')), c:'A column: 8 squares up' },
      { mk:{ h1:'good' }, c:'Light square, right corner', ms:2000 }] },
    { k:'tap', fen:E8, ans:['a1'], glow:true, t:"Squares have names", s:"Columns are letters, a to h, left to right. Rows are numbers, 1 to 8, bottom to top. The bottom left square is a1.", do:"Tap a1.", no:"Bottom left corner: column a, row 1.", why:"a1. Column first, then row." },
    { k:'tap', fen:E8, ans:['e4'], glow:true, t:"Read a name", s:"Go across to the letter, then up to the number. e4 means column e, row 4.", do:"Tap e4.", no:"Find column e along the bottom, then go up to row 4.", why:"Now you can read any square. I'll say things like e4 all the time." },
    { k:'tap', fen:E8, ans:['h8'], glow:true, t:"The far corner", s:"Top right is the last square: column h, row 8.", do:"Tap h8.", no:"Top right corner.", why:"a1 to h8. You know the whole map." },
    { k:'tap', check:true, fen:E8, ans:['c6'], t:"Find c6", s:"No lights this time.", do:"Tap c6.", no:"Column c, then up to row 6.", why:"Right on c6." },
    { k:'tap', check:true, fen:E8, ans:['f3'], t:"Find f3", s:"Letter first, then number.", do:"Tap f3.", no:"Column f, then up to row 3.", why:"f3. Easy." },
    { k:'tap', check:true, fen:E8, ans:['d1'], t:"Find d1", s:"Row 1 is the bottom row.", do:"Tap d1.", no:"Column d, bottom row.", why:"d1. That's where your queen will live." },
  ]},
  { id:'s2', part:'Beginner', t:'Set up the board', sub:'Put every piece in its place', steps:[
    { k:'tap', fen:E8, ans:['a2','b2','c2','d2','e2','f2','g2','h2'], glow:true, t:"Pawns go in front", s:"White's 8 pawns are the small pieces. They fill row 2, the whole second row.", do:"Tap every square in row 2.", no:"Row 2 is the second row from the bottom.", why:"8 pawns in a wall. They go in front of everything." },
    { k:'tap', fen:'8/8/8/8/8/8/PPPPPPPP/8 w - - 0 1', ans:['a1','h1'], glow:true, t:"Rooks in the corners", s:"The 2 rooks look like castle towers. They stand in the corners of row 1.", do:"Tap the two corners of row 1.", no:"Corners only: a1 and h1.", why:"Rooks on a1 and h1." },
    { k:'tap', fen:'8/8/8/8/8/8/PPPPPPPP/R6R w - - 0 1', ans:['b1','g1'], glow:true, t:"Knights next", s:"The 2 knights look like horses. Each one stands right next to a rook.", do:"Tap the squares next to the rooks.", no:"Right beside each rook: b1 and g1.", why:"Knights on b1 and g1." },
    { k:'tap', fen:'8/8/8/8/8/8/PPPPPPPP/RN4NR w - - 0 1', ans:['c1','f1'], glow:true, t:"Bishops next", s:"The 2 bishops have pointed hats. Each one stands next to a knight.", do:"Tap the squares next to the knights.", no:"Right beside each knight: c1 and f1.", why:"Bishops on c1 and f1." },
    { k:'tap', fen:'8/8/8/8/8/8/PPPPPPPP/RNB2BNR w - - 0 1', ans:['d1'], glow:true, t:"The queen", s:"Two squares left. The queen takes the one that matches her color: the white queen goes on the light square, d1.", do:"Tap the light square in the middle.", no:"The queen goes on d1, the light one.", why:"Queen on her own color. Remember that trick." },
    { k:'tap', fen:'8/8/8/8/8/8/PPPPPPPP/RNBQ1BNR w - - 0 1', ans:['e1'], glow:true, t:"The king", s:"The king is the tallest piece, with a cross on top. He takes the last square, e1, next to his queen.", do:"Tap the last empty square.", no:"Only one square left in row 1: e1.", why:"Your army is ready." },
    { k:'show', fen:START, marks:{ d1:'goal', d8:'goal', e1:'last', e8:'last' }, t:"Black mirrors you", s:"Black sets up the same way on rows 7 and 8. Queen faces queen. King faces king.", demo:[
      { mk:DM('bad', DM_ROW(7, 8)), c:'Black: rows 7 and 8' },
      { mk:{ d1:'goal', d8:'goal' }, ar:[{ from:'d1', to:'d8', kind:'you' }], c:'Queen faces queen' },
      { mk:{ e1:'good', e8:'good' }, ar:[{ from:'e1', to:'e8', kind:'you' }], c:'King faces king' }] },
    { k:'tap', check:true, fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w - - 0 1', ans:['d1'], t:"Where does the queen go?", s:"The queen is missing.", do:"Tap the queen's square.", no:"The queen goes on her own color, next to the king.", why:"d1. Queen on her color." },
    { k:'tap', check:true, fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKB1R w - - 0 1', ans:['b1','g1'], t:"Where do the knights go?", s:"Both knights are missing.", do:"Tap both knight squares.", no:"Knights stand right next to the rooks.", why:"b1 and g1." },
    { k:'tap', check:true, fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RN1QK1NR w - - 0 1', ans:['c1','f1'], t:"Where do the bishops go?", s:"Both bishops are missing.", do:"Tap both bishop squares.", no:"Bishops stand next to the knights.", why:"c1 and f1. You can set up a board." },
  ]},
  { id:'s3', part:'Beginner', t:'Turns and the pawn', sub:'White goes first. The little guy.', steps:[
    { k:'show', fen:START, arrows:[{ from:'e2', to:'e4', kind:'you' }], t:"White goes first", s:"White always makes the first move. Then Black, then White. One move each, back and forth. You can't pass.", demo:[
      { m:'e2-e4', mk:{}, c:'1. White moves' },
      { m:'e7-e5', mk:{}, c:'2. Then Black' },
      { m:'g1-f3', mk:{}, c:'3. White again' },
      { m:'b8-c6', mk:{}, c:'4. Black again' }] },
    { k:'stars', p:'Pe2', stars:['e3'], glow:true, t:"Pawns step forward", s:"A pawn moves straight ahead, one square. It can never go backward.", do:"Tap the pawn, then the star.", why:"One step forward. That's a normal pawn move." },
    { k:'stars', p:'Pd2', stars:['d4'], glow:true, par:1, t:"The first-move jump", s:"On its very first move, a pawn may jump 2 squares instead of 1.", do:"Jump the pawn 2 squares to the star.", why:"Only on its first move. After that, 1 square at a time." },
    { k:'show', p:'Pe4 pe5', marks:{ e5:'bad' }, t:"Blocked", s:"A pawn can't move into a piece in front of it. These two pawns are stuck.", demo:[
      { mk:{ e5:'bad' }, ar:[{ from:'e4', to:'e5', kind:'bad' }], c:'White pawn: blocked' },
      { mk:{ e4:'bad' }, ar:[{ from:'e5', to:'e4', kind:'bad' }], c:'Black pawn: blocked too' },
      { p:'Pe4', mk:{}, c:'Take the black pawn away...' },
      { m:'e4-e5', mk:{}, c:'...and now it can move' }] },
    { k:'stars', p:'Pe4 pd5 pe5', stars:['d5'], glow:['e4'], t:"Taking on a slant", s:"A pawn takes one square diagonally forward. That's the only way a pawn takes.", do:"Take the black pawn on d5.", why:"Moves straight, takes on a slant. Beginners mix this up all the time." },
    { k:'tap', check:true, p:'Pc2', from:'c2', ans:'auto', t:"Where can it go?", s:"This pawn hasn't moved yet.", do:"Tap every square this pawn can move to.", no:"Straight ahead only. 1 or 2 squares on its first move.", why:"c3 and c4." },
    { k:'tap', check:true, p:'Pd4 pd5 pc5', from:'d4', ans:'auto', t:"Blocked, but hungry", s:"Look ahead and look at the slants.", do:"Tap every square this pawn can move to.", no:"Straight ahead is blocked. Look on the slant.", why:"Only c5. It takes on a slant." },
    { k:'move', check:true, fen:'4k3/8/8/3p1n2/4P3/8/8/4K3 w - - 0 1', ok:['exf5'], glow:['e4'], t:"Take the knight", s:"Your pawn on e4 can take the pawn on d5 or the knight on f5.", do:"Take the knight on f5 with your pawn.", no:"That's the pawn. Take the knight, it's worth more.", why:"A pawn just ate a knight. Great trade." },
    { k:'game', p:'Pb2 Pc2 Pd2 pb7 pc7 pd7', goal:'race', depth:3, slack:10, t:'Mini-game: Pawn Race', s:'Three pawns each. The first pawn to reach the far side wins. Pawns can take each other.', do:'Get one of your pawns to row 8 first.', why:'You won the race. A pawn nobody can stop wins games.' },
  ]},
  { id:'s4', part:'Beginner', t:'The rook', sub:'Straight lines, any distance', steps:[
    { k:'show', p:'Rd4', marks:{ d8:'goal', d1:'goal', a4:'goal', h4:'goal' }, arrows:[{ from:'d4', to:'d8' }, { from:'d4', to:'d1' }, { from:'d4', to:'a4' }, { from:'d4', to:'h4' }], t:"Meet the rook", s:"The rook slides straight: up, down, left or right. As far as it wants, in one move.", demo:[
      { m:'d4-d8', c:'Up, as far as it wants' }, { m:'d8-d4', c:'Up, as far as it wants', ms:700 },
      { m:'d4-h4', c:'Right' }, { m:'h4-a4', c:'Left, all the way' }, { m:'a4-d4', c:'Left, all the way', ms:700 },
      { m:'d4-d1', c:'Down' }, { m:'d1-d4', c:'Down', ms:700 }] },
    { k:'stars', p:'Ra1', stars:['a6'], glow:true, t:"Slide up", s:"One move can cross the whole board.", do:"Slide the rook to the star.", why:"Any distance in one move." },
    { k:'stars', p:'Ra1', stars:['h1', 'h8'], glow:true, t:"Around the corner", s:"A rook can't turn in one move. To turn, make a second move.", do:"Reach both stars.", why:"Two straight moves. That's the rook." },
    { k:'stars', p:'Rd1 Pd4', mover:'r', stars:['d6'], glow:['d1'], t:"It can't jump", s:"A rook stops at the first piece in its way. Your own pawn blocks the road.", do:"Get around the pawn to the star.", why:"Road blocked? Take another street." },
    { k:'stars', p:'Ra1 pa6', stars:['a6'], glow:true, t:"Take by landing", s:"Every piece except the pawn takes the same way it moves: land on the enemy piece and it's gone.", do:"Take the black pawn.", why:"Gone. That's a capture." },
    { k:'tap', check:true, p:'Rd4 Pd6 Pf4 pb4', from:'d4', ans:'auto', t:"Where can it go?", s:"Your own pawns block. The black pawn can be taken.", do:"Tap every square the rook can reach.", no:"Straight lines only, and it stops at the first piece.", why:"You saw the blocks and the capture." },
    { k:'move', check:true, fen:'k7/8/8/8/3q4/8/8/3R2K1 w - - 0 1', want:'take', take:'q', glow:['d1'], t:"Free queen", s:"The black queen on d4 is straight up the column from your rook on d1.", do:"Take the queen on d4 with your rook.", why:"A rook took a queen. Huge." },
    { k:'stars', check:true, p:'Rh1 Ph4', mover:'r', stars:['h6'], t:"Blocked again", s:"Your own pawn is in the way.", do:"Get the rook to the star.", why:"Around the block, no problem." },
  ]},
  { id:'s5', part:'Beginner', t:'The bishop', sub:'Slants, and one color forever', steps:[
    { k:'show', p:'Bd4', arrows:[{ from:'d4', to:'h8' }, { from:'d4', to:'a7' }, { from:'d4', to:'a1' }, { from:'d4', to:'g1' }], t:"Meet the bishop", s:"The bishop slides on slants, called diagonals. As far as it wants.", demo:[
      { m:'d4-h8', c:'Up a slant' }, { m:'h8-a1', c:'All the way down the slant' }, { m:'a1-d4', c:'All the way down the slant', ms:700 },
      { m:'d4-a7', c:'The other slant' }, { m:'a7-g1', c:'And down it' }, { m:'g1-d4', c:'And down it', ms:700 }] },
    { k:'stars', p:'Bc1', stars:['h6'], glow:true, t:"Slide on a slant", s:"Corner to corner in one move if nothing's in the way.", do:"Slide the bishop to the star.", why:"One long slant." },
    { k:'show', p:'Bc1 Bf1', marks:{ c1:'goal', f1:'good' }, t:"One color forever", s:"The c1 bishop only ever lands on dark squares. The f1 bishop only on light ones. You get one of each.", demo:[
      { mk:DM('reach', DM_DARK, { c1:'goal' }), c:'c1 bishop: dark squares only', ms:1800 },
      { m:'c1-h6', mk:DM('reach', DM_DARK), c:'c1 bishop: dark squares only' },
      { m:'h6-f8', mk:DM('reach', DM_DARK), c:'Still dark' },
      { m:'f8-a3', mk:DM('reach', DM_DARK), c:'Still dark' },
      { m:'a3-c1', mk:DM('reach', DM_DARK), c:'Never a light square' },
      { mk:DM('reach', DM_LIGHT, { f1:'good' }), c:'f1 bishop: light squares only', ms:1800 },
      { m:'f1-a6', mk:DM('reach', DM_LIGHT), c:'f1 bishop: light squares only' },
      { m:'a6-c8', mk:DM('reach', DM_LIGHT), c:'Still light' },
      { m:'c8-h3', mk:DM('reach', DM_LIGHT), c:'Still light' },
      { m:'h3-f1', mk:DM('reach', DM_LIGHT), c:'Never a dark square' },
      { mk:{ c1:'goal', f1:'good' }, c:'One of each', ms:2000 }] },
    { k:'stars', p:'Bc1', stars:['a3', 'f8'], glow:true, t:"Zig and zag", s:"To change direction, make another move.", do:"Reach both stars.", why:"Two slants. Notice: every star was a dark square." },
    { k:'tap', check:true, p:'Bf1 Pg2 pc4', from:'f1', ans:'auto', t:"Where can it go?", s:"Your pawn blocks one slant. A black pawn sits on the other.", do:"Tap every square the bishop can reach.", no:"Slants only, and it stops at the first piece.", why:"e2, d3 and the take on c4." },
    { k:'move', check:true, fen:'k7/8/8/8/8/2n5/8/B3K3 w - - 0 1', want:'take', take:'n', glow:['a1'], t:"Snack time", s:"A black knight on c3 sits on the slant of your bishop on a1.", do:"Take the knight on c3 with your bishop.", why:"Slid right up and took it." },
    { k:'stars', check:true, p:'Bc1 pe3', stars:['h6'], t:"Fastest way", s:"The pawn on e3 blocks the slant. Taking it is one way through.", do:"Reach the star in as few moves as you can.", why:"Took the pawn on the way. Smart." },
    { k:'game', p:'Ra1 Bf1 pb6 pc6 pf6 pg6', goal:'eat', depth:3, slack:6, mild:.4, t:'Mini-game: Stop the Pawns', s:'Pawns take one square diagonally down, so don\'t stop on those squares.', do:'Take all 4 pawns before one reaches the red row.', why:'Rook and bishop together, working the lines. Nice.' },
  ]},
  { id:'s6', part:'Beginner', t:'The knight', sub:'The L jump over anything', steps:[
    { k:'show', p:'Ne4', marks:{ c3:'goal', c5:'goal', d2:'goal', d6:'goal', f2:'goal', f6:'goal', g3:'goal', g5:'goal' }, arrows:[{ from:'e4', to:'f6' }], t:"Meet the knight", s:"The knight jumps in an L: 2 squares, then 1 to the side.", demo:[
      { m:'e4-f6', c:'2 up, 1 over' }, { m:'f6-e4', c:'2 up, 1 over', ms:700 },
      { m:'e4-c3', c:'2 over, 1 down' }, { m:'c3-e4', c:'2 over, 1 down', ms:700 },
      { m:'e4-g5', c:'2 over, 1 up' }, { m:'g5-e4', c:'2 over, 1 up', ms:700 },
      { m:'e4-d2', c:'2 down, 1 over' }, { m:'d2-e4', c:'2 down, 1 over', ms:700 }] },
    { k:'stars', p:'Nb1', stars:['c3'], glow:true, t:"Your first jump", s:"2 up, 1 to the side.", do:"Jump to the star.", why:"That's the L." },
    { k:'stars', p:'Ng1 Pe2 Pf2 Pg2 Ph2', mover:'n', stars:['f3'], glow:['g1'], t:"It jumps over pieces", s:"The knight is the only piece that can hop over others, friend or enemy.", do:"Jump over your pawns to the star.", why:"Pawns in the way don't matter to a knight." },
    { k:'stars', p:'Nb1', stars:['c3', 'e4', 'f6'], glow:true, t:"Hop, hop, hop", s:"Every jump lands on the other color.", do:"Reach all three stars.", why:"You're thinking in L shapes now." },
    { k:'tap', check:true, p:'Nb1', from:'b1', ans:'auto', t:"Every jump", s:"A knight near the edge has fewer jumps.", do:"Tap every square this knight can jump to.", no:"Not an L. 2 one way, then 1 to the side.", why:"a3, c3 and d2. Knights love the middle." },
    { k:'move', check:true, fen:'k7/8/8/2r5/8/3N4/8/4K3 w - - 0 1', want:'take', take:'r', glow:['d3'], t:"Jump on it", s:"The black rook on c5 is one L-jump from your knight on d3.", do:"Take the rook on c5 with your knight.", why:"Knight takes rook. Love it." },
    { k:'stars', check:true, p:'Na1', stars:['b5'], t:"The long way round", s:"No straight path for a knight. Count the hops.", do:"Reach the star in as few jumps as you can.", why:"Corner knights are slow. Keep yours in the middle." },
  ]},
  { id:'s7', part:'Beginner', t:'The queen', sub:'Rook plus bishop: your strongest piece', steps:[
    { k:'show', p:'Qd4', arrows:[{ from:'d4', to:'d8' }, { from:'d4', to:'h4' }, { from:'d4', to:'h8' }, { from:'d4', to:'a1' }, { from:'d4', to:'a7' }, { from:'d4', to:'a4' }], t:"Meet the queen", s:"The queen moves like a rook and a bishop together: straight or on a slant, any distance.", demo:[
      { m:'d4-d8', c:'Straight, like a rook' }, { m:'d8-d4', c:'Straight, like a rook', ms:700 },
      { m:'d4-a4', c:'Straight, like a rook' }, { m:'a4-d4', c:'Straight, like a rook', ms:700 },
      { m:'d4-h8', c:'On a slant, like a bishop' }, { m:'h8-d4', c:'On a slant, like a bishop', ms:700 },
      { m:'d4-a1', c:'On a slant, like a bishop' }, { m:'a1-d4', c:'On a slant, like a bishop', ms:700 }] },
    { k:'stars', p:'Qd1', stars:['d7'], glow:true, t:"Straight like a rook", s:"Up the column.", do:"Move the queen to the star.", why:"Straight. Rook style." },
    { k:'stars', p:'Qd1', stars:['h5'], glow:true, t:"Slants like a bishop", s:"Now on a slant.", do:"Move the queen to the star.", why:"Slant. Bishop style." },
    { k:'stars', p:'Qd1 pa4 pd7 ph7', stars:['a4', 'd7', 'h7'], glow:true, t:"Clean them up", s:"Mix straight and slant moves.", do:"Take all three pawns.", why:"One queen, three pawns gone." },
    { k:'move', check:true, fen:'1k6/8/8/7r/8/8/8/3QK3 w - - 0 1', want:'take', take:'r', glow:['d1'], t:"Long-range snack", s:"The black rook on h5 is on the slant of your queen on d1.", do:"Take the rook on h5 with your queen.", why:"She reaches across the whole board." },
    { k:'tap', check:true, p:'Qa1 Pa3 Pc1 pc3', from:'a1', ans:'auto', t:"Boxed in", s:"Your pawns block two lines. A black pawn sits on the slant.", do:"Tap every square the queen can reach.", no:"Straight or slant, stopping at the first piece.", why:"a2, b1, b2 and the take on c3." },
    { k:'move', check:true, fen:'4k3/8/2n5/8/3Q4/8/8/4K3 w - - 0 1', want:'safe', from:'d4', fromMsg:"Move the queen. She's the one in danger.", glow:['d4'], t:"Save the queen", s:"The black knight on c6 attacks your queen on d4. She's worth 9. Never leave her where she can be taken.", do:"Move the queen to a square the knight can't reach.", why:"Before every move, ask: is anything of mine attacked?" },
    { k:'game', p:'Qd1 pa6 pb6 pd6 pe6 pg6 ph6', goal:'eat', depth:3, slack:6, mild:.4, t:'Mini-game: Queen vs Six Pawns', s:'One queen against six pawns. Pawns that stand side by side protect each other, so pick off the loose ones.', do:'Take all 6 pawns before one reaches the red row.', why:'Six pawns, one queen, and you cleared the field.' },
  ]},
  { id:'s8', part:'Beginner', t:'The king', sub:'One step, never into danger', steps:[
    { k:'show', p:'Ke4', marks:{ d3:'goal', d4:'goal', d5:'goal', e3:'goal', e5:'goal', f3:'goal', f4:'goal', f5:'goal' }, t:"Meet the king", s:"The king steps 1 square in any direction. Slow, but he's the piece the whole game is about.", demo:[
      { m:'e4-e5', c:'One step up' }, { m:'e5-e4', c:'One step up', ms:700 },
      { m:'e4-f3', c:'One step on a slant' }, { m:'f3-e4', c:'One step on a slant', ms:700 },
      { m:'e4-d4', c:'One step to the side' }, { m:'d4-e4', c:'One step to the side', ms:700 }] },
    { k:'stars', p:'Ke1', stars:['e2'], glow:true, t:"One step", s:"Just one square.", do:"Step the king to the star.", why:"One step." },
    { k:'stars', p:'Ke2', stars:['d3', 'e4'], glow:true, t:"Walk him", s:"Step by step, any direction.", do:"Walk the king to both stars.", why:"Slow and steady." },
    { k:'tap', p:'Ke4 rf8', from:'e4', ans:'auto', glow:true, t:"Never into danger", s:"The king may never step onto a square an enemy attacks. The black rook guards the whole f column.", do:"Tap every square the king can safely step to.", no:"That square is guarded, or too far. 1 step, and stay off the f column.", why:"The f column is off limits. Kings stay safe." },
    { k:'stars', check:true, p:'Ka1', stars:['c3'], t:"Walk to the star", s:"Count the steps.", do:"Reach the star in as few moves as you can.", why:"Two steps on the slant." },
    { k:'tap', check:true, p:'Kh1 ra2', from:'h1', ans:'auto', t:"Safe squares", s:"The black rook guards all of row 2.", do:"Tap every square the king can safely step to.", no:"Row 2 is guarded by the rook.", why:"Only g1. Nowhere else is safe." },
  ]},
  { id:'s9', part:'Beginner', t:'Taking and what pieces are worth', sub:'Points, trades and free pieces', steps:[
    { k:'show', p:'Pa2 Nb2 Bc2 Rd2 Qe2 Kf2', t:"What pieces are worth", s:"Pawn 1. Knight 3. Bishop 3. Rook 5. Queen 9. The king is priceless.", demo:[
      { mk:{ a2:'good' }, gl:['a2'], c:'Pawn: 1 point' },
      { mk:{ b2:'good' }, gl:['b2'], c:'Knight: 3 points' },
      { mk:{ c2:'good' }, gl:['c2'], c:'Bishop: 3 points' },
      { mk:{ d2:'good' }, gl:['d2'], c:'Rook: 5 points' },
      { mk:{ e2:'good' }, gl:['e2'], c:'Queen: 9 points' },
      { mk:{ f2:'goal' }, gl:['f2'], c:'King: priceless', ms:1800 }] },
    { k:'move', fen:'7k/3r4/8/8/n7/8/8/3QK3 w - - 0 1', want:'take', take:'r', glow:['d1'], t:"Take the bigger one", s:"Your queen on d1 can take the knight on a4 (worth 3) or the rook on d7 (worth 5).", do:"Take the piece worth more.", why:"5 beats 3. Always count." },
    { k:'show', fen:'4k3/8/2p5/3p3p/8/8/8/3QK3 w - - 0 1', marks:{ d5:'bad', h5:'good' }, arrows:[{ from:'c6', to:'d5', kind:'bad' }], t:"Protected or free?", s:"The pawn on c6 protects the pawn on d5. Nothing protects the pawn on h5, so it's free.", demo:[
      { mk:{ d5:'bad' }, ar:[{ from:'c6', to:'d5', kind:'bad' }], c:'The c6 pawn guards d5' },
      { m:'d1-d5', mk:{}, c:'Take d5?' },
      { m:'c6-d5', mk:{ d5:'bad' }, c:'Now your queen is gone' },
      { reset:true, mk:{ h5:'good' }, c:'Nothing guards h5' },
      { m:'d1-h5', mk:{ h5:'good' }, c:'A free pawn', ms:1800 }] },
    { k:'move', fen:'4k3/8/2p5/3p3p/8/8/8/3QK3 w - - 0 1', ok:['Qxh5+'], glow:['d1'], t:"Take the free one", s:"Take the d5 pawn and the c6 pawn takes your queen. 9 for 1. Terrible.", do:"Take the pawn nobody protects.", no:"That pawn is protected. The c6 pawn takes your queen back.", why:"Free pawn, queen safe." },
    { k:'move', check:true, fen:'6k1/8/8/2b1q3/3P4/8/8/4K3 w - - 0 1', want:'take', take:'q', glow:['d4'], t:"Pawn's big day", s:"Your pawn on d4 can take the bishop on c5 or the queen on e5.", do:"Take the piece worth more.", why:"A 1 point pawn took a 9 point queen." },
    { k:'move', check:true, fen:'4k3/8/8/8/1r3b2/3N4/8/4K3 w - - 0 1', want:'take', take:'r', glow:['d3'], t:"Pick the prize", s:"Your knight on d3 can take the rook on b4 or the bishop on f4.", do:"Take the one worth more.", why:"Rook is 5, bishop is 3." },
    { k:'move', check:true, fen:'7k/8/1p6/p7/8/6K1/R6p/8 w - - 0 1', ok:['Rxh2+'], glow:['a2'], t:"Don't walk into it", s:"Your rook on a2 can take the pawn on a5 or the pawn on h2. One of them is protected.", do:"Take the pawn that's free.", no:"That pawn is protected: the b6 pawn takes your rook back.", why:"Free pawn. Rook still alive." },
  ]},
  { id:'s10', part:'Beginner', t:'Check', sub:'Attacking the king, and 3 ways out', steps:[
    { k:'show', fen:'4k3/8/8/8/8/8/8/4R1K1 b - - 0 1', marks:{ e8:'bad' }, arrows:[{ from:'e1', to:'e8', kind:'bad' }], t:"Check", s:"When a piece attacks the king, that's check. The player in check must fix it on their very next move.", demo:[
      { mk:{ e8:'bad' }, ar:[{ from:'e1', to:'e8', kind:'bad' }], c:'The rook attacks the king' },
      { m:'e8-d7', mk:{}, c:'Black steps out of check', ms:1800 }] },
    { k:'move', fen:'4k3/8/8/8/8/8/8/R5K1 w - - 0 1', want:'check', glow:['a1'], t:"Give check", s:"Put your rook on a line with the black king.", do:"Check the king with your rook.", why:"Check. Black has to deal with it." },
    { k:'move', t:"Three ways out of check", s:"When you're in check you can move the king, block the line, or take the attacker.", rounds:[
      { fen:'4k3/8/8/8/8/8/8/4K2r w - - 0 1', want:'escape', way:'move', do:"Way 1: step the king off the rook's line.", why:"Moving away works." },
      { fen:'4k3/8/8/8/8/8/4B3/r3K3 w - - 0 1', want:'escape', way:'block', do:"Way 2: put your bishop in the way.", why:"Blocking works." },
      { fen:'4k3/R7/8/8/8/8/8/r3K3 w - - 0 1', want:'escape', way:'capture', do:"Way 3: take the rook that gives check.", why:"Taking the attacker is often best." } ] },
    { k:'move', check:true, fen:'4k3/8/8/1N6/8/8/8/6K1 w - - 0 1', want:'check', glow:['b5'], t:"Knight check", s:"Your knight is on b5 and the black king on e8. Knights check in an L.", do:"Jump the knight to a square that attacks the black king.", why:"Check from a knight can't be blocked." },
    { k:'move', check:true, fen:'4k3/8/8/8/1b6/8/8/1N2K3 w - - 0 1', want:'escape', t:"Get out", s:"The bishop on b4 checks your king.", do:"Get out of check, any way you like.", why:"Move, block or take. You know all three." },
    { k:'move', check:true, fen:'4k3/8/8/8/8/8/3q4/4K3 w - - 0 1', want:'escape', way:'capture', glow:['e1'], t:"Too close", s:"The black queen on d2 is right next to your king on e1, and nothing protects her.", do:"Take the queen with your king.", why:"Kings can take too, if the piece isn't protected." },
  ]},
  { id:'s11', part:'Beginner', t:'Checkmate', sub:'How you win', steps:[
    { k:'show', fen:'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', marks:{ g8:'bad', f8:'bad', h8:'bad' }, arrows:[{ from:'a8', to:'g8', kind:'bad' }], t:"Checkmate", s:"Checkmate is check with no way out: the king can't move, nothing can block, nothing can take. Game over, you win.", demo:[
      { fen:'6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', mk:{}, c:'The rook is coming' },
      { m:'a1-a8', mk:{ g8:'bad' }, ar:[{ from:'a8', to:'g8', kind:'bad' }], c:'Check on row 8' },
      { mk:DM('bad', 'f8 h8 f7 g7 h7', { g8:'bad' }), ar:[{ from:'a8', to:'g8', kind:'bad' }], c:'No square to run to' },
      { mk:{ g8:'bad' }, c:'Checkmate. Game over', ms:2000 }] },
    { k:'move', fen:'6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', want:'mate', glow:['a1'], t:"Back row mate", s:"The black king is walled in by his own pawns.", do:"Checkmate in one move.", why:"Back row mate. Give your own king a way out in real games." },
    { k:'move', fen:'6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', want:'mate', t:"The ladder", s:"One rook holds row 7. The other finishes on row 8.", do:"Checkmate in one move.", why:"Two rooks working together." },
    { k:'move', check:true, fen:'7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', want:'mate', t:"Queen and king", s:"Your king guards the squares next to the black king.", do:"Checkmate in one move.", why:"Queen and king together. That's how lots of games end." },
    { k:'move', check:true, fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', want:'mate', t:"Four-move mate", lead:['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'], s:"The f7 pawn is guarded only by the king. Your queen and bishop both aim at it.", do:"Checkmate in one move.", why:"Scholar's mate. Now guard f7 so nobody does it to you." },
    { k:'move', check:true, fen:'3k4/8/3K4/8/8/8/8/7R w - - 0 1', want:'mate', t:"Finish him", s:"Your king on d6 blocks his escape upward. Your rook is on h1.", do:"Checkmate in one move.", why:"Rook on the back row, king in his face." },
  ]},
  { id:'s12', part:'Beginner', t:'Castling', sub:'One special move to hide your king', steps:[
    { k:'show', fen:'4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', arrows:[{ from:'e1', to:'g1', kind:'you' }, { from:'h1', to:'f1' }], t:"Castling", s:"Once a game: the king steps 2 toward a rook, and the rook hops over him.", demo:[
      { m:'e1-g1', mk:{}, c:'King steps 2 to the right' },
      { m:'h1-f1', mk:{}, c:'Rook hops over him' },
      { mk:{ g1:'good', f1:'good' }, c:'King tucked away safe', ms:1800 }] },
    { k:'move', fen:'4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', want:'castle', glow:['e1'], t:"Castle short", s:"Move the king, and the rook follows.", do:"Move the king 2 squares to the right.", why:"King tucked behind pawns, rook ready to fight." },
    { k:'move', fen:'4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', want:'castle', glow:['e1'], t:"Castle long", s:"Toward the far rook works too. The king still moves just 2 squares.", do:"Move the king 2 squares to the left.", why:"Long castle. Same rule, other side." },
    { k:'show', fen:'4k3/8/8/8/2b5/8/5PPP/4K2R w K - 0 1', marks:{ f1:'bad' }, arrows:[{ from:'c4', to:'f1', kind:'bad' }], t:"When you can't", s:"No castling if the king or rook moved, or the king is in check or crosses an attacked square. The bishop guards f1.", demo:[
      { mk:{ f1:'bad' }, ar:[{ from:'c4', to:'f1', kind:'bad' }], c:'The bishop guards f1' },
      { mk:{ f1:'bad' }, g:'e1-g1', c:'King can\'t cross f1' },
      { fen:'4k3/8/8/8/8/1b6/5PPP/4K2R w K - 0 1', mk:{}, c:'Bishop moves away?' },
      { m:'e1-g1 h1-f1', mk:{ g1:'good' }, c:'Now you can castle', ms:1800 }] },
    { k:'move', check:true, fen:'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', lead:['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Bc5'], want:'castle', t:"Castle now", s:"Your knight and bishop are out of the way.", do:"Castle.", why:"Castle early. Every real player does." },
    { k:'move', check:true, fen:'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', ok:['O-O-O'], t:"The other way", s:"You could castle either way.", do:"Castle toward the rook on a1.", no:"Other side. Toward the rook on a1.", why:"Long castle." },
    { k:'move', check:true, fen:'4k3/8/8/8/2b5/8/PPP2PPP/R3K2R w KQ - 0 1', want:'castle', t:"Which side is open?", s:"The black bishop guards f1.", do:"Castle the way that's allowed.", why:"Spotted the guarded square. Long castle it is." },
  ]},
  { id:'s13', part:'Beginner', t:'Pawn superpowers', sub:'Promotion and en passant', steps:[
    { k:'show', fen:'4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', arrows:[{ from:'b7', to:'b8', kind:'you' }], t:"Promotion", s:"A pawn that reaches the far row turns into a queen, rook, bishop or knight. Almost always pick a queen.", demo:[
      { m:'b7-b8', mk:{}, c:'The pawn reaches row 8' },
      { m:'b8=q', mk:{ b8:'good' }, c:'It turns into a queen', ms:2000 }] },
    { k:'move', fen:'4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', want:'promo', glow:['b7'], t:"Make a queen", s:"One step to go.", do:"Push the pawn to row 8 and pick a queen.", why:"A 1 point pawn became a 9 point queen." },
    { k:'show', fen:'4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', marks:{ d5:'bad', d6:'goal' }, arrows:[{ from:'e5', to:'d6', kind:'you' }], t:"En passant", s:"Black's pawn jumped 2 squares, right beside yours. This move only, take it by going behind it.", demo:[
      { fen:'4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', mk:{}, c:'Black\'s pawn on d7' },
      { m:'d7-d5', mk:{}, c:'It jumps 2, beside you' },
      { mk:{ d5:'bad', d6:'goal' }, ar:[{ from:'e5', to:'d6', kind:'you' }], c:'Go behind it' },
      { m:'e5-d6 xd5', mk:{ d6:'good' }, c:'You take it anyway', ms:1800 }] },
    { k:'move', fen:'4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', want:'ep', glow:['e5'], t:"Take it in passing", s:"Move to d6. The d5 pawn disappears.", do:"Take the d5 pawn by moving to d6.", why:"En passant. Most beginners never learn this. You did." },
    { k:'move', check:true, fen:'4k3/8/8/4Pp2/8/8/8/4K3 w - f6 0 2', want:'ep', glow:['e5'], t:"Again", s:"Black's pawn just jumped from f7 to f5, right beside your pawn on e5.", do:"Take it in passing: move behind it.", why:"Caught it in passing." },
    { k:'move', check:true, fen:'1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1', ok:['axb8=Q+'], t:"Promote and grab", s:"Your pawn can reach the last row straight ahead, or by taking the rook.", do:"Make a queen in the best way.", no:"You can take the rook and become a queen in the same move. Do both.", why:"New queen and a free rook. And it's check." },
    { k:'move', check:true, fen:'k7/6P1/8/8/8/8/8/4K3 w - - 0 1', want:'promo', glow:['g7'], t:"Crown it", s:"Your pawn on g7 is one step from the end.", do:"Turn the pawn into a queen.", why:"Another queen." },
  ]},
  { id:'s14', part:'Beginner', t:'Stalemate and draws', sub:'When nobody wins', steps:[
    { k:'show', fen:'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1', marks:{ a8:'goal', b8:'bad', a7:'bad', b7:'bad' }, t:"Stalemate", s:"Black's turn. Black is not in check, but has no move it's allowed to make. That's stalemate, and it's only a draw.", demo:[
      { mk:{ a8:'goal' }, c:'Black is not in check' },
      { mk:{ a8:'goal', b8:'bad' }, ar:[{ from:'c7', to:'b8', kind:'bad' }], c:'b8 is guarded' },
      { mk:{ a8:'goal', a7:'bad', b7:'bad' }, ar:[{ from:'c7', to:'a7', kind:'bad' }, { from:'b6', to:'b7', kind:'bad' }], c:'a7 and b7 too' },
      { mk:{ a8:'goal', b8:'bad', a7:'bad', b7:'bad' }, c:'No move allowed: a draw', ms:2000 }] },
    { k:'move', fen:'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', want:'mate', t:"Win, don't draw", s:"Careful. Some queen moves leave Black stuck but not in check.", do:"Find the checkmate, not the stalemate.", why:"Mate, not stalemate. When you're winning, give the king a check." },
    { k:'show', fen:'8/8/3k4/8/8/4K3/8/8 w - - 0 1', t:"Other draws", s:"Also a draw: too few pieces to mate, the same position 3 times, or both players agree.", demo:[
      { mk:{ d6:'goal', e3:'goal' }, c:'Two kings can\'t checkmate' },
      { m:'e3-f3', mk:{}, c:'Same moves back and forth' }, { m:'d6-c6', mk:{}, c:'Same moves back and forth' },
      { m:'f3-e3', mk:{}, c:'Same moves back and forth' }, { m:'c6-d6', mk:{}, c:'Same spot 3 times: draw', ms:1800 }] },
    { k:'move', check:true, fen:'7k/5K2/8/8/8/8/8/6Q1 w - - 0 1', want:'mate', t:"Close it out", s:"Your queen is on g1 and your king on f7. Don't box him in without a check.", do:"Checkmate in one.", why:"Clean finish." },
    { k:'move', check:true, fen:'k7/8/1K6/8/8/8/8/7R w - - 0 1', want:'mate', t:"Rook finish", s:"Your king on b6 covers his escape squares. Your rook is on h1.", do:"Checkmate in one.", why:"Rook on the back row." },
    { k:'move', check:true, fen:'6k1/8/6K1/8/8/8/8/Q7 w - - 0 1', want:'mate', t:"Last one", s:"Your king on g6 guards the squares in front of his. Your queen is on a1.", do:"Checkmate in one.", why:"You know how to finish a game." },
  ]},
  { id:'s15', part:'Beginner', t:'Your first game', sub:'A whole game, move by move, with me', game:true, steps:[
    { k:'show', fen:START, t:"Let's play one together", s:"I'm Black, you're White. I'll tell you every move.", demo:[
      { m:'e2-e4', mk:{}, c:'You move' },
      { m:'e7-e5', mk:{}, c:'Then I move', ms:1600 }] },
    { k:'move', t:"Your first game", s:"Play the move I point at.", rounds:[
      { fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ok:['e4'], glow:['e2'], t:"Move 1: take the middle", s:"Push your e pawn 2 squares. It grabs the middle and opens a road for your bishop and queen.", do:"Move the e pawn to e4.", no:"Push the pawn in front of your king, 2 squares.", why:"Good start." },
      { fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', bm:'e7e5', ok:['Nf3'], glow:['g1'], t:"Move 2: bring out a knight", s:"I copied you. Bring your knight to f3. It also attacks my pawn on e5.", do:"Knight from g1 to f3.", no:"The knight on g1 jumps to f3.", why:"Knight out, and it's already attacking." },
      { fen:'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', bm:'d7d6', ok:['Bc4'], glow:['f1'], t:"Move 3: bishop out", s:"I guarded my pawn. Now your bishop: send it to c4, aiming at my weak spot on f7.", do:"Bishop from f1 to c4.", no:"The bishop on f1 slides to c4.", why:"Aiming at f7. Remember that square." },
      { fen:'rn1qkbnr/ppp2ppp/3p4/4p3/2B1P1b1/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4', bm:'c8g4', ok:['Nc3'], glow:['b1'], t:"Move 4: the other knight", s:"My bishop is aiming at your knight, with your queen behind it. Ignore it for now and bring out your other knight.", do:"Knight from b1 to c3.", no:"The b1 knight jumps to c3.", why:"Both knights out. Now watch this." },
      { fen:'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', bm:'g7g6', ok:['Nxe5'], glow:['f3'], t:"Move 5: the trap", s:"Here's a famous trick. Take my e5 pawn with your knight, even though my bishop can take your queen.", do:"Knight takes the pawn on e5.", no:"The f3 knight takes on e5. Trust me.", why:"Bait set." },
      { fen:'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6', bm:'g4d1', ok:['Bxf7+'], glow:['c4'], t:"Move 6: check", s:"I took your queen. Greedy. Now your bishop takes f7 with check.", do:"Bishop takes on f7.", no:"The c4 bishop takes the pawn on f7. It's check.", why:"Check. My king has one square." },
      { fen:'rn1q1bnr/ppp1kB1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7', bm:'e8e7', want:'mate', glow:['c3'], t:"Move 7: checkmate", s:"My king ran to e7. One knight move finishes it.", do:"Checkmate with your c3 knight.", no:"Look at the c3 knight. One jump gives a check I can't escape.", why:"CHECKMATE. You gave up your queen and still won." } ] },
    { k:'show', fen:'rn1q1bnr/ppp1kB1p/3p2p1/3NN3/4P3/8/PPPP1PPP/R1BbK2R b KQ - 2 7', marks:{ e7:'bad' }, t:"What just happened", s:"Black grabbed the queen and walked into mate. Before you grab, ask why it's free.", demo:[
      { fen:'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', mk:{}, c:'Here\'s how it went' },
      { m:'f3-e5', mk:{ d1:'goal' }, c:'White leaves the queen' },
      { m:'g4-d1', mk:{}, c:'Black grabs it' },
      { m:'c4-f7', mk:{ e8:'bad' }, c:'Check!' },
      { m:'e8-e7', mk:{}, c:'The king has to run' },
      { m:'c3-d5', mk:{ e7:'bad' }, c:'Checkmate', ms:2000 }] },
    { k:'tap', check:true, fen:START, ans:['f7'], t:"The weak spot", s:"At the start, one black pawn is guarded only by the king. We attacked it in this game.", do:"Tap Black's weak pawn.", no:"It's the pawn next to Black's king, on the king's right side from your view.", why:"f7. Aim at it, and guard your own f2." },
    { k:'move', check:true, fen:'r1bqkbnr/ppp2ppp/2np4/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 4', lead:['e4', 'e5', 'Bc4', 'Nc6', 'Qf3', 'd6'], want:'mate', t:"Use it", s:"Your queen and bishop both aim at f7.", do:"Checkmate in one move.", why:"Queen takes f7, the bishop guards her. Mate." },
  ]},
  { id:'s16', part:'Next steps', t:'How to start a game', sub:'The middle, your pieces, your king', steps:[
    { k:'show', fen:START, arrows:[{ from:'e2', to:'e4', kind:'you' }, { from:'d2', to:'d4', kind:'you' }], t:"Rule 1: grab the middle", s:"Start by pushing a middle pawn 2 squares. It takes space and frees your bishop and queen.", demo:[
      { m:'e2-e4', mk:DM('goal', 'd4 e4 d5 e5'), c:'A pawn takes the middle' },
      { mk:{}, ar:[{ from:'d1', to:'h5', kind:'you' }, { from:'f1', to:'a6', kind:'you' }], c:'Queen and bishop can get out', ms:1800 }] },
    { k:'move', fen:START, ok:['e4', 'd4'], t:"Your first move", s:"Either middle pawn is great.", do:"Push the d or e pawn 2 squares.", no:"Push one of the two middle pawns 2 squares.", why:"Middle grabbed." },
    { k:'show', fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', arrows:[{ from:'b1', to:'c3' }, { from:'f1', to:'c4' }, { from:'c1', to:'f4' }], t:"Rule 2: bring out your pieces", s:"Next, get your knights and bishops off the back row, toward the middle. One move each.", demo:[
      { m:'b8-c6', c:'Black brings one out' },
      { m:'f1-c4', mk:{ c4:'good' }, c:'Bishop out' },
      { m:'g8-f6', c:'Black again' },
      { m:'b1-c3', mk:{ c3:'good', c4:'good', f3:'good' }, c:'Knight out', ms:1800 }] },
    { k:'move', fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', lead:['e4', 'e5'], ok:['Nf3', 'Nc3'], t:"Knight out", s:"Knights belong on f3 and c3.", do:"Bring out a knight toward the middle.", no:"Knights go to f3 or c3.", why:"Knight in the game." },
    { k:'show', fen:'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4', marks:{ g1:'good', f1:'good' }, t:"Rule 3: castle early", s:"Castle in your first 10 moves so your king is tucked away safe. Don't rush your queen out: their smaller pieces will chase her around and you lose moves.", demo:[
      { fen:'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', mk:{ e1:'bad' }, c:'King in the middle: risky' },
      { m:'e1-g1 h1-f1', mk:{ g1:'good', f1:'good' }, c:'Castle: king tucked away, rook out', ms:1800 }] },
    { k:'move', check:true, fen:START, ok:['e4', 'd4', 'Nf3', 'Nc3', 'c4'], t:"Pick a good first move", s:"Use the rules.", do:"Play a good first move.", no:"That move is allowed, but it doesn't help the middle. Push a middle pawn or bring out a knight.", why:"Good start." },
    { k:'move', check:true, fen:'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', lead:['d4', 'd5'], ok:['Nf3', 'Nc3', 'Bf4', 'Bg5'], t:"Bring out a piece", s:"You and Black each pushed a middle pawn. Now bring out a piece.", do:"Bring out a knight or bishop.", no:"Move a knight or bishop off the back row.", why:"Pieces out, game on." },
    { k:'move', check:true, fen:'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', lead:['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], want:'castle', t:"Safety first", s:"Your knight and bishop are out. Your king still sits in the middle on e1.", do:"Make the move that keeps your king safe.", why:"Castled. Perfect start." },
  ]},
  { id:'s17', part:'Next steps', t:'Tricks: forks, pins, skewers', sub:'How good players win pieces', steps:[
    { k:'show', fen:'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows:[{ from:'c7', to:'e8', kind:'bad' }, { from:'c7', to:'a8', kind:'bad' }], t:"The fork", s:"A fork is one piece attacking two at once. Black can only save one.", demo:[
      { fen:'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', mk:{}, c:'Knight on b5' },
      { m:'b5-c7', ar:[{ from:'c7', to:'e8', kind:'bad' }, { from:'c7', to:'a8', kind:'bad' }], mk:{ e8:'bad', a8:'bad' }, c:'It hits the king and rook' },
      { m:'e8-d7', mk:{}, c:'The king has to move' },
      { m:'c7-a8', mk:{ a8:'good' }, c:'Knight takes the rook', ms:1800 }] },
    { k:'move', fen:'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', ok:['Nc7+'], glow:['d5'], t:"Fork it", s:"Find the jump that hits the king and the rook.", do:"Fork the king and rook.", no:"That doesn't hit both. Find the square that attacks e8 and a8.", why:"The king must move, then the rook is yours." },
    { k:'show', fen:'4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', marks:{ c6:'bad' }, arrows:[{ from:'b5', to:'e8', kind:'bad' }], t:"The pin", s:"This knight can't move: if it did, the bishop would be checking the king. A pinned piece is stuck.", demo:[
      { mk:DM('bad', 'c6 e8'), ar:[{ from:'b5', to:'e8', kind:'bad' }], c:'Bishop, knight, king in a line' },
      { mk:{ e8:'bad' }, g:'c6-e5', ar:[{ from:'b5', to:'e8', kind:'bad' }], c:'If the knight moved: check' },
      { mk:{ c6:'bad' }, c:'So the knight is stuck', ms:1800 }] },
    { k:'move', fen:'4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', ok:['Bb5'], glow:['f1'], t:"Make a pin", s:"Line your bishop up with the knight and the king behind it.", do:"Pin the knight to the king.", no:"Put the bishop on the slant that runs through c6 to e8.", why:"Pinned. That knight is frozen." },
    { k:'show', fen:'3q4/8/8/3k4/8/8/8/3RK3 b - - 0 1', arrows:[{ from:'d1', to:'d5', kind:'bad' }, { from:'d5', to:'d8', kind:'you' }], t:"The skewer", s:"Attack the big piece. It moves, and you take what's behind it.", demo:[
      { fen:'3q4/8/8/3k4/8/8/8/R3K3 w - - 0 1', mk:{}, c:'Rook, then king, then queen' },
      { m:'a1-d1', mk:{ d5:'bad' }, ar:[{ from:'d1', to:'d5', kind:'bad' }], c:'Check on the king' },
      { m:'d5-e6', mk:{}, c:'The king must move' },
      { m:'d1-d8', mk:{ d8:'good' }, c:'Take the queen behind it', ms:1800 }] },
    { k:'move', fen:'3q4/8/8/3k4/8/8/8/R3K3 w - - 0 1', ok:['Rd1+'], glow:['a1'], t:"Skewer it", s:"The king and queen share a column.", do:"Check the king so the queen is behind him.", no:"Check him on the column where the queen hides.", why:"He moves, you take the queen." },
    { k:'move', check:true, fen:'4k3/3q4/8/8/4N3/8/8/4K3 w - - 0 1', ok:['Nf6+'], glow:['e4'], t:"Fork quiz", s:"The king is on e8 and the queen on d7. One jump of your knight on e4 hits both.", do:"Fork the king and queen.", no:"Find the square that attacks e8 and d7 together.", why:"Fork. Queen is yours next move." },
    { k:'move', check:true, fen:'4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1', ok:['Re1'], glow:['a1'], t:"Pin quiz", s:"The black knight on e7 stands in front of its king on e8.", do:"Pin the knight with your rook.", no:"Put the rook on the column with the knight and king.", why:"Pinned." },
    { k:'move', check:true, fen:'q7/8/8/3k4/8/8/8/4KB2 w - - 0 1', ok:['Bg2+'], glow:['f1'], t:"Skewer quiz", s:"The king on d5 and the queen on a8 share a long slant.", do:"Skewer them with your bishop.", no:"Check the king on the slant that runs to the queen on a8.", why:"Skewered. The queen falls." },
  ]},
];

SCHOOL.forEach((l, i) => { l.n = i + 1; l.coach = l.coach || 'bully'; });

self.CB_DATA = { playAt, TUTOR_LESSONS, SCHOOL, COACHES, ALL_COACHES, LEAGUES, LEAGUE_ELO, OLD6, LADDER10, SIX, WINS_TO_PASS, HECKLE, applyLeague, FACTS, RIVALS, TITLES, BOOK, TRAPS, MATE1, TACTICS, LESSONS, OPENINGS, ENDGAMES, TAUNTS, DAILY };
})();
