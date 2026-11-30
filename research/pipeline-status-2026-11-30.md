# TankLook animal pipeline status, 2026-11-30

Source: origin/main at fetch time (species.json, fishLive.json, fishart anatomy, fish-specs, care.ts, tankmin/demand/bodymass, species-onboarding-baseline, src/behavior/species.json, research/behavior/*.md, prompts dir) plus the local sheet folders C:/Users/nreed/fish-sheets/<id>-<batch>-gen (sheet.webp / build.json). Read-only.

Columns: 1 queued (prompt or folder in a batch/queue) | 2 sheet (ChatGPT sheet file exists locally) | 3 model built (build-B anatomy on origin/main; `local` = build.json in the sheet folder only, not on main) | 4 approved/live (fishLive.json) | 5 onboarded (Y = care + tankmin + demand + bodymass rows; part = care row but a piece missing; cat only = species row, no care; N = not in species.json) | 6 behavior (E = ethogram md in research/behavior, P = BH params in src/behavior/species.json). `H` after 5 = has a fishBehavior HOVER row (generic behavior).

Caveat: "sheet" is checked on Nathan's machine, not on origin/main. Colour forms (*-f1-gen) are excluded. Look ids (xxb, xxc) are folded into the base species id. Catalogue category is the species.json cat field (blank = freshwater fish default).

| species id | common name | batch | 1 | 2 | 3 | 4 | 5 | 6 | note |
|---|---|---|---|---|---|---|---|---|---|
| adf | African dwarf frog |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: substrate,needs,behaviour; amphibian |
| afra | Dogtooth cichlid | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: tank-footprint,needs |
| africanmillipede | Giant African millipede |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| agassizii | Agassiz's dwarf cichlid | b12 | Y | Y | Y | Y | Y H | - |  |
| amano | Amano shrimp |  | - | - | - | - | Y | E | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,needs,behaviour; fw-invert |
| angel | Angelfish | b5 | Y | Y | Y | Y | Y H | E | onboarding baseline gaps: needs |
| arowana | Silver arowana | b12 | Y | Y | Y | Y | Y H | - |  |
| asellus | Aquatic isopod (water slater) |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,group-length,substrate,needs,behaviour,space-factor,gallery; fw-invert |
| assassinsnail |  | inv1 | Y | - | - | - | N | - | not in species.json |
| astrea |  | inv1 | Y | - | - | - | N | - | not in species.json |
| auratus | Golden mbuna | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| axolotl | Axolotl |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,climate,substrate,needs,behaviour,space-factor; amphibian |
| balashark | Bala shark | b7 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor,model-record |
| ballpython | Ball python |  | - | - | - | - | Y H | - | old art only (no build-B); reptile |
| bambooshark | Brownbanded bamboo shark | b9 | Y | Y | Y | Y | Y H | - | sw-fish |
| bambooshrimp |  | inv1 | Y | - | - | - | N | - | not in species.json |
| banggai | Banggai cardinalfish | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs,space-factor; sw-fish |
| betta | Betta | b5 | Y | Y | Y | Y | Y H | E | onboarding baseline gaps: group-length,needs |
| bichir | Senegal bichir |  | - | - | Y | Y | Y H | - |  |
| bicolorblenny | Bicolor blenny | b12 | Y | Y | Y | Y | Y H | - | sw-fish |
| blackghost |  | b11 | Y | Y | local | - | N | - | not in species.json |
| blackneon | Black neon tetra | b12 | Y | Y | Y | Y | Y H | - |  |
| blackskirt | Black skirt tetra | b5 | Y | Y | Y | Y | part | - | onboarding baseline gaps: needs,behaviour,demand,gallery,model-record |
| bleedingheart | Bleeding heart tetra | b12 | Y | Y | Y | Y | Y H | - |  |
| bluedamsel | Blue damselfish | b12 | Y | Y | Y | Y | Y H | - | sw-fish |
| bluetang | Blue tang |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| boesemani | Boeseman's rainbowfish | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: group-length,needs,behaviour |
| bolivianram | Bolivian ram | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs |
| boxfish | Yellow boxfish | b12 | Y | Y | Y | Y | Y H | - | sw-fish |
| bristlenose | Bristlenose pleco | b7 | Y | Y | Y | Y | Y | EP | onboarding baseline gaps: substrate,needs,behaviour |
| bronzecory | Bronze corydoras | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs |
| brownanole | Brown anole |  | - | - | - | - | part H | - | old art only (no build-B); reptile |
| bta | Bubble-tip anemone |  | - | - | - | - | Y H | - | old art only (no build-B); sw-invert |
| bumblebeegoby | Bumblebee goby | b11 | Y | Y | Y | - | Y H | - | model not approved: bumblebeegobyb |
| cajundwarf | Cajun dwarf crayfish |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,behaviour,space-factor,gallery; fw-invert |
| cardinal | Cardinal tetra |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: needs |
| cerith |  | inv1 | Y | - | - | - | N | - | not in species.json |
| chacogoldenknee | Chaco golden knee tarantula |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| cherrybarb | Cherry barb | b5 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| cherryshrimp | Cherry shrimp |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,needs,behaviour; fw-invert |
| chileanrose | Chilean rose tarantula |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| chili | Chili rasbora | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| chromis | Blue-green chromis | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| cleanershrimp | Skunk cleaner shrimp |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,needs,behaviour,space-factor; sw-invert |
| clownkilli | Clown killifish | b7 | Y | Y | Y | Y | Y H | - |  |
| clownknife | Clown knifefish | b9 | Y | Y | Y | Y | Y H | - |  |
| clownloach | Clown loach | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: tank-footprint,group-length,needs |
| clownpleco | Clown pleco | b8 | Y | Y | Y | Y | Y H | - |  |
| cockatoo | Cockatoo dwarf cichlid | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| comet | Comet goldfish | b7 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: climate,needs,behaviour |
| congotetra | Congo tetra | b11 | Y | Y | Y | Y | Y H | - |  |
| convict | Convict cichlid | b5 | Y | Y | Y | Y | Y H | - |  |
| copperband | Copperband butterflyfish | b11 | Y | Y | Y | - | Y H | - | model not approved: copperbandb; sw-fish |
| coralbanded |  | inv1 | Y | - | - | - | N | - | not in species.json |
| coralbeauty | Coral beauty angelfish | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| cpd | Celestial pearl danio | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| cpo | Orange dwarf crayfish (CPO) |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,behaviour,space-factor,gallery; fw-invert |
| crestedgecko | Crested gecko (flame) |  | - | - | - | - | Y H | - | old art only (no build-B); reptile |
| crestedharlequin | Crested gecko (harlequin) |  | - | - | - | - | Y H | - | old art only (no build-B); reptile |
| croakinggourami | Croaking gourami | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs,space-factor,model-record |
| crystalred |  | inv1 | Y | - | - | - | N | - | not in species.json |
| curlyhair | Curly hair tarantula |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| danio | Zebra danio | b5 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| dartfrog | Dyeing dart frog |  | - | - | - | - | Y H | - | old art only (no build-B); amphibian |
| demasoni | Demasoni cichlid | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| denison | Denison barb | b11 | Y | Y | Y | Y | Y H | - |  |
| diamondwatchman |  | b13 | Y | Y | - | - | N | - | not in species.json |
| discus | Discus |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: group-length,climate,needs |
| domino | Domino damselfish | b11 | Y | Y | Y | Y | Y H | - | sw-fish |
| dwarfchainloach | Dwarf chain loach | b12 | Y | Y | Y | Y | Y H | - |  |
| dwarfgourami | Dwarf gourami |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: needs |
| dwarfpencil | Dwarf pencilfish | b7 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor |
| dwarfrasbora | Dwarf spotted rasbora | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor,gallery |
| electricblueacara | Electric blue acara | b5 | Y | Y | Y | Y | Y H | - |  |
| elephantnose | Elephantnose fish | b12 | Y | Y | Y | Y | Y H | - |  |
| ember | Ember tetra | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| emeraldcrab |  | inv1 | Y | Y | - | - | N | - | not in species.json |
| emperorscorpion | Emperor scorpion |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| endler | Endler's livebearer | b7 | Y | Y | Y | Y | Y H | - |  |
| exclamation | Exclamation point rasbora | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor,gallery |
| falsejulii | False julii corydoras | b6 | Y | Y | Y | Y | Y H | - |  |
| fightingconch |  | inv1 | Y | - | - | - | N | - | not in species.json |
| firefish | Firefish goby | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| firemouth | Firemouth cichlid | b7 | Y | Y | Y | Y | Y H | - |  |
| firenewt | Chinese fire-bellied newt |  | - | - | - | - | Y H | - | old art only (no build-B); amphibian |
| fireshrimp |  | inv1 | Y | - | - | - | N | - | not in species.json |
| firetoad | Fire-bellied toad |  | - | - | - | - | Y H | - | old art only (no build-B); amphibian |
| flameangel | Flame angelfish | b10 | Y | Y | Y | Y | Y H | - | sw-fish |
| flamehawk | Flame hawkfish | b11 | Y | Y | Y | Y | Y H | - | sw-fish |
| foxface | Foxface rabbitfish | b8 | Y | Y | Y | Y | Y H | - | sw-fish |
| frontosa | Frontosa cichlid | b11 | Y | Y | Y | Y | Y H | - |  |
| gbr | German blue ram |  | - | - | Y | Y | Y H | - |  |
| ghostshrimp |  | inv1 | Y | - | - | - | N | - | not in species.json |
| giantdanio |  | b12 | Y | Y | - | - | N | - | not in species.json |
| glasscatfish | Glass catfish | b7 | Y | Y | Y | Y | Y H | - |  |
| glowlight | Glowlight tetra | b5 | Y | Y | Y | Y | Y H | - |  |
| goldfish | Fancy goldfish | b9 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| gourami | Pearl gourami | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| greenanole | Green anole |  | - | - | - | - | part H | - | old art only (no build-B); reptile |
| greenanolebrown | Green anole (brown phase) |  | - | - | - | - | part H | - | old art only (no build-B); reptile |
| greenneon | Green neon tetra | b7 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor,gallery |
| greenspotpuffer | Green spotted puffer | b11 | Y | Y | Y | Y | Y H | - |  |
| greenterror |  | b12 | Y | Y | - | - | N | - | not in species.json |
| guppy | Guppy | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| harlequin | Harlequin rasbora | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs,social |
| hatchet | Marbled hatchetfish | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length |
| hermit | Blue-leg hermit crab |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,social,behaviour,space-factor; sw-invert |
| hillstream | Reticulated hillstream loach | b9 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: substrate,needs,behaviour,space-factor |
| hissingroach | Madagascar hissing cockroach |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| honeygourami | Honey gourami | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| hornednerite |  | inv1 | Y | - | - | - | N | - | not in species.json |
| indianstick | Indian stick insect |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| jackdempsey | Jack Dempsey cichlid | b11 | Y | Y | Y | Y | Y H | - |  |
| kadango | Kadango (red-fin) cichlid | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: tank-footprint,needs,behaviour |
| koletang | Kole tang | b8 | Y | Y | Y | Y | Y H | - | sw-fish |
| kribensis | Kribensis | b7 | Y | Y | Y | Y | Y H | EP | onboarding baseline gaps: needs |
| kuhli | Kuhli loach | b9 | Y | Y | Y | Y | Y | EP | onboarding baseline gaps: needs,behaviour |
| labeo | Blue-nosed mbuna | b9 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: tank-footprint,needs,behaviour |
| lawnmowerblenny | Lawnmower blenny | b8 | Y | Y | Y | Y | Y H | - | sw-fish |
| leopardgecko | Leopard gecko |  | - | - | - | - | Y H | - | old art only (no build-B); reptile |
| lionfish |  | b11 | Y | Y | local | - | N | - | not in species.json |
| livingstonii | Livingstone's cichlid | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: tank-footprint,needs,behaviour |
| lyretailanthias |  | b13 | Y | Y | - | - | N | - | not in species.json |
| mandarin | Mandarin dragonet | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: substrate,space-factor; sw-fish |
| maroonclown |  | b12 | Y | Y | - | - | N | - | not in species.json |
| mccoskers |  | b13 | Y | Y | - | - | N | - | not in species.json |
| melanurus |  | b12 | Y | Y | - | - | N | - | not in species.json |
| merah | Strawberry rasbora | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor,gallery |
| molly | Black molly | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour |
| mystery | Mystery snail |  | - | - | - | - | Y H | - | old art only (no build-B); fw-invert |
| nasotang | Naso tang | b11 | Y | Y | Y | Y | Y H | - | sw-fish |
| nassarius |  | inv1 | Y | - | - | - | N | - | not in species.json |
| neon | Neon tetra | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,climate,needs |
| neongoby |  | b12 | Y | Y | - | - | N | - | not in species.json |
| neonrainbow | Neon dwarf rainbowfish | b5 | Y | Y | Y | Y | Y H | - |  |
| nerite | Nerite snail (zebra) |  | - | - | - | - | Y H | E | old art only (no build-B); fw-invert |
| ocellaris | Ocellaris clownfish | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| orchiddottyback | Orchid dottyback | b10 | Y | Y | Y | Y | Y H | - | sw-fish |
| orchidmantis | Orchid mantis |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| oscar | Oscar |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs |
| oto | Otocinclus | b5 | Y | Y | Y | Y | Y | E | onboarding baseline gaps: tank-footprint,substrate,needs,behaviour |
| pajamacardinal | Pajama cardinalfish | b8 | Y | Y | Y | Y | Y H | - | sw-fish |
| pandacory | Panda corydoras | b6 | Y | Y | Y | Y | Y H | EP | onboarding baseline gaps: group-length,needs |
| paradisefish | Paradise fish | b11 | Y | Y | Y | Y | Y H | - |  |
| peacock | Peacock cichlid | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| peacockgudgeon | Peacock gudgeon | b6 | Y | Y | Y | Y | Y H | EP |  |
| peapuffer | Pea puffer | b7 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs |
| pepperedcory | Peppered corydoras |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: needs,model-record |
| peppermint |  | inv1 | Y | Y | - | - | N | - | not in species.json |
| picasso |  | b11 | Y | Y | local | - | N | - | not in species.json |
| pictus | Pictus catfish | b11 | Y | Y | Y | - | cat only | - | model not approved: pictusb |
| pinktoe | Pinktoe tarantula |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| pistolshrimp |  | inv1 | Y | - | - | - | N | - | not in species.json |
| platy | Platy | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| pleco | Common pleco | b8 | Y | Y | Y | Y | Y H | - |  |
| powderblueisopod | Powder blue isopod |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| powderbluetang | Powder blue tang | b11 | Y | Y | Y | Y | Y H | - | sw-fish |
| purplefirefish |  | b13 | Y | Y | - | - | N | - | not in species.json |
| purplepincher | Purple pincher hermit crab |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| purpletang |  | b12 | Y | Y | - | - | N | - | not in species.json |
| pygmycory | Pygmy corydoras | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs |
| rabbitsnail |  | inv1 | Y | - | - | - | N | - | not in species.json |
| rainbowshark | Rainbow shark | b7 | Y | Y | Y | Y | Y H | - |  |
| ramshorn | Ramshorn snail |  | - | - | - | - | Y H | - | old art only (no build-B); fw-invert |
| redclaw | Redclaw crayfish |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,behaviour,space-factor,gallery; fw-invert |
| redknee | Mexican red knee tarantula |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| redtailshark | Red-tail shark | b6 | Y | Y | Y | Y | Y H | - |  |
| regaljumper | Regal jumping spider |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| rosybarb |  | b12 | Y | Y | - | - | N | - | not in species.json |
| royalgramma | Royal gramma |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| rswcrayfish | Red swamp crayfish |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,behaviour,space-factor,gallery; fw-invert |
| rummynose | Rummy-nose tetra | b6 | Y | Y | Y | Y | Y H | E | onboarding baseline gaps: group-length,needs |
| sae | Siamese algae eater | b6 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: substrate,needs,behaviour |
| sailfinmolly |  | b12 | Y | Y | - | - | N | - | not in species.json |
| saltpepper | Salt and pepper corydoras | b6 | Y | Y | Y | Y | Y H | - |  |
| scarletbadis | Scarlet badis | b11 | Y | Y | Y | Y | Y H | - |  |
| scarlethermit |  | inv1 | Y | Y | - | - | N | - | not in species.json |
| serpae | Serpae tetra | b11 | Y | Y | Y | Y | Y H | - |  |
| severum |  | b12 | Y | Y | - | - | N | - | not in species.json |
| silverdollar | Silver dollar | b11 | Y | Y | Y | Y | Y H | - |  |
| sixline | Six-line wrasse | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| snowflakemoray | Snowflake moray eel | b11 | Y | Y | Y | Y | Y H | - | sw-fish |
| sparklinggourami | Sparkling gourami | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs,space-factor,model-record |
| sterbai | Sterba's corydoras | b6 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs,space-factor |
| sulawesicardinal |  | inv1 | Y | - | - | - | N | - | not in species.json |
| swordtail | Swordtail | b5 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: tank-footprint,needs,behaviour |
| syno | Malawi synodontis | b8 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: substrate,needs,space-factor |
| tailspotblenny | Tailspot blenny |  | - | - | Y | Y | Y H | - | sw-fish |
| thaicrab | Thai micro crab |  | - | - | - | - | Y | - | old art only (no build-B); onboarding baseline gaps: tank-footprint,tank-footprint-url,substrate,behaviour,space-factor,gallery; fw-invert |
| threespot | Three-spot gourami | b5 | Y | Y | Y | Y | Y H | - |  |
| tigerbarb | Tiger barb | b7 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: group-length,needs,behaviour |
| trapdoorsnail |  | inv1 | Y | - | - | - | N | - | not in species.json |
| treefrog | White's tree frog |  | - | - | - | - | Y H | - | old art only (no build-B); amphibian |
| trochus |  | inv1 | Y | Y | - | - | N | - | not in species.json |
| trumpet | Malaysian trumpet snail |  | - | - | - | - | Y H | - | old art only (no build-B); fw-invert |
| turbo | Mexican turbo snail |  | - | - | - | - | Y H | - | old art only (no build-B); sw-invert |
| tuxedourchin |  | inv1 | Y | Y | - | - | N | - | not in species.json |
| upsidedowncat |  | b12 | Y | Y | - | - | N | - | not in species.json |
| valentini |  | b12 | Y | Y | - | - | N | - | not in species.json |
| watchman | Yellow watchman goby | b8 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,behaviour,space-factor; sw-fish |
| whitecloud | White cloud mountain minnow | b5 | Y | Y | Y | Y | Y | - | onboarding baseline gaps: needs,social,behaviour |
| yellowcoris |  | b13 | Y | Y | - | - | N | - | not in species.json |
| yellowlab | Yellow lab cichlid | b5 | Y | Y | Y | Y | Y H | - | onboarding baseline gaps: needs |
| yellowtailblue | Yellowtail blue damselfish | b8 | Y | Y | Y | Y | Y H | - | sw-fish |
| yellowtang | Yellow tang |  | - | - | Y | Y | Y H | - | onboarding baseline gaps: group-length,needs,space-factor; sw-fish |
| yoyoloach | Yoyo loach | b7 | Y | Y | Y | Y | Y H | - |  |
| zebraisopod | Zebra isopod |  | - | - | - | - | Y H | - | old art only (no build-B); land-invert |
| zoanthid |  | inv1 | Y | Y | - | - | N | - | not in species.json |
