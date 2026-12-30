const isD1=false,expanded=true
// Preserve the original bit positions in shared field URLs.
const leagues=["D1 Hoops", "D2 Hoops", "D3 Hoops", "NAIA Hoops", "JUCO Hoops", "FCS Football", "FBS Football", "D2 Football", "D3 Football", "NAIA Football", "JUCO Football", "NFL", "MLB", "NHL", "NBA", "MLS", "AAA", "AA", "High-A", "Single-A", "WNBA", "NWSL", "PWHL", "AHL", "ECHL", "SPHL", "FPHL"]
const families={
 'Major leagues':['NFL','NBA','WNBA','MLB','NHL','PWHL','MLS','NWSL'],
 'Minor league baseball':['AAA','AA','High-A','Single-A'],
 'Minor league hockey':['AHL','ECHL','SPHL','FPHL'],
 'College basketball':leagues.filter(g=>g.endsWith('Hoops')),
 'College football':leagues.filter(g=>g.endsWith('Football'))
}
const presets={'All sports':leagues,'Pro & minors':leagues.filter(g=>!g.includes(' ')),'All colleges':leagues.filter(g=>g.includes(' ')),...families}
teams.forEach(t=>t.l=icons[t.m])
const params=new URLSearchParams(location.search)
const maskFor=gs=>gs.reduce((a,g)=>a|(1<<leagues.indexOf(g)),0)
const fullMask=maskFor(leagues)
const mask=(parseInt(params.get('field')||'0',36)&fullMask)||fullMask
const division=Object.keys(presets).find(k=>maskFor(presets[k])===mask)||leagues.find(g=>maskFor([g])===mask)||'Custom'
const level=division==='All sports'?'ALL':division==='Custom'?'MIX':'RUS'
const memberships=teams.map(t=>t.football?[t.g,t.football.g]:[t.g])
const teamMasks=memberships.map(maskFor)
const roster=teams.map((_,i)=>i).filter(i=>mask&teamMasks[i])
// Dec 2026 snapshot: estimated value ($M), seats, regular-season wins,
// games, ties, seasons played. Null indicates no comparable valuation.
// Standings: ESPN, MLB Stats API (MiLB), AHL/ECHL/SPHL/FPHL/PWHL season
// tables and StatsCrew. NFL 2021-25; other leagues seasons ending 2022-26.
// Valuations: Forbes league rankings (MLS via Garberbucks). Capacities:
// league arena/stadium lists, using sport-specific configurations where listed.
const proInputs={
 "ARIZONA CARDINALS":[5500,63400,30,85,0,5],
 "ATLANTA FALCONS":[6350,71000,37,85,0,5],
 "BALTIMORE RAVENS":[6100,71008,51,85,0,5],
 "BUFFALO BILLS":[5950,60108,60,84,0,5],
 "CAROLINA PANTHERS":[5700,75037,27,85,0,5],
 "CHICAGO BEARS":[8200,62500,32,85,0,5],
 "CINCINNATI BENGALS":[5250,65515,46,84,0,5],
 "CLEVELAND BROWNS":[6400,67895,34,85,0,5],
 "DALLAS COWBOYS":[17000,80000,50,85,1,5],
 "DENVER BRONCOS":[6800,76125,44,85,0,5],
 "DETROIT LIONS":[5400,65000,48,85,1,5],
 "GREEN BAY PACKERS":[6650,81441,50,85,1,5],
 "HOUSTON TEXANS":[7400,72220,39,85,1,5],
 "INDIANAPOLIS COLTS":[5900,67000,38,85,1,5],
 "JACKSONVILLE JAGUARS":[5600,69132,38,85,0,5],
 "KANSAS CITY CHIEFS":[6200,73426,58,85,0,5],
 "LAS VEGAS RAIDERS":[7700,66000,31,85,0,5],
 "LOS ANGELES CHARGERS":[6000,70000,46,85,0,5],
 "LOS ANGELES RAMS":[13500,70000,49,85,0,5],
 "MIAMI DOLPHINS":[7500,65326,44,85,0,5],
 "MINNESOTA VIKINGS":[6250,66655,51,85,0,5],
 "NEW ENGLAND PATRIOTS":[9000,66829,40,85,0,5],
 "NEW ORLEANS SAINTS":[5300,73208,36,85,0,5],
 "NEW YORK GIANTS":[10100,82500,26,85,1,5],
 "NEW YORK JETS":[8100,82500,26,85,0,5],
 "PHILADELPHIA EAGLES":[8300,69596,59,85,0,5],
 "PITTSBURGH STEELERS":[6500,68984,48,85,1,5],
 "SAN FRANCISCO 49ERS":[8600,68500,53,85,0,5],
 "SEATTLE SEAHAWKS":[6700,69000,49,85,0,5],
 "TAMPA BAY BUCCANEERS":[6600,65890,48,85,0,5],
 "TENNESSEE TITANS":[6300,69143,31,85,0,5],
 "WASHINGTON COMMANDERS":[7600,64000,36,85,1,5],
 "ARIZONA DIAMONDBACKS":[1960,48330,413,810,0,5],
 "ATHLETICS":[2000,13416,319,810,0,5],
 "ATLANTA BRAVES":[3350,41084,464,810,0,5],
 "BALTIMORE ORIOLES":[2100,42455,429,809,0,5],
 "BOSTON RED SOX":[5250,37755,413,810,0,5],
 "CHICAGO CUBS":[5000,41649,421,810,0,5],
 "CHICAGO WHITE SOX":[1940,40615,327,810,0,5],
 "CINCINNATI REDS":[1600,43500,379,810,0,5],
 "CLEVELAND GUARDIANS":[1680,34820,433,809,0,5],
 "COLORADO ROCKIES":[1680,46897,289,810,0,5],
 "DETROIT TIGERS":[1800,41083,393,810,0,5],
 "HOUSTON ASTROS":[3200,41168,452,809,0,5],
 "KANSAS CITY ROYALS":[1640,37903,358,810,0,5],
 "LOS ANGELES ANGELS":[2800,45517,343,810,0,5],
 "LOS ANGELES DODGERS":[7800,56000,502,810,0,5],
 "MIAMI MARLINS":[1500,36742,374,810,0,5],
 "MILWAUKEE BREWERS":[1900,41900,471,810,0,5],
 "MINNESOTA TWINS":[1710,38544,394,810,0,5],
 "NEW YORK METS":[3500,41922,422,810,0,5],
 "NEW YORK YANKEES":[8500,46537,462,809,0,5],
 "PHILADELPHIA PHILLIES":[3400,42901,456,810,0,5],
 "PITTSBURGH PIRATES":[1620,38747,367,810,0,5],
 "SAN DIEGO PADRES":[3100,39860,445,810,0,5],
 "SAN FRANCISCO GIANTS":[4050,41331,386,810,0,5],
 "SEATTLE MARINERS":[2350,47929,429,810,0,5],
 "ST. LOUIS CARDINALS":[2750,44383,402,810,0,5],
 "TAMPA BAY RAYS":[1700,25000,440,810,0,5],
 "TEXAS RANGERS":[2700,40300,397,810,0,5],
 "TORONTO BLUE JAYS":[2500,39150,428,810,0,5],
 "WASHINGTON NATIONALS":[2150,41373,340,810,0,5],
 "ANAHEIM DUCKS":[1400,17174,159,410,0,5],
 "BOSTON BRUINS":[2900,17565,241,410,0,5],
 "BUFFALO SABRES":[1325,19070,199,410,0,5],
 "CALGARY FLAMES":[1900,19289,201,410,0,5],
 "CAROLINA HURRICANES":[2000,18547,258,410,0,5],
 "CHICAGO BLACKHAWKS":[2800,19717,131,410,0,5],
 "COLORADO AVALANCHE":[1950,17809,261,410,0,5],
 "COLUMBUS BLUE JACKETS":[1300,18144,169,410,0,5],
 "DALLAS STARS":[2300,18532,245,410,0,5],
 "DETROIT RED WINGS":[2500,19515,188,410,0,5],
 "EDMONTON OILERS":[3200,18347,237,410,0,5],
 "FLORIDA PANTHERS":[1700,19250,239,410,0,5],
 "LOS ANGELES KINGS":[3100,18230,218,410,0,5],
 "MINNESOTA WILD":[1800,17954,229,410,0,5],
 "MONTREAL CANADIENS":[3400,20962,171,410,0,5],
 "NASHVILLE PREDATORS":[1600,17159,202,410,0,5],
 "NEW JERSEY DEVILS":[2400,16514,201,410,0,5],
 "NEW YORK ISLANDERS":[2100,17255,196,410,0,5],
 "NEW YORK RANGERS":[4000,18006,227,410,0,5],
 "OTTAWA SENATORS":[1375,19347,198,410,0,5],
 "PHILADELPHIA FLYERS":[2700,19538,170,410,0,5],
 "PITTSBURGH PENGUINS":[1750,18387,199,410,0,5],
 "SAN JOSE SHARKS":[1500,17435,132,410,0,5],
 "SEATTLE KRAKEN":[1850,17151,176,410,0,5],
 "ST. LOUIS BLUES":[1550,18096,210,410,0,5],
 "TAMPA BAY LIGHTNING":[2050,19092,239,410,0,5],
 "TORONTO MAPLE LEAFS":[4400,18800,234,410,0,5],
 "UTAH MAMMOTH":[1450,16020,81,164,0,2],
 "VANCOUVER CANUCKS":[2150,18910,191,410,0,5],
 "VEGAS GOLDEN KNIGHTS":[2200,17367,228,410,0,5],
 "WASHINGTON CAPITALS":[2550,18573,213,410,0,5],
 "WINNIPEG JETS":[1350,15321,228,410,0,5],
 "ATLANTA HAWKS":[5700,17044,206,410,0,5],
 "BOSTON CELTICS":[7000,19156,289,410,0,5],
 "BROOKLYN NETS":[6500,17732,167,410,0,5],
 "CHARLOTTE HORNETS":[4400,19077,154,410,0,5],
 "CHICAGO BULLS":[6700,20917,195,410,0,5],
 "CLEVELAND CAVALIERS":[5500,19432,259,410,0,5],
 "DALLAS MAVERICKS":[5800,19200,205,410,0,5],
 "DENVER NUGGETS":[5150,19520,262,410,0,5],
 "DETROIT PISTONS":[4200,20332,158,410,0,5],
 "GOLDEN STATE WARRIORS":[13500,18064,228,410,0,5],
 "HOUSTON ROCKETS":[6600,18055,187,410,0,5],
 "INDIANA PACERS":[4550,17923,176,410,0,5],
 "LA CLIPPERS":[7800,18000,229,410,0,5],
 "LOS ANGELES LAKERS":[12500,18997,226,410,0,5],
 "MEMPHIS GRIZZLIES":[4000,17794,207,410,0,5],
 "MIAMI HEAT":[6100,19600,223,410,0,5],
 "MILWAUKEE BUCKS":[4600,17341,238,410,0,5],
 "MINNESOTA TIMBERWOLVES":[4100,18024,242,410,0,5],
 "NEW ORLEANS PELICANS":[4100,16867,174,410,0,5],
 "NEW YORK KNICKS":[12600,19812,238,410,0,5],
 "OKLAHOMA CITY THUNDER":[4900,18203,253,410,0,5],
 "ORLANDO MAGIC":[4500,18846,189,410,0,5],
 "PHILADELPHIA 76ERS":[6400,20007,221,410,0,5],
 "PHOENIX SUNS":[6000,17071,239,410,0,5],
 "PORTLAND TRAIL BLAZERS":[4300,19411,159,410,0,5],
 "SACRAMENTO KINGS":[4700,17611,186,410,0,5],
 "SAN ANTONIO SPURS":[5600,18354,174,410,0,5],
 "TORONTO RAPTORS":[5900,19800,190,410,0,5],
 "UTAH JAZZ":[4750,18306,156,410,0,5],
 "WASHINGTON WIZARDS":[5200,20333,120,410,0,5],
 "ATLANTA UNITED FC":[1000,42500,47,170,51,5],
 "AUSTIN FC":[855,20738,58,170,44,5],
 "CF MONTRÉAL":[440,19619,55,170,38,5],
 "CHARLOTTE FC":[740,38000,71,170,36,5],
 "CHICAGO FIRE FC":[575,24955,58,170,43,5],
 "COLORADO RAPIDS":[450,18061,54,170,42,5],
 "COLUMBUS CREW":[805,20371,73,170,51,5],
 "D.C. UNITED":[785,20000,39,170,49,5],
 "FC CINCINNATI":[800,26000,82,170,42,5],
 "FC DALLAS":[570,19096,63,170,53,5],
 "HOUSTON DYNAMO FC":[565,20656,62,170,43,5],
 "INTER MIAMI CF":[1350,26700,80,170,41,5],
 "LA GALAXY":[1080,27000,59,170,47,5],
 "LAFC":[1320,22000,83,170,41,5],
 "MINNESOTA UNITED FC":[625,19400,66,170,45,5],
 "NASHVILLE SC":[620,30000,74,170,44,5],
 "NEW ENGLAND REVOLUTION":[540,20000,61,170,39,5],
 "NEW YORK CITY FC":[1020,30321,66,170,46,5],
 "ORLANDO CITY SC":[475,25500,74,170,40,5],
 "PHILADELPHIA UNION":[715,18500,77,170,44,5],
 "PORTLAND TIMBERS":[705,25218,58,170,52,5],
 "REAL SALT LAKE":[510,20213,67,170,41,5],
 "RED BULL NEW YORK":[610,25000,61,170,45,5],
 "SAN DIEGO FC":[795,35000,28,68,17,2],
 "SAN JOSE EARTHQUAKES":[550,18000,49,170,46,5],
 "SEATTLE SOUNDERS FC":[860,37722,69,170,45,5],
 "SPORTING KANSAS CITY":[700,18467,45,170,34,5],
 "ST. LOUIS CITY SC":[710,22423,48,136,35,4],
 "TORONTO FC":[725,28351,39,170,47,5],
 "VANCOUVER WHITECAPS":[445,22120,74,170,43,5],
 "ALBUQUERQUE ISOTOPES":[null,13500,323,747,0,5],
 "BUFFALO BISONS":[null,16600,349,737,0,5],
 "CHARLOTTE KNIGHTS":[null,10200,325,745,0,5],
 "COLUMBUS CLIPPERS":[null,10100,375,736,0,5],
 "DURHAM BULLS":[null,10000,398,747,0,5],
 "EL PASO CHIHUAHUAS":[null,9500,352,749,0,5],
 "GWINNETT STRIPERS":[null,10427,350,745,0,5],
 "INDIANAPOLIS INDIANS":[null,13750,383,743,0,5],
 "IOWA CUBS":[null,11500,355,741,0,5],
 "JACKSONVILLE JUMBO SHRIMP":[null,11000,385,744,0,5],
 "LAS VEGAS AVIATORS":[null,10000,390,746,0,5],
 "LEHIGH VALLEY IRONPIGS":[null,10100,379,737,0,5],
 "LOUISVILLE BATS":[null,13131,338,746,0,5],
 "MEMPHIS REDBIRDS":[null,10000,381,745,0,5],
 "NASHVILLE SOUNDS":[null,10000,417,740,0,5],
 "NORFOLK TIDES":[null,11856,354,743,0,5],
 "OKLAHOMA CITY COMETS":[null,9000,426,747,0,5],
 "OMAHA STORM CHASERS":[null,9023,355,736,0,5],
 "RENO ACES":[null,9013,382,746,0,5],
 "ROCHESTER RED WINGS":[null,10840,359,737,0,5],
 "ROUND ROCK EXPRESS":[null,11631,389,747,0,5],
 "SACRAMENTO RIVER CATS":[null,14014,368,744,0,5],
 "SALT LAKE BEES":[null,8500,339,745,0,5],
 "SCRANTON/WILKES-BARRE RAILRIDERS":[null,10000,410,740,0,5],
 "ST. PAUL SAINTS":[null,7210,372,743,0,5],
 "SUGAR LAND SPACE COWBOYS":[null,7500,374,745,0,5],
 "SYRACUSE METS":[null,10815,361,743,0,5],
 "TACOMA RAINIERS":[null,6500,389,750,0,5],
 "TOLEDO MUD HENS":[null,10300,384,745,0,5],
 "WORCESTER RED SOX":[null,9508,385,737,0,5],
 "AKRON RUBBERDUCKS":[null,7630,369,687,0,5],
 "ALTOONA CURVE":[null,7210,330,685,0,5],
 "AMARILLO SOD POODLES":[null,6631,351,687,0,5],
 "ARKANSAS TRAVELERS":[null,7200,366,689,0,5],
 "BILOXI SHUCKERS":[null,6076,347,679,0,5],
 "BINGHAMTON RUMBLE PONIES":[null,6012,347,681,0,5],
 "BIRMINGHAM BARONS":[null,8500,326,690,0,5],
 "CHATTANOOGA LOOKOUTS":[null,8032,308,680,0,5],
 "CHESAPEAKE BAYSOX":[null,10000,323,683,0,5],
 "COLUMBUS CLINGSTONES":[null,5500,122,267,0,2],
 "CORPUS CHRISTI HOOKS":[null,7050,295,686,0,5],
 "ERIE SEAWOLVES":[null,6000,395,685,0,5],
 "FRISCO ROUGHRIDERS":[null,10316,368,685,0,5],
 "HARRISBURG SENATORS":[null,6187,314,683,0,5],
 "HARTFORD YARD GOATS":[null,6121,345,680,0,5],
 "KNOXVILLE SMOKIES":[null,6355,375,684,0,5],
 "MIDLAND ROCKHOUNDS":[null,6669,352,688,0,5],
 "MONTGOMERY BISCUITS":[null,7000,379,681,0,5],
 "NEW HAMPSHIRE FISHER CATS":[null,6500,288,679,0,5],
 "NORTHWEST ARKANSAS NATURALS":[null,7305,311,686,0,5],
 "PENSACOLA BLUE WAHOOS":[null,5038,366,678,0,5],
 "PORTLAND SEA DOGS":[null,7368,361,683,0,5],
 "READING FIGHTIN PHILS":[null,9000,304,684,0,5],
 "RICHMOND FLYING SQUIRRELS":[null,10000,334,684,0,5],
 "ROCKET CITY TRASH PANDAS":[null,7000,317,686,0,5],
 "SAN ANTONIO MISSIONS":[null,9200,324,685,0,5],
 "SOMERSET PATRIOTS":[null,6100,389,686,0,5],
 "SPRINGFIELD CARDINALS":[null,10486,385,689,0,5],
 "TULSA DRILLERS":[null,7833,351,687,0,5],
 "WICHITA WIND SURGE":[null,10000,331,686,0,5],
 "ASHEVILLE TOURISTS":[null,4000,259,646,0,5],
 "BELOIT SKY CARP":[null,3850,312,651,0,5],
 "BOWLING GREEN HOT RODS":[null,4559,373,646,0,5],
 "BROOKLYN CYCLONES":[null,7000,330,657,0,5],
 "CEDAR RAPIDS KERNELS":[null,5300,342,655,0,5],
 "DAYTON DRAGONS":[null,7230,327,650,0,5],
 "EUGENE EMERALDS":[null,4000,366,655,0,5],
 "EVERETT AQUASOX":[null,3682,324,659,0,5],
 "FORT WAYNE TINCAPS":[null,8100,284,655,0,5],
 "FREDERICK KEYS":[null,5400,83,129,0,1],
 "GREAT LAKES LOONS":[null,5200,368,651,0,5],
 "GREENSBORO GRASSHOPPERS":[null,7499,371,650,0,5],
 "GREENVILLE DRIVE":[null,5700,303,655,0,5],
 "HILLSBORO HOPS":[null,6000,308,656,0,5],
 "HUB CITY SPARTANBURGERS":[null,5000,126,263,0,2],
 "HUDSON VALLEY RENEGADES":[null,5400,358,652,0,5],
 "JERSEY SHORE BLUECLAWS":[null,8000,307,652,0,5],
 "LAKE COUNTY CAPTAINS":[null,7273,361,648,0,5],
 "LANSING LUGNUTS":[null,11000,291,654,0,5],
 "PEORIA CHIEFS":[null,8500,298,656,0,5],
 "QUAD CITIES RIVER BANDITS":[null,7140,321,654,0,5],
 "ROME EMPERORS":[null,5105,321,645,0,5],
 "SOUTH BEND CUBS":[null,10500,317,652,0,5],
 "SPOKANE INDIANS":[null,6803,321,652,0,5],
 "TRI-CITY DUST DEVILS":[null,3654,294,653,0,5],
 "VANCOUVER CANADIANS":[null,6500,351,653,0,5],
 "WEST MICHIGAN WHITECAPS":[null,9281,360,653,0,5],
 "WILMINGTON BLUE ROCKS":[null,6404,300,653,0,5],
 "WINSTON-SALEM DASH":[null,5500,307,652,0,5],
 "WISCONSIN TIMBER RATTLERS":[null,5900,332,647,0,5],
 "AUGUSTA GREENJACKETS":[null,4000,318,651,0,5],
 "BRADENTON MARAUDERS":[null,8500,312,646,0,5],
 "CHARLESTON RIVERDOGS":[null,6000,364,655,0,5],
 "CLEARWATER THRESHERS":[null,8500,342,641,0,5],
 "COLUMBIA FIREFLIES":[null,7501,314,651,0,5],
 "DAYTONA TORTUGAS":[null,4200,297,646,0,5],
 "DELMARVA SHOREBIRDS":[null,5200,254,653,0,5],
 "DUNEDIN BLUE JAYS":[null,8500,319,645,0,5],
 "FAYETTEVILLE WOODPECKERS":[null,4786,310,653,0,5],
 "FORT MYERS MIGHTY MUSSELS":[null,9300,322,637,0,5],
 "FREDERICKSBURG NATIONALS":[null,5000,359,649,0,5],
 "FRESNO GRIZZLIES":[null,10650,367,659,0,5],
 "HICKORY CRAWDADS":[null,5062,348,647,0,5],
 "HILL CITY HOWLERS":[null,4000,323,651,0,5],
 "INLAND EMPIRE 66ERS":[null,8000,315,654,0,5],
 "JUPITER HAMMERHEADS":[null,6871,318,650,0,5],
 "KANNAPOLIS CANNON BALLERS":[null,4930,330,658,0,5],
 "LAKE ELSINORE STORM":[null,7866,333,653,0,5],
 "LAKELAND FLYING TIGERS":[null,8500,355,647,0,5],
 "MYRTLE BEACH PELICANS":[null,4875,333,645,0,5],
 "ONTARIO TOWER BUZZERS":[null,6500,71,132,0,1],
 "PALM BEACH CARDINALS":[null,6871,344,647,0,5],
 "RANCHO CUCAMONGA QUAKES":[null,6200,340,658,0,5],
 "SALEM RIDGEYAKS":[null,6300,301,650,0,5],
 "SAN JOSE GIANTS":[null,4200,377,659,0,5],
 "ST. LUCIE METS":[null,7160,297,646,0,5],
 "STOCKTON PORTS":[null,5300,260,658,0,5],
 "TAMPA TARPONS":[null,11026,317,641,0,5],
 "VISALIA RAWHIDE":[null,2468,281,659,0,5],
 "WILSON WARBIRDS":[null,3500,351,645,0,5],
 "ATLANTA DREAM":[250,17608,108,204,0,5],
 "CHICAGO SKY":[310,10387,83,204,0,5],
 "DALLAS WINGS":[340,19200,86,204,0,5],
 "GOLDEN STATE VALKYRIES":[780,18064,55,88,0,2],
 "CONNECTICUT SUN":[300,9323,102,204,0,5],
 "INDIANA FEVER":[580,17274,90,204,0,5],
 "LAS VEGAS ACES":[420,12000,148,204,0,5],
 "LOS ANGELES SPARKS":[350,19079,75,204,0,5],
 "MINNESOTA LYNX":[320,18798,130,204,0,5],
 "NEW YORK LIBERTY":[600,17732,133,204,0,5],
 "PHOENIX MERCURY":[425,17071,86,204,0,5],
 "PORTLAND FIRE":[null,19393,17,44,0,1],
 "SEATTLE STORM":[430,18300,89,204,0,5],
 "TORONTO TEMPO":[null,8700,11,44,0,1],
 "WASHINGTON MYSTICS":[280,4200,99,204,0,5],
 "ANGEL CITY FC":[340,22000,45,126,31,5],
 "BAY FC":[230,18000,22,82,15,3],
 "BOSTON LEGACY FC":[null,65878,9,30,6,1],
 "CHICAGO STARS FC":[144,12023,34,126,24,5],
 "DENVER SUMMIT FC":[null,12000,11,30,8,1],
 "GOTHAM FC":[190,25000,56,126,29,5],
 "HOUSTON DASH":[146,22039,38,126,31,5],
 "KANSAS CITY CURRENT":[325,11500,71,126,22,5],
 "NORTH CAROLINA COURAGE":[155,10000,53,126,25,5],
 "ORLANDO PRIDE":[150,25500,55,126,24,5],
 "PORTLAND THORNS FC":[205,25218,55,126,33,5],
 "RACING LOUISVILLE FC":[140,15304,35,126,34,5],
 "SAN DIEGO WAVE FC":[225,35000,55,126,28,5],
 "SEATTLE REIGN FC":[195,68740,50,126,31,5],
 "UTAH ROYALS":[142,20213,27,82,16,3],
 "WASHINGTON SPIRIT":[215,20000,57,126,33,5],
 "BOSTON FLEET":[null,6150,48,84,0,3],
 "DETROIT CLUTCH":[null,19515,0,0,0,0],
 "HAMILTON HAVOC":[null,16386,0,0,0,0],
 "MINNESOTA FROST":[null,17954,43,84,0,3],
 "MONTRÉAL VICTOIRE":[null,10172,54,84,0,3],
 "NEW YORK SIRENS":[null,16514,33,84,0,3],
 "OTTAWA CHARGE":[null,17010,40,84,0,3],
 "SAN JOSE SEA LIONS":[null,17435,0,0,0,0],
 "SEATTLE TORRENT":[null,17151,9,30,0,1],
 "TORONTO SCEPTRES":[null,8100,43,84,0,3],
 "VANCOUVER GOLDENEYES":[null,15041,12,30,0,1],
 "VEGAS VANGUARDS":[null,17500,0,0,0,0],
 "ABBOTSFORD CANUCKS":[null,7000,191,356,0,5],
 "BAKERSFIELD CONDORS":[null,8751,182,356,0,5],
 "BELLEVILLE SENATORS":[null,4365,171,360,0,5],
 "CALGARY WRANGLERS":[null,19289,191,356,0,5],
 "CHARLOTTE CHECKERS":[null,8600,208,360,0,5],
 "CHICAGO WOLVES":[null,16692,181,364,0,5],
 "CLEVELAND MONSTERS":[null,18926,173,364,0,5],
 "COACHELLA VALLEY FIREBIRDS":[null,10100,172,288,0,4],
 "COLORADO EAGLES":[null,5300,203,356,0,5],
 "GRAND RAPIDS GRIFFINS":[null,10834,186,364,0,5],
 "HAMILTON HAMMERS":[null,16386,0,0,0,0],
 "HARTFORD WOLF PACK":[null,14750,157,360,0,5],
 "HENDERSON SILVER KNIGHTS":[null,5567,160,356,0,5],
 "HERSHEY BEARS":[null,10500,207,364,0,5],
 "IOWA WILD":[null,15181,147,360,0,5],
 "LAVAL ROCKET":[null,10243,194,360,0,5],
 "LEHIGH VALLEY PHANTOMS":[null,8420,165,364,0,5],
 "MANITOBA MOOSE":[null,15225,172,360,0,5],
 "MILWAUKEE ADMIRALS":[null,9652,199,364,0,5],
 "ONTARIO REIGN":[null,9736,207,356,0,5],
 "PROVIDENCE BRUINS":[null,11273,217,360,0,5],
 "ROCHESTER AMERICANS":[null,10662,185,364,0,5],
 "ROCKFORD ICEHOGS":[null,5895,170,360,0,5],
 "SAN DIEGO GULLS":[null,12920,136,356,0,5],
 "SAN JOSE BARRACUDA":[null,4329,151,356,0,5],
 "SPRINGFIELD THUNDERBIRDS":[null,6800,177,364,0,5],
 "SYRACUSE CRUNCH":[null,5800,193,364,0,5],
 "TEXAS STARS":[null,6778,185,360,0,5],
 "TORONTO MARLIES":[null,8140,186,360,0,5],
 "TUCSON ROADRUNNERS":[null,6521,164,356,0,5],
 "UTICA COMETS":[null,3817,171,360,0,5],
 "WILKES-BARRE/SCRANTON PENGUINS":[null,8300,186,364,0,5],
 "WORCESTER RAILERS":[null,12135,167,359,0,5],
 "TRENTON IRONHAWKS":[null,7605,0,0,0,0],
 "JACKSONVILLE ICEMEN":[null,13141,197,360,0,5],
 "SOUTH CAROLINA STINGRAYS":[null,10537,209,360,0,5],
 "CINCINNATI CYCLONES":[null,14453,178,360,0,5],
 "KALAMAZOO WINGS":[null,5113,170,360,0,5],
 "BLOOMINGTON BISON":[null,7000,68,144,0,2],
 "INDY FUEL":[null,7500,182,360,0,5],
 "NORFOLK ADMIRALS":[null,8701,161,357,0,5],
 "GREENSBORO GARGOYLES":[null,22000,19,72,0,1],
 "ORLANDO SOLAR BEARS":[null,17353,167,359,0,5],
 "FLORIDA EVERBLADES":[null,7084,218,360,0,5],
 "MAINE MARINERS":[null,6206,182,360,0,5],
 "ADIRONDACK THUNDER":[null,4794,165,359,0,5],
 "WICHITA THUNDER":[null,13450,153,360,0,5],
 "KANSAS CITY MAVERICKS":[null,5800,224,360,0,5],
 "FORT WAYNE KOMETS":[null,10480,195,360,0,5],
 "WHEELING NAILERS":[null,5406,193,359,0,5],
 "SAVANNAH GHOST PIRATES":[null,7485,124,288,0,4],
 "ATLANTA GLADIATORS":[null,11355,173,360,0,5],
 "ALLEN AMERICANS":[null,6275,164,360,0,5],
 "TULSA OILERS":[null,17096,157,360,0,5],
 "TAHOE KNIGHT MONSTERS":[null,4200,76,144,0,2],
 "NEW MEXICO GOATHEADS":[null,6000,0,0,0,0],
 "IDAHO STEELHEADS":[null,5002,221,360,0,5],
 "RAPID CITY RUSH":[null,7500,159,360,0,5],
 "READING ROYALS":[null,6500,184,359,0,5],
 "TROIS-RIVIÈRES LIONS":[null,4390,174,354,0,5],
 "GREENVILLE SWAMP RABBITS":[null,13951,171,360,0,5],
 "TOLEDO WALLEYE":[null,7389,229,359,0,5],
 "ATHENS ROCK LOBSTERS":[null,5500,87,112,0,2],
 "HUNTSVILLE HAVOC":[null,6050,173,282,0,5],
 "PEE DEE ICECATS":[null,7526,31,56,0,1],
 "ROANOKE RAIL YARD DAWGS":[null,8672,154,282,0,5],
 "BIRMINGHAM BULLS":[null,4100,153,283,0,5],
 "KNOXVILLE ICE BEARS":[null,5109,142,283,0,5],
 "PENSACOLA ICE FLYERS":[null,8150,125,283,0,5],
 "EVANSVILLE THUNDERBOLTS":[null,9000,138,282,0,5],
 "MACON MAYHEM":[null,6550,84,283,0,5],
 "PEORIA RIVERMEN":[null,9815,192,283,0,5],
 "FAYETTEVILLE MARKSMEN":[null,9500,150,282,0,5],
 "QUAD CITY STORM":[null,9200,136,283,0,5],
 "BINGHAMTON BLACK BEARS":[null,4750,205,282,0,5],
 "BLUE RIDGE BOBCATS":[null,3700,77,168,0,3],
 "FRESNO FALCONS":[null,7750,0,0,0,0],
 "DANBURY HAT TRICKS":[null,2300,169,283,0,5],
 "BATON ROUGE KINGFISH":[null,7600,0,0,0,0],
 "MONROE MOCCASINS":[null,5600,60,112,0,2],
 "MID-SOUTH MONARCHS":[null,8500,0,0,0,0],
 "MINNESOTA NORTHERN LIGHTS":[null,3569,0,0,0,0],
 "PORT HURON PROWLERS":[null,2450,142,278,0,5],
 "COLUMBUS RIVER DRAGONS":[null,7459,183,273,0,5],
 "MOTOR CITY ROCKERS":[null,3800,84,167,0,3],
 "TOPEKA SCARECROWS":[null,7773,30,56,0,1],
 "INDIANA SENTINELS":[null,1150,15,56,0,1],
 "OCEANSIDE SHOCK":[null,5500,0,0,0,0],
 "STOCKTON THUNDER":[null,9737,0,0,0,0],
 "TWIN CITY THUNDERBIRDS":[null,3150,26,56,0,1],
 "WATERTOWN WOLVES":[null,1523,124,280,0,5]
}
const leagueBase={
 ...Object.fromEntries(families['Major leagues'].map(g=>[g,2000])),
 'AAA':1900,'AA':1800,'High-A':1700,'Single-A':1600,
 'AHL':1900,'ECHL':1800,'SPHL':1700,'FPHL':1600,
 'D1 Hoops':1500,'FBS Football':1550,'FCS Football':1450,
 'D2 Hoops':1375,'D2 Football':1375,
 'JUCO Hoops':1250,'JUCO Football':1250,
 'D3 Hoops':1125,'D3 Football':1125,
 'NAIA Hoops':1000,'NAIA Football':1000
}
const leagueStats=new Map()
for(const t of teams)for(const team of t.football?[t,t.football]:[t]){
 const stats=leagueStats.get(team.g)||{sum:0,n:0,pro:[]}
 stats.sum+=team.e||1500;stats.n++
 leagueStats.set(team.g,stats)
 const input=proInputs[team.n]
 if(!team.g.includes(' ')&&input){
  const [value,seats,wins,games,ties,years]=input
  team.pro={value,seats,years,pct:games?(wins+ties/2)/games:null}
  stats.pro.push(team.pro)
 }
}
// Centered midranks avoid letting one large venue or valuation swamp a league.
function percentile(rows,key,x){
 if(x==null)return 0
 let score=0,n=0
 for(const row of rows)if(row[key]!=null){score+=Math.sign(x-row[key]);n++}
 return score/Math.max(1,n-1)
}
function seedRating(team){
 const {sum,n,pro}=leagueStats.get(team.g)
 const base=leagueBase[team.g]??1500
 if(team.pro){
  const rank=k=>percentile(pro,k,team.pro[k])
  return base+50*rank('pct')+30*rank('value')+20*rank('seats')
 }
 return base+100*Math.tanh(((team.e||1500)-sum/n)/160)
}
// Preserve original seeds to recover earned changes from pre-tier saves.
const previousSeeds=teams.map(t=>t.e||1500)
const nameCounts=new Map()
for(const t of teams)nameCounts.set(t.n,(nameCounts.get(t.n)||0)+1)
teams.forEach((t,i)=>{
 if(nameCounts.get(t.n)>1)t.n+=' ('+t.state+')'
 const fb=t.football,primary=seedRating(t)
 t.e=Math.round(primary)
 if(!fb)return
 t.full=fb.n
 if(mask&maskFor([fb.g])){
  if(mask&maskFor([t.g])){
   previousSeeds[i]=Math.round((previousSeeds[i]+fb.e)/2)
   t.e=Math.round((primary+seedRating(fb))/2)
   t.g+=' / '+fb.g
  }else{
   previousSeeds[i]=fb.e
   t.e=Math.round(seedRating(fb))
   t.g=fb.g
  }
 }
})
function setupField(){
 try{
  const old=Object.keys(localStorage).filter(k=>k.startsWith('rusAllSports1-')&&localStorage.getItem(k).length>2)
  if(old.length){
   const link=byId('legacyLink')
   const previous=old.includes('rusAllSports1-'+mask)?mask:Number(old[0].split('-').pop())
   link.href='classic.html?field='+previous.toString(36)
   link.hidden=false
  }
 }catch{}
 const dlg=byId('fieldMenu'),panel=byId('choices'),button=byId('division')
 button.textContent=division+' · '+roster.length.toLocaleString('en-US')+' ▾'
 button.onclick=()=>{pauseGame();change(mask);dlg.showModal()}
 let fields=[]
 for(const [name,gs] of Object.entries(families)){
  const block=document.createElement('section'),head=document.createElement('button')
  head.textContent=name
  block.append(head)
  const group=[]
  for(const g of gs){
   const lab=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox';input.value=g;input.onchange=refresh
   group.push(input);fields.push(input)
   lab.append(input,g+' · '+memberships.filter(gs=>gs.includes(g)).length)
   block.append(lab)
  }
  head.onclick=()=>{const state=!group.every(el=>el.checked);group.forEach(el=>el.checked=state);refresh()}
  panel.append(block)
 }
 function change(m){fields.forEach(el=>el.checked=!!(m&maskFor([el.value])));refresh()}
 function selection(){return maskFor(fields.filter(el=>el.checked).map(el=>el.value))}
 function refresh(){
  const m=selection(),n=teamMasks.filter(bits=>m&bits).length
  byId('useField').disabled=!n
  byId('useField').textContent=n?(m===mask?'Resume':'Play')+' · '+n.toLocaleString('en-US')+' teams':'Choose at least one league'
 }
 for(const key of ['All sports','Pro & minors','All colleges','Clear']){
  const el=document.createElement('button');el.textContent=key;el.onclick=()=>change(maskFor(presets[key]||[]));byId('quick').append(el)
 }
 byId('useField').onclick=()=>{
  const m=selection();if(m===mask)return dlg.close()
  if(m===fullMask)params.delete('field');else params.set('field',m.toString(36))
  location.search=params.toString()||'?'
 }
 byId('advance').onclick=advance
}
function advance(){
 if(busy||alive.length<=4)return
 pauseGame();clearAnnouncement()
 const n=Math.min(+byId('amount').value,alive.length-4)
 const graph=T.map(()=>new Set())
 owner.forEach((a,i)=>{for(const j of T[i].adj)if(owner[j]!==a)graph[a].add(owner[j])})
 const pool=alive.slice()
 for(let k=0;k<n;k++){
  const a=pick(pool),b=pick([...graph[a]]),h=battle(a,b,odds.value!=='fair')
  const gain=award(h)
  if(odds.value==='dynamic')h.gain=gain
  historyList.push(h)
  for(const i of graph[h.l]){
   graph[i].delete(h.l)
   if(i!==h.w){graph[i].add(h.w);graph[h.w].add(i)}
  }
  pool.splice(pool.indexOf(h.l),1);transfer(h.w,h.l)
 }
 storeSetting(key,historyList);focus=[];home()
 duel.hidden=true;duel.replaceChildren();duel.parentElement.classList.remove('showDice');wheel.hidden=false
 phase.textContent='Team draw';title.textContent=n+' battles played';detail.textContent=pool.length+' teams remaining'
 info.textContent='Tap a territory to inspect';update();draw()
 if(pool.length===4)finalFour()
}
