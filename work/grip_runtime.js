// ---- WEAPON GRIP ----
// Third-person two-handed grip (#9, ledger row 4). The native locomotion set only has pistol upper-body clips, so
// after the mixer the arms are posed procedurally: the gun is placed from the aim (stock in the right shoulder
// pocket for long guns, arms-extended isosceles for sidearms), the right hand is solved onto the gun's grip and
// the left hand onto the weapon's own Left_Hand_Target socket with two-bone IK, hands are oriented to the gun,
// and the fingers curl. The firing hand (wrist, orientation, finger joints) is not guessed: it is
// VALORANT's own first-person hold of that gun (XGRIP.fp, baked by work/bake_tp_grip.cjs). One-shots that move the arms
// (reload, cast, throw, plant), the knife and deaths fade the grip out to the authored clip.
// World size: the native template (xGmTpl) is shared with the first-person viewmodel and sized to the procedural stand-in's
// length (a viewmodel length: Sheriff 0.51 m, Classic 0.30, Guardian 1.42, Vandal 1.08). In third person each gun is drawn at
// its native model length x k instead (k = 0.95 m / native Vandal 1.281), so every gun keeps VALORANT's own proportions and
// the hands reach its sockets (gripped in a hand sized for a 1.92 m agent). k / rot.scale works for any native model or skin,
// including guns no table lists (Bandit, Warden). work/test_tp_gun_hold.cjs
var XGRIP = { side: { Classic: 1, Shorty: 1, Frenzy: 1, Ghost: 1, Bandit: 1, Sheriff: 1 }, err: 0, k: 0.95 / 1.281,
  // Support hand (and reload keys): measured offsets in the weapon frame (metres, -Z muzzle), with per-finger overrides.
  profiles: { Guardian: { l:[0,0,0], ll:{"Thumb":[-0.05,-0.098,0.25]}, lf:{"Thumb":[[0.46,0,-0.46],[0.3082,0,0.2254]]} }, Bandit: { l:[-0.03,-0.03,0.01], lk:[0.528,-0.28,-1], ln:[0.831,0,0.5226], ll:{"Index":[-0.8695,0.9735,0.2745],"Middle":[0.3885,0.69,0.7],"Ring":[0.64,1.31,0.7],"Pinky":[0.69,1,0.7],"Thumb":[0.787,0.1805,0.56]}, lf:{"Index":[[0.46,0,0.2576],[-0.7912,1.0902,-0.46]],"Thumb":[[-0.4048,1.0902,-0.2254],[-0.9936,-0.0552,0.92]]} }, Classic: { l:[-0.025,-0.033,0.028], lk:[0,-0.3232,-1], ln:[0.831,0.2782,0.1534], ll:{"Index":[0.507,0.6818,-0.0038],"Middle":[0.4574,1,0.7],"Ring":[0.3788,1.1088,0.4688],"Pinky":[0.8674,1,0.7],"Thumb":[-0.172,-0.3538,0.3588]} }, Ghost: { l:[-0.025,-0.033,0.028], lk:[0,-0.3232,-1], ln:[0.831,0.2782,0.1534], ll:{"Index":[0.507,0.6818,-0.0038],"Middle":[0.4574,1,0.7],"Ring":[0.3788,1.1088,0.4688],"Pinky":[0.8674,1,0.7],"Thumb":[-0.172,-0.3538,0.3588]} }, Frenzy: { l:[-0.029,-0.0144,0.01], lk:[-0.1152,-0.1648,-1], ln:[1,0,0.3536], ll:{"Index":[-0.6,0.2,0.6],"Middle":[0.6985,1.2015,0.9015],"Ring":[1.0616,1,0.7],"Pinky":[1,1,0.7],"Thumb":[0.8115,0.66,0.25]} }, Spectre: { l:[0,0,0] }, Sheriff: { l:[-.097,-.055,.017], lk:[0,-.29,-1], ll:{Middle:[.9,1,.7],Ring:[.95,1,.7],Pinky:[1,1,.7],Thumb:[.28,-.02,.30]} }, Marshal: { l:[-.032,-.024,.008], lk:[.45,-.21,-1], ln:[.5,.808,.32], ll:{Middle:[.9,1,1.07],Thumb:[.28,.35,.30]} }, Outlaw: { l:[-.019,-.044,-.010], lk:[.45,0,-1], ln:[1.012,1,0] }, Shorty: { l:[-.061,-.013,-.009] }, Bucky: { l:[-.010,-.067,-.035], lk:[.15,0,-1], ln:[.4,1,0], ll:{Index:[-.12,.4,.5],Thumb:[.15,.35,.35]} }, Vandal: { l:[0,.001,.006], lk:[.55,-.12,-1], ln:[.74,1,.12], ll:{ Middle: [.77,.75,.7], Thumb: [-.07,.35,.25] }, reload:[[0,0,0],[-.006,.031,-.043],[.037,-.043,-.019],[-.037,-.043,-.013],[.006,-.006,-.031],[.019,.031,0],[0,0,0]] } },
  // Curl angles (rad) for joints 1..3 per finger. The support index rides along the fore-end instead
  // of curling up through it; the sidearm support thumb folds against the firing hand.
  curl: { mag:{Index:[.8,.90,.6],Middle:[.95,1.0,.68],Ring:[.98,1.0,.7],Pinky:[1.02,1.0,.72],Thumb:[.22,.60,.39]}, rifleR: { Index: [0.25, 0.55, 0.35], Middle: [1.15, 1.25, 0.8], Ring: [1.2, 1.25, 0.8], Pinky: [1.25, 1.2, 0.8], Thumb: [0.15, 0.35, 0.3] },
    rifleL: { Index: [-0.6, 0.2, 0.6], Middle: [0.9, 1.0, 0.7], Ring: [0.95, 1.0, 0.7], Pinky: [1.0, 1.0, 0.7], Thumb: [0.3, 0.35, 0.25] },
    pistolL: { Index: [1.0, 1.1, 0.7], Middle: [1.05, 1.15, 0.8], Ring: [1.1, 1.15, 0.8], Pinky: [1.15, 1.15, 0.8], Thumb: [1, 0.3, 0.3] } } };
