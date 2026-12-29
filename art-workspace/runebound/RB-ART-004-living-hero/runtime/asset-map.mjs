export const ASSETS = {
  "schema": 1,
  "pack": "RB-ART-004",
  "sources": [
    {
      "file": "source/body-parts.webp",
      "size": [
        1247,
        1261
      ],
      "sha256": "d24013b5c495c3662cbda7cbdd84846fefcc3bcd08a2629b7e75f33fb1d4c143",
      "components": 16,
      "original": "original generated PNG in Library; compressed alpha-preserving review master"
    },
    {
      "file": "source/class-wardrobes.webp",
      "size": [
        1266,
        1242
      ],
      "sha256": "f2f4c2f9598a90adb0671b2e37a1ead6988b066c4be116ed31234b21548bb7e6",
      "components": 16,
      "original": "original generated PNG in Library; compressed alpha-preserving review master"
    },
    {
      "file": "source/weapon-reference.webp",
      "size": [
        1448,
        1086
      ],
      "sha256": "e8f893028a95c2701a6c58d0d80e8bdbf8e57851d2fc6258f3da78c2c0151aee",
      "components": 12,
      "original": "original generated PNG in Library; compressed alpha-preserving review master"
    }
  ],
  "atlases": {
    "body": {
      "file": "runtime/body.png",
      "size": [
        512,
        512
      ],
      "cell": [
        128,
        128
      ],
      "rows": 4,
      "columns": 4,
      "sha256": "0ac8ad061b351ddecfc61bcb643a00e245660c6dfab9df80ad897ca64643ab73"
    },
    "wardrobes": {
      "file": "runtime/wardrobes.png",
      "size": [
        512,
        512
      ],
      "cell": [
        128,
        128
      ],
      "rows": 4,
      "columns": 4,
      "sha256": "a6a0e63416ab7dce4d2ede2260be5627be13e84723b09a1ec656279473c712f6"
    },
    "weapons": {
      "file": "runtime/weapons.png",
      "size": [
        640,
        336
      ],
      "cell": [
        160,
        112
      ],
      "rows": 3,
      "columns": 4,
      "sha256": "b7d334c2c73abc91a9fa0d2b3d87e61861c0d740840f25dd1ae09fa172b7090b"
    },
    "wardrobes-tint": {
      "file": "runtime/wardrobes-tint.png",
      "size": [
        512,
        512
      ],
      "cell": [
        128,
        128
      ],
      "sha256": "5c471589539d04f123d24e784c8727bf498190f29b48ffc6eab1043d1b6d4b84",
      "pixels": 11250,
      "mask": "approximate blue-gray cloth selection; bright gems and warm metals excluded"
    }
  },
  "items": {
    "body/torso": {
      "atlas": "body",
      "cellRect": [
        0,
        0,
        128,
        128
      ],
      "crop": [
        16,
        7,
        96,
        114
      ],
      "sourceRect": [
        47,
        31,
        231,
        274
      ],
      "opaqueBounds": [
        18,
        9,
        92,
        110
      ],
      "frameSha256": "cb534de9bdf0cebc13bb23f65e34949e4b14058b0406f8baf2cbb658bf0c90a5"
    },
    "body/pelvis": {
      "atlas": "body",
      "cellRect": [
        128,
        0,
        128,
        128
      ],
      "crop": [
        136,
        18,
        113,
        90
      ],
      "sourceRect": [
        359,
        95,
        241,
        193
      ],
      "opaqueBounds": [
        10,
        20,
        109,
        86
      ],
      "frameSha256": "39751aa1cc2b0070e82d210039e46fe0ab4c1172e3adfb64403b01c0f2ccda51"
    },
    "body/upper-arm": {
      "atlas": "body",
      "cellRect": [
        256,
        0,
        128,
        128
      ],
      "crop": [
        282,
        7,
        75,
        114
      ],
      "sourceRect": [
        694,
        44,
        161,
        245
      ],
      "opaqueBounds": [
        28,
        9,
        71,
        110
      ],
      "frameSha256": "9c86301a0dd9b0b4c4ddff28eca9b271c112791a31403bf83454d9c1850717fb"
    },
    "body/forearm": {
      "atlas": "body",
      "cellRect": [
        384,
        0,
        128,
        128
      ],
      "crop": [
        415,
        7,
        65,
        114
      ],
      "sourceRect": [
        1016,
        47,
        149,
        262
      ],
      "opaqueBounds": [
        33,
        9,
        61,
        110
      ],
      "frameSha256": "f2bebf62444c0fa6d22b9feef89dd2dbdf843f37de1ee247ce96131f1b026319"
    },
    "body/hand": {
      "atlas": "body",
      "cellRect": [
        0,
        128,
        128,
        128
      ],
      "crop": [
        12,
        136,
        104,
        112
      ],
      "sourceRect": [
        78,
        411,
        168,
        181
      ],
      "opaqueBounds": [
        14,
        10,
        100,
        108
      ],
      "frameSha256": "7e9c4af773a98d435afbd9e75c701ffe330e3d823068cd99d541c1496d522977"
    },
    "body/thigh": {
      "atlas": "body",
      "cellRect": [
        128,
        128,
        128,
        128
      ],
      "crop": [
        154,
        135,
        75,
        114
      ],
      "sourceRect": [
        381,
        323,
        190,
        290
      ],
      "opaqueBounds": [
        28,
        9,
        71,
        110
      ],
      "frameSha256": "4cb201cbe530e66d38fe0cf1171162d093131ee65085860aff61fa8d958614d7"
    },
    "body/shin": {
      "atlas": "body",
      "cellRect": [
        256,
        128,
        128,
        128
      ],
      "crop": [
        295,
        135,
        50,
        114
      ],
      "sourceRect": [
        714,
        330,
        124,
        280
      ],
      "opaqueBounds": [
        41,
        9,
        46,
        110
      ],
      "frameSha256": "7e1c17515454b394f293d6ee005a5275662aaf75cd023f03e52bd0570648a4cf"
    },
    "body/boot": {
      "atlas": "body",
      "cellRect": [
        384,
        128,
        128,
        128
      ],
      "crop": [
        392,
        144,
        112,
        95
      ],
      "sourceRect": [
        985,
        402,
        224,
        190
      ],
      "opaqueBounds": [
        10,
        18,
        108,
        91
      ],
      "frameSha256": "d2e53df624c4ecba5a2c6a4e6993dc337aa57d7897868d83c8662d31452b6a7d"
    },
    "body/cape": {
      "atlas": "body",
      "cellRect": [
        0,
        256,
        128,
        128
      ],
      "crop": [
        12,
        263,
        103,
        114
      ],
      "sourceRect": [
        36,
        655,
        237,
        263
      ],
      "opaqueBounds": [
        14,
        9,
        99,
        110
      ],
      "frameSha256": "509e6667049c7a56284f149a46eac7cf28dccde2ff0162da9bb6d3b8356a248b"
    },
    "body/shoulder-pad": {
      "atlas": "body",
      "cellRect": [
        128,
        256,
        128,
        128
      ],
      "crop": [
        138,
        264,
        109,
        112
      ],
      "sourceRect": [
        354,
        669,
        220,
        229
      ],
      "opaqueBounds": [
        12,
        10,
        105,
        108
      ],
      "frameSha256": "14b71ac0c84e031566d8f3458df29655bccfacf258b90cc30a22789c71764c8f"
    },
    "body/chest-panel": {
      "atlas": "body",
      "cellRect": [
        256,
        256,
        128,
        128
      ],
      "crop": [
        275,
        263,
        90,
        114
      ],
      "sourceRect": [
        678,
        666,
        201,
        255
      ],
      "opaqueBounds": [
        21,
        9,
        86,
        110
      ],
      "frameSha256": "6af6a16cc76ecdacd1c63205f35b956b06b85b37ebc26663615518ca2d5bf94d"
    },
    "body/mantle": {
      "atlas": "body",
      "cellRect": [
        384,
        256,
        128,
        128
      ],
      "crop": [
        391,
        284,
        114,
        72
      ],
      "sourceRect": [
        946,
        683,
        282,
        178
      ],
      "opaqueBounds": [
        9,
        30,
        110,
        68
      ],
      "frameSha256": "83638d7ddd512ed50ac601436880a39511767d42bc80abebd788225cd0413471"
    },
    "body/bracer": {
      "atlas": "body",
      "cellRect": [
        0,
        384,
        128,
        128
      ],
      "crop": [
        32,
        391,
        63,
        114
      ],
      "sourceRect": [
        76,
        967,
        146,
        266
      ],
      "opaqueBounds": [
        34,
        9,
        59,
        110
      ],
      "frameSha256": "672bcf38e42c49f56c1b55515a369491beec3acd99e97d24ec1bf01999f259ac"
    },
    "body/knee-pad": {
      "atlas": "body",
      "cellRect": [
        128,
        384,
        128,
        128
      ],
      "crop": [
        146,
        392,
        91,
        113
      ],
      "sourceRect": [
        375,
        982,
        180,
        224
      ],
      "opaqueBounds": [
        20,
        10,
        87,
        109
      ],
      "frameSha256": "fcf76b4a94a861bddbce1794049002e5cd02a6a2fb73505e35c1bfbe3224f3f3"
    },
    "body/pouch": {
      "atlas": "body",
      "cellRect": [
        256,
        384,
        128,
        128
      ],
      "crop": [
        268,
        392,
        104,
        112
      ],
      "sourceRect": [
        694,
        1007,
        167,
        178
      ],
      "opaqueBounds": [
        14,
        10,
        100,
        108
      ],
      "frameSha256": "249e69a171d22aeaf9b2a72a9a3759f452dd0ef5f3c543647e1654d0dbfa1297"
    },
    "body/sash": {
      "atlas": "body",
      "cellRect": [
        384,
        384,
        128,
        128
      ],
      "crop": [
        397,
        391,
        101,
        113
      ],
      "sourceRect": [
        971,
        1000,
        210,
        232
      ],
      "opaqueBounds": [
        15,
        9,
        97,
        109
      ],
      "frameSha256": "43bea5f1171819e973462a7f9fa654111f8da5b72f7cacab33cdf7d565b46ec6"
    },
    "wardrobes/rogue": {
      "atlas": "wardrobes",
      "cellRect": [
        0,
        0,
        128,
        128
      ],
      "crop": [
        8,
        11,
        113,
        105
      ],
      "sourceRect": [
        36,
        51,
        240,
        221
      ],
      "opaqueBounds": [
        10,
        13,
        109,
        101
      ],
      "frameSha256": "64ece3c894c8f6d2170e80a89f108ce531da9873d219e367e288696fefc37909"
    },
    "wardrobes/ranger": {
      "atlas": "wardrobes",
      "cellRect": [
        128,
        0,
        128,
        128
      ],
      "crop": [
        135,
        11,
        114,
        105
      ],
      "sourceRect": [
        352,
        50,
        242,
        223
      ],
      "opaqueBounds": [
        9,
        13,
        110,
        101
      ],
      "frameSha256": "c6621ebb56449529bda95e948990b19e76d4f17d3dfd17f4ef505eb85e777886"
    },
    "wardrobes/mage": {
      "atlas": "wardrobes",
      "cellRect": [
        256,
        0,
        128,
        128
      ],
      "crop": [
        263,
        12,
        114,
        104
      ],
      "sourceRect": [
        672,
        53,
        243,
        221
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        100
      ],
      "frameSha256": "d71061598fa2c84902f1ba779cbb6b16890765b6d6cd77663815412e416f6dd2"
    },
    "wardrobes/priest": {
      "atlas": "wardrobes",
      "cellRect": [
        384,
        0,
        128,
        128
      ],
      "crop": [
        392,
        11,
        113,
        105
      ],
      "sourceRect": [
        987,
        53,
        243,
        223
      ],
      "opaqueBounds": [
        10,
        13,
        109,
        101
      ],
      "frameSha256": "10825a7481fad2835fa2413254d3bf4f017d53241a787e9648a94a9a534dbfe1"
    },
    "wardrobes/artisan": {
      "atlas": "wardrobes",
      "cellRect": [
        0,
        128,
        128,
        128
      ],
      "crop": [
        7,
        140,
        114,
        104
      ],
      "sourceRect": [
        36,
        364,
        245,
        224
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        100
      ],
      "frameSha256": "c375c6eae1334a8b0d411411df01d946def5f4ea4a39438f128480c76d9361de"
    },
    "wardrobes/warden": {
      "atlas": "wardrobes",
      "cellRect": [
        128,
        128,
        128,
        128
      ],
      "crop": [
        135,
        140,
        114,
        104
      ],
      "sourceRect": [
        352,
        364,
        244,
        222
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        100
      ],
      "frameSha256": "3b7ed07dd39461ee545e6b7f22c8983a6e9ea19eb1c7db79c66fb13f0bb9bb5e"
    },
    "wardrobes/beastmaster": {
      "atlas": "wardrobes",
      "cellRect": [
        256,
        128,
        128,
        128
      ],
      "crop": [
        263,
        141,
        114,
        102
      ],
      "sourceRect": [
        671,
        364,
        245,
        222
      ],
      "opaqueBounds": [
        9,
        15,
        110,
        98
      ],
      "frameSha256": "1d100413780f26fbf5da1e43dadada1c8a75c10e38283aba7258e1c3e606fc71"
    },
    "wardrobes/wanderer": {
      "atlas": "wardrobes",
      "cellRect": [
        384,
        128,
        128,
        128
      ],
      "crop": [
        391,
        140,
        114,
        104
      ],
      "sourceRect": [
        989,
        365,
        242,
        221
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        100
      ],
      "frameSha256": "87a5b0be484ff22a5c245ad4ad9cf546f1d02eb2dd89b6180119e4b80414dfd4"
    },
    "wardrobes/paladin": {
      "atlas": "wardrobes",
      "cellRect": [
        0,
        256,
        128,
        128
      ],
      "crop": [
        7,
        268,
        114,
        103
      ],
      "sourceRect": [
        33,
        667,
        250,
        225
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        99
      ],
      "frameSha256": "3fd825fea6f81f43571eb8dadc9a98d97c6be1dc9c880b75ed3df0f61f353500"
    },
    "wardrobes/necromancer": {
      "atlas": "wardrobes",
      "cellRect": [
        128,
        256,
        128,
        128
      ],
      "crop": [
        136,
        269,
        113,
        103
      ],
      "sourceRect": [
        351,
        665,
        248,
        227
      ],
      "opaqueBounds": [
        10,
        15,
        109,
        99
      ],
      "frameSha256": "87937ffe6b07ced39319c49d76e56f0c13f84fc0a43c26c3f5dd9ad97d7119db"
    },
    "wardrobes/shaman": {
      "atlas": "wardrobes",
      "cellRect": [
        256,
        256,
        128,
        128
      ],
      "crop": [
        263,
        269,
        113,
        102
      ],
      "sourceRect": [
        671,
        668,
        246,
        224
      ],
      "opaqueBounds": [
        9,
        15,
        109,
        98
      ],
      "frameSha256": "cd981632ed76b133243b5a948f7abc735721edae556bb5b0f3ab375573d9f4f2"
    },
    "wardrobes/druid": {
      "atlas": "wardrobes",
      "cellRect": [
        384,
        256,
        128,
        128
      ],
      "crop": [
        391,
        268,
        113,
        103
      ],
      "sourceRect": [
        985,
        669,
        248,
        223
      ],
      "opaqueBounds": [
        9,
        14,
        109,
        99
      ],
      "frameSha256": "dde5f28cd70f7a2d0dd7f5d8a1c313d68e3d512a0b755cef414e75f5a879fd3c"
    },
    "wardrobes/artificer": {
      "atlas": "wardrobes",
      "cellRect": [
        0,
        384,
        128,
        128
      ],
      "crop": [
        7,
        395,
        114,
        105
      ],
      "sourceRect": [
        36,
        975,
        245,
        226
      ],
      "opaqueBounds": [
        9,
        13,
        110,
        101
      ],
      "frameSha256": "1f5825783879fc779ee99716558a3d616bfa65eee3d1783f0da591a082479e04"
    },
    "wardrobes/default": {
      "atlas": "wardrobes",
      "cellRect": [
        128,
        384,
        128,
        128
      ],
      "crop": [
        135,
        395,
        114,
        105
      ],
      "sourceRect": [
        353,
        977,
        244,
        225
      ],
      "opaqueBounds": [
        9,
        13,
        110,
        101
      ],
      "frameSha256": "2eea49b0c2f9ae9aa7ee892df248d86de0a9a758d6548b2cb58a2a6a4be9b131"
    },
    "wardrobes/iron-shoulder": {
      "atlas": "wardrobes",
      "cellRect": [
        256,
        384,
        128,
        128
      ],
      "crop": [
        263,
        396,
        114,
        103
      ],
      "sourceRect": [
        667,
        978,
        248,
        224
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        99
      ],
      "frameSha256": "ff28616823b17786da04edbd2b010f30e52858394a97b2d91b8da9c16d6370a3"
    },
    "wardrobes/embroidered": {
      "atlas": "wardrobes",
      "cellRect": [
        384,
        384,
        128,
        128
      ],
      "crop": [
        391,
        396,
        114,
        103
      ],
      "sourceRect": [
        988,
        976,
        248,
        224
      ],
      "opaqueBounds": [
        9,
        14,
        110,
        99
      ],
      "frameSha256": "7a19087ba1f70108dc4d685b2483f5d37f47721b12b6ab2a384b5b4c5b413512"
    },
    "weapons/bronze-blade": {
      "atlas": "weapons",
      "cellRect": [
        0,
        0,
        160,
        112
      ],
      "crop": [
        7,
        33,
        145,
        46
      ],
      "sourceRect": [
        22,
        194,
        318,
        100
      ],
      "opaqueBounds": [
        9,
        35,
        141,
        42
      ],
      "frameSha256": "97592e3c82c6edaed2cd89987b3cbb2dad2fa304d0473e5c09d7b37b53c5ba31",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/iron-blade": {
      "atlas": "weapons",
      "cellRect": [
        160,
        0,
        160,
        112
      ],
      "crop": [
        167,
        32,
        146,
        46
      ],
      "sourceRect": [
        375,
        191,
        332,
        106
      ],
      "opaqueBounds": [
        9,
        34,
        142,
        42
      ],
      "frameSha256": "2e0a6516efd023450d9d54b0c48ebfda02a890106b20dda5559df24390898c8b",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/steel-blade": {
      "atlas": "weapons",
      "cellRect": [
        320,
        0,
        160,
        112
      ],
      "crop": [
        327,
        32,
        145,
        47
      ],
      "sourceRect": [
        736,
        190,
        333,
        107
      ],
      "opaqueBounds": [
        9,
        34,
        141,
        43
      ],
      "frameSha256": "7b2430b8dcfac98ead5c39935108adbb3744c3024069314aa13ec18752e1b410",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/mythril-blade": {
      "atlas": "weapons",
      "cellRect": [
        480,
        0,
        160,
        112
      ],
      "crop": [
        487,
        32,
        145,
        48
      ],
      "sourceRect": [
        1097,
        189,
        333,
        109
      ],
      "opaqueBounds": [
        9,
        34,
        141,
        44
      ],
      "frameSha256": "37e0f022c23c4ca2155df1469cf1cc37a51dfd179b4bbc737c667631c9e9cfc7",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/runic-blade": {
      "atlas": "weapons",
      "cellRect": [
        0,
        112,
        160,
        112
      ],
      "crop": [
        7,
        145,
        145,
        45
      ],
      "sourceRect": [
        19,
        496,
        327,
        101
      ],
      "opaqueBounds": [
        9,
        35,
        141,
        41
      ],
      "frameSha256": "17ad3f342b1968d930dbc03d7af915fd7b2e4c7fb371cbe3610a080be016cdb9",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/adamant-blade": {
      "atlas": "weapons",
      "cellRect": [
        160,
        112,
        160,
        112
      ],
      "crop": [
        167,
        143,
        145,
        49
      ],
      "sourceRect": [
        373,
        490,
        339,
        113
      ],
      "opaqueBounds": [
        9,
        33,
        141,
        45
      ],
      "frameSha256": "03dd120debd2ff645f127922aac2ac7e03558af2b469de9e720cf06ed368da33",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/starfall-blade": {
      "atlas": "weapons",
      "cellRect": [
        320,
        112,
        160,
        112
      ],
      "crop": [
        328,
        144,
        144,
        48
      ],
      "sourceRect": [
        735,
        491,
        335,
        110
      ],
      "opaqueBounds": [
        10,
        34,
        140,
        44
      ],
      "frameSha256": "72d4df4509b09663f09a6d01e8d29d3ef8a493ba415711e09c8a8b481b53eb76",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/unwritten-edge": {
      "atlas": "weapons",
      "cellRect": [
        480,
        112,
        160,
        112
      ],
      "crop": [
        488,
        144,
        144,
        47
      ],
      "sourceRect": [
        1096,
        492,
        336,
        109
      ],
      "opaqueBounds": [
        10,
        34,
        140,
        43
      ],
      "frameSha256": "48bd7905e8f7984eb0e6a16f28e5065901f52420bc68e005714b507105383eef",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/forgehammer": {
      "atlas": "weapons",
      "cellRect": [
        0,
        224,
        160,
        112
      ],
      "crop": [
        8,
        241,
        144,
        78
      ],
      "sourceRect": [
        47,
        812,
        272,
        149
      ],
      "opaqueBounds": [
        10,
        19,
        140,
        74
      ],
      "frameSha256": "727d12f91837c6ff5cc098e543f7c1132bc4d0034ea2bab26183f824c0d7bccb",
      "gripUV": [
        0.34,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/wyrmslayer-blade": {
      "atlas": "weapons",
      "cellRect": [
        160,
        224,
        160,
        112
      ],
      "crop": [
        167,
        256,
        145,
        49
      ],
      "sourceRect": [
        373,
        830,
        337,
        116
      ],
      "opaqueBounds": [
        9,
        34,
        141,
        45
      ],
      "frameSha256": "abfcd2d753e87b660690874784b397b61643d9e8692fa1664e8be4e1eeb502ae",
      "gripUV": [
        0.17,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/bow": {
      "atlas": "weapons",
      "cellRect": [
        320,
        224,
        160,
        112
      ],
      "crop": [
        327,
        265,
        146,
        30
      ],
      "sourceRect": [
        739,
        843,
        330,
        68
      ],
      "opaqueBounds": [
        9,
        43,
        142,
        26
      ],
      "frameSha256": "ed3dc803ced312fedbad96dec8040cc5e131134376c4cd1af0b4d13c2c56521c",
      "gripUV": [
        0.5,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "weapons/lantern-staff": {
      "atlas": "weapons",
      "cellRect": [
        480,
        224,
        160,
        112
      ],
      "crop": [
        487,
        258,
        146,
        44
      ],
      "sourceRect": [
        1100,
        834,
        320,
        97
      ],
      "opaqueBounds": [
        9,
        36,
        142,
        40
      ],
      "frameSha256": "9e2a8bec8c70301515b524d9938b499122858240ef218cc36b18962ecc5e96e2",
      "gripUV": [
        0.28,
        0.5
      ],
      "baseAngleDegrees": 0,
      "reviewOnly": true
    },
    "canonical/bronze_weapon": {
      "file": "runtime/weapons/bronze-sword.png",
      "size": [
        64,
        64
      ],
      "sha256": "39f84f4050ba4bb10d7e9a155cf9ef25990e51dd06a8633510bca57763cd0a59",
      "source": "RB-ART-002 approved existing inventory icon",
      "gripUV": [
        0.23,
        0.76
      ],
      "baseAngleDegrees": -45,
      "reviewGrip": true
    },
    "canonical/iron_weapon": {
      "file": "runtime/weapons/iron-longsword.png",
      "size": [
        64,
        64
      ],
      "sha256": "4ac363aa5358cd226e7993673c200e05ee5a0e13a235e6bb0f3e56aca4050c1a",
      "source": "RB-ART-002 approved existing inventory icon",
      "gripUV": [
        0.23,
        0.76
      ],
      "baseAngleDegrees": -45,
      "reviewGrip": true
    }
  },
  "weaponCandidates": {
    "bronze_weapon": "bronze-blade",
    "iron_weapon": "iron-blade",
    "steel_weapon": "steel-blade",
    "mythril_weapon": "mythril-blade",
    "runite_weapon": "runic-blade",
    "adamant_weapon": "adamant-blade",
    "starfall_weapon": "starfall-blade",
    "unwritten_edge": "unwritten-edge",
    "vulkan_hammer": "forgehammer",
    "wyrmslayer_blade": "wyrmslayer-blade"
  },
  "status": "art-only modular rig; candidate weapon variants need owner visual approval"
};
