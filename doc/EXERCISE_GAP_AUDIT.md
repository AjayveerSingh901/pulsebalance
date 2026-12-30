# PulseBalance — Exercise Library Gap Audit

> **Status:** Discussion Draft *(no changes to `src/db/seed.ts` or app assets yet)*  
> **Baseline:** Current PulseBalance `v1.0.0` starter catalog — **`84` exercises** (`168` offline Male & Female diagrams)  
> **Goal:** Compare user-provided exercise lists across all target collections before deciding what to add (either a curated pre-Play batch or `v1.1` expansion).

---

## 1. Master Summary Tracker

| # | Collection | Total Provided | Exact / Close in PulseBalance | Missing | Notes |
| :---: | :--- | :---: | :---: | :---: | :--- |
| 1 | **Abs** | `146` | `9` | **`137`** | Biggest gap — zero classic crunches, leg raises, Russian twist, or side plank |
| 2 | **Butt & Legs** | `119` | `24` | **`95`** | Core squats/lunges/deadlifts covered; missing donkey kicks, fire hydrant, curtsy/lateral lunges |
| 3 | **Office** | `32` | `9` | **`23`** | `9` overlap Abs / Butt & Legs; `14` brand-new desk-friendly moves |
| 4 | **Arms** | `60` | `22` | **`38`** | Strongest overlap; missing DB bicep/concentration curls, kickbacks, skullcrushers, beginner push-ups |
| 5 | **Stretching** *(mixed w/ yoga, core & DB)* | `512` *(486 uniq)* | `158` | **`354`** *(342 uniq)* | Huge overlap across 37 PulseBalance moves; full list in Section 2 table |
| 6 | **Neck & Shoulder** | `17` | `5` | **`12`** | Missing Dumbbell Shrug, Front Raise, Chin Tuck, Reverse Snow Angels |
| 7 | **Back** | `34` | `9` | **`25`** | Missing Reverse Fly/Rear Delt Raise, Good Morning, Dumbbell Pullover, Superman |
| 8 | **Chest** | `5` | `2` | **`3`** | Missing DB Chest Fly (only Cable Fly exists), Isometric Chest Press |
| 9 | **Face** *(face yoga / massage)* | `95` | `0` | **`95`** | Outside 4-pillar workout scope — recommend skipping for v1.0/v1.1 |
| — | **Grand Total (All 9)** | **`1020`** | **`238`** | **`782`** | Raw counts include duplicates & cross-collection overlaps |

---

## 2. Full Missing Exercises Table — All 9 Collections (`770` table cells / `782` raw incl. `12` dupes in Stretching)

*(Scroll horizontally to view all 9 columns. Duplicates & voice-typing notes are flagged inline so nothing is silently dropped before deduplication. Stretching shows all `342` unique missing entries.)*