// Hand and finger poses from VALORANT's first-person idle animations (work/bake_tp_grip.cjs; format documented there).
// The firing hand and every finger joint per gun, as VALORANT's first-person idle holds it. fpFore: that rig's forearm (m),
// the unit the wrist offsets are in. The support hand stays procedural: several idles hold the gun one-handed or let go.
XGRIP.fpFore = 0.2743;
XGRIP.fp = {"Classic":{"R":{"q":[0.7639,-0.0223,0.0389,0.6438],"f":{"Index":[[-0.0942,-0.0816,-0.048,0.991],[-0.07,-0.1176,-0.3773,0.9159],[-0.0905,-0.1039,-0.2928,0.9462]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1817]],"Ring":[[-0.2637,0.1897,-0.6814,0.6559],[-0.2579,0.0575,-0.9479,0.1781],[-0.1893,-0.0462,-0.9706,-0.1416]],"Pinky":[[-0.274,0.0965,-0.6993,0.6531],[-0.2615,-0.0552,-0.931,0.2487],[0.2582,0.1509,0.9529,0.0509]],"Thumb":[[0.6814,-0.4951,0.1768,0.5091],[0.8319,-0.1706,-0.0321,0.527],[0.8423,-0.1045,-0.0737,0.5237]]},"a":[0.0855,-0.0761,-0.0438],"p":[0.0648,-0.0007,0.0089]}},"Shorty":{"R":{"q":[0.7582,0.0726,0.0959,0.6408],"f":{"Index":[[-0.0124,-0.0038,-0.031,0.9994],[-0.019,0.0214,-0.1706,0.9849],[0.027,-0.0001,-0.4184,0.9079]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1816]],"Ring":[[-0.2637,0.1897,-0.6813,0.6559],[-0.2579,0.0575,-0.9479,0.1782],[-0.1893,-0.0462,-0.9706,-0.1416]],"Pinky":[[-0.274,0.0965,-0.6993,0.6531],[-0.2615,-0.0552,-0.931,0.2487],[0.2582,0.1508,0.9529,0.0509]],"Thumb":[[0.7643,-0.5234,0.0879,0.3664],[0.8859,-0.2387,-0.0544,0.394],[-0.9239,-0.1518,0.1915,-0.2945]]},"a":[0.0639,-0.0169,-0.0425],"p":[0.0636,0.0135,0.0066]}},"Frenzy":{"R":{"q":[0.7716,-0.027,0.0725,0.6314],"f":{"Index":[[0.0196,-0.0514,0.0067,0.9985],[0.031,-0.0454,-0.2259,0.9726],[0.0256,-0.0361,-0.3812,0.9234]],"Middle":[[-0.1337,0.1005,-0.6085,0.7758],[-0.1674,-0.0002,-0.9533,0.2513],[-0.1599,-0.0461,-0.9858,0.0207]],"Ring":[[-0.2462,0.1333,-0.6226,0.7308],[-0.2244,0.0402,-0.9023,0.3658],[-0.1592,-0.033,-0.9826,0.0895]],"Pinky":[[-0.228,0.0613,-0.6088,0.7574],[-0.2083,-0.0409,-0.8591,0.4657],[0.2119,0.1161,0.9454,-0.2189]],"Thumb":[[0.6503,-0.5889,0.1268,0.4629],[0.7845,-0.3789,-0.0034,0.4909],[0.8548,-0.1012,-0.1689,0.4801]]},"a":[0.0737,-0.0496,-0.0684],"p":[0.0636,0.0017,0.0129]}},"Ghost":{"R":{"q":[0.7545,0.0123,-0.0064,0.6561],"f":{"Index":[[0.0531,-0.1154,-0.0925,0.9876],[0.0665,-0.1082,-0.2478,0.9604],[0.0582,-0.1129,-0.1745,0.9764]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1816]],"Ring":[[-0.2637,0.1897,-0.6813,0.6559],[-0.2579,0.0575,-0.9479,0.1782],[-0.1893,-0.0462,-0.9706,-0.1416]],"Pinky":[[-0.274,0.0965,-0.6993,0.6531],[-0.2615,-0.0552,-0.931,0.2487],[0.2582,0.1509,0.9529,0.0509]],"Thumb":[[0.6712,-0.5456,0.1229,0.4866],[0.8298,-0.2085,-0.0752,0.5121],[0.8588,-0.0498,-0.1526,0.4865]]},"a":[0.0932,-0.0848,-0.0065],"p":[0.0654,-0.001,0.0015]}},"Bandit":{"R":{"q":[0.7738,-0.0097,-0.0084,0.6333],"f":{"Index":[[0.0481,-0.1178,-0.0551,0.9903],[0.0621,-0.1115,-0.2113,0.969],[0.0535,-0.1159,-0.1374,0.9823]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1817]],"Ring":[[-0.2638,0.1897,-0.6814,0.6559],[-0.2579,0.0575,-0.9479,0.1781],[-0.1893,-0.0462,-0.9706,-0.1416]],"Pinky":[[-0.274,0.0966,-0.6993,0.6531],[-0.2615,-0.0552,-0.931,0.2487],[0.2583,0.1509,0.9529,0.0509]],"Thumb":[[0.6513,-0.5732,0.1442,0.4758],[0.8167,-0.2069,-0.0693,0.5342],[0.8597,-0.0524,-0.1431,0.4875]]},"a":[0.0792,-0.0962,0.0021],"p":[0.0652,-0.0035,0.003]}},"Sheriff":{"R":{"q":[0.7642,0.0016,0.0179,0.6447],"f":{"Index":[[0.0105,-0.0259,-0.0474,0.9985],[-0.0211,-0.0306,-0.4337,0.9003],[-0.0089,-0.0361,-0.7261,0.6866]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1816]],"Ring":[[-0.2637,0.1897,-0.6813,0.6559],[-0.2579,0.0575,-0.9479,0.1782],[-0.1893,-0.0462,-0.9706,-0.1416]],"Pinky":[[-0.274,0.0965,-0.6993,0.6531],[-0.2615,-0.0552,-0.931,0.2487],[0.2582,0.1509,0.9529,0.0509]],"Thumb":[[0.6507,-0.5886,0.1688,0.4489],[0.8441,-0.2466,-0.023,0.4756],[0.8782,0.0444,-0.178,0.4417]]},"a":[0.0735,-0.0783,-0.0387],"p":[0.0652,-0.0001,0.0048]}},"Stinger":{"R":{"q":[0.7298,0.0006,-0.0455,0.6821],"f":{"Index":[[-0.0282,-0.0316,0.0778,0.9961],[-0.0191,-0.002,-0.1135,0.9934],[-0.0187,-0.0046,-0.2508,0.9678]],"Middle":[[-0.1464,0.0923,-0.6501,0.7398],[-0.1695,-0.035,-0.9815,0.0821],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6614],[-0.2268,0.0544,-0.9565,0.1753],[-0.1586,-0.0398,-0.975,-0.1508]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.083,-0.0831,-0.0459],"p":[0.0653,-0.0054,0.0007]}},"Spectre":{"R":{"q":[0.7298,0.0006,-0.0455,0.6821],"f":{"Index":[[-0.0282,-0.0316,0.0778,0.9961],[-0.0191,-0.002,-0.1135,0.9934],[-0.0187,-0.0046,-0.2508,0.9678]],"Middle":[[-0.1464,0.0923,-0.6501,0.7398],[-0.1695,-0.035,-0.9815,0.0821],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6614],[-0.2268,0.0544,-0.9565,0.1753],[-0.1586,-0.0398,-0.975,-0.1508]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.083,-0.0831,-0.0459],"p":[0.0653,-0.0054,0.0007]}},"Bucky":{"R":{"q":[0.7096,0.0358,0.1027,0.6961],"f":{"Index":[[-0.0703,-0.0509,-0.0717,0.9936],[-0.1163,-0.0297,-0.1031,0.9874],[-0.1127,-0.03,-0.1948,0.9739]],"Middle":[[-0.0701,-0.0295,-0.7935,0.6038],[0.0542,0.0534,0.9606,-0.2672],[0.0192,0.0736,0.9617,0.2633]],"Ring":[[-0.1047,-0.0308,-0.8625,0.4941],[-0.101,-0.0413,-0.9086,0.4031],[0.0661,0.0869,0.9875,0.1134]],"Pinky":[[-0.1795,0.0063,-0.8546,0.4872],[-0.1795,-0.0082,-0.8913,0.4164],[0.1569,0.0875,0.9834,0.0254]],"Thumb":[[0.5238,-0.7341,0.0434,0.4299],[0.836,-0.3145,-0.2289,0.387],[0.9092,0.0842,-0.3511,0.2075]]},"a":[0.1547,-0.0527,-0.0314],"p":[0.0637,0.0114,0.0096]}},"Judge":{"R":{"q":[0.7818,-0.0906,0.1251,0.6041],"f":{"Index":[[-0.0516,-0.0657,-0.1174,0.9896],[-0.0525,-0.0703,-0.3859,0.9183],[-0.0303,-0.0716,-0.6184,0.782]],"Middle":[[-0.0761,0.0007,-0.4887,0.8691],[-0.0649,-0.0398,-0.8756,0.477],[-0.0353,-0.0674,-0.9963,-0.0395]],"Ring":[[-0.0861,-0.0074,-0.5205,0.8495],[-0.072,-0.0478,-0.8644,0.4953],[-0.0378,-0.0777,-0.9962,-0.0115]],"Pinky":[[-0.1538,0.0928,-0.5102,0.8411],[-0.1788,0.0171,-0.8239,0.5375],[-0.1676,-0.0646,-0.9772,0.113]],"Thumb":[[0.745,-0.5295,0.1439,0.3792],[0.8696,-0.2525,-0.0061,0.4243],[0.9253,-0.025,-0.098,0.3655]]},"a":[0.1298,-0.0728,-0.0385],"p":[0.0612,0.0005,0.0228]}},"Bulldog":{"R":{"q":[0.7196,0.0087,-0.0612,0.6917],"f":{"Index":[[0.047,-0.0653,0.0852,0.9931],[0.0612,-0.0181,-0.1732,0.9828],[0.1482,-0.0445,-0.2857,0.9457]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2003,0.0231,-0.9743,0.1006],[0.1981,0.0379,0.9597,0.1957]],"Ring":[[-0.24,0.1707,-0.6874,0.6639],[-0.2269,0.0559,-0.954,0.1878],[0.1581,0.0401,0.9744,0.1548]],"Pinky":[[-0.2252,0.058,-0.7147,0.6596],[0.2003,0.0652,0.9447,-0.2513],[0.1945,0.1455,0.9673,0.0729]],"Thumb":[[0.74,-0.5019,0.0894,0.4389],[0.8672,-0.2335,-0.0402,0.4379],[0.8902,0.1184,-0.2059,0.3888]]},"a":[0.068,-0.0761,-0.0391],"p":[0.065,-0.006,-0.0032]}},"Guardian":{"R":{"q":[0.7298,0.0006,-0.0455,0.6821],"f":{"Index":[[-0.0282,-0.0316,0.0778,0.9961],[-0.0191,-0.002,-0.1135,0.9934],[-0.0187,-0.0046,-0.2508,0.9678]],"Middle":[[-0.1464,0.0923,-0.6501,0.7398],[-0.1695,-0.035,-0.9815,0.0821],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6614],[-0.2268,0.0544,-0.9565,0.1753],[-0.1586,-0.0398,-0.975,-0.1508]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.083,-0.0831,-0.0459],"p":[0.0653,-0.0054,0.0007]}},"Phantom":{"R":{"q":[0.7275,0.0342,-0.0734,0.6813],"f":{"Index":[[0.0002,-0.0349,0.0483,0.9982],[0.0096,0.0038,-0.4914,0.8709],[-0.0438,0.0638,0.8632,-0.4989]],"Middle":[[-0.1298,0.1544,-0.6392,0.7421],[-0.2005,0.0221,-0.9748,0.0955],[-0.1986,-0.035,-0.9625,-0.1817]],"Ring":[[-0.24,0.1707,-0.6874,0.6639],[-0.2272,0.0547,-0.955,0.1827],[-0.1588,-0.0386,-0.9765,-0.1403]],"Pinky":[[-0.2249,0.059,-0.7119,0.6627],[0.2001,0.0652,0.945,-0.2504],[0.1972,0.1415,0.9685,0.0546]],"Thumb":[[0.7519,-0.4792,0.0903,0.4436],[0.8714,-0.2081,-0.041,0.4423],[0.8873,0.1244,-0.1997,0.3968]]},"a":[0.0836,-0.0761,-0.0244],"p":[0.0649,-0.0047,-0.0067]}},"Vandal":{"R":{"q":[0.7298,0.0006,-0.0455,0.6821],"f":{"Index":[[-0.0282,-0.0316,0.0778,0.9961],[-0.0191,-0.002,-0.1135,0.9934],[-0.0187,-0.0046,-0.2508,0.9678]],"Middle":[[-0.1464,0.0923,-0.6501,0.7398],[-0.1695,-0.035,-0.9815,0.0821],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6614],[-0.2268,0.0544,-0.9565,0.1753],[-0.1586,-0.0398,-0.975,-0.1508]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.083,-0.0831,-0.0459],"p":[0.0653,-0.0054,0.0007]}},"Warden":{"R":{"q":[0.7445,0.0377,-0.0382,0.6654],"f":{"Index":[[-0.0281,-0.0317,0.0739,0.9964],[-0.0189,-0.002,-0.1174,0.9929],[-0.0186,-0.0041,-0.227,0.9737]],"Middle":[[-0.1464,0.0923,-0.6501,0.7399],[-0.1695,-0.035,-0.9815,0.0822],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6615],[-0.2268,0.0544,-0.9565,0.1754],[-0.1586,-0.0397,-0.975,-0.1507]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.0866,-0.087,-0.0295],"p":[0.0588,-0.0011,-0.0018]}},"Marshal":{"R":{"q":[0.6981,0.2403,0.2534,0.625],"f":{"Index":[[-0.0288,-0.2036,-0.0349,0.978],[0.0587,-0.197,-0.4399,0.8742],[0.0945,-0.2132,-0.6659,0.7087]],"Middle":[[-0.0317,0.0012,-0.628,0.7776],[-0.0245,-0.0167,-0.9735,0.2269],[-0.0208,-0.0211,-0.9989,0.0366]],"Ring":[[-0.0781,0.0663,-0.7364,0.6687],[-0.0999,0.0214,-0.9683,0.2277],[-0.1019,-0.0084,-0.9928,-0.0618]],"Pinky":[[-0.135,0.225,-0.5643,0.7828],[-0.1998,0.1627,-0.793,0.5521],[-0.2414,0.0899,-0.9282,0.2684]],"Thumb":[[0.6896,-0.4893,0.2964,0.444],[0.818,-0.2148,0.124,0.5189],[0.818,-0.2581,0.143,0.4937]]},"a":[0.0835,-0.0246,-0.0362],"p":[0.0502,0.0414,0.0068]}},"Outlaw":{"R":{"q":[0.6556,0.0767,0.0327,0.7505],"f":{"Index":[[-0.0118,0.0143,-0.0401,0.999],[-0.0295,0.0332,-0.4135,0.9094],[-0.0088,0.0016,0.8046,-0.5937]],"Middle":[[-0.1094,0.0447,-0.5956,0.7945],[0.1153,0.0263,0.9439,-0.3083],[0.0996,0.0636,0.9926,0.0286]],"Ring":[[-0.2344,0.0424,-0.6638,0.709],[0.157,0.0387,0.9435,-0.2892],[0.0642,0.0924,0.9935,-0.0163]],"Pinky":[[-0.2029,0.0088,-0.7025,0.6821],[0.1566,0.0984,0.9444,-0.272],[0.1353,0.1688,0.9717,0.0946]],"Thumb":[[0.6635,-0.5769,0.0279,0.4755],[0.8061,-0.3215,-0.1489,0.4739],[0.8907,0.0397,-0.3072,0.3328]]},"a":[0.0975,-0.0482,-0.0451],"p":[0.0648,0.0091,-0.0012]}},"Operator":{"R":{"q":[0.7208,0.0353,-0.07,0.6887],"f":{"Index":[[-0.0126,-0.1362,-0.1022,0.9853],[-0.0668,0.1137,0.6466,-0.7513],[-0.0971,0.1111,0.9269,-0.345]],"Middle":[[-0.0354,-0.0212,-0.633,0.7731],[0.0116,0.0374,0.9853,-0.1663],[-0.0037,0.039,0.9734,0.2259]],"Ring":[[-0.0704,0.0478,-0.6488,0.7562],[-0.0742,-0.0013,-0.9866,0.1456],[0.0565,0.0327,0.9671,0.2459]],"Pinky":[[-0.157,0.1735,-0.6562,0.7174],[-0.2239,0.0515,-0.9491,0.2153],[0.2294,0.0489,0.9516,0.1985]],"Thumb":[[0.7438,-0.4654,0.097,0.4699],[0.8382,-0.2578,-0.025,0.48],[0.8493,0.2136,-0.2709,0.3995]]},"a":[0.0689,-0.0758,-0.0634],"p":[0.0649,-0.0043,-0.0065]}},"Ares":{"R":{"q":[0.7423,-0.0075,-0.0313,0.6693],"f":{"Index":[[-0.0275,-0.0338,0.0564,0.9975],[-0.0462,0.0205,-0.2443,0.9684],[-0.0731,0.0329,-0.1842,0.9796]],"Middle":[[-0.1472,0.0911,-0.6471,0.7425],[-0.1694,-0.0357,-0.9807,0.0904],[0.1526,0.0818,0.9667,0.1883]],"Ring":[[-0.24,0.1707,-0.6874,0.6639],[-0.2272,0.0547,-0.955,0.1827],[-0.1588,-0.0386,-0.9765,-0.1403]],"Pinky":[[-0.2249,0.059,-0.7119,0.6627],[0.2001,0.0652,0.945,-0.2504],[0.1972,0.1415,0.9685,0.0546]],"Thumb":[[0.7519,-0.4792,0.0903,0.4436],[0.8714,-0.2081,-0.041,0.4423],[0.8873,0.1244,-0.1997,0.3968]]},"a":[0.098,-0.0902,-0.04],"p":[0.0652,-0.005,0.0026]}},"Odin":{"R":{"q":[0.7298,0.0006,-0.0455,0.6821],"f":{"Index":[[-0.0282,-0.0316,0.0778,0.9961],[-0.0191,-0.002,-0.1135,0.9934],[-0.0187,-0.0046,-0.2508,0.9678]],"Middle":[[-0.1464,0.0923,-0.6501,0.7398],[-0.1695,-0.035,-0.9815,0.0821],[0.1527,0.0815,0.9647,0.1985]],"Ring":[[-0.239,0.1711,-0.69,0.6614],[-0.2268,0.0544,-0.9565,0.1753],[-0.1586,-0.0398,-0.975,-0.1508]],"Pinky":[[-0.2235,0.0601,-0.7145,0.6603],[0.1994,0.0644,0.947,-0.2434],[0.1967,0.1408,0.9682,0.0642]],"Thumb":[[0.7532,-0.479,0.0903,0.4416],[0.8726,-0.2073,-0.0406,0.4404],[0.8881,0.1277,-0.1993,0.3941]]},"a":[0.083,-0.0831,-0.0459],"p":[0.0653,-0.0054,0.0007]}}};
const XG_FINGERS = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];
// --- weapon sockets: read once per gun from the posed native skeleton, carried into the third-person template ---
function xgSockets(gl) {
  const sc = THREE.SkeletonUtils.clone(gl.scene), mx = new THREE.AnimationMixer(sc), idle = gl.animations.find((c) => c.name === 'Idle'); if (idle) { mx.clipAction(idle).play(); mx.update(0); }
  sc.updateMatrixWorld(true); const at = (n) => { const o = xvFind(sc, n); return o ? o.getWorldPosition(new THREE.Vector3()).toArray() : null; };
  const s = { lh: at('Left_Hand_Target') || at('Left_Hand_TargetSocket'), tr: at('Trigger'), mag: at('Magazine_Main'), mz: at('MuzzlePoint') || at('Muzzle') }; mx.stopAllAction(); return s;
}
// Template space (the xGun group: muzzle toward -Z): right-hand grip just behind/below the trigger, left-hand socket, stock end. Authored support sockets, rather than a rifle offset, select each gun type's grip.
function xgTemplate(T, w) {
  let inner = null; T.traverse((o) => { if (!inner && o.userData && o.userData.sock) inner = o; }); T.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner ? inner.parent : T), v = new THREE.Vector3(), by = T.userData.my != null ? T.userData.my : (box.min.y + box.max.y) / 2, s = inner && inner.userData.sock;
  const tp = (p) => (p ? v.fromArray(p).applyMatrix4(inner.matrixWorld).toArray().map((n) => +n.toFixed(4)) : null);
  const len = box.max.z - box.min.z, tr = tp(s && s.tr) || [0, by - 0.03, box.min.z + len * (XGRIP.side[w] ? 0.62 : 0.6)];
  const rh = [tr[0], tr[1] - 0.035, tr[2] + 0.04], lh = tp(s && s.lh), rs = inner && inner.parent && inner.parent.scale.x;
  T.userData.grip = { rh, mag: tp(s && s.mag), lh: lh || (XGRIP.side[w] ? null : [0, by - 0.03, box.min.z + len * 0.3]), st: [0, by, box.max.z], mz: box.min.z, side: !!XGRIP.side[w], s: rs > 1e-6 ? +(XGRIP.k / rs).toFixed(4) : 1 };
  if (XGRIP.fp[w] && s && s.tr) T.userData.grip.fp = xgAuthored(XGRIP.fp[w], inner, tr);
}
// The baked first-person firing hand carried from gun model space into template space. at: its palm on the gun (gun units);
// o: wrist from that palm (hand units: rigs draw the guns smaller than the hands); q: hand orientation; f: finger joints
// relative to the hand.
function xgAuthored(d, inner, tr) {
  const qi = inner.getWorldQuaternion(new THREE.Quaternion()), v = new THREE.Vector3(), R = d.R;
  const at = v.fromArray(R.a).applyMatrix4(new THREE.Matrix4().extractRotation(inner.matrixWorld)).multiplyScalar(inner.getWorldScale(new THREE.Vector3()).x).add(new THREE.Vector3().fromArray(tr)).toArray();
  return { at, o: v.fromArray(R.p).applyQuaternion(qi).clone(), q: new THREE.Quaternion().fromArray(R.q).normalize().premultiply(qi), f: Object.fromEntries(Object.entries(R.f).map(([n, js]) => [n, js.map((a) => new THREE.Quaternion().fromArray(a).normalize())])) };
}
{ const st = xvStatic; xvStatic = function (gl, config) { const out = st.apply(this, arguments); try { out.userData.sock = xgSockets(gl); } catch (e) {} return out; }; }
{ const tp = xGmTpl; xGmTpl = function (w) { const T = tp.apply(this, arguments); if (T && w !== 'Knife') try { xgTemplate(T, w); } catch (e) {} return T; }; }
{ const sw = xGmSwap; xGmSwap = function (g, k) { const r = sw.apply(this, arguments); try { const T = XGM.T[k]; if (g && T && T.userData.grip) g.userData.grip = T.userData.grip; } catch (e) {} return r; }; }
// --- per-agent setup: bones, bind-pose finger rotations and hand axes ---
function xgSetup(M) {
  const X = M.sx, sc = X.sc, b = (n) => sc.getObjectByName(n), G = { ok: false, w: 0 }; X.grip = G;
  const arm = (s) => ({ up: b(s + '_Shoulder'), lo: b(s + '_Elbow'), hand: b(s + '_Hand'), sh: b(s + '_Shoulder'), cl: b(s + '_Clavicle') });
  G.R = arm('R'); G.L = arm('L'); if (!G.R.hand || !G.L.hand || !G.R.up || !G.L.up || !G.R.lo || !G.L.lo || !M.gun) return G;
  let skin = null; sc.traverse((o) => { if (!skin && o.isSkinnedMesh && o.skeleton) skin = o.skeleton; });
  const bindW = new Map(); if (skin) skin.bones.forEach((bn, i) => bindW.set(bn, new THREE.Matrix4().copy(skin.boneInverses[i]).invert()));
  const bindLocal = (bn) => { const w = bindW.get(bn), pw = bindW.get(bn.parent); if (!w || !pw) return bn.quaternion.clone(); const m = new THREE.Matrix4().copy(pw).invert().multiply(w), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return q; };
  for (const [side, A] of [['R', G.R], ['L', G.L]]) {
    const H = A.hand, mid = b(side + '_Middle1'), ix = b(side + '_Index1'), pk = b(side + '_Pinky1'); if (!mid || !ix || !pk) return G;
    const k = mid.position.clone().normalize(), s = pk.position.clone().sub(ix.position).normalize(), n = side === 'R' ? new THREE.Vector3().crossVectors(k, s) : new THREE.Vector3().crossVectors(s, k);
    n.addScaledVector(k, -n.dot(k)).normalize(); A.basis = new THREE.Matrix4().makeBasis(k, n, new THREE.Vector3().crossVectors(k, n)); A.basisT = A.basis.clone().transpose();
    A.fingers = []; for (const f of XG_FINGERS) for (let j = 1; j <= 3; j++) { const bn = b(side + '_' + f + j); if (bn) A.fingers.push({ bn, f, j, rest: bindLocal(bn) }); }
    A.bones = [A.up, A.lo, A.hand].concat(A.fingers.map((x) => x.bn)); if (side === 'L' && A.cl) A.bones.push(A.cl);
  }
  // Arm and finger bones join the restore-before-mixer set so procedural rotations never stack.
  let i = 0; for (const bn of G.R.bones.concat(G.L.bones)) { const key = 'grip' + i++; X.b[key] = bn; if (X.sv) { X.sv[key] = bn.quaternion.clone(); X.svOn[key] = 1; } }
  G.gp = M.gun.position.clone(); G.gq = M.gun.quaternion.clone(); G.gs = M.gun.scale.clone();
  sc.updateWorldMatrix(true, true); G.h = G.R.lo.getWorldPosition(new THREE.Vector3()).distanceTo(G.R.hand.getWorldPosition(new THREE.Vector3())) / XGRIP.fpFore; // this rig's hands against the first-person ones
  G.v = Array.from({ length: 12 }, () => new THREE.Vector3()); G.ik = Array.from({ length: 9 }, () => new THREE.Vector3()); G.q = Array.from({ length: 6 }, () => new THREE.Quaternion()); G.m = Array.from({ length: 6 }, () => new THREE.Matrix4());
  G.t1 = new THREE.Vector3(); G.t2 = new THREE.Vector3(); G.p1 = new THREE.Vector3(); G.p2 = new THREE.Vector3(); G.saved = new Map(); G.ok = true; return G;
}
function xgWorldQ(o, q) { if (!XGRIP.cur) o.updateWorldMatrix(true, false); const p = XGRIP.p || (XGRIP.p = new THREE.Vector3()), s = XGRIP.s || (XGRIP.s = new THREE.Vector3()); o.matrixWorld.decompose(p, q, s); return q; }
// World position for the grip: XGRIP.cur (set by the xUbPost wrapper below when the native contact / crouch IK passes left the
// whole tree current and M.m's ancestors are fresh, xvFresh) means every matrixWorld already holds what the chain walk of
// getWorldPosition / updateWorldMatrix(true, false) would recompute; each grip step updates the subtree it moves.
function xgWP(o, v) { return XGRIP.cur ? v.setFromMatrixPosition(o.matrixWorld) : o.getWorldPosition(v); }
// Set a bone's world rotation (parent's world rotation divided out).
function xgSetWorldQ(bn, qw) { const pq = xgWorldQ(bn.parent, XGRIP.pq || (XGRIP.pq = new THREE.Quaternion())); bn.quaternion.copy(pq.invert().multiply(qw)); bn.updateMatrixWorld(true); }
// Two-bone IK: upper/lower bones swing (minimal rotation) so the hand bone reaches target; pole bends the elbow.
function xgIK(A, target, pole, G) {
  const K = G.ik, [a, bb, c, d, e, t] = K, q = G.q[0], qw = G.q[1];
  xgWP(A.up, a); xgWP(A.lo, bb); xgWP(A.hand, c);
  const L1 = a.distanceTo(bb), L2 = bb.distanceTo(c); d.subVectors(target, a); let dist = d.length(); if (dist < 1e-5) return; d.divideScalar(dist);
  dist = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min((L1 + L2) * 0.999, dist));
  e.copy(pole).addScaledVector(d, -pole.dot(d)); if (e.lengthSq() < 1e-8) e.set(0, -1, 0); e.normalize();
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))), sinA = Math.sqrt(1 - cosA * cosA);
  const elbow = K[6].copy(a).addScaledVector(d, L1 * cosA).addScaledVector(e, L1 * sinA); t.copy(a).addScaledVector(d, dist);
  q.setFromUnitVectors(K[7].subVectors(bb, a).normalize(), K[8].subVectors(elbow, a).normalize()); xgSetWorldQ(A.up, xgWorldQ(A.up, qw).premultiply(q));
  xgWP(A.lo, bb); xgWP(A.hand, c);
  q.setFromUnitVectors(K[7].subVectors(c, bb).normalize(), K[8].subVectors(t, bb).normalize()); xgSetWorldQ(A.lo, xgWorldQ(A.lo, qw).premultiply(q));
}
// Desired hand world rotation from knuckle direction k and palm normal n (world, orthonormalised here).
// xrwPose and the hand solve share the same detach/seat window. The mag stays seated
// until the support palm arrives, follows it during withdrawal, and seats before release.
function xgMagFollow(u) { return THREE.MathUtils.smoothstep(u,.14,.24)*(1-THREE.MathUtils.smoothstep(u,.69,.83)); }
function xgHandQ(A, k, n, out) { const t = XGRIP.t || (XGRIP.t = new THREE.Vector3()), m = XGRIP.hm || (XGRIP.hm = new THREE.Matrix4()); n.addScaledVector(k, -n.dot(k)).normalize(); t.crossVectors(k, n); m.makeBasis(k, n, t).multiply(A.basisT); return out.setFromRotationMatrix(m); }
function xgCurl(A, set, k, n, override, blend = 0) { const axis = XGRIP.ax || (XGRIP.ax = new THREE.Vector3()), pq = XGRIP.cq || (XGRIP.cq = new THREE.Quaternion()), q = XGRIP.cq2 || (XGRIP.cq2 = new THREE.Quaternion()), la = XGRIP.la || (XGRIP.la = new THREE.Vector3());
  axis.crossVectors(k, n).normalize(); for (const F of A.fingers) { const holding = (override?.[F.f] || set[F.f] || [0, 0, 0])[F.j - 1], ang = holding + ((XGRIP.curl.mag?.[F.f]?.[F.j-1] ?? holding) - holding) * blend; F.bn.quaternion.copy(F.rest); xgWorldQ(F.bn.parent, pq); la.copy(axis).applyQuaternion(pq.invert()); q.setFromAxisAngle(la, ang); F.bn.quaternion.premultiply(q).normalize(); F.bn.updateMatrixWorld(true); } }