| # | Abs (`137`) | Butt & Legs (`95`) | Office (`23`) | Arms (`38`) | Stretching (`342` uniq) | Neck & Shoulder (`12`) | Back (`25`) | Chest (`3`) | Face (`95`) |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Reverse Crunches | Abductor squat | hands behind back seated | prone three taps push-ups | a hundred | front raises | rear deltoid raise | seated arm opening *(dup Office #11)* | crow's foot 1 |
| 2 | Leg Raises | assisted one leg squat | side bend left seated | incline push-up | abdominal crunches | knee lift press | Hindu pushups | chest expansion with plates ring *(Pilates Ring)* | crow's foot 2 |
| 3 | Crossover Crunch | assisted side hip raise | side bend right seated | prone W | abductor stretches | shrug | deadlift rows | ISO chest press *(Isometric Chest Press)* | horizontal wrinkles 1 |
| 4 | Push-up Plank | assisted v-sit ups | knee to chest right seated | arm circles clockwise | accomplished pose with eagle arms | anterior scalene stretch | dumbbell pullover | — | horizontal wrinkles 2 |
| 5 | Push Through | back and forth squats | knee to chest left seated | arm circle anti-clockwise | adductor stretch in standing | levator scalp stretch | rear delt row | — | laughing wrinkle 2 |
| 6 | Hollow Body Rock | bent kick raise | open chain knee extension left | tiger bend push-ups | alt arm swing | neck extension | torso twist | — | laughing wrinkle 1 |
| 7 | Abdominal Crunches | biceps curl lung *(Lunge)* | open chain knee extension right | staggered push-ups | alternate toe touch | sky push | good morning | — | overall toning 2 |
| 8 | Bicycle Crunches | bridge dumbbell press | chair angle arm twist seated *(Eagle?)* | alternating plank | alternating knee to the chest | reverse snow angels | superman with a twist | — | overall toning 1 |
| 9 | Cross Knee Plank | butt kicks | sit ups *(dup Abs #50)* | dynamic plank | alternative shoulder raises | chin tuck | scorpion twist | — | overall toning 3 |
| 10 | Crunch Kicks | donkey kicks *(dup Abs #133)* | seated clap leg raises *(dup Abs #114)* | reverse plank bridge | angle push-ups | side-lying neck rotation | side-to-side back extension | — | overall toning 4 |
| 11 | Dish Hold *(≈ Hollow Body Hold)* | dumbbell leg lift | seated arm opening | back triceps stretch | ankle pumps | shoulder rotation | wall spine stretch | — | overall toning neck |
| 12 | Lying Swing Leg Left | dumbbell squid press *(Squat Press)* | toe reach seated *(dup Abs #115)* | concentration curls | arm behind the head | overhead twist | backbends | — | purse string wrinkle |
| 13 | Lying Swing Leg Right | knee pulls | chair side glute lifts left *(dup B&L #60)* | dumbbell kickback | arm raise | — | wall lateral flexions | — | sagged eyelids |
| 14 | Cross Arm Crunches | knee raise claps | chair side glute lifts right *(dup B&L #61)* | knee push-ups | arm raise plank | — | roll downs | — | sagged lower eyelids |
| 15 | Heel to the Heavens | standing hip adduction | chair running *(dup B&L #62)* | lying triceps extension *(skullcrushers)* | assistant side hip raises | — | assisted roll ups | — | simulating the nervous system |
| 16 | Long Arm Crunches | standing hip extension | alternate arms and leg movement | plank row extension | back allocation | — | roll up into bridge | — | simulation the circulation |
| 17 | Oblique V-ups Left | surf squats | arm and leg movement seated | bicep extension | back chest stretch | — | toe touches | — | smoothening the mouth area |
| 18 | Oblique V-ups Right | lateral lung and reach *(Lunge)* | star *(dup Abs #117)* | C rotation | backward stretching | — | wall crunch | — | toning the jaw line |
| 19 | Reclined Oblique Twist Left | pile squat calf raises *(Plié)* | seated leg kicks *(dup B&L #63)* | double pulse | balance | — | spine stretch forward | — | tuning the lips |
| 20 | Reclined Oblique Twist Right | sprinter jump | seated torso rotation *(dup Abs #118)* | scissor chops | bent leg twist | — | wall roll down | — | tuning the lower eyelids |
| 21 | Knee to Elbow | cross-leg squat | seated side bends *(dup #2–3)* | arm scissors | bicycle crunches | — | straddle crunches | — | tuning the mouth area |
| 22 | Alternating V-ups | jumping lung *(Lunge)* | shoulder rotation | cow face pose | big toes pose variation bound side angle left | — | pull backs | — | tuning a turkey neck |
| 23 | Bent Leg Twist | superman with a twist | pull backs | clinch | boat pose variation | — | supine stretch | — | vertical wrinkles |
| 24 | Climbing Crunches | raised leg circle | — | elbow strike | boat pose with alternating legs | — | back loaded good morning | — | wrinkles around the mouth 3 |
| 25 | Crunches Leg Raised | wall leg cross left | — | sky push | bottom leg lifts left | — | thoracic rotation and back step | — | wrinkles around the mouth 4 |
| 26 | Dumbbell Bicycle Pass | wall leg cross right | — | clasped hand sky push | bottom leg lifts right | — | — | — | wrinkle around the mouth 2 |
| 27 | Dumbbell Crunch and Push | wall push *(Wall Push-Up?)* | — | tricep push-up with side leg lift | bound ankle pose | — | — | — | wrinkles around the neck |
| 28 | Dumbbell Crunches | up hip opener *(Hip Opener)* | — | chair angle arm twist *(dup Off #8)* | bound reclining easy pose | — | — | — | wrinkles around the neck 2 |
| 29 | Dumbbell Russian Twist | reverse lung to heel lift *(Lunge)* | — | alternate arm and leg movement *(dup Off #16)* | bound side angle right | — | — | — | wrinkles around the neck 3 |
| 30 | Dumbbell Side Bend Right | warrior three to knee tuck | — | front raises press | bridge raise one leg left | — | — | — | wrinkles around the neck 4 |
| 31 | Dumbbell Side Bend Left | standing hip opener | — | alternating hand swing | bridge raise one leg right | — | — | — | wrinkles below the nose |
| 32 | Dumbbell Toe Touch Right | wall lung pulses *(Lunge)* | — | squat to tricep extension *(dup B&L #88)* | bridge with leg opening | — | — | — | overall facing toning |
| 33 | Dumbbell Toe Touch Left | half moon leg lifts | — | static courtesy lunges *(dup B&L #89 — Curtsy)* | butt kicks | — | — | — | cheek lifts |
| 34 | Dumbbell Torture Tucks | leaning back leg lifts | — | kneel curl to press | butt lifts with one resting leg | — | — | — | cheeks |
| 35 | Heel Touch | leg upper circle | — | triceps diamond press | butterfly pose | — | — | — | jaw |
| 36 | Knee Tuck Crunches | RCL squats *(RDL / Curtsy?)* | — | band elbow lateral raise | butterfly two | — | — | — | double chin and neck |
| 37 | One Down Two Up | bell pile pulses *(Ball/Barbell Plié)* | — | diagonal press | calf stretch left | — | — | — | double chin and neck 2 |
| 38 | Reverse Crunch Leg Raises | wall back stretch | — | hugging pose | calf stretch right | — | — | — | entire face |
| 39 | Russian Twist | single leg glid bridge wall *(Glute)* | — | — | calmness | — | — | — | eyes and cheek muscles |
| 40 | Seated Ab Clockwise Circle | single leg to butterfly | — | — | camel | — | — | — | firm cheeks |
| 41 | Seated Ab Anti-Clockwise Circle | single leg bridge with abduction | — | — | camel pose | — | — | — | cheek slid jowling |
| 42 | Side Bridge Right | wall scissor | — | — | camel pose move | — | — | — | frown lines jowling |
| 43 | Side Bridge Left | walk *(dup)* | — | — | cat pushups | — | — | — | jowls |
| 44 | Side Crunches Right | walk *(dup)* | — | — | cat push-ups | — | — | — | mouth corners and lips |
| 45 | Side Crunches Left | wall plates crunch *(Pilates)* | — | — | caterpillar pose | — | — | — | mouth corners 2 |
| 46 | Side Leg Raises Left | alt leg lift seated | — | — | chair pose | — | — | — | nasolabial lines |
| 47 | Side Leg Raises Right | bicycle *(Abs)* | — | — | chair pose floor | — | — | — | puffy eyes |
| 48 | Side Plank Left | leg and feet circle | — | — | chair positions | — | — | — | tone cheek muscles left |
| 49 | Side Plank Right | leg drops *(Abs)* | — | — | chest stretch | — | — | — | tone cheek muscles right |
| 50 | Sit-ups | rainbow *(dup Abs #105)* | — | — | circle with leg on all fours | — | — | — | under chin |
| 51 | Sit-up Twist | side plank hip opener *(dup Abs #106)* | — | — | clap hand behind back | — | — | — | under chin jawline neck |
| 52 | Standing Bicycle Crunches | TT up lower *(dup Abs #107)* | — | — | claps overhead | — | — | — | soft eye circles |
| 53 | Superman | bridge leg spread | — | — | clockwise shoulder roll | — | — | — | eyebrow acupressures |
| 54 | T-Plank Left | fire hydrant to butt pulse | — | — | constructive rest pose | — | — | — | outer eye acupressures |
| 55 | T-Plank Right | hip circles | — | — | corpse pose | — | — | — | under eye lifts |
| 56 | V-Sit Crunches | knee to head | — | — | correct foot motion | — | — | — | natural eyelid lifts |
| 57 | V-Sit Hold | B bridge and heel lifts *(Glute)* | — | — | counter clockwise shoulder roll | — | — | — | binoculars facing taping |
| 58 | V-ups | Frog exercise *(Frog Pump)* | — | — | crab walk | — | — | — | cheek sculptor |
| 59 | Bottom Up | pelvic tilt exercise | — | — | crescent high lunge pose variation hand hip right | — | — | — | lymphatic drainage lift and twist |
| 60 | Butterfly crunches | chair side glute lifts left | — | — | crescent high lunge pose variation hands hip left | — | — | — | cheek caterpillar |
| 61 | catch *(unclear typo)* | chair side glute lifts right | — | — | crescent lunge twist left | — | — | — | double cheek caterpillar |
| 62 | cross legs *(typo?)* | chair running | — | — | cross leg side bend | — | — | — | neck massage |
| 63 | chair crunches | seated leg kick | — | — | cross leg side bend left | — | — | — | lateral neck lift |
| 64 | chair cycle crunches | decline Spider-Man | — | — | cross leg side bend right | — | — | — | circular massage |
| 65 | knee raises | box squat jumps | — | — | cross toe touch stretch | — | — | — | pinch pose |
| 66 | dragon flag | reverse lunge with a box step-up | — | — | cross touch and reach | — | — | — | chin tap |
| 67 | seated flutter kicks | back lunge with rotation | — | — | crossover crunches | — | — | — | jaw opening with tilted head |
| 68 | hollow rocks *(dup #6)* | squat with chest press | — | — | deflections | — | — | — | jaw stretch with fist |
| 69 | jackknife crossover | resistant flies *(Band Flies)* | — | — | dolphin plank variation one leg raise | — | — | — | forehead massage |
| 70 | knees in twist | side plank clam | — | — | doorway stretch | — | — | — | gentle hair pulling |
| 71 | knees to elbow *(dup #21)* | scissors with pilates ring | — | — | double knees to chest | — | — | — | forehead release |
| 72 | knee tuck | drop squat jump | — | — | double stretching | — | — | — | eleven lines tensor release |
| 73 | seated leg hold | lateral lunges | — | — | downward facing dog on the wall | — | — | — | eyebrow pinch |
| 74 | slow leg raises | single leg deadlift with medicine ball | — | — | dumbbell construction curl sitting | — | — | — | frown line stretch |
| 75 | leg raises with twist | pelvic clocks | — | — | dumbbell leg raises | — | — | — | forehead lifting sideways |
| 76 | pendulum | pelvic floor squeeze | — | — | dumbbell pullover 2 | — | — | — | forehead bee massage |
| 77 | plank hip twist | pelvic tilts *(dup #59)* | — | — | dumbbell reverse fly | — | — | — | eyebrow and forward stretch |
| 78 | reverse plank kicks | kneeling squat | — | — | dumbbell shrug | — | — | — | nose stretch |
| 79 | seated ab twist | knee apart activation | — | — | dynamic chest | — | — | — | nose acupressure |
| 80 | seated crisscross | table leg push squeeze left | — | — | dynamic frog pose | — | — | — | nose massage |
| 81 | seated flutter kick *(dup #67)* | table leg push squeeze right | — | — | dynamic half split side bend left | — | — | — | nose lifting |
| 82 | single leg raises | elevated rainbows | — | — | dynamic half split side bend right | — | — | — | stretch nose |
| 83 | toe touch | hip rolls | — | — | dynamic knees planks | — | — | — | lifted nose |
| 84 | wall pass | hip bridge knee stretch | — | — | dynamic left leg stretch | — | — | — | breath in lift nose and open mouth |
| 85 | scissor | in-out squat | — | — | dynamic plank | — | — | — | pinch nose |
| 86 | seated crunches | squat leg lifts | — | — | dynamic right leg stretch | — | — | — | nostril pull |
| 87 | roll ups | leg tuck in | — | — | easy pose variation arms knees | — | — | — | puffer fish pose |
| 88 | seated leg raises | squat to triceps extension | — | — | easy pose variation side bend | — | — | — | duck lips |
| 89 | standing pike crunch | static courtesy lunges *(Curtsy)* | — | — | feet stretching | — | — | — | cheek lifter |
| 90 | windshield wipers | alternating single leg hinge | — | — | fire hydrant | — | — | — | upper hip stretch |
| 91 | wood chopper | reverse lunge and tuck | — | — | flexible spine | — | — | — | lower lip stretch |
| 92 | candle | squat and lateral step | — | — | floor slide | — | — | — | side lip stretch |
| 93 | extend triangle *(Extended Triangle)* | sumo to lateral | — | — | flutter kicks | — | — | — | lip stretch sideways |
| 94 | twisting side hip raise | kneeling glute squeeze | — | — | foam roller | — | — | — | lip pushing with finger |
| 95 | double crisscross with knee to elbow | malasana pose | — | — | foot slopes | — | — | — | bolen lip tapping |
| 96 | wall Russian twist | — | — | — | forward back | — | — | — | — |
| 97 | ball push up to plank | — | — | — | forward bend | — | — | — | — |
| 98 | assisted roll up | — | — | — | forward slopes | — | — | — | — |
| 99 | marching bridge | — | — | — | forward spine stretch pulse | — | — | — | — |
| 100 | roll up into bridge | — | — | — | french dumbbell press | — | — | — | — |
| 101 | toe touches *(dup #83)* | — | — | — | frog pose | — | — | — | — |
| 102 | wall crunch | — | — | — | froggy glute lifts | — | — | — | — |
| 103 | oblique twist | — | — | — | front split stretch | — | — | — | — |
| 104 | single leg knee crunch | — | — | — | full body stretch pose | — | — | — | — |
| 105 | rainbow | — | — | — | full crunches | — | — | — | — |
| 106 | side plank hip opener | — | — | — | gate left | — | — | — | — |
| 107 | TT up lower *(unclear typo)* | — | — | — | gate right | — | — | — | — |
| 108 | curb sweep *(Crab/Core Sweep?)* | — | — | — | half bow pose | — | — | — | — |
| 109 | frog crunches | — | — | — | half happy baby pose right | — | — | — | — |
| 110 | wall roll down | — | — | — | half side split | — | — | — | — |
| 111 | straddle crunches | — | — | — | half wind release pose left | — | — | — | — |
| 112 | wall 100s *(Pilates 100s)* | — | — | — | half wind release pose right | — | — | — | — |
| 113 | seated sit ups | — | — | — | hands clasped behind back | — | — | — | — |
| 114 | seated clap leg raise | — | — | — | hands move forward | — | — | — | — |
| 115 | toe reach seated | — | — | — | happy baby | — | — | — | — |
| 116 | arm and leg reach | — | — | — | happy half baby pose left | — | — | — | — |
| 117 | seated star | — | — | — | happy slopes | — | — | — | — |
| 118 | seated torso rotation | — | — | — | heel slide | — | — | — | — |
| 119 | seated side turns | — | — | — | heel slides with knee to chest | — | — | — | — |
| 120 | jackknife toes | — | — | — | heel touch | — | — | — | — |
| 121 | sit up twist with medicine ball | — | — | — | high stepping | — | — | — | — |
| 122 | incline mountain climber with wall | — | — | — | hindu push-ups | — | — | — | — |
| 123 | knee tuck crunch left | — | — | — | hip progression | — | — | — | — |
| 124 | knee tuck crunch right | — | — | — | hold the lotus | — | — | — | — |
| 125 | lean back knee tuck | — | — | — | horse pose flexed wrist | — | — | — | — |
| 126 | plate 100 *(Pilates 100)* | — | — | — | it band stretch with foam roller left | — | — | — | — |
| 127 | lower and lift ball between ankle | — | — | — | it band stretch with foam roller right | — | — | — | — |
| 128 | side bend with ball | — | — | — | jumping push-ups | — | — | — | — |
| 129 | lower and lift holding ball | — | — | — | jumping with arm swing | — | — | — | — |
| 130 | pelvic clock side to side | — | — | — | knee circle | — | — | — | — |
| 131 | hold cross crunch | — | — | — | knee steps | — | — | — | — |
| 132 | slow bicycle crunch | — | — | — | knee to chest stretch | — | — | — | — |
| 133 | donkey kick *(belongs in B&L)* | — | — | — | knee to chest stretch pull | — | — | — | — |
| 134 | hanging oblique knee raises | — | — | — | kneeling lunge pulse | — | — | — | — |
| 135 | windmill with dumbbell | — | — | — | kneeling sign stretch | — | — | — | — |
| 136 | hollow knee tucks | — | — | — | knees progression | — | — | — | — |
| 137 | loaded knee tucks | — | — | — | knees up to left lifting leg | — | — | — | — |
| 138 | — | — | — | — | latissimus shoulder raise and tricep press | — | — | — | — |
| 139 | — | — | — | — | lean forward | — | — | — | — |
| 140 | — | — | — | — | leg and core lifts | — | — | — | — |
| 141 | — | — | — | — | leg lift 2 | — | — | — | — |
| 142 | — | — | — | — | leg lift 3 | — | — | — | — |
| 143 | — | — | — | — | leg lift 4 | — | — | — | — |
| 144 | — | — | — | — | leg lift 5 | — | — | — | — |
| 145 | — | — | — | — | leg rotation on back | — | — | — | — |
| 146 | — | — | — | — | leg scissors | — | — | — | — |
| 147 | — | — | — | — | leg splits | — | — | — | — |
| 148 | — | — | — | — | leg spread | — | — | — | — |
| 149 | — | — | — | — | locust pose variation | — | — | — | — |
| 150 | — | — | — | — | lopses stretch | — | — | — | — |
| 151 | — | — | — | — | lumbar flattening | — | — | — | — |
| 152 | — | — | — | — | lung pulse left | — | — | — | — |
| 153 | — | — | — | — | lung pulse right | — | — | — | — |
| 154 | — | — | — | — | lying arm circle | — | — | — | — |
| 155 | — | — | — | — | lying butterfly stretch | — | — | — | — |
| 156 | — | — | — | — | lying leg abductions | — | — | — | — |
| 157 | — | — | — | — | lying leg kicks | — | — | — | — |
| 158 | — | — | — | — | lying swing leg left | — | — | — | — |
| 159 | — | — | — | — | lying swing leg right | — | — | — | — |
| 160 | — | — | — | — | modified push-up low hold | — | — | — | — |
| 161 | — | — | — | — | modified side plank left | — | — | — | — |
| 162 | — | — | — | — | modified side plank right | — | — | — | — |
| 163 | — | — | — | — | mountain pose palm facing forward | — | — | — | — |
| 164 | — | — | — | — | mountain pose plank pose variation knee to ground | — | — | — | — |
| 165 | — | — | — | — | open chain knee extension left | — | — | — | — |
| 166 | — | — | — | — | open chain knee extension right | — | — | — | — |
| 167 | — | — | — | — | overhead arm clockwise circle | — | — | — | — |
| 168 | — | — | — | — | overhead arm counterclockwise circle | — | — | — | — |
| 169 | — | — | — | — | pelvic rotation | — | — | — | — |
| 170 | — | — | — | — | plank alternate reach | — | — | — | — |
| 171 | — | — | — | — | plates clamshell left | — | — | — | — |
| 172 | — | — | — | — | plates clamshell right | — | — | — | — |
| 173 | — | — | — | — | point and flex | — | — | — | — |
| 174 | — | — | — | — | prayer pose | — | — | — | — |
| 175 | — | — | — | — | pulsed leg lifting | — | — | — | — |
| 176 | — | — | — | — | puppy dog pose | — | — | — | — |
| 177 | — | — | — | — | pushes lower twist | — | — | — | — |
| 178 | — | — | — | — | push-ups low hold | — | — | — | — |
| 179 | — | — | — | — | push-ups with knee on the ground | — | — | — | — |
| 180 | — | — | — | — | push-ups with toe tap | — | — | — | — |
| 181 | — | — | — | — | pyramid | — | — | — | — |
| 182 | — | — | — | — | rear shoulder raise | — | — | — | — |
| 183 | — | — | — | — | reclining knee circle pose | — | — | — | — |
| 184 | — | — | — | — | reverse bridge with complications | — | — | — | — |
| 185 | — | — | — | — | reverse crunch | — | — | — | — |
| 186 | — | — | — | — | reverse crunches | — | — | — | — |
| 187 | — | — | — | — | reverse plank | — | — | — | — |
| 188 | — | — | — | — | reverse plank kick | — | — | — | — |
| 189 | — | — | — | — | reverse tabletop pose | — | — | — | — |
| 190 | — | — | — | — | revolved easy pose variation hands left | — | — | — | — |
| 191 | — | — | — | — | revolved easy pose variation hands right | — | — | — | — |
| 192 | — | — | — | — | roll up | — | — | — | — |
| 193 | — | — | — | — | rolls | — | — | — | — |
| 194 | — | — | — | — | runner lunge to hamstring | — | — | — | — |
| 195 | — | — | — | — | scissors | — | — | — | — |
| 196 | — | — | — | — | seated butterfly stretch | — | — | — | — |
| 197 | — | — | — | — | seated side bend | — | — | — | — |
| 198 | — | — | — | — | seated side bend left | — | — | — | — |
| 199 | — | — | — | — | seated side bend right | — | — | — | — |
| 200 | — | — | — | — | seated single leg raises | — | — | — | — |
| 201 | — | — | — | — | short arc quad left | — | — | — | — |
| 202 | — | — | — | — | short arc quad right | — | — | — | — |
| 203 | — | — | — | — | shortened plate | — | — | — | — |
| 204 | — | — | — | — | shoulder blade protraction | — | — | — | — |
| 205 | — | — | — | — | shoulder circle | — | — | — | — |
| 206 | — | — | — | — | shoulder expectation | — | — | — | — |
| 207 | — | — | — | — | shoulder outward rotation | — | — | — | — |
| 208 | — | — | — | — | shoulder to the ears | — | — | — | — |
| 209 | — | — | — | — | side angle left | — | — | — | — |
| 210 | — | — | — | — | side angle right | — | — | — | — |
| 211 | — | — | — | — | side bend rotation torso | — | — | — | — |
| 212 | — | — | — | — | side forearm plank | — | — | — | — |
| 213 | — | — | — | — | side leg rotation | — | — | — | — |
| 214 | — | — | — | — | side low lunge | — | — | — | — |
| 215 | — | — | — | — | side lunge floor touch | — | — | — | — |
| 216 | — | — | — | — | side lunge stretch | — | — | — | — |
| 217 | — | — | — | — | side lying leg lift left | — | — | — | — |
| 218 | — | — | — | — | side lying leg lift right | — | — | — | — |
| 219 | — | — | — | — | side plank | — | — | — | — |
| 220 | — | — | — | — | side plank hip ups | — | — | — | — |
| 221 | — | — | — | — | side plank on the palms | — | — | — | — |
| 222 | — | — | — | — | side plank single band over | — | — | — | — |
| 223 | — | — | — | — | side slopes | — | — | — | — |
| 224 | — | — | — | — | side ups body tilt | — | — | — | — |
| 225 | — | — | — | — | side-lying head lift | — | — | — | — |
| 226 | — | — | — | — | side-lying head lift with hold | — | — | — | — |
| 227 | — | — | — | — | simple leg lifts | — | — | — | — |
| 228 | — | — | — | — | simple push-ups to strings | — | — | — | — |
| 229 | — | — | — | — | single leg hip rotation | — | — | — | — |
| 230 | — | — | — | — | single leg lift | — | — | — | — |
| 231 | — | — | — | — | single leg raises | — | — | — | — |
| 232 | — | — | — | — | sitting to bridge | — | — | — | — |
| 233 | — | — | — | — | sitting torso rotation | — | — | — | — |
| 234 | — | — | — | — | sit-ups with contractions | — | — | — | — |
| 235 | — | — | — | — | slopes in lotus | — | — | — | — |
| 236 | — | — | — | — | slopes with dumbbells | — | — | — | — |
| 237 | — | — | — | — | snatch from floor | — | — | — | — |
| 238 | — | — | — | — | spinal rolling | — | — | — | — |
| 239 | — | — | — | — | spine stretching | — | — | — | — |
| 240 | — | — | — | — | squat to heel stretch | — | — | — | — |
| 241 | — | — | — | — | squeeze press | — | — | — | — |
| 242 | — | — | — | — | stacked push-ups | — | — | — | — |
| 243 | — | — | — | — | standing adductor stretch | — | — | — | — |
| 244 | — | — | — | — | standing back stretch behind | — | — | — | — |
| 245 | — | — | — | — | standing bicep stretch left | — | — | — | — |
| 246 | — | — | — | — | standing bicep stretch right | — | — | — | — |
| 247 | — | — | — | — | standing forward bend | — | — | — | — |
| 248 | — | — | — | — | standing forward fold | — | — | — | — |
| 249 | — | — | — | — | standing half forward fold | — | — | — | — |
| 250 | — | — | — | — | standing knee to chest | — | — | — | — |
| 251 | — | — | — | — | standing side band | — | — | — | — |
| 252 | — | — | — | — | standing side bend | — | — | — | — |
| 253 | — | — | — | — | standing wind release pose | — | — | — | — |
| 254 | — | — | — | — | star crawl | — | — | — | — |
| 255 | — | — | — | — | static bow | — | — | — | — |
| 256 | — | — | — | — | straight leg raise left | — | — | — | — |
| 257 | — | — | — | — | straight leg raise right | — | — | — | — |
| 258 | — | — | — | — | sumo side lunge | — | — | — | — |
| 259 | — | — | — | — | sumo squat with twist | — | — | — | — |
| 260 | — | — | — | — | superman | — | — | — | — |
| 261 | — | — | — | — | supported split left | — | — | — | — |
| 262 | — | — | — | — | supported split right | — | — | — | — |
| 263 | — | — | — | — | swimmer and superman | — | — | — | — |
| 264 | — | — | — | — | t plank | — | — | — | — |
| 265 | — | — | — | — | table | — | — | — | — |
| 266 | — | — | — | — | the axis | — | — | — | — |
| 267 | — | — | — | — | the ball | — | — | — | — |
| 268 | — | — | — | — | the boat | — | — | — | — |
| 269 | — | — | — | — | the boat to the bridge to the checkmark | — | — | — | — |
| 270 | — | — | — | — | the bow | — | — | — | — |
| 271 | — | — | — | — | the butterfly | — | — | — | — |
| 272 | — | — | — | — | the butterfly variation | — | — | — | — |
| 273 | — | — | — | — | the circle | — | — | — | — |
| 274 | — | — | — | — | the clap | — | — | — | — |
| 275 | — | — | — | — | the corner | — | — | — | — |
| 276 | — | — | — | — | the dancer | — | — | — | — |
| 277 | — | — | — | — | the flow | — | — | — | — |
| 278 | — | — | — | — | the foot | — | — | — | — |
| 279 | — | — | — | — | the hammer | — | — | — | — |
| 280 | — | — | — | — | the hundred | — | — | — | — |
| 281 | — | — | — | — | the loin | — | — | — | — |
| 282 | — | — | — | — | the mountain | — | — | — | — |
| 283 | — | — | — | — | the no gap | — | — | — | — |
| 284 | — | — | — | — | the parallel | — | — | — | — |
| 285 | — | — | — | — | the parallel to the spinal | — | — | — | — |
| 286 | — | — | — | — | the pendulum | — | — | — | — |
| 287 | — | — | — | — | the pinwheel | — | — | — | — |
| 288 | — | — | — | — | the pressure | — | — | — | — |
| 289 | — | — | — | — | the rhythm | — | — | — | — |
| 290 | — | — | — | — | the shoulder | — | — | — | — |
| 291 | — | — | — | — | the slopes | — | — | — | — |
| 292 | — | — | — | — | the spine | — | — | — | — |
| 293 | — | — | — | — | the star | — | — | — | — |
| 294 | — | — | — | — | the swimmer | — | — | — | — |
| 295 | — | — | — | — | the swimmer to the swing | — | — | — | — |
| 296 | — | — | — | — | the swimmer two | — | — | — | — |
| 297 | — | — | — | — | the toe | — | — | — | — |
| 298 | — | — | — | — | the trident | — | — | — | — |
| 299 | — | — | — | — | the twin | — | — | — | — |
| 300 | — | — | — | — | the world | — | — | — | — |
| 301 | — | — | — | — | three points | — | — | — | — |
| 302 | — | — | — | — | thunderbolt pose | — | — | — | — |
| 303 | — | — | — | — | thunderbolt pose floor | — | — | — | — |
| 304 | — | — | — | — | tiger bend push-ups | — | — | — | — |
| 305 | — | — | — | — | toe touch stretch | — | — | — | — |
| 306 | — | — | — | — | toes to knee | — | — | — | — |
| 307 | — | — | — | — | torso twist | — | — | — | — |
| 308 | — | — | — | — | touch foot | — | — | — | — |
| 309 | — | — | — | — | tree pose left | — | — | — | — |
| 310 | — | — | — | — | tree pose right | — | — | — | — |
| 311 | — | — | — | — | triangle pose left | — | — | — | — |
| 312 | — | — | — | — | triangle pose right | — | — | — | — |
| 313 | — | — | — | — | triangle position | — | — | — | — |
| 314 | — | — | — | — | tricep stretch left | — | — | — | — |
| 315 | — | — | — | — | tricep stretch right | — | — | — | — |
| 316 | — | — | — | — | twisted chair left | — | — | — | — |
| 317 | — | — | — | — | twisted chair right | — | — | — | — |
| 318 | — | — | — | — | twisted crunches | — | — | — | — |
| 319 | — | — | — | — | twisted in the arc | — | — | — | — |
| 320 | — | — | — | — | up and down | — | — | — | — |
| 321 | — | — | — | — | upward mountain pose namaste hand | — | — | — | — |
| 322 | — | — | — | — | vertical twist | — | — | — | — |
| 323 | — | — | — | — | wall push-ups | — | — | — | — |
| 324 | — | — | — | — | wall splits | — | — | — | — |
| 325 | — | — | — | — | warrior one | — | — | — | — |
| 326 | — | — | — | — | warrior pose left | — | — | — | — |
| 327 | — | — | — | — | warrior pose right | — | — | — | — |
| 328 | — | — | — | — | warrior three left | — | — | — | — |
| 329 | — | — | — | — | warrior three right | — | — | — | — |
| 330 | — | — | — | — | wide leg cross touch | — | — | — | — |
| 331 | — | — | — | — | wide leg forward fold | — | — | — | — |
| 332 | — | — | — | — | wide leg squat jump | — | — | — | — |
| 333 | — | — | — | — | wide legged forward fold | — | — | — | — |
| 334 | — | — | — | — | wide slopes | — | — | — | — |
| 335 | — | — | — | — | wind release pose | — | — | — | — |
| 336 | — | — | — | — | windmill | — | — | — | — |
| 337 | — | — | — | — | wood chopper | — | — | — | — |
| 338 | — | — | — | — | wrist ankle stretch left | — | — | — | — |
| 339 | — | — | — | — | wrist ankle stretch right | — | — | — | — |
| 340 | — | — | — | — | wrist extensor stretch | — | — | — | — |
| 341 | — | — | — | — | wrist flexor stretch | — | — | — | — |
| 342 | — | — | — | — | zigzag | — | — | — | — |

---

## 3. Already Matched / Close in PulseBalance (`238`)

- **Abs (`9`):** `Hollow Body Hold`, `Child's Pose`, `Plank` (`Forearm Plank Hold`), `plank with tap` (`Plank Shoulder Taps`), `Inchworms` (`Inchworm Walkout`), `Dead Bug` (`Dead Bug Core Control`), `plank mountain climber` (`Controlled Mountain Climbers`), `Cobra Push-up` (close: `Cobra Stretch`), `wall glute bridge` (close: `Weighted Glute Bridge`).
- **Butt & Legs (`24`):** `dumbbell goblet squat` (`Goblet Squat`), `walking lung` (`Bodyweight Walking Lunge`), `dumbbell lunges` / `front reverse lunge` (`Dumbbell Reverse Lunge`), `dumbbell split squat` / `wall split squats` (`Bulgarian Split Squat`), `glute bridge` / `wall glid bridges` / `marching bridge` (`Weighted Glute Bridge`), `burpees` (`Step-Back Burpee`), `skater` (`Lateral Skater Steps`), `one leg calf raises` / `dumbbell one leg calf raise` (`Standing Calf Raise`), `deep squats` / `assisted squats` (`Bodyweight Squat`), `squat to Romanian deadlift` / `offset deadlifts` (`Dumbbell Romanian Deadlift`), `plow step-ups` (`Bodyweight Step-Up`), `wall leg swing` (`Dynamic Leg Swings`), `insulin mountain climber` (`Controlled Mountain Climbers`), `bear walk` (`Bear Crawl Knee Hover`), `high knee dance` (`Brisk High-Knee March`), `single leg cross stretch` / `bent clut stretch` (`Figure-Four Glute Stretch`).
- **Office (`9`):** `calf raise seated` (`Standing Calf Raise`), `cobra stretch on chair` (`Cobra Stretch`), `shoulder stretch seated` (`Cross-Body Shoulder Stretch`), `side to side head` / `up and down nods` (`Neck Side Release`), `goal post` (`Wall Angels`), `back row` (`Seated Cable Row` / `Dumbbell Bent-Over Row`), `incline mountain climber` (`Controlled Mountain Climbers`), `chair incline push ups` (`Push-Up`).
- **Arms (`22`):** `diamond push-ups` (`Diamond Push-Up`), `push-ups` (`Push-Up`), `plank tap` (`Plank Shoulder Taps`), `chair dips` / `triceps dips` / `floor tricep dips` (`Bench or Chair Dip`), `hammer curls` / `alternating hammer` / `front hammer curls` (`Dumbbell Hammer Curl`), `dumbbell overhead` (`Dumbbell Overhead Press`), `halo` (`Kettlebell Halo`), `side arm raise` (`Dumbbell Lateral Raise`), `back row` / `bend over row` (`Dumbbell Bent-Over Row`), `biceps` / `alternating dumbbells` (`Cable Bicep Curl`), `triceps extension` / `standing overhead tricep` / `tricep press` (`Tricep Rope Pushdown`), `dynamic chest punches` (`Shadow Boxing` / `Jab-Cross-Hook Combo`), `down dog plank` (`Downward Dog Hold`), `bear crawl reach` (`Bear Crawl Knee Hover`).
- **Stretching (`158` across `37` exercises):** `Standing Hamstring Stretch` (20), `Neck Side Release` (14), `Supine Spinal Twist` (11), `Downward Dog Hold` (11), `Hip Flexor Low Lunge` (9), `Cat-Cow Flow` (8), `Figure-Four Glute Stretch` (7), `Child's Pose` (6), `Weighted Glute Bridge` (5), `Standing Calf Raise` (5), `Cobra Stretch` (5), `Forearm Plank Hold` (5), `Half Pigeon Hip Stretch` (4), `Standing Quad Stretch` (4), `Cross-Body Shoulder Stretch` (4), `Dumbbell Lateral Raise` (4), `Bodyweight Squat` (3), `Cable Chest Fly` (3), `Dumbbell Overhead Press` (3), `Cable Bicep Curl` (3), `Dynamic Leg Swings` (3), `Plank Shoulder Taps` (2), `Bird-Dog Balance Hold` (2), `Legs-Up-the-Wall Rest` (2), `Barbell Bench Press` (2), `Bench or Chair Dip` (2), plus 11 single matches.
- **Neck & Shoulder (`5`):** `alternating hooks` (`Jab-Cross-Hook Combo`), `lateral raises` (`Dumbbell Lateral Raise`), `goal post` (`Wall Angels`), `lateral flexions` (`Neck Side Release`), `bear curl reach` (`Bear Crawl Knee Hover` — typo for *bear crawl reach*).
- **Back (`9`):** `bird dog` (`Bird-Dog Balance Hold`), `dumbbell deadlifts` (`Dumbbell Romanian Deadlift`), `dumbbell rows` & `bent over row` (`Dumbbell Bent-Over Row`), `lying leg curls` (close: `Seated Leg Curl`), `thoracic rotation stretch` (`Thoracic Open Book`), `supine twist` & `cross body twist stretch` (`Supine Spinal Twist`), `cat stretch with plates wall` (close: `Cat-Cow Flow` — typo for *Pilates wall*).
- **Chest (`2`):** `dumbbell flys` (close: `Cable Chest Fly` — DB version not yet seeded), `light pushups` (close: `Push-Up`).
- **Face (`0`):** Outside 4-pillar workout scope (`Strength`, `Cardio`, `Mobility`, `Sports`).
---

## 4. High-Impact Candidates *(To Discuss After All Collections Are Collected)*

- **Abs Classics:** Abdominal Crunches, Reverse Crunches, Bicycle Crunches, Leg Raises, Flutter Kicks, Russian Twist, Side Plank, Sit-Ups, V-Ups, Heel Touch, Windshield Wipers, Superman, Hanging Knee Raises, Wood Chopper, Pilates 100
- **Butt & Legs Classics:** Donkey Kicks, Fire Hydrant, Single-Leg Glute Bridge, Frog Pump, Side-Lying Leg Lift, Lateral Lunge, Curtsy Lunge, Jumping Lunge, Jump Squat / Box Jump, Single-Leg Deadlift, Butt Kicks, Malasana Pose
- **Office / Desk Mobility:** Seated Side Bend, Seated Chest Opener (Hands Behind Back), Seated Knee-to-Chest, Seated Leg Extension, Seated Shoulder Rolls, Seated Torso Twist, Eagle Arm Twist
- **Arms Classics:** Dumbbell Bicep Curl, Concentration Curl, Dumbbell Tricep Kickback, Lying Tricep Extension (Skullcrusher), Dumbbell Front Raise, Incline Push-Up, Knee Push-Up, Arm Circles, Overhead Tricep Stretch

*(Rule of thumb: merge all Left/Right pairs into single "each side" exercises and avoid niche wall/ball/chair duplicates — each new exercise requires **2** offline OLED diagrams: 1 Male + 1 Female.)*