// The authored firing-hand finger pose.
function xgFingers(A, f) {
  const q = XGRIP.fq || (XGRIP.fq = new THREE.Quaternion()), pq = XGRIP.fpq || (XGRIP.fpq = new THREE.Quaternion());
  for (const F of A.fingers) {
    const js = f[F.f]; if (F.j === 1) q.copy(xgWorldQ(F.bn.parent, pq).invert()).multiply(xgWorldQ(A.hand, XGRIP.fhq || (XGRIP.fhq = new THREE.Quaternion()))); else q.copy(js[F.j - 2]).invert();
    F.bn.quaternion.copy(q.multiply(js[F.j - 1])); F.bn.updateMatrixWorld(true);
  }
}
function xgTarget(M) { const X = M.sx; if (M.dead || X.dd || M.w === 'Knife' || X.uo === 'cast' || X.uo === 'throw' || (X.w && X.w.plant > 0.05)) return 0; return 1; }
// Support-side shoulder reach: the run / crouch clips swing the left shoulder back, leaving a long gun's handguard socket out of
// the arm's reach (the hand then slid back onto the magazine). Turn the left clavicle toward the target, up to XGRIP.clMax rad,
// just enough for the arm (shoulder -> elbow -> hand) to reach; the clavicle is restored before every mixer pass like the arm.
XGRIP.clMax = 0.6;
function xgReach(G, lt) {
  const A = G.L, cl = A.cl; if (!cl || !cl.parent) return; const T = XGRIP.rv || (XGRIP.rv = Array.from({ length: 5 }, () => new THREE.Vector3())), c = xgWP(cl, T[0]), sh = xgWP(A.up, T[1]);
  const reach = (G.reach || (G.reach = sh.distanceTo(xgWP(A.lo, T[2])) + xgWP(A.lo, T[2]).distanceTo(xgWP(A.hand, T[3])))) * 0.985;
  if (sh.distanceTo(lt) <= reach) return; const r0 = T[2].subVectors(sh, c), q = XGRIP.rq0 || (XGRIP.rq0 = new THREE.Quaternion()), qf = XGRIP.rq || (XGRIP.rq = new THREE.Quaternion()), qi = XGRIP.rqi || (XGRIP.rqi = new THREE.Quaternion()), t = T[3];
  q.setFromUnitVectors(t.copy(r0).normalize(), T[4].copy(lt).sub(c).normalize()); const full = 2 * Math.acos(Math.min(1, Math.abs(q.w))); if (full < 1e-4) return;
  let lo = 0, hi = Math.min(1, XGRIP.clMax / full); for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; qf.identity().slerp(q, m); t.copy(r0).applyQuaternion(qf).add(c); if (t.distanceTo(lt) > reach) lo = m; else hi = m; }
  qf.identity().slerp(q, hi); const pq = xgWorldQ(cl.parent, qi), lq = XGRIP.rq2 || (XGRIP.rq2 = new THREE.Quaternion()); lq.copy(pq).invert().multiply(qf).multiply(pq); cl.quaternion.premultiply(lq);
  // only the chain the arm IK reads (clavicle -> shoulder -> elbow -> hand) is refreshed here; the IK's own shoulder update refreshes the rest
  for (const o of [cl, A.up, A.lo, A.hand]) { o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); }
}
// Reload pose (third person, every gun; the native set has only a pistol reload clip). The gun stays in the right hand, its
// muzzle dipped and rolled (magazine toward the support side); the support hand leaves the handguard (long guns) or the right
// hand (sidearms) for the magazine well, pulls the magazine down and away, comes back with the new one and returns.
// rp: 0..1 through the reload. Offsets in metres in the gun's frame (+Y up, -Z muzzle), world size.
XGRIP.rld = 2; XGRIP.rldL = { dip: 0.42, roll: -0.38 }; XGRIP.rldS = { dip: 0.3, roll: -0.3 };
// Per-round reloads approach the loading area instead of pulling a box away.
// Wrist keys use the trigger grip as origin so the same path follows model offsets.
XGRIP.roundProfiles = {
  Sheriff: { in:[.025,.18], out:[.71,.97], k:[.25,-.15,-1], n:[.40,-.85,-.04], curl:.55,
    keys:[[.025,[-.228,-.018,.074]],[.09,[-.256,-.012,.036]],[.14,[-.258,.008,.012]],[.24,[-.226,.033,-.057]],[.56,[-.22,.035,-.065]],[.63,[-.247,.044,-.059]],[.73,[-.26,.043,-.044]],[.83,[-.272,.006,.024]],[.97,[-.242,-.009,.089]]] },
  Marshal: { in:[.035,.20], out:[.80,.995], k:[.25,.12,-1], n:[.99,.1,.1], curl:.55,
    keys:[[.035,[-.119,-.027,-.206]],[.13,[-.178,.001,-.197]],[.20,[-.152,.062,-.174]],[.30,[-.132,.088,-.125]],[.53,[-.13,.090,-.125]],[.63,[-.142,.062,-.099]],[.73,[-.148,.031,-.092]],[.83,[-.160,-.015,-.171]],[.91,[-.159,-.043,-.211]],[.995,[-.116,-.036,-.235]]] },
  Outlaw: { in:[.025,.18], out:[.83,1], k:[.28,.05,-1], n:[.45,.8,.12], curl:.55,
    keys:[[.025,[-.117,-.051,-.275]],[.135,[-.192,-.022,-.235]],[.205,[-.182,.027,-.193]],[.29,[-.155,.080,-.12]],[.55,[-.155,.085,-.11]],[.64,[-.151,.086,-.13]],[.72,[-.198,.055,-.173]],[.82,[-.197,-.033,-.225]],[.92,[-.179,-.068,-.26]],[1,[-.135,-.070,-.266]]] },
  Shorty: { in:[.067,.27], out:[.55,.84], k:[.20,-.12,-1], n:[.96,.28,.14], curl:0,
    keys:[[.06,[-.092,.014,.027]],[.17,[-.135,.018,-.030]],[.251,[-.147,.024,-.093]],[.31,[-.126,.056,-.116]],[.37,[-.106,.057,-.123]],[.50,[-.102,.060,-.123]],[.59,[-.106,.013,-.139]],[.71,[-.104,-.004,-.07]],[.84,[-.080,.016,.027]]] },
  Bucky: { in:[.045,.16], out:[.90,1], k:[.16,.04,-1], n:[.04,1,.06], curl:.70,
    keys:[[.045,[-.054,-.101,-.268]],[.13,[-.102,-.10,-.174]],[.26,[-.089,-.084,-.084]],[.51,[-.089,-.083,-.084]],[.563,[-.091,-.117,-.155]],[.61,[-.091,-.104,-.198]],[.69,[-.086,-.091,-.228]],[.78,[-.065,-.106,-.248]],[.92,[-.063,-.104,-.24]],[1,[-.060,-.100,-.247]]] },
};
function xgRoundReload(G, g, fit, rp, rw, gs, toW, gl, k, n, wrist, tmp) {
  const ss=THREE.MathUtils.smoothstep, a=fit.keys;
  const contact=rw*ss(rp,...fit.in)*(1-ss(rp,...fit.out));
  let i=0; while (i<a.length-2 && rp>a[i+1][0]) i++;
  const goal=G.roundGoal || (G.roundGoal=new THREE.Vector3()), t=ss(rp,a[i][0],a[i+1][0]);
  goal.fromArray(a[i][1]).lerp(tmp.fromArray(a[i+1][1]),t);
  gl(goal.x,goal.y,goal.z,goal).multiplyScalar(gs).add(toW(g.rh,tmp));
  k.lerp(gl(...fit.k,tmp).normalize(),contact).normalize();
  n.lerp(gl(...fit.n,tmp).normalize(),contact).normalize();
  wrist.lerp(goal,contact);
  return fit.curl*contact;
}
// Offsets in the weapon frame. Ease away from the receiver on approach,
// lead under the seated magazine on release, then clear the handguard on return.
XGRIP.magEdge = {Bandit:[-.06,-.06,-.06,-.06,-.06,-.018],Classic:[-.06,-.06,-.039,-.06,-.06,0],Frenzy:[-.060,-.060,.060,-.060,-.018,.060],"Guardian":[-.039,-.039,0,-.060,-.018,0],"Stinger":[-0.018,-0.06,-0.018,-0.06,-0.018,0],"Spectre":[-0.039,-0.018,-0.06,-0.06,-0.018,-0.018]};
XGRIP.magGripWin = { Guardian:[.011,.065] }; XGRIP.magGrabWin = { Guardian:[.02,.12] };
XGRIP.magFit = { Bandit:[.035,.100], Classic:[.035,.100], Frenzy:[.035,.100], Guardian:[.060,.100], Ares:[.038,.084], Judge:[.038,.084], Stinger:[.060,.094], Spectre:[.022,.085] };
XGRIP.magClearance = {
  Bandit:[[0,0.025,0.108,-0.045,-0.013,-0.029],[0.183,0.24,0.297,-0.036,-0.054,0.016],[0.585,0.665,0.735,-0.054,-0.054,0.054],[0.67,0.72,0.764,-0.054,0,0],[0.875,0.94,0.99,-0.054,-0.004,-0.054],[0.925,0.977,1.0,-0.045,-0.013,-0.029]],
  Classic:[[0,0.025,0.108,-0.054,-0.004,-0.004],[0.183,0.24,0.297,-0.013,-0.038,0],[0.585,0.665,0.735,-0.054,-0.045,0.038],[0.67,0.72,0.764,-0.02,-0.004,0],[0.875,0.94,0.99,-0.054,-0.036,0.007],[0.925,0.977,1.0,-0.045,-0.013,0.016]],
  Frenzy:[[0,0.025,0.108,-0.045,-0.045,0.013],[0.183,0.24,0.297,-0.02,-0.004,0],[0.585,0.665,0.735,-0.054,-0.054,0.02],[0.67,0.72,0.764,-0.02,-0.004,0],[0.875,0.94,0.99,-0.054,-0.029,0.054]],
  Guardian:[[.105,.174,.26,0,-.02,0],[.62,.679,.736,-.054,-.054,0],[.67,.721,.785,-.02,-.004,0],[.88,.94,.98,-.029,-.054,.004],[.932,.976,1,.029,-.029,0]],
  Stinger:[[0.13,0.186,0.245,-0.02,0,0],[0.65,0.706,0.761,-0.029,-0.02,0],[0.7,0.744,0.792,0,-0.016,0],[0.88,0.94,0.98,0.029,-0.038,0],[0.932,0.976,1,0,-0.029,0]],
  Spectre:[[0.13,0.186,0.245,-0.029,-0.02,0],[0.65,0.706,0.761,-0.045,-0.036,-0.045],[0.7,0.744,0.792,-0.004,-0.004,0],[0.88,0.94,0.98,-0.029,-0.045,-0.045],[0.932,0.976,1,-0.004,-0.045,-0.036]],
};
// The pulled Spectre magazine passes ahead of the trigger glove in both directions.
XGRIP.magTravel = { Spectre:[[.176,.257,.332,.011,-.002,-.018],[.56,.633,.704,.027,0,0]] };
function xgMagClearance(keys, phase, target, frame, tmp) {
  if (!keys) return;
  const ss=THREE.MathUtils.smoothstep;
  for (const [lo,at,hi,x,y,z] of keys) {
    const v=ss(phase,lo,at)*(1-ss(phase,at,hi));
    if (v) target.add(frame(x*v,y*v,z*v,tmp));
  }
}
const XG_RELOAD_TIMES = [0, .16, .32, .48, .64, .82, 1];
function xgReloadFit(to, gl, out, rp, rw, fit) {
  if (!fit) return;
  let i = 0; while (i < XG_RELOAD_TIMES.length - 2 && rp > XG_RELOAD_TIMES[i + 1]) i++;
  const f = THREE.MathUtils.smoothstep(rp, XG_RELOAD_TIMES[i], XG_RELOAD_TIMES[i + 1]), a = fit[i], b = fit[i + 1];
  const lerp = (j) => (a[j] + (b[j] - a[j]) * f) * rw;
  to.add(gl(lerp(0), lerp(1), lerp(2), out));
}
function xgReload(G, g, rp, rw, gs, kL, nL, lt, toW, gl) {
  const T = XGRIP.rlv || (XGRIP.rlv = Array.from({ length: 4 }, () => new THREE.Vector3())), mw = toW(g.rh, T[0]);
  if (g.side) mw.add(gl(0, -0.085, 0.01, T[1])); else mw.add(gl(0, -0.07, -0.11, T[1])); // the magazine well: the grip's foot / ahead of the trigger guard
  // 0-.2 to the well, .2-.45 magazine out (down and back toward the belt), .45-.7 new magazine up, .7-.85 seat it, .85-1 back
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const go = ss(0, 0.2, rp) * (1 - ss(0.85, 1, rp)), drop = ss(0.2, 0.36, rp) * (1 - ss(0.45, 0.68, rp));
  const tgt = T[2].copy(mw).add(gl(0, -0.2 * drop, 0.08 * drop, T[3]));
  lt.lerp(tgt, go * rw);
  // palm up under the magazine, knuckles toward the muzzle
  const k2 = gl(0.25, 0.1, -1, T[3]).normalize(); kL.lerp(k2, go * rw).normalize(); const n2 = gl(0.2, 1, 0, T[1]).normalize(); nL.lerp(n2, go * rw).normalize();
}
// the held gun's world size (also while the grip is faded out: a reload never pops the gun back to the viewmodel size)
function xgScale(M, G, g) { if (M.gun && G.gs) M.gun.scale.copy(G.gs).multiplyScalar((g && g.s) || 1); }
function xgGrip(M) { let g = null; M.gun.traverse((o) => { if (!g && o.userData && o.userData.grip) g = o.userData.grip; }); return g; }
// A model persists across purchases, secondary swaps and Escalation levels. Replace only
// the gun under its existing holder; keep the body's mixers and locomotion untouched.
function xgHeldSync(M) {
  const u=M.unit;if(!u||M.dead||u.bsW||!M.gun)return;
  const w=typeof xWeapOf==='function'?xWeapOf(u):u.w;if(!w||w===M.w)return;
  const old=M.gun,parent=old.parent;if(!parent)return;
  const next=xGun(w),G=M.sx&&M.sx.grip;
  next.position.copy(G?G.gp:old.position);next.quaternion.copy(G?G.gq:old.quaternion);next.scale.copy(G?G.gs:old.scale);next.visible=old.visible;
  parent.remove(old);parent.add(next);M.gun=next;M.w=w;
  if(G){G.last=null;G.w=0;G.gp.copy(next.position);G.gq.copy(next.quaternion);G.gs.copy(next.scale);G.slide=0;}
}
// Third-person equip (draw): the gun used to pop in at once (xgHeldSync swaps the model, the grip only fades ~0.2 s). Now the old gun is
// lowered for XGRIP.holster s (muzzle dipping, held in at the hip) before the swap, then the new gun rises over its weapons.json equip
// time (x0.85): the same dip/pull-back/lower offsets drive both, the hands follow the gun through the existing IK. G.eq = lowered 0..1.
XGRIP.holster = 0.14; XGRIP.eqLow = 0.3; XGRIP.eqPull = 0.12; XGRIP.eqDip = 0.8;
function xgSwapWant(M) { const u = M.unit; if (!u || M.dead || u.bsW || !M.gun) return false; const w = typeof xWeapOf === 'function' ? xWeapOf(u) : u.w; return !!w && w !== M.w; }
function xgEquipStep(M, G, dt) {
  if (G.eq == null) G.eq = 0;
  if (G.hold) { G.eq = Math.min(1, G.eq + dt / XGRIP.holster); if (G.eq >= 1) { G.hold = 0; xgHeldSync(M); G.eqD = Math.max(0.25, Math.min(1.2, ((WEAP[M.w] && WEAP[M.w].equip) || 0.75) * 0.85)); XGRIP.cur = false; if (M.sx) M.sx.mwOk = false; if (G.w > 0 && G.w < 1) G.w = 1; } }
  else if (G.eq > 0) G.eq = Math.max(0, G.eq - dt / (G.eqD || 0.6));
}
function xgPose(M, dt) {
  const held = M.gun;
  { const X0 = M.sx, G0 = X0 && X0.grip; if (G0 && G0.ok && !M.dead && X0.sc && M.valorant) { const pend = xgSwapWant(M); if (pend && !G0.hold && G0.w > 0.9 && M.w !== 'Knife') G0.hold = 1; else if (!pend && G0.hold) G0.hold = 0; if (G0.hold || G0.eq > 0) xgEquipStep(M, G0, dt || 1 / 60); } }
  if (!(M.sx && M.sx.grip && M.sx.grip.hold)) xgHeldSync(M); if (M.gun !== held) { XGRIP.cur = false; if (M.sx) M.sx.mwOk = false; } // a new gun is not placed yet
  const X = M.sx; if (!X || !X.sc || !M.gun || !M.valorant) return; const G = X.grip || xgSetup(M); if (!G.ok) return;
  const want = xgTarget(M), grip = want ? xgGrip(M) : null; G.w += ((grip ? 1 : 0) - G.w) * Math.min(1, (dt || 1 / 60) * 12); if (G.w < 0.01) { G.w = 0; M.gun.position.copy(G.gp); M.gun.quaternion.copy(G.gq); xgScale(M, G, grip || G.last || xgGrip(M)); X.mwOk = false; return; }
  const g = grip || G.last; if (!g) return; G.last = g; const gs = g.s || 1;
  // reload: the native set only has a pistol reload clip, which (with the grip faded out) flipped every gun 44 deg up out of the
  // hand. Now the gun stays gripped and the reload is posed here: rw blends in / out, rp runs 0..1 over the reload (X.ut left).
  const pdt = Number.isFinite(X.poseDt) && X.poseDt > 0 ? X.poseDt : dt || 1 / 60, rl = X.uo === 'reload';
  if (rl) { if (!G.rl) { G.rl = 1; G.re = X.rlEl || 0; X.rlEl = 0; /* a reload joined mid-run starts at the elapsed offset, not from zero (TP ROCKLAN RELOAD) */ } G.re += pdt; } else G.rl = 0;
  G.rw = (G.rw || 0) + ((rl ? 1 : 0) - (G.rw || 0)) * Math.min(1, pdt * 10); if (G.rw < 1e-3) G.rw = 0;
  const rw = G.rw, rp = rl ? Math.min(1, G.re / Math.max(0.3, G.re + (X.ut > 0 ? X.ut : Math.max(0, XGRIP.rld - G.re)))) : 1; G.rp = rl ? rp : -1; // reload progress 0..1 while reloading (the Rocklan TP weapon-part clips scrub on it: work/tp_reload_runtime.js)
  for (const bn of G.R.bones.concat(G.L.bones)) { let s = G.saved.get(bn); if (!s) G.saved.set(bn, (s = new THREE.Quaternion())); s.copy(bn.quaternion); }
  const V = G.v, root = M.m; if (!XGRIP.cur) root.updateWorldMatrix(true, false); const rq = xgWorldQ(root, G.q[2]);
  const axis = (x, y, z, out) => out.set(x, y, z).applyQuaternion(rq); // agent frame (+Z forward, +X the agent's left) to world
  const p = Math.max(-1.5, Math.min(1.5, X.pit || 0)), D = X.aim ? V[9].set(X.aim.x, X.aim.y, X.aim.z).normalize() : axis(0, Math.sin(p), Math.cos(p), V[9]).normalize(), up = axis(0, 1, 0, V[10]); up.addScaledVector(D, -up.dot(D)).normalize();
  if (up.lengthSq() < 1e-8) axis(0, 0, -1, up).addScaledVector(D, -up.dot(D)).normalize(); // directly above/below: retain a stable gun frame
  // gun frame: local -Z along the aim, +Y up
  const zg = V[11].copy(D).negate(), xg = G.v[3].crossVectors(up, zg).normalize(), Rg = G.m[0].makeBasis(xg, up, zg), gq = G.q[3].setFromRotationMatrix(Rg);
  const eqw = G.eq > 0 ? G.eq * G.eq * (3 - 2 * G.eq) : 0; if (eqw) gq.multiply((XGRIP.rld3 || (XGRIP.rld3 = { q: new THREE.Quaternion(), a: new THREE.Vector3() })).q.setFromAxisAngle(XGRIP.rld3.a.set(1, 0, 0), -XGRIP.eqDip * eqw));
  if (rw) { const R = XGRIP.rld3 || (XGRIP.rld3 = { q: new THREE.Quaternion(), a: new THREE.Vector3() }), C = g.side ? XGRIP.rldS : XGRIP.rldL; // muzzle dips, the gun rolls its magazine toward the support hand
    gq.multiply(R.q.setFromAxisAngle(R.a.set(1, 0, 0), -C.dip * rw)).multiply(R.q.setFromAxisAngle(R.a.set(0, 0, 1), C.roll * rw)); }
  const gp = G.v[4], tmp = G.v[5];
  if (g.side) { // sidearm: arms extended, grip ahead of the shoulders' midpoint
    xgWP(G.R.up, gp); xgWP(G.L.up, tmp); gp.add(tmp).multiplyScalar(0.5).addScaledVector(D, 0.44 - 0.16 * rw).addScaledVector(axis(0, -1, 0, tmp), 0.06 + 0.1 * rw).addScaledVector(axis(-1, 0, 0, tmp), 0.03);
    gp.sub(tmp.fromArray(g.rh).multiplyScalar(gs).applyQuaternion(gq));
  } else { // long gun: stock in the right shoulder pocket
    xgWP(G.R.up, gp); gp.addScaledVector(axis(1, 0, 0, tmp), 0.06 + 0.03 * rw).addScaledVector(axis(0, -1, 0, tmp), 0.05 + 0.06 * rw).addScaledVector(axis(0, 0, 1, tmp), 0.1);
    gp.sub(tmp.fromArray(g.st).multiplyScalar(gs).applyQuaternion(gq));
  }
  if (eqw) gp.addScaledVector(up, -XGRIP.eqLow * eqw).addScaledVector(D, -XGRIP.eqPull * eqw);
  const toW = (a, out) => out.fromArray(a).multiplyScalar(gs).applyQuaternion(gq).add(gp), gl = (x, y, z, out) => out.set(x, y, z).applyQuaternion(gq);
  const profile = XGRIP.profiles[M.w], fp = g.fp, hs = G.h;
  // right hand: knuckles forward-down along the grip, palm facing the gun's left
  const kR = gl(0, -.45, -1, G.v[0]).normalize(), nR = gl(-1, 0, 0, G.v[1]), hq = G.q[4]; // generic firing hand: a gun with no bake
  if (fp) hq.copy(gq).multiply(fp.q); else xgHandQ(G.R, kR, nR, hq);
  // Keep the rifle wrist behind the thumb web instead of pushing the thumb into the receiver.
  const wt = toW(g.rh, G.v[2]).addScaledVector(kR, -0.06).addScaledVector(nR, g.side ? -0.02 : 0);
  if (fp) toW(fp.at, wt).add(tmp.copy(fp.o).multiplyScalar(hs).applyQuaternion(gq)); // palm on the gun (gun-sized) + wrist (hand-sized)
  xgIK(G.R, G.t1.copy(wt), axis(g.side ? -0.5 : -0.7, -1, g.side ? 0 : -0.2, G.p1).normalize(), G); xgSetWorldQ(G.R.hand, hq); if (fp) xgFingers(G.R, fp.f); else xgCurl(G.R, XGRIP.curl.rifleR, kR, nR);
  // the gun rides the solved right hand (unreachable targets keep the gun in the hand, not floating)
  const hw = XGRIP.hw || (XGRIP.hw = new THREE.Vector3()); xgWP(G.R.hand, hw); gp.add(hw.sub(wt));
  if (!XGRIP.cur) M.gun.parent.updateWorldMatrix(true, false); const local = G.m[1].compose(gp, gq, XGRIP.one || (XGRIP.one = new THREE.Vector3(1, 1, 1))).premultiply(G.m[2].copy(M.gun.parent.matrixWorld).invert());
  local.decompose(M.gun.position, M.gun.quaternion, tmp); M.gun.scale.copy(G.gs).multiplyScalar(gs); M.gun.updateMatrixWorld(true);
  // left hand: support under the handguard at the weapon's socket, or cupping the right hand on a sidearm
  let kL, nL, lt;
  if (g.side || !g.lh) { kL = gl(...(profile?.lk || [0,-.6,-1]), G.v[0]).normalize(); nL = gl(...(profile?.ln || [1,0,0]), G.v[1]); lt = toW(g.rh, G.v[2]).addScaledVector(gl(-1, 0, 0, tmp), 0.035).addScaledVector(kL, -0.05); }
  else { kL = gl(...(profile?.lk || [.55,0,-1]), G.v[0]).normalize(); nL = gl(...(profile?.ln || [.5,1,0]), G.v[1]).normalize(); lt = toW(g.lh, G.v[2]).addScaledVector(kL, -0.06).addScaledVector(nL, -0.03).addScaledVector(gl(0, -1, 0, tmp), 0.02); }
  if (profile) lt.add(gl(...profile.l, tmp));
  const roundFit = typeof XRWB !== 'undefined' && XRWB.don[M.w]?.reload && XGRIP.roundProfiles[M.w];
  const fittedMag = !!XGRIP.magEdge[M.w] && g.mag && typeof XRWB !== 'undefined' && XRWB.don[M.w]?.reload;
  if (rw && !roundFit && !fittedMag) { xgReload(G, g, rp, rw, gs, kL, nL, lt, toW, gl); xgReloadFit(lt, gl, tmp, rp, rw, profile?.reload); }
  const magReload = rl && g.mag && typeof XRW_BOX !== 'undefined' && XRW_BOX.has(M.w) && XRWB.don[M.w]?.reload;
  let magGrab = rl && roundFit ? xgRoundReload(G, g, roundFit, rp, rw, gs, toW, gl, kL, nL, lt, tmp) : 0;
  if (magReload) {
    const gw = XGRIP.magGripWin?.[M.w] || [.02,.16]; const grip = THREE.MathUtils.smoothstep(rp,gw[0],gw[1])*(1-THREE.MathUtils.smoothstep(rp,.83,.98));
    const drop = THREE.MathUtils.smoothstep(rp,.16,.32)*(1-THREE.MathUtils.smoothstep(rp,.53,.79));
    // During mag contact the palm faces inward, with the fingers curling round the magazine.
    const mw2 = XGRIP.magGrabWin?.[M.w] || [.07,.18]; const grab = magGrab = THREE.MathUtils.smoothstep(rp,mw2[0],mw2[1])*(1-THREE.MathUtils.smoothstep(rp,.85,.98));
    kL.lerp(gl(.1,.55,-.45,tmp).normalize(),grab).normalize();
    nL.lerp(gl(.86,.12,.24,tmp).normalize(),grab).normalize();
    const wl = G.magGoal || (G.magGoal = new THREE.Vector3());
    toW(g.mag, wl).add(gl(-.018 * drop,-.155 * drop,.050 * drop,tmp));
    xgMagClearance(XGRIP.magTravel[M.w],rp,wl,gl,tmp);
    const fit = XGRIP.magFit?.[M.w];
    const ss = THREE.MathUtils.smoothstep;
    const edge = fittedMag ? 1 - ss(rp,.18,.32)*(1-ss(rp,.65,.78)) : 0;
    wl.addScaledVector(kL,-(.047+edge*((fit?.[0] ?? .047)-.047))).addScaledVector(nL,-(.034+edge*((fit?.[1] ?? .034)-.034)));
    lt.lerp(wl,grip);
    if (fittedMag) {
      const a=ss(rp,.00,.085)*(1-ss(rp,.085,.20)), b=ss(rp,.72,.85)*(1-ss(rp,.85,.995));
      const arc=XGRIP.magEdge[M.w];
      lt.add(gl(arc[0]*a+arc[3]*b,arc[1]*a+arc[4]*b,arc[2]*a+arc[5]*b,tmp));
      xgMagClearance(XGRIP.magClearance[M.w],rp,lt,gl,tmp);
    }
  }
  if (!g.side && g.lh) xgReach(G, lt); // the support shoulder comes forward (clavicle) when the handguard is out of reach
  if (!g.side && g.lh && rw < 0.5) { // short arms / long guns: slide the support hand back along the handguard until the arm reaches
    const sh = xgWP(G.L.up, G.v[6]), reach = (G.reach || (G.reach = xgWP(G.L.up, G.v[7]).distanceTo(xgWP(G.L.lo, G.v[8])) + xgWP(G.L.lo, G.v[8]).distanceTo(xgWP(G.L.hand, G.v[7])))) * 0.985;
    const ax = gl(0, 0, 1, G.v[7]), rel = G.v[8].subVectors(lt, sh), bq = rel.dot(ax), cq = rel.lengthSq() - reach * reach;
    if (cq > 0) { const disc = bq * bq - cq, lim = Math.max(0, (g.rh[2] - g.lh[2]) * gs - 0.1); const sl = disc >= 0 ? Math.min(lim, -bq - Math.sqrt(disc) > 0 ? -bq - Math.sqrt(disc) : -bq + Math.sqrt(disc)) : Math.min(lim, Math.max(0, -bq)); if (sl > 0) lt.addScaledVector(ax, sl); G.slide = sl > 0 ? sl : 0; } else G.slide = 0;
  }
  xgHandQ(G.L, kL, nL, hq); xgIK(G.L, G.t2.copy(lt), axis(g.side ? 0.5 : 0.4, -1, 0, G.p2).normalize(), G); xgSetWorldQ(G.L.hand, hq);
  xgCurl(G.L, g.side || !g.lh ? XGRIP.curl.pistolL : XGRIP.curl.rifleL, kL, nL, profile?.ll, magGrab);
  // Keep the support digit tucked around the weapon. Fade the hold trim out as the hand takes the magazine.
  if (profile?.lf && magGrab < 1) {
    const axis = G.fingerAxis || (G.fingerAxis = new THREE.Vector3());
    for (const F of G.L.fingers) {
      const turn = profile.lf[F.f]?.[F.j - 1];
      if (!turn?.some(Boolean)) continue;
      for (let i = 0; i < 3; i++) if (turn[i]) F.bn.rotateOnAxis(axis.set(0,0,0).setComponent(i,1), turn[i] * (1 - magGrab));
      F.bn.updateMatrixWorld(true);
    }
  }
  if (magReload) {
    const aim = G.magPath || (G.magPath = new THREE.Vector3());
    // The wider box and drum sit against the cupped palm rather than inside the digits.
    const fit = XGRIP.magFit?.[M.w];
    // Use the solved support wrist, not the pre-clamp target or the trigger-hand anchor.
    xgWP(G.L.hand, aim).addScaledVector(kL, fit?.[0] ?? .047).addScaledVector(nL, fit?.[1] ?? .034);
  }
  if (G.w < 0.999) { for (const [bn, s] of G.saved) bn.quaternion.slerp(s, 1 - G.w); M.gun.position.lerp(G.gp, 1 - G.w); M.gun.quaternion.slerp(G.gq, 1 - G.w); X.mwOk = false; } // blended bones: matrices not refreshed
}
{ const post = xUbPost; xUbPost = function (M) { post(M); if (M && M.valorant && M.sx && !M.dead) { const X = M.sx; XGRIP.cur = X.mwOk === true && typeof xvFresh === 'function' && xvFresh(M.m); try { xgPose(M, 1 / 60); } catch (e) { X.mwOk = false; if (!XGRIP.err++) console.warn('weapon grip disabled for a frame', e); } finally { XGRIP.cur = false; } } }; }
// ---- END WEAPON GRIP ----
