import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, Mesh, BufferGeometry, BufferAttribute } from 'three'
import { streets } from '../src/streets.js'
import { pedestrian } from '../src/pedestrian.js'
import { Batch, buildTile, buildLayers, decode } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { partition } from '../src/districts.js'
import { drawStudy, studiesFor } from '../src/study.js'
import garden from '../surveys/garden-parts.json' with { type: 'json' }
import penn from '../surveys/penn-plaza.json' with { type: 'json' }
import circle from '../surveys/circle-parts.json' with { type: 'json' }
import grange from '../src/studies/1061938.json' with { type: 'json' }
import terrace from '../src/studies/sylvan-roofs.json' with { type: 'json' }
import { fifth } from '../src/shop-openings.js'
import { applySelection } from '../src/block.js'
import { TILE, ORIGIN, unlisted } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import house from '../surveys/3002219.json' with { type: 'json' }
import carriage from '../surveys/3002222.json' with { type: 'json' }
import hall from '../surveys/1011370.json' with { type: 'json' }
import house1006785 from '../surveys/1006785.json' with { type: 'json' }
import house1013717 from '../surveys/1013717.json' with { type: 'json' }
import house1014131 from '../surveys/1014131.json' with { type: 'json' }
import house1019827 from '../surveys/1019827.json' with { type: 'json' }
import house1026377 from '../surveys/1026377.json' with { type: 'json' }
import house1034834 from '../surveys/1034834.json' with { type: 'json' }
import house1034842 from '../surveys/1034842.json' with { type: 'json' }
import house1035417 from '../surveys/1035417.json' with { type: 'json' }
import house1036492 from '../surveys/1036492.json' with { type: 'json' }
import house1044768 from '../surveys/1044768.json' with { type: 'json' }
import house1047079 from '../surveys/1047079.json' with { type: 'json' }
import house1047422 from '../surveys/1047422.json' with { type: 'json' }
import house1064455 from '../surveys/1064455.json' with { type: 'json' }
import house1064497 from '../surveys/1064497.json' with { type: 'json' }
import house1073036 from '../surveys/1073036.json' with { type: 'json' }
import house1083198 from '../surveys/1083198.json' with { type: 'json' }
import house2007870 from '../surveys/2007870.json' with { type: 'json' }
import house2009573 from '../surveys/2009573.json' with { type: 'json' }
import house2015263 from '../surveys/2015263.json' with { type: 'json' }
import house2018252 from '../surveys/2018252.json' with { type: 'json' }
import house2019288 from '../surveys/2019288.json' with { type: 'json' }
import house2021838 from '../surveys/2021838.json' with { type: 'json' }
import house2025381 from '../surveys/2025381.json' with { type: 'json' }
import house2053752 from '../surveys/2053752.json' with { type: 'json' }
import house3004925 from '../surveys/3004925.json' with { type: 'json' }
import house3022105 from '../surveys/3022105.json' with { type: 'json' }
import house3040218 from '../surveys/3040218.json' with { type: 'json' }
import house3057833 from '../surveys/3057833.json' with { type: 'json' }
import house3058185 from '../surveys/3058185.json' with { type: 'json' }
import house3062158 from '../surveys/3062158.json' with { type: 'json' }
import house3071366 from '../surveys/3071366.json' with { type: 'json' }
import house3104423 from '../surveys/3104423.json' with { type: 'json' }
import house3118362 from '../surveys/3118362.json' with { type: 'json' }
import house3190442 from '../surveys/3190442.json' with { type: 'json' }
import house3207285 from '../surveys/3207285.json' with { type: 'json' }
import house3348863 from '../surveys/3348863.json' with { type: 'json' }
import house4003522 from '../surveys/4003522.json' with { type: 'json' }
import house4006862 from '../surveys/4006862.json' with { type: 'json' }
import house4079228 from '../surveys/4079228.json' with { type: 'json' }
import house4112345 from '../surveys/4112345.json' with { type: 'json' }
import house4168433 from '../surveys/4168433.json' with { type: 'json' }
import house4168474 from '../surveys/4168474.json' with { type: 'json' }
import house4437193 from '../surveys/4437193.json' with { type: 'json' }
import house4444054 from '../surveys/4444054.json' with { type: 'json' }
import house5082852 from '../surveys/5082852.json' with { type: 'json' }
import house5083022 from '../surveys/5083022.json' with { type: 'json' }
import house5106984 from '../surveys/5106984.json' with { type: 'json' }
import house5107516 from '../surveys/5107516.json' with { type: 'json' }
import house1000866 from '../surveys/1000866.json' with { type: 'json' }
import house1001110 from '../surveys/1001110.json' with { type: 'json' }
import house1001233 from '../surveys/1001233.json' with { type: 'json' }
import house1001238 from '../surveys/1001238.json' with { type: 'json' }
import house1001655 from '../surveys/1001655.json' with { type: 'json' }
import house1003065 from '../surveys/1003065.json' with { type: 'json' }
import house1003919 from '../surveys/1003919.json' with { type: 'json' }
import house1004283 from '../surveys/1004283.json' with { type: 'json' }
import house1005808 from '../surveys/1005808.json' with { type: 'json' }
import house1007397 from '../surveys/1007397.json' with { type: 'json' }
import house1007585 from '../surveys/1007585.json' with { type: 'json' }
import house1007810 from '../surveys/1007810.json' with { type: 'json' }
import house1008082 from '../surveys/1008082.json' with { type: 'json' }
import house1008298 from '../surveys/1008298.json' with { type: 'json' }
import house1008983 from '../surveys/1008983.json' with { type: 'json' }
import house1009577 from '../surveys/1009577.json' with { type: 'json' }
import house1009739 from '../surveys/1009739.json' with { type: 'json' }
import house1010252 from '../surveys/1010252.json' with { type: 'json' }
import house1012281 from '../surveys/1012281.json' with { type: 'json' }
import house1012319 from '../surveys/1012319.json' with { type: 'json' }
import house1012876 from '../surveys/1012876.json' with { type: 'json' }
import house1013557 from '../surveys/1013557.json' with { type: 'json' }
import house1013721 from '../surveys/1013721.json' with { type: 'json' }
import house1014018 from '../surveys/1014018.json' with { type: 'json' }
import house1014970 from '../surveys/1014970.json' with { type: 'json' }
import house1015246 from '../surveys/1015246.json' with { type: 'json' }
import house1015388 from '../surveys/1015388.json' with { type: 'json' }
import house1019943 from '../surveys/1019943.json' with { type: 'json' }
import house1025091 from '../surveys/1025091.json' with { type: 'json' }
import house1032564 from '../surveys/1032564.json' with { type: 'json' }
import house1033646 from '../surveys/1033646.json' with { type: 'json' }
import house1034795 from '../surveys/1034795.json' with { type: 'json' }
import house1034798 from '../surveys/1034798.json' with { type: 'json' }
import house1035433 from '../surveys/1035433.json' with { type: 'json' }
import house1035736 from '../surveys/1035736.json' with { type: 'json' }
import house1038224 from '../surveys/1038224.json' with { type: 'json' }
import house1038908 from '../surveys/1038908.json' with { type: 'json' }
import house1044180 from '../surveys/1044180.json' with { type: 'json' }
import house1044191 from '../surveys/1044191.json' with { type: 'json' }
import house1047080 from '../surveys/1047080.json' with { type: 'json' }
import house1047927 from '../surveys/1047927.json' with { type: 'json' }
import house1048645 from '../surveys/1048645.json' with { type: 'json' }
import house1055236 from '../surveys/1055236.json' with { type: 'json' }
import house1057276 from '../surveys/1057276.json' with { type: 'json' }
import house1061250 from '../surveys/1061250.json' with { type: 'json' }
import house1078965 from '../surveys/1078965.json' with { type: 'json' }
import house1079026 from '../surveys/1079026.json' with { type: 'json' }
import house1082079 from '../surveys/1082079.json' with { type: 'json' }
import house1083910 from '../surveys/1083910.json' with { type: 'json' }
import house1084189 from '../surveys/1084189.json' with { type: 'json' }
import house2002893 from '../surveys/2002893.json' with { type: 'json' }
import house2005751 from '../surveys/2005751.json' with { type: 'json' }
import house2007587 from '../surveys/2007587.json' with { type: 'json' }
import house2012219 from '../surveys/2012219.json' with { type: 'json' }
import house2042960 from '../surveys/2042960.json' with { type: 'json' }
import house2057020 from '../surveys/2057020.json' with { type: 'json' }
import house2063175 from '../surveys/2063175.json' with { type: 'json' }
import house2067131 from '../surveys/2067131.json' with { type: 'json' }
import house2082401 from '../surveys/2082401.json' with { type: 'json' }
import house2097100 from '../surveys/2097100.json' with { type: 'json' }
import house2114843 from '../surveys/2114843.json' with { type: 'json' }
import house3001891 from '../surveys/3001891.json' with { type: 'json' }
import house3001917 from '../surveys/3001917.json' with { type: 'json' }
import house3002006 from '../surveys/3002006.json' with { type: 'json' }
import house3002010 from '../surveys/3002010.json' with { type: 'json' }
import house3029501 from '../surveys/3029501.json' with { type: 'json' }
import house3045224 from '../surveys/3045224.json' with { type: 'json' }
import house3046408 from '../surveys/3046408.json' with { type: 'json' }
import house3055034 from '../surveys/3055034.json' with { type: 'json' }
import house3055341 from '../surveys/3055341.json' with { type: 'json' }
import house3055495 from '../surveys/3055495.json' with { type: 'json' }
import house3057384 from '../surveys/3057384.json' with { type: 'json' }
import house3058036 from '../surveys/3058036.json' with { type: 'json' }
import house3063566 from '../surveys/3063566.json' with { type: 'json' }
import house3073751 from '../surveys/3073751.json' with { type: 'json' }
import house3108829 from '../surveys/3108829.json' with { type: 'json' }
import house3137508 from '../surveys/3137508.json' with { type: 'json' }
import house3164290 from '../surveys/3164290.json' with { type: 'json' }
import house3170991 from '../surveys/3170991.json' with { type: 'json' }
import house3217044 from '../surveys/3217044.json' with { type: 'json' }
import house3240121 from '../surveys/3240121.json' with { type: 'json' }
import house3244270 from '../surveys/3244270.json' with { type: 'json' }
import house3253001 from '../surveys/3253001.json' with { type: 'json' }
import house3330611 from '../surveys/3330611.json' with { type: 'json' }
import house3398190 from '../surveys/3398190.json' with { type: 'json' }
import house4004505 from '../surveys/4004505.json' with { type: 'json' }
import house4031256 from '../surveys/4031256.json' with { type: 'json' }
import house4060683 from '../surveys/4060683.json' with { type: 'json' }
import house4081481 from '../surveys/4081481.json' with { type: 'json' }
import house4113403 from '../surveys/4113403.json' with { type: 'json' }
import house4113540 from '../surveys/4113540.json' with { type: 'json' }
import house4131148 from '../surveys/4131148.json' with { type: 'json' }
import house4208845 from '../surveys/4208845.json' with { type: 'json' }
import house4437128 from '../surveys/4437128.json' with { type: 'json' }
import house4437355 from '../surveys/4437355.json' with { type: 'json' }
import house4438667 from '../surveys/4438667.json' with { type: 'json' }
import house4439752 from '../surveys/4439752.json' with { type: 'json' }
import house5008392 from '../surveys/5008392.json' with { type: 'json' }
import house5095332 from '../surveys/5095332.json' with { type: 'json' }
import house1000019 from '../surveys/1000019.json' with { type: 'json' }
import house1000827 from '../surveys/1000827.json' with { type: 'json' }
import house1001013 from '../surveys/1001013.json' with { type: 'json' }
import house1001363 from '../surveys/1001363.json' with { type: 'json' }
import house1001632 from '../surveys/1001632.json' with { type: 'json' }
import house1001675 from '../surveys/1001675.json' with { type: 'json' }
import house1001871 from '../surveys/1001871.json' with { type: 'json' }
import house1001964 from '../surveys/1001964.json' with { type: 'json' }
import house1002347 from '../surveys/1002347.json' with { type: 'json' }
import house1002648 from '../surveys/1002648.json' with { type: 'json' }
import house1003077 from '../surveys/1003077.json' with { type: 'json' }
import house1003301 from '../surveys/1003301.json' with { type: 'json' }
import house1003424 from '../surveys/1003424.json' with { type: 'json' }
import house1003567 from '../surveys/1003567.json' with { type: 'json' }
import house1005465 from '../surveys/1005465.json' with { type: 'json' }
import house1005912 from '../surveys/1005912.json' with { type: 'json' }
import house1006616 from '../surveys/1006616.json' with { type: 'json' }
import house1006642 from '../surveys/1006642.json' with { type: 'json' }
import house1007227 from '../surveys/1007227.json' with { type: 'json' }
import house1007252 from '../surveys/1007252.json' with { type: 'json' }
import house1008002 from '../surveys/1008002.json' with { type: 'json' }
import house1008046 from '../surveys/1008046.json' with { type: 'json' }
import house1008509 from '../surveys/1008509.json' with { type: 'json' }
import house1008788 from '../surveys/1008788.json' with { type: 'json' }
import house1009118 from '../surveys/1009118.json' with { type: 'json' }
import house1009540 from '../surveys/1009540.json' with { type: 'json' }
import house1009582 from '../surveys/1009582.json' with { type: 'json' }
import house1015759 from '../surveys/1015759.json' with { type: 'json' }
import house1016085 from '../surveys/1016085.json' with { type: 'json' }
import house1016184 from '../surveys/1016184.json' with { type: 'json' }
import house1017198 from '../surveys/1017198.json' with { type: 'json' }
import house1017208 from '../surveys/1017208.json' with { type: 'json' }
import house1017991 from '../surveys/1017991.json' with { type: 'json' }
import house1018003 from '../surveys/1018003.json' with { type: 'json' }
import house1019078 from '../surveys/1019078.json' with { type: 'json' }
import house1019495 from '../surveys/1019495.json' with { type: 'json' }
import house1019876 from '../surveys/1019876.json' with { type: 'json' }
import house1022052 from '../surveys/1022052.json' with { type: 'json' }
import house1022552 from '../surveys/1022552.json' with { type: 'json' }
import house1025013 from '../surveys/1025013.json' with { type: 'json' }
import house1031642 from '../surveys/1031642.json' with { type: 'json' }
import house1032188 from '../surveys/1032188.json' with { type: 'json' }
import house1032497 from '../surveys/1032497.json' with { type: 'json' }
import house1032623 from '../surveys/1032623.json' with { type: 'json' }
import house1032652 from '../surveys/1032652.json' with { type: 'json' }
import house1032754 from '../surveys/1032754.json' with { type: 'json' }
import house1032758 from '../surveys/1032758.json' with { type: 'json' }
import house1033199 from '../surveys/1033199.json' with { type: 'json' }
import house1033290 from '../surveys/1033290.json' with { type: 'json' }
import house1033904 from '../surveys/1033904.json' with { type: 'json' }
import house1034085 from '../surveys/1034085.json' with { type: 'json' }
import house1034114 from '../surveys/1034114.json' with { type: 'json' }
import house1034797 from '../surveys/1034797.json' with { type: 'json' }
import house1034799 from '../surveys/1034799.json' with { type: 'json' }
import house1034835 from '../surveys/1034835.json' with { type: 'json' }
import house1035743 from '../surveys/1035743.json' with { type: 'json' }
import house1036163 from '../surveys/1036163.json' with { type: 'json' }
import house1036488 from '../surveys/1036488.json' with { type: 'json' }
import house1038672 from '../surveys/1038672.json' with { type: 'json' }
import house1039815 from '../surveys/1039815.json' with { type: 'json' }
import house1043838 from '../surveys/1043838.json' with { type: 'json' }
import house1043976 from '../surveys/1043976.json' with { type: 'json' }
import house1046823 from '../surveys/1046823.json' with { type: 'json' }
import house1046973 from '../surveys/1046973.json' with { type: 'json' }
import house1046979 from '../surveys/1046979.json' with { type: 'json' }
import house1046985 from '../surveys/1046985.json' with { type: 'json' }
import house1047011 from '../surveys/1047011.json' with { type: 'json' }
import house1047012 from '../surveys/1047012.json' with { type: 'json' }
import house1047024 from '../surveys/1047024.json' with { type: 'json' }
import house1047437 from '../surveys/1047437.json' with { type: 'json' }
import house1047698 from '../surveys/1047698.json' with { type: 'json' }
import house1047699 from '../surveys/1047699.json' with { type: 'json' }
import house1048402 from '../surveys/1048402.json' with { type: 'json' }
import house1049964 from '../surveys/1049964.json' with { type: 'json' }
import house1051438 from '../surveys/1051438.json' with { type: 'json' }
import house1051440 from '../surveys/1051440.json' with { type: 'json' }
import house1051499 from '../surveys/1051499.json' with { type: 'json' }
import house1051699 from '../surveys/1051699.json' with { type: 'json' }
import house1053152 from '../surveys/1053152.json' with { type: 'json' }
import house1054123 from '../surveys/1054123.json' with { type: 'json' }
import house1055048 from '../surveys/1055048.json' with { type: 'json' }
import house1055257 from '../surveys/1055257.json' with { type: 'json' }
import house1055907 from '../surveys/1055907.json' with { type: 'json' }
import house1057093 from '../surveys/1057093.json' with { type: 'json' }
import house1057095 from '../surveys/1057095.json' with { type: 'json' }
import house1057146 from '../surveys/1057146.json' with { type: 'json' }
import house1057150 from '../surveys/1057150.json' with { type: 'json' }
import house1057225 from '../surveys/1057225.json' with { type: 'json' }
import house1057367 from '../surveys/1057367.json' with { type: 'json' }
import house1057928 from '../surveys/1057928.json' with { type: 'json' }
import house1058350 from '../surveys/1058350.json' with { type: 'json' }
import house1058818 from '../surveys/1058818.json' with { type: 'json' }
import house1059551 from '../surveys/1059551.json' with { type: 'json' }
import house1060013 from '../surveys/1060013.json' with { type: 'json' }
import house1060283 from '../surveys/1060283.json' with { type: 'json' }
import house1060987 from '../surveys/1060987.json' with { type: 'json' }
import house1062894 from '../surveys/1062894.json' with { type: 'json' }
import house1063249 from '../surveys/1063249.json' with { type: 'json' }
import house1064328 from '../surveys/1064328.json' with { type: 'json' }
import house1067571 from '../surveys/1067571.json' with { type: 'json' }
import house1073031 from '../surveys/1073031.json' with { type: 'json' }
import house1073877 from '../surveys/1073877.json' with { type: 'json' }
import house1074157 from '../surveys/1074157.json' with { type: 'json' }
import house1075642 from '../surveys/1075642.json' with { type: 'json' }
import house1076761 from '../surveys/1076761.json' with { type: 'json' }
import house1076762 from '../surveys/1076762.json' with { type: 'json' }
import house1078948 from '../surveys/1078948.json' with { type: 'json' }
import house1079661 from '../surveys/1079661.json' with { type: 'json' }
import house1080084 from '../surveys/1080084.json' with { type: 'json' }
import house1080803 from '../surveys/1080803.json' with { type: 'json' }
import house1081239 from '../surveys/1081239.json' with { type: 'json' }
import house1081274 from '../surveys/1081274.json' with { type: 'json' }
import house1081331 from '../surveys/1081331.json' with { type: 'json' }
import house1081823 from '../surveys/1081823.json' with { type: 'json' }
import house1081864 from '../surveys/1081864.json' with { type: 'json' }
import house1082164 from '../surveys/1082164.json' with { type: 'json' }
import house1082165 from '../surveys/1082165.json' with { type: 'json' }
import house1082499 from '../surveys/1082499.json' with { type: 'json' }
import house1083200 from '../surveys/1083200.json' with { type: 'json' }
import house1083301 from '../surveys/1083301.json' with { type: 'json' }
import house1083731 from '../surveys/1083731.json' with { type: 'json' }
import house1083874 from '../surveys/1083874.json' with { type: 'json' }
import house1084034 from '../surveys/1084034.json' with { type: 'json' }
import house1084075 from '../surveys/1084075.json' with { type: 'json' }
import house1084846 from '../surveys/1084846.json' with { type: 'json' }
import house1087257 from '../surveys/1087257.json' with { type: 'json' }
import house1087525 from '../surveys/1087525.json' with { type: 'json' }
import house1087907 from '../surveys/1087907.json' with { type: 'json' }
import house2000081 from '../surveys/2000081.json' with { type: 'json' }
import house2004684 from '../surveys/2004684.json' with { type: 'json' }
import house2019742 from '../surveys/2019742.json' with { type: 'json' }
import house2043514 from '../surveys/2043514.json' with { type: 'json' }
import house2047231 from '../surveys/2047231.json' with { type: 'json' }
import house2057862 from '../surveys/2057862.json' with { type: 'json' }
import house2083193 from '../surveys/2083193.json' with { type: 'json' }
import house2083195 from '../surveys/2083195.json' with { type: 'json' }
import house2084600 from '../surveys/2084600.json' with { type: 'json' }
import house2086089 from '../surveys/2086089.json' with { type: 'json' }
import house2086849 from '../surveys/2086849.json' with { type: 'json' }
import house2096415 from '../surveys/2096415.json' with { type: 'json' }
import house2096911 from '../surveys/2096911.json' with { type: 'json' }
import house2097352 from '../surveys/2097352.json' with { type: 'json' }
import house2097446 from '../surveys/2097446.json' with { type: 'json' }
import house2114529 from '../surveys/2114529.json' with { type: 'json' }
import house2116006 from '../surveys/2116006.json' with { type: 'json' }
import house3000261 from '../surveys/3000261.json' with { type: 'json' }
import house3000324 from '../surveys/3000324.json' with { type: 'json' }
import house3000543 from '../surveys/3000543.json' with { type: 'json' }
import house3000575 from '../surveys/3000575.json' with { type: 'json' }
import house3001642 from '../surveys/3001642.json' with { type: 'json' }
import house3004798 from '../surveys/3004798.json' with { type: 'json' }
import house3010833 from '../surveys/3010833.json' with { type: 'json' }
import house3018376 from '../surveys/3018376.json' with { type: 'json' }
import house3019495 from '../surveys/3019495.json' with { type: 'json' }
import house3022144 from '../surveys/3022144.json' with { type: 'json' }
import house3029636 from '../surveys/3029636.json' with { type: 'json' }
import house3031049 from '../surveys/3031049.json' with { type: 'json' }
import house3033033 from '../surveys/3033033.json' with { type: 'json' }
import house3033058 from '../surveys/3033058.json' with { type: 'json' }
import house3043654 from '../surveys/3043654.json' with { type: 'json' }
import house3047351 from '../surveys/3047351.json' with { type: 'json' }
import house3054908 from '../surveys/3054908.json' with { type: 'json' }
import house3055373 from '../surveys/3055373.json' with { type: 'json' }
import house3057491 from '../surveys/3057491.json' with { type: 'json' }
import house3059185 from '../surveys/3059185.json' with { type: 'json' }
import house3064901 from '../surveys/3064901.json' with { type: 'json' }
import house3115676 from '../surveys/3115676.json' with { type: 'json' }
import house3118485 from '../surveys/3118485.json' with { type: 'json' }
import house3134492 from '../surveys/3134492.json' with { type: 'json' }
import house3182645 from '../surveys/3182645.json' with { type: 'json' }
import house3208316 from '../surveys/3208316.json' with { type: 'json' }
import house3219819 from '../surveys/3219819.json' with { type: 'json' }
import house3329063 from '../surveys/3329063.json' with { type: 'json' }
import house3329154 from '../surveys/3329154.json' with { type: 'json' }
import house3329465 from '../surveys/3329465.json' with { type: 'json' }
import house3330521 from '../surveys/3330521.json' with { type: 'json' }
import house3332518 from '../surveys/3332518.json' with { type: 'json' }
import house3335929 from '../surveys/3335929.json' with { type: 'json' }
import house3336006 from '../surveys/3336006.json' with { type: 'json' }
import house3381924 from '../surveys/3381924.json' with { type: 'json' }
import house3395389 from '../surveys/3395389.json' with { type: 'json' }
import house4009594 from '../surveys/4009594.json' with { type: 'json' }
import house4015673 from '../surveys/4015673.json' with { type: 'json' }
import house4016337 from '../surveys/4016337.json' with { type: 'json' }
import house4144493 from '../surveys/4144493.json' with { type: 'json' }
import house4193437 from '../surveys/4193437.json' with { type: 'json' }
import house4315254 from '../surveys/4315254.json' with { type: 'json' }
import house4436902 from '../surveys/4436902.json' with { type: 'json' }
import house4540097 from '../surveys/4540097.json' with { type: 'json' }
import house5004569 from '../surveys/5004569.json' with { type: 'json' }
import house5010721 from '../surveys/5010721.json' with { type: 'json' }
import house5013545 from '../surveys/5013545.json' with { type: 'json' }
import house5037353 from '../surveys/5037353.json' with { type: 'json' }
import house5042117 from '../surveys/5042117.json' with { type: 'json' }
import house5086916 from '../surveys/5086916.json' with { type: 'json' }
import house5095191 from '../surveys/5095191.json' with { type: 'json' }
import house5113291 from '../surveys/5113291.json' with { type: 'json' }
import house5161873 from '../surveys/5161873.json' with { type: 'json' }
import house1000061 from '../surveys/1000061.json' with { type: 'json' }
import house1000812 from '../surveys/1000812.json' with { type: 'json' }
import house1000829 from '../surveys/1000829.json' with { type: 'json' }
import house1000835 from '../surveys/1000835.json' with { type: 'json' }
import house1000859 from '../surveys/1000859.json' with { type: 'json' }
import house1001009 from '../surveys/1001009.json' with { type: 'json' }
import house1001012 from '../surveys/1001012.json' with { type: 'json' }
import house1001064 from '../surveys/1001064.json' with { type: 'json' }
import house1001235 from '../surveys/1001235.json' with { type: 'json' }
import house1001355 from '../surveys/1001355.json' with { type: 'json' }
import house1001422 from '../surveys/1001422.json' with { type: 'json' }
import house1001591 from '../surveys/1001591.json' with { type: 'json' }
import house1001678 from '../surveys/1001678.json' with { type: 'json' }
import house1001885 from '../surveys/1001885.json' with { type: 'json' }
import house1001967 from '../surveys/1001967.json' with { type: 'json' }
import house1003224 from '../surveys/1003224.json' with { type: 'json' }
import house1004263 from '../surveys/1004263.json' with { type: 'json' }
import house1004784 from '../surveys/1004784.json' with { type: 'json' }
import house1006311 from '../surveys/1006311.json' with { type: 'json' }
import house1006952 from '../surveys/1006952.json' with { type: 'json' }
import house1007941 from '../surveys/1007941.json' with { type: 'json' }
import house1008240 from '../surveys/1008240.json' with { type: 'json' }
import house1008454 from '../surveys/1008454.json' with { type: 'json' }
import house1008491 from '../surveys/1008491.json' with { type: 'json' }
import house1008662 from '../surveys/1008662.json' with { type: 'json' }
import house1008774 from '../surveys/1008774.json' with { type: 'json' }
import house1008823 from '../surveys/1008823.json' with { type: 'json' }
import house1008831 from '../surveys/1008831.json' with { type: 'json' }
import house1008847 from '../surveys/1008847.json' with { type: 'json' }
import house1009722 from '../surveys/1009722.json' with { type: 'json' }
import house1010699 from '../surveys/1010699.json' with { type: 'json' }
import house1011151 from '../surveys/1011151.json' with { type: 'json' }
import house1011691 from '../surveys/1011691.json' with { type: 'json' }
import house1014235 from '../surveys/1014235.json' with { type: 'json' }
import house1015150 from '../surveys/1015150.json' with { type: 'json' }
import house1015316 from '../surveys/1015316.json' with { type: 'json' }
import house1015530 from '../surveys/1015530.json' with { type: 'json' }
import house1015575 from '../surveys/1015575.json' with { type: 'json' }
import house1015650 from '../surveys/1015650.json' with { type: 'json' }
import house1015900 from '../surveys/1015900.json' with { type: 'json' }
import house1016041 from '../surveys/1016041.json' with { type: 'json' }
import house1016055 from '../surveys/1016055.json' with { type: 'json' }
import house1016064 from '../surveys/1016064.json' with { type: 'json' }
import house1016240 from '../surveys/1016240.json' with { type: 'json' }
import house1016921 from '../surveys/1016921.json' with { type: 'json' }
import house1016926 from '../surveys/1016926.json' with { type: 'json' }
import house1017839 from '../surveys/1017839.json' with { type: 'json' }
import house1018039 from '../surveys/1018039.json' with { type: 'json' }
import house1019118 from '../surveys/1019118.json' with { type: 'json' }
import house1020079 from '../surveys/1020079.json' with { type: 'json' }
import house1020152 from '../surveys/1020152.json' with { type: 'json' }
import house1022679 from '../surveys/1022679.json' with { type: 'json' }
import house1024651 from '../surveys/1024651.json' with { type: 'json' }
import house1024685 from '../surveys/1024685.json' with { type: 'json' }
import house1024708 from '../surveys/1024708.json' with { type: 'json' }
import house1024709 from '../surveys/1024709.json' with { type: 'json' }
import house1024712 from '../surveys/1024712.json' with { type: 'json' }
import house1024715 from '../surveys/1024715.json' with { type: 'json' }
import house1024717 from '../surveys/1024717.json' with { type: 'json' }
import house1024728 from '../surveys/1024728.json' with { type: 'json' }
import house1024739 from '../surveys/1024739.json' with { type: 'json' }
import house1024753 from '../surveys/1024753.json' with { type: 'json' }
import house1024755 from '../surveys/1024755.json' with { type: 'json' }
import house1024762 from '../surveys/1024762.json' with { type: 'json' }
import house1024772 from '../surveys/1024772.json' with { type: 'json' }
import house1024783 from '../surveys/1024783.json' with { type: 'json' }
import house1024792 from '../surveys/1024792.json' with { type: 'json' }
import house1024793 from '../surveys/1024793.json' with { type: 'json' }
import house1024820 from '../surveys/1024820.json' with { type: 'json' }
import house1025009 from '../surveys/1025009.json' with { type: 'json' }
import house1030262 from '../surveys/1030262.json' with { type: 'json' }
import house1031141 from '../surveys/1031141.json' with { type: 'json' }
import house1031230 from '../surveys/1031230.json' with { type: 'json' }
import house1031370 from '../surveys/1031370.json' with { type: 'json' }
import house1031371 from '../surveys/1031371.json' with { type: 'json' }
import house1031645 from '../surveys/1031645.json' with { type: 'json' }
import house1032193 from '../surveys/1032193.json' with { type: 'json' }
import house1033195 from '../surveys/1033195.json' with { type: 'json' }
import house1033308 from '../surveys/1033308.json' with { type: 'json' }
import house1033929 from '../surveys/1033929.json' with { type: 'json' }
import house1033933 from '../surveys/1033933.json' with { type: 'json' }
import house1034200 from '../surveys/1034200.json' with { type: 'json' }
import house1034213 from '../surveys/1034213.json' with { type: 'json' }
import house1034223 from '../surveys/1034223.json' with { type: 'json' }
import house1034531 from '../surveys/1034531.json' with { type: 'json' }
import house1035420 from '../surveys/1035420.json' with { type: 'json' }
import house1035460 from '../surveys/1035460.json' with { type: 'json' }
import house1035710 from '../surveys/1035710.json' with { type: 'json' }
import house1038032 from '../surveys/1038032.json' with { type: 'json' }
import house1038659 from '../surveys/1038659.json' with { type: 'json' }
import house1039660 from '../surveys/1039660.json' with { type: 'json' }
import house1043977 from '../surveys/1043977.json' with { type: 'json' }
import house1043992 from '../surveys/1043992.json' with { type: 'json' }
import house1046926 from '../surveys/1046926.json' with { type: 'json' }
import house1046977 from '../surveys/1046977.json' with { type: 'json' }
import house1046984 from '../surveys/1046984.json' with { type: 'json' }
import house1047074 from '../surveys/1047074.json' with { type: 'json' }
import house1047101 from '../surveys/1047101.json' with { type: 'json' }
import house1047486 from '../surveys/1047486.json' with { type: 'json' }
import house1047509 from '../surveys/1047509.json' with { type: 'json' }
import house1047595 from '../surveys/1047595.json' with { type: 'json' }
import house1048792 from '../surveys/1048792.json' with { type: 'json' }
import house1051394 from '../surveys/1051394.json' with { type: 'json' }
import house1052012 from '../surveys/1052012.json' with { type: 'json' }
import house1052335 from '../surveys/1052335.json' with { type: 'json' }
import house1056607 from '../surveys/1056607.json' with { type: 'json' }
import house1056719 from '../surveys/1056719.json' with { type: 'json' }
import house1057054 from '../surveys/1057054.json' with { type: 'json' }
import house1057065 from '../surveys/1057065.json' with { type: 'json' }
import house1057186 from '../surveys/1057186.json' with { type: 'json' }
import house1057187 from '../surveys/1057187.json' with { type: 'json' }
import house1057188 from '../surveys/1057188.json' with { type: 'json' }
import house1057312 from '../surveys/1057312.json' with { type: 'json' }
import house1057331 from '../surveys/1057331.json' with { type: 'json' }
import house1057372 from '../surveys/1057372.json' with { type: 'json' }
import house1058250 from '../surveys/1058250.json' with { type: 'json' }
import house1058276 from '../surveys/1058276.json' with { type: 'json' }
import house1059332 from '../surveys/1059332.json' with { type: 'json' }
import house1059835 from '../surveys/1059835.json' with { type: 'json' }
import house1063096 from '../surveys/1063096.json' with { type: 'json' }
import house1063381 from '../surveys/1063381.json' with { type: 'json' }
import house1063403 from '../surveys/1063403.json' with { type: 'json' }
import house1066992 from '../surveys/1066992.json' with { type: 'json' }
import house1076254 from '../surveys/1076254.json' with { type: 'json' }
import house1076316 from '../surveys/1076316.json' with { type: 'json' }
import house1078701 from '../surveys/1078701.json' with { type: 'json' }
import house1080669 from '../surveys/1080669.json' with { type: 'json' }
import house1080677 from '../surveys/1080677.json' with { type: 'json' }
import house1080841 from '../surveys/1080841.json' with { type: 'json' }
import house1080842 from '../surveys/1080842.json' with { type: 'json' }
import house1081578 from '../surveys/1081578.json' with { type: 'json' }
import house1081602 from '../surveys/1081602.json' with { type: 'json' }
import house1082351 from '../surveys/1082351.json' with { type: 'json' }
import house1082757 from '../surveys/1082757.json' with { type: 'json' }
import house1084464 from '../surveys/1084464.json' with { type: 'json' }
import house1086188 from '../surveys/1086188.json' with { type: 'json' }
import house1087066 from '../surveys/1087066.json' with { type: 'json' }
import house1087728 from '../surveys/1087728.json' with { type: 'json' }
import house1087756 from '../surveys/1087756.json' with { type: 'json' }
import house1088405 from '../surveys/1088405.json' with { type: 'json' }
import house1088447 from '../surveys/1088447.json' with { type: 'json' }
import house1088760 from '../surveys/1088760.json' with { type: 'json' }
import house1089271 from '../surveys/1089271.json' with { type: 'json' }
import house2000677 from '../surveys/2000677.json' with { type: 'json' }
import house2002459 from '../surveys/2002459.json' with { type: 'json' }
import house2003313 from '../surveys/2003313.json' with { type: 'json' }
import house2018226 from '../surveys/2018226.json' with { type: 'json' }
import house2097032 from '../surveys/2097032.json' with { type: 'json' }
import house2102052 from '../surveys/2102052.json' with { type: 'json' }
import house3000256 from '../surveys/3000256.json' with { type: 'json' }
import house3000350 from '../surveys/3000350.json' with { type: 'json' }
import house3001915 from '../surveys/3001915.json' with { type: 'json' }
import house3002009 from '../surveys/3002009.json' with { type: 'json' }
import house3002076 from '../surveys/3002076.json' with { type: 'json' }
import house3002558 from '../surveys/3002558.json' with { type: 'json' }
import house3008877 from '../surveys/3008877.json' with { type: 'json' }
import house3020373 from '../surveys/3020373.json' with { type: 'json' }
import house3024627 from '../surveys/3024627.json' with { type: 'json' }
import house3029628 from '../surveys/3029628.json' with { type: 'json' }
import house3029665 from '../surveys/3029665.json' with { type: 'json' }
import house3029670 from '../surveys/3029670.json' with { type: 'json' }
import house3029748 from '../surveys/3029748.json' with { type: 'json' }
import house3052609 from '../surveys/3052609.json' with { type: 'json' }
import house3053009 from '../surveys/3053009.json' with { type: 'json' }
import house3053020 from '../surveys/3053020.json' with { type: 'json' }
import house3056953 from '../surveys/3056953.json' with { type: 'json' }
import house3059154 from '../surveys/3059154.json' with { type: 'json' }
import house3064408 from '../surveys/3064408.json' with { type: 'json' }
import house3116871 from '../surveys/3116871.json' with { type: 'json' }
import house3117845 from '../surveys/3117845.json' with { type: 'json' }
import house3124536 from '../surveys/3124536.json' with { type: 'json' }
import house3146153 from '../surveys/3146153.json' with { type: 'json' }
import house3247005 from '../surveys/3247005.json' with { type: 'json' }
import house3259310 from '../surveys/3259310.json' with { type: 'json' }
import house3335288 from '../surveys/3335288.json' with { type: 'json' }
import house3335867 from '../surveys/3335867.json' with { type: 'json' }
import house3339260 from '../surveys/3339260.json' with { type: 'json' }
import house4000465 from '../surveys/4000465.json' with { type: 'json' }
import house4000698 from '../surveys/4000698.json' with { type: 'json' }
import house4001353 from '../surveys/4001353.json' with { type: 'json' }
import house4147452 from '../surveys/4147452.json' with { type: 'json' }
import house4208869 from '../surveys/4208869.json' with { type: 'json' }
import house4210048 from '../surveys/4210048.json' with { type: 'json' }
import house4215624 from '../surveys/4215624.json' with { type: 'json' }
import house4437132 from '../surveys/4437132.json' with { type: 'json' }
import house4438077 from '../surveys/4438077.json' with { type: 'json' }
import house4442434 from '../surveys/4442434.json' with { type: 'json' }
import house4448767 from '../surveys/4448767.json' with { type: 'json' }
import house4458851 from '../surveys/4458851.json' with { type: 'json' }
import house4464056 from '../surveys/4464056.json' with { type: 'json' }
import house4538714 from '../surveys/4538714.json' with { type: 'json' }
import house4539849 from '../surveys/4539849.json' with { type: 'json' }
import house5000063 from '../surveys/5000063.json' with { type: 'json' }
import house1000020 from '../surveys/1000020.json' with { type: 'json' }
import house1000025 from '../surveys/1000025.json' with { type: 'json' }
import house1000029 from '../surveys/1000029.json' with { type: 'json' }
import house1000042 from '../surveys/1000042.json' with { type: 'json' }
import house1000043 from '../surveys/1000043.json' with { type: 'json' }
import house1000807 from '../surveys/1000807.json' with { type: 'json' }
import house1000809 from '../surveys/1000809.json' with { type: 'json' }
import house1000810 from '../surveys/1000810.json' with { type: 'json' }
import house1000820 from '../surveys/1000820.json' with { type: 'json' }
import house1000821 from '../surveys/1000821.json' with { type: 'json' }
import house1000823 from '../surveys/1000823.json' with { type: 'json' }
import house1000824 from '../surveys/1000824.json' with { type: 'json' }
import house1000874 from '../surveys/1000874.json' with { type: 'json' }
import house1000876 from '../surveys/1000876.json' with { type: 'json' }
import house1001024 from '../surveys/1001024.json' with { type: 'json' }
import house1001025 from '../surveys/1001025.json' with { type: 'json' }
import house1001029 from '../surveys/1001029.json' with { type: 'json' }
import house1001031 from '../surveys/1001031.json' with { type: 'json' }
import house1001037 from '../surveys/1001037.json' with { type: 'json' }
import house1001060 from '../surveys/1001060.json' with { type: 'json' }
import house1001084 from '../surveys/1001084.json' with { type: 'json' }
import house1001108 from '../surveys/1001108.json' with { type: 'json' }
import house1001143 from '../surveys/1001143.json' with { type: 'json' }
import house1001227 from '../surveys/1001227.json' with { type: 'json' }
import house1001230 from '../surveys/1001230.json' with { type: 'json' }
import house1001237 from '../surveys/1001237.json' with { type: 'json' }
import house1001241 from '../surveys/1001241.json' with { type: 'json' }
import house1001242 from '../surveys/1001242.json' with { type: 'json' }
import house1001249 from '../surveys/1001249.json' with { type: 'json' }
import house1001280 from '../surveys/1001280.json' with { type: 'json' }
import house1001320 from '../surveys/1001320.json' with { type: 'json' }
import house1001354 from '../surveys/1001354.json' with { type: 'json' }
import house1001835 from '../surveys/1001835.json' with { type: 'json' }
import house1002288 from '../surveys/1002288.json' with { type: 'json' }
import house1003374 from '../surveys/1003374.json' with { type: 'json' }
import house1003388 from '../surveys/1003388.json' with { type: 'json' }
import house1006644 from '../surveys/1006644.json' with { type: 'json' }
import house1006818 from '../surveys/1006818.json' with { type: 'json' }
import house1006836 from '../surveys/1006836.json' with { type: 'json' }
import house1007378 from '../surveys/1007378.json' with { type: 'json' }
import house1008626 from '../surveys/1008626.json' with { type: 'json' }
import house1010379 from '../surveys/1010379.json' with { type: 'json' }
import house1011170 from '../surveys/1011170.json' with { type: 'json' }
import house1011698 from '../surveys/1011698.json' with { type: 'json' }
import house1012280 from '../surveys/1012280.json' with { type: 'json' }
import house1012311 from '../surveys/1012311.json' with { type: 'json' }
import house1013560 from '../surveys/1013560.json' with { type: 'json' }
import house1015177 from '../surveys/1015177.json' with { type: 'json' }
import house1015764 from '../surveys/1015764.json' with { type: 'json' }
import house1015937 from '../surveys/1015937.json' with { type: 'json' }
import house1016004 from '../surveys/1016004.json' with { type: 'json' }
import house1016063 from '../surveys/1016063.json' with { type: 'json' }
import house1016131 from '../surveys/1016131.json' with { type: 'json' }
import house1016304 from '../surveys/1016304.json' with { type: 'json' }
import house1016749 from '../surveys/1016749.json' with { type: 'json' }
import house1016880 from '../surveys/1016880.json' with { type: 'json' }
import house1017019 from '../surveys/1017019.json' with { type: 'json' }
import house1017084 from '../surveys/1017084.json' with { type: 'json' }
import house1017097 from '../surveys/1017097.json' with { type: 'json' }
import house1017124 from '../surveys/1017124.json' with { type: 'json' }
import house1017181 from '../surveys/1017181.json' with { type: 'json' }
import house1017594 from '../surveys/1017594.json' with { type: 'json' }
import house1017597 from '../surveys/1017597.json' with { type: 'json' }
import house1017602 from '../surveys/1017602.json' with { type: 'json' }
import house1018279 from '../surveys/1018279.json' with { type: 'json' }
import house1018895 from '../surveys/1018895.json' with { type: 'json' }
import house1019119 from '../surveys/1019119.json' with { type: 'json' }
import house1022577 from '../surveys/1022577.json' with { type: 'json' }
import house1022665 from '../surveys/1022665.json' with { type: 'json' }
import house1023163 from '../surveys/1023163.json' with { type: 'json' }
import house1024663 from '../surveys/1024663.json' with { type: 'json' }
import house1024737 from '../surveys/1024737.json' with { type: 'json' }
import house1024788 from '../surveys/1024788.json' with { type: 'json' }
import house1024795 from '../surveys/1024795.json' with { type: 'json' }
import house1024982 from '../surveys/1024982.json' with { type: 'json' }
import house1024993 from '../surveys/1024993.json' with { type: 'json' }
import house1030880 from '../surveys/1030880.json' with { type: 'json' }
import house1033718 from '../surveys/1033718.json' with { type: 'json' }
import house1034203 from '../surveys/1034203.json' with { type: 'json' }
import house1034207 from '../surveys/1034207.json' with { type: 'json' }
import house1034208 from '../surveys/1034208.json' with { type: 'json' }
import house1034215 from '../surveys/1034215.json' with { type: 'json' }
import house1034346 from '../surveys/1034346.json' with { type: 'json' }
import house1034517 from '../surveys/1034517.json' with { type: 'json' }
import house1034786 from '../surveys/1034786.json' with { type: 'json' }
import house1034827 from '../surveys/1034827.json' with { type: 'json' }
import house1035053 from '../surveys/1035053.json' with { type: 'json' }
import house1035404 from '../surveys/1035404.json' with { type: 'json' }
import house1035434 from '../surveys/1035434.json' with { type: 'json' }
import house1035712 from '../surveys/1035712.json' with { type: 'json' }
import house1035713 from '../surveys/1035713.json' with { type: 'json' }
import house1035780 from '../surveys/1035780.json' with { type: 'json' }
import house1035792 from '../surveys/1035792.json' with { type: 'json' }
import house1036061 from '../surveys/1036061.json' with { type: 'json' }
import house1036151 from '../surveys/1036151.json' with { type: 'json' }
import house1036224 from '../surveys/1036224.json' with { type: 'json' }
import house1036460 from '../surveys/1036460.json' with { type: 'json' }
import house1036890 from '../surveys/1036890.json' with { type: 'json' }
import house1037547 from '../surveys/1037547.json' with { type: 'json' }
import house1037988 from '../surveys/1037988.json' with { type: 'json' }
import house1037996 from '../surveys/1037996.json' with { type: 'json' }
import house1038577 from '../surveys/1038577.json' with { type: 'json' }
import house1043957 from '../surveys/1043957.json' with { type: 'json' }
import house1046670 from '../surveys/1046670.json' with { type: 'json' }
import house1046765 from '../surveys/1046765.json' with { type: 'json' }
import house1046842 from '../surveys/1046842.json' with { type: 'json' }
import house1047971 from '../surveys/1047971.json' with { type: 'json' }
import house1048902 from '../surveys/1048902.json' with { type: 'json' }
import house1056039 from '../surveys/1056039.json' with { type: 'json' }
import house1058803 from '../surveys/1058803.json' with { type: 'json' }
import house1059496 from '../surveys/1059496.json' with { type: 'json' }
import house1062235 from '../surveys/1062235.json' with { type: 'json' }
import house1062244 from '../surveys/1062244.json' with { type: 'json' }
import house1063531 from '../surveys/1063531.json' with { type: 'json' }
import house1064262 from '../surveys/1064262.json' with { type: 'json' }
import house1064361 from '../surveys/1064361.json' with { type: 'json' }
import house1069344 from '../surveys/1069344.json' with { type: 'json' }
import house1071438 from '../surveys/1071438.json' with { type: 'json' }
import house1072695 from '../surveys/1072695.json' with { type: 'json' }
import house1073539 from '../surveys/1073539.json' with { type: 'json' }
import house1074330 from '../surveys/1074330.json' with { type: 'json' }
import house1076265 from '../surveys/1076265.json' with { type: 'json' }
import house1076680 from '../surveys/1076680.json' with { type: 'json' }
import house1077403 from '../surveys/1077403.json' with { type: 'json' }
import house1077426 from '../surveys/1077426.json' with { type: 'json' }
import house1078940 from '../surveys/1078940.json' with { type: 'json' }
import house1079143 from '../surveys/1079143.json' with { type: 'json' }
import house1079146 from '../surveys/1079146.json' with { type: 'json' }
import house1079215 from '../surveys/1079215.json' with { type: 'json' }
import house1079216 from '../surveys/1079216.json' with { type: 'json' }
import house1079245 from '../surveys/1079245.json' with { type: 'json' }
import house1079992 from '../surveys/1079992.json' with { type: 'json' }
import house1080606 from '../surveys/1080606.json' with { type: 'json' }
import house1081059 from '../surveys/1081059.json' with { type: 'json' }
import house1081966 from '../surveys/1081966.json' with { type: 'json' }
import house1083094 from '../surveys/1083094.json' with { type: 'json' }
import house1083181 from '../surveys/1083181.json' with { type: 'json' }
import house1083247 from '../surveys/1083247.json' with { type: 'json' }
import house1083346 from '../surveys/1083346.json' with { type: 'json' }
import house1085950 from '../surveys/1085950.json' with { type: 'json' }
import house1085972 from '../surveys/1085972.json' with { type: 'json' }
import house1086164 from '../surveys/1086164.json' with { type: 'json' }
import house1087119 from '../surveys/1087119.json' with { type: 'json' }
import house1087152 from '../surveys/1087152.json' with { type: 'json' }
import house1087170 from '../surveys/1087170.json' with { type: 'json' }
import house1087184 from '../surveys/1087184.json' with { type: 'json' }
import house1088533 from '../surveys/1088533.json' with { type: 'json' }
import house1089746 from '../surveys/1089746.json' with { type: 'json' }
import house2002870 from '../surveys/2002870.json' with { type: 'json' }
import house2005755 from '../surveys/2005755.json' with { type: 'json' }
import house2014129 from '../surveys/2014129.json' with { type: 'json' }
import house2028890 from '../surveys/2028890.json' with { type: 'json' }
import house2098784 from '../surveys/2098784.json' with { type: 'json' }
import house2118170 from '../surveys/2118170.json' with { type: 'json' }
import house3000259 from '../surveys/3000259.json' with { type: 'json' }
import house3002108 from '../surveys/3002108.json' with { type: 'json' }
import house3021055 from '../surveys/3021055.json' with { type: 'json' }
import house3026500 from '../surveys/3026500.json' with { type: 'json' }
import house3026581 from '../surveys/3026581.json' with { type: 'json' }
import house3061568 from '../surveys/3061568.json' with { type: 'json' }
import house3071480 from '../surveys/3071480.json' with { type: 'json' }
import house3250346 from '../surveys/3250346.json' with { type: 'json' }
import house3319505 from '../surveys/3319505.json' with { type: 'json' }
import house3385667 from '../surveys/3385667.json' with { type: 'json' }
import house3397012 from '../surveys/3397012.json' with { type: 'json' }
import house3398591 from '../surveys/3398591.json' with { type: 'json' }
import house4079979 from '../surveys/4079979.json' with { type: 'json' }
import house4112147 from '../surveys/4112147.json' with { type: 'json' }
import house4430341 from '../surveys/4430341.json' with { type: 'json' }
import house5000187 from '../surveys/5000187.json' with { type: 'json' }
import house1001100 from '../surveys/1001100.json' with { type: 'json' }
import house1005602 from '../surveys/1005602.json' with { type: 'json' }
import house1009433 from '../surveys/1009433.json' with { type: 'json' }
import house1017089 from '../surveys/1017089.json' with { type: 'json' }
import house1019100 from '../surveys/1019100.json' with { type: 'json' }
import house1034035 from '../surveys/1034035.json' with { type: 'json' }
import house1034221 from '../surveys/1034221.json' with { type: 'json' }
import house1036205 from '../surveys/1036205.json' with { type: 'json' }
import house1043990 from '../surveys/1043990.json' with { type: 'json' }
import house1051479 from '../surveys/1051479.json' with { type: 'json' }
import house1076192 from '../surveys/1076192.json' with { type: 'json' }
import house1083136 from '../surveys/1083136.json' with { type: 'json' }
import house1087469 from '../surveys/1087469.json' with { type: 'json' }
import house1000828 from '../surveys/1000828.json' with { type: 'json' }
import house1001674 from '../surveys/1001674.json' with { type: 'json' }
import house1001905 from '../surveys/1001905.json' with { type: 'json' }
import house1004990 from '../surveys/1004990.json' with { type: 'json' }
import house1014951 from '../surveys/1014951.json' with { type: 'json' }
import house1015277 from '../surveys/1015277.json' with { type: 'json' }
import house1035778 from '../surveys/1035778.json' with { type: 'json' }
import house1036082 from '../surveys/1036082.json' with { type: 'json' }
import house1036465 from '../surveys/1036465.json' with { type: 'json' }
import house1080939 from '../surveys/1080939.json' with { type: 'json' }
import house1087537 from '../surveys/1087537.json' with { type: 'json' }
import house1087769 from '../surveys/1087769.json' with { type: 'json' }
import house1087954 from '../surveys/1087954.json' with { type: 'json' }
import house4039452 from '../surveys/4039452.json' with { type: 'json' }
import house1001047 from '../surveys/1001047.json' with { type: 'json' }
import house1003778 from '../surveys/1003778.json' with { type: 'json' }
import house1008423 from '../surveys/1008423.json' with { type: 'json' }
import house1015700 from '../surveys/1015700.json' with { type: 'json' }
import house1018103 from '../surveys/1018103.json' with { type: 'json' }
import house1019520 from '../surveys/1019520.json' with { type: 'json' }
import house1034796 from '../surveys/1034796.json' with { type: 'json' }
import house1035462 from '../surveys/1035462.json' with { type: 'json' }
import house1039787 from '../surveys/1039787.json' with { type: 'json' }
import house1048696 from '../surveys/1048696.json' with { type: 'json' }
import house1081886 from '../surveys/1081886.json' with { type: 'json' }
import house2000493 from '../surveys/2000493.json' with { type: 'json' }
import house3337157 from '../surveys/3337157.json' with { type: 'json' }
import house1001004 from '../surveys/1001004.json' with { type: 'json' }
import house1007207 from '../surveys/1007207.json' with { type: 'json' }
import house1015393 from '../surveys/1015393.json' with { type: 'json' }
import house1017016 from '../surveys/1017016.json' with { type: 'json' }
import house1035728 from '../surveys/1035728.json' with { type: 'json' }
import house1057375 from '../surveys/1057375.json' with { type: 'json' }
import house1079153 from '../surveys/1079153.json' with { type: 'json' }
import house1080959 from '../surveys/1080959.json' with { type: 'json' }
import house2012406 from '../surveys/2012406.json' with { type: 'json' }
import house2013545 from '../surveys/2013545.json' with { type: 'json' }
import house2082433 from '../surveys/2082433.json' with { type: 'json' }
import house3001084 from '../surveys/3001084.json' with { type: 'json' }
import house3057479 from '../surveys/3057479.json' with { type: 'json' }
import house3059187 from '../surveys/3059187.json' with { type: 'json' }
import house3396582 from '../surveys/3396582.json' with { type: 'json' }
import house4005016 from '../surveys/4005016.json' with { type: 'json' }
import house1000808 from '../surveys/1000808.json' with { type: 'json' }
import house1016130 from '../surveys/1016130.json' with { type: 'json' }
import house1041224 from '../surveys/1041224.json' with { type: 'json' }
import house1077229 from '../surveys/1077229.json' with { type: 'json' }
import house1079877 from '../surveys/1079877.json' with { type: 'json' }
import house1080930 from '../surveys/1080930.json' with { type: 'json' }
import house4436691 from '../surveys/4436691.json' with { type: 'json' }
import house1007253 from '../surveys/1007253.json' with { type: 'json' }
import house1013720 from '../surveys/1013720.json' with { type: 'json' }
import house1015385 from '../surveys/1015385.json' with { type: 'json' }
import house1015386 from '../surveys/1015386.json' with { type: 'json' }
import house1015387 from '../surveys/1015387.json' with { type: 'json' }
import house1019795 from '../surveys/1019795.json' with { type: 'json' }
import house1019942 from '../surveys/1019942.json' with { type: 'json' }
import house1019944 from '../surveys/1019944.json' with { type: 'json' }
import house1038002 from '../surveys/1038002.json' with { type: 'json' }
import house1038003 from '../surveys/1038003.json' with { type: 'json' }
import house1046764 from '../surveys/1046764.json' with { type: 'json' }
import house1046986 from '../surveys/1046986.json' with { type: 'json' }
import house1057277 from '../surveys/1057277.json' with { type: 'json' }
import house1079928 from '../surveys/1079928.json' with { type: 'json' }
import house1087558 from '../surveys/1087558.json' with { type: 'json' }
import house3002221 from '../surveys/3002221.json' with { type: 'json' }
import house3002327 from '../surveys/3002327.json' with { type: 'json' }
import house1009860 from '../surveys/1009860.json' with { type: 'json' }
import house4043494 from '../surveys/4043494.json' with { type: 'json' }
import house5042188 from '../surveys/5042188.json' with { type: 'json' }
import house1009847 from '../surveys/1009847.json' with { type: 'json' }
import house1009848 from '../surveys/1009848.json' with { type: 'json' }
import house1009830 from '../surveys/1009830.json' with { type: 'json' }
import house3001785 from '../surveys/3001785.json' with { type: 'json' }
import house1009862 from '../surveys/1009862.json' with { type: 'json' }
import house3001784 from '../surveys/3001784.json' with { type: 'json' }
import house3001782 from '../surveys/3001782.json' with { type: 'json' }
import house3001980 from '../surveys/3001980.json' with { type: 'json' }
import house3001783 from '../surveys/3001783.json' with { type: 'json' }
import house2000228 from '../surveys/2000228.json' with { type: 'json' }
import house5000820 from '../surveys/5000820.json' with { type: 'json' }
import house2000229 from '../surveys/2000229.json' with { type: 'json' }
import house5000494 from '../surveys/5000494.json' with { type: 'json' }
import latimer from '../surveys/4538072.json' with { type: 'json' }
import edenwald from '../surveys/2066596.json' with { type: 'json' }
import lighthouse from '../surveys/5157462.json' with { type: 'json' }
import licLibrary from '../surveys/4463561.json' with { type: 'json' }
import conference from '../surveys/5087656.json' with { type: 'json' }
import lefferts from '../surveys/3347228.json' with { type: 'json' }
import tredwell from '../surveys/1008785.json' with { type: 'json' }
import keeper from '../surveys/2018218.json' with { type: 'json' }
import woodrow from '../surveys/5079725.json' with { type: 'json' }

const read = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
// Keys identify the neighboring tile and the repeated BIN, not the owner tile.
const bufferCounts = new Map([
  ['4825,6156/1046764', 1],
  ['4823,6160/1079153', 1],
  ['4833,6152/2082433', 1],
  ['4823,6165/3396582', 2],
  ['4827,6157/4005016', 1],
  ['4824,6159/1001674', 1],
  ['4824,6159/1001905', 1],
  ['4825,6156/1036082', 1],
  ['4824,6157/1034221', 1],
  ['4824,6160/1001143', 1],
  ['4823,6160/1001320', 1],
  ['4823,6159/1002288', 1],
  ['4824,6158/1006818', 1],
  ['4824,6159/1006836', 1],
  ['4823,6158/1011170', 1],
  ['4824,6158/1011698', 1],
  ['4825,6158/1017019', 1],
  ['4824,6157/1017084', 1],
  ['4825,6157/1017084', 1],
  ['4825,6158/1017084', 1],
  ['4825,6157/1017124', 1],
  ['4824,6157/1017602', 1],
  ['4825,6158/1018279', 1],
  ['4825,6158/1018895', 1],
  ['4824,6155/1030880', 1],
  ['4824,6155/1033718', 1],
  ['4825,6157/1034203', 1],
  ['4824,6157/1034215', 1],
  ['4825,6156/1046670', 1],
  ['4825,6156/1046765', 1],
  ['4826,6155/1046842', 1],
  ['4826,6156/1047971', 1],
  ['4826,6156/1048902', 1],
  ['4826,6154/1056039', 1],
  ['4826,6154/1058803', 1],
  ['4826,6154/1059496', 1],
  ['4826,6152/1062235', 1],
  ['4826,6153/1062244', 1],
  ['4826,6152/1063531', 1],
  ['4826,6151/1064361', 1],
  ['4827,6154/1074330', 1],
  ['4826,6154/1076680', 1],
  ['4823,6159/1077426', 1],
  ['4823,6159/1079146', 1],
  ['4823,6160/1079215', 1],
  ['4823,6160/1079216', 1],
  ['4825,6157/1081059', 1],
  ['4824,6159/1081966', 1],
  ['4827,6152/2002870', 1],
  ['4829,6153/2005755', 1],
  ['4828,6151/2014129', 1],
  ['4825,6163/3026500', 1],
  ['4825,6163/3026581', 1],
  ['4826,6160/3071480', 1],
  ['4824,6160/3250346', 1],
  ['4824,6167/3385667', 1],
  ['4831,6159/4079979', 3],
  ['4831,6157/4112147', 1],
  ['4832,6156/4430341', 1],
])

function checkBuffer(g, original, first, end, count) {
  assert.ok(count > 0)
  assert.equal(first + count, end)
  for (const illustrated of [true, false, true]) {
    applySelection(g, null, null, illustrated)
    const expected = original.slice(first, end)
    if (illustrated) expected.fill(0)
    assert.deepEqual(g.index.array.slice(first, end), expected)
  }
}

const sites = new Map([
  [house1006785, 'bin-1006785'],
  [house1013717, 'bin-1013717'],
  [house1014131, 'bin-1014131'],
  [house1019827, 'bin-1019827'],
  [house1026377, 'bin-1026377'],
  [house1034834, 'bin-1034834'],
  [house1034842, 'bin-1034842'],
  [house1035417, 'bin-1035417'],
  [house1036492, 'bin-1036492'],
  [house1044768, 'bin-1044768'],
  [house1047079, 'bin-1047079'],
  [house1047422, 'bin-1047422'],
  [house1064455, 'bin-1064455'],
  [house1064497, 'bin-1064497'],
  [house1073036, 'bin-1073036'],
  [house1083198, 'bin-1083198'],
  [house2007870, 'bin-2007870'],
  [house2009573, 'bin-2009573'],
  [house2015263, 'bin-2015263'],
  [house2018252, 'bin-2018252'],
  [house2019288, 'bin-2019288'],
  [house2021838, 'bin-2021838'],
  [house2025381, 'bin-2025381'],
  [house2053752, 'bin-2053752'],
  [house3004925, 'bin-3004925'],
  [house3022105, 'bin-3022105'],
  [house3040218, 'bin-3040218'],
  [house3057833, 'bin-3057833'],
  [house3058185, 'bin-3058185'],
  [house3062158, 'bin-3062158'],
  [house3071366, 'bin-3071366'],
  [house3104423, 'bin-3104423'],
  [house3118362, 'bin-3118362'],
  [house3190442, 'bin-3190442'],
  [house3207285, 'bin-3207285'],
  [house3348863, 'bin-3348863'],
  [house4003522, 'bin-4003522'],
  [house4006862, 'bin-4006862'],
  [house4079228, 'bin-4079228'],
  [house4112345, 'bin-4112345'],
  [house4168433, 'bin-4168433'],
  [house4168474, 'bin-4168474'],
  [house4437193, 'bin-4437193'],
  [house4444054, 'bin-4444054'],
  [house5082852, 'bin-5082852'],
  [house5083022, 'bin-5083022'],
  [house5106984, 'bin-5106984'],
  [house5107516, 'bin-5107516'],
  [house1000866, 'bin-1000866'],
  [house1001110, 'bin-1001110'],
  [house1001233, 'bin-1001233'],
  [house1001238, 'bin-1001238'],
  [house1001655, 'bin-1001655'],
  [house1003065, 'bin-1003065'],
  [house1003919, 'bin-1003919'],
  [house1004283, 'bin-1004283'],
  [house1005808, 'bin-1005808'],
  [house1007397, 'bin-1007397'],
  [house1007585, 'bin-1007585'],
  [house1007810, 'bin-1007810'],
  [house1008082, 'bin-1008082'],
  [house1008298, 'bin-1008298'],
  [house1008983, 'bin-1008983'],
  [house1009577, 'bin-1009577'],
  [house1009739, 'bin-1009739'],
  [house1010252, 'bin-1010252'],
  [house1012281, 'bin-1012281'],
  [house1012319, 'bin-1012319'],
  [house1012876, 'bin-1012876'],
  [house1013557, 'bin-1013557'],
  [house1013721, 'bin-1013721'],
  [house1014018, 'bin-1014018'],
  [house1014970, 'bin-1014970'],
  [house1015246, 'bin-1015246'],
  [house1015388, 'bin-1015388'],
  [house1019943, 'bin-1019943'],
  [house1025091, 'bin-1025091'],
  [house1032564, 'bin-1032564'],
  [house1033646, 'bin-1033646'],
  [house1034795, 'bin-1034795'],
  [house1034798, 'bin-1034798'],
  [house1035433, 'bin-1035433'],
  [house1035736, 'bin-1035736'],
  [house1038224, 'bin-1038224'],
  [house1038908, 'bin-1038908'],
  [house1044180, 'bin-1044180'],
  [house1044191, 'bin-1044191'],
  [house1047080, 'bin-1047080'],
  [house1047927, 'bin-1047927'],
  [house1048645, 'bin-1048645'],
  [house1055236, 'bin-1055236'],
  [house1057276, 'bin-1057276'],
  [house1061250, 'bin-1061250'],
  [house1078965, 'bin-1078965'],
  [house1079026, 'bin-1079026'],
  [house1082079, 'bin-1082079'],
  [house1083910, 'bin-1083910'],
  [house1084189, 'bin-1084189'],
  [house2002893, 'bin-2002893'],
  [house2005751, 'bin-2005751'],
  [house2007587, 'bin-2007587'],
  [house2012219, 'bin-2012219'],
  [house2042960, 'bin-2042960'],
  [house2057020, 'bin-2057020'],
  [house2063175, 'bin-2063175'],
  [house2067131, 'bin-2067131'],
  [house2082401, 'bin-2082401'],
  [house2097100, 'bin-2097100'],
  [house2114843, 'bin-2114843'],
  [house3001891, 'bin-3001891'],
  [house3001917, 'bin-3001917'],
  [house3002006, 'bin-3002006'],
  [house3002010, 'bin-3002010'],
  [house3029501, 'bin-3029501'],
  [house3045224, 'bin-3045224'],
  [house3046408, 'bin-3046408'],
  [house3055034, 'bin-3055034'],
  [house3055341, 'bin-3055341'],
  [house3055495, 'bin-3055495'],
  [house3057384, 'bin-3057384'],
  [house3058036, 'bin-3058036'],
  [house3063566, 'bin-3063566'],
  [house3073751, 'bin-3073751'],
  [house3108829, 'bin-3108829'],
  [house3137508, 'bin-3137508'],
  [house3164290, 'bin-3164290'],
  [house3170991, 'bin-3170991'],
  [house3217044, 'bin-3217044'],
  [house3240121, 'bin-3240121'],
  [house3244270, 'bin-3244270'],
  [house3253001, 'bin-3253001'],
  [house3330611, 'bin-3330611'],
  [house3398190, 'bin-3398190'],
  [house4004505, 'bin-4004505'],
  [house4031256, 'bin-4031256'],
  [house4060683, 'bin-4060683'],
  [house4081481, 'bin-4081481'],
  [house4113403, 'bin-4113403'],
  [house4113540, 'bin-4113540'],
  [house4131148, 'bin-4131148'],
  [house4208845, 'bin-4208845'],
  [house4437128, 'bin-4437128'],
  [house4437355, 'bin-4437355'],
  [house4438667, 'bin-4438667'],
  [house4439752, 'bin-4439752'],
  [house5008392, 'bin-5008392'],
  [house5095332, 'bin-5095332'],
  [house1000019, 'bin-1000019'],
  [house1000827, 'bin-1000827'],
  [house1001013, 'bin-1001013'],
  [house1001363, 'bin-1001363'],
  [house1001632, 'bin-1001632'],
  [house1001675, 'bin-1001675'],
  [house1001871, 'bin-1001871'],
  [house1001964, 'bin-1001964'],
  [house1002347, 'bin-1002347'],
  [house1002648, 'bin-1002648'],
  [house1003077, 'bin-1003077'],
  [house1003301, 'bin-1003301'],
  [house1003424, 'bin-1003424'],
  [house1003567, 'bin-1003567'],
  [house1005465, 'bin-1005465'],
  [house1005912, 'bin-1005912'],
  [house1006616, 'bin-1006616'],
  [house1006642, 'bin-1006642'],
  [house1007227, 'bin-1007227'],
  [house1007252, 'bin-1007252'],
  [house1008002, 'bin-1008002'],
  [house1008046, 'bin-1008046'],
  [house1008509, 'bin-1008509'],
  [house1008788, 'bin-1008788'],
  [house1009118, 'bin-1009118'],
  [house1009540, 'bin-1009540'],
  [house1009582, 'bin-1009582'],
  [house1015759, 'bin-1015759'],
  [house1016085, 'bin-1016085'],
  [house1016184, 'bin-1016184'],
  [house1017198, 'bin-1017198'],
  [house1017208, 'bin-1017208'],
  [house1017991, 'bin-1017991'],
  [house1018003, 'bin-1018003'],
  [house1019078, 'bin-1019078'],
  [house1019495, 'bin-1019495'],
  [house1019876, 'bin-1019876'],
  [house1022052, 'bin-1022052'],
  [house1022552, 'bin-1022552'],
  [house1025013, 'bin-1025013'],
  [house1031642, 'bin-1031642'],
  [house1032188, 'bin-1032188'],
  [house1032497, 'bin-1032497'],
  [house1032623, 'bin-1032623'],
  [house1032652, 'bin-1032652'],
  [house1032754, 'bin-1032754'],
  [house1032758, 'bin-1032758'],
  [house1033199, 'bin-1033199'],
  [house1033290, 'bin-1033290'],
  [house1033904, 'bin-1033904'],
  [house1034085, 'bin-1034085'],
  [house1034114, 'bin-1034114'],
  [house1034797, 'bin-1034797'],
  [house1034799, 'bin-1034799'],
  [house1034835, 'bin-1034835'],
  [house1035743, 'bin-1035743'],
  [house1036163, 'bin-1036163'],
  [house1036488, 'bin-1036488'],
  [house1038672, 'bin-1038672'],
  [house1039815, 'bin-1039815'],
  [house1043838, 'bin-1043838'],
  [house1043976, 'bin-1043976'],
  [house1046823, 'bin-1046823'],
  [house1046973, 'bin-1046973'],
  [house1046979, 'bin-1046979'],
  [house1046985, 'bin-1046985'],
  [house1047011, 'bin-1047011'],
  [house1047012, 'bin-1047012'],
  [house1047024, 'bin-1047024'],
  [house1047437, 'bin-1047437'],
  [house1047698, 'bin-1047698'],
  [house1047699, 'bin-1047699'],
  [house1048402, 'bin-1048402'],
  [house1049964, 'bin-1049964'],
  [house1051438, 'bin-1051438'],
  [house1051440, 'bin-1051440'],
  [house1051499, 'bin-1051499'],
  [house1051699, 'bin-1051699'],
  [house1053152, 'bin-1053152'],
  [house1054123, 'bin-1054123'],
  [house1055048, 'bin-1055048'],
  [house1055257, 'bin-1055257'],
  [house1055907, 'bin-1055907'],
  [house1057093, 'bin-1057093'],
  [house1057095, 'bin-1057095'],
  [house1057146, 'bin-1057146'],
  [house1057150, 'bin-1057150'],
  [house1057225, 'bin-1057225'],
  [house1057367, 'bin-1057367'],
  [house1057928, 'bin-1057928'],
  [house1058350, 'bin-1058350'],
  [house1058818, 'bin-1058818'],
  [house1059551, 'bin-1059551'],
  [house1060013, 'bin-1060013'],
  [house1060283, 'bin-1060283'],
  [house1060987, 'bin-1060987'],
  [house1062894, 'bin-1062894'],
  [house1063249, 'bin-1063249'],
  [house1064328, 'bin-1064328'],
  [house1067571, 'bin-1067571'],
  [house1073031, 'bin-1073031'],
  [house1073877, 'bin-1073877'],
  [house1074157, 'bin-1074157'],
  [house1075642, 'bin-1075642'],
  [house1076761, 'bin-1076761'],
  [house1076762, 'bin-1076762'],
  [house1078948, 'bin-1078948'],
  [house1079661, 'bin-1079661'],
  [house1080084, 'bin-1080084'],
  [house1080803, 'bin-1080803'],
  [house1081239, 'bin-1081239'],
  [house1081274, 'bin-1081274'],
  [house1081331, 'bin-1081331'],
  [house1081823, 'bin-1081823'],
  [house1081864, 'bin-1081864'],
  [house1082164, 'bin-1082164'],
  [house1082165, 'bin-1082165'],
  [house1082499, 'bin-1082499'],
  [house1083200, 'bin-1083200'],
  [house1083301, 'bin-1083301'],
  [house1083731, 'bin-1083731'],
  [house1083874, 'bin-1083874'],
  [house1084034, 'bin-1084034'],
  [house1084075, 'bin-1084075'],
  [house1084846, 'bin-1084846'],
  [house1087257, 'bin-1087257'],
  [house1087525, 'bin-1087525'],
  [house1087907, 'bin-1087907'],
  [house2000081, 'bin-2000081'],
  [house2004684, 'bin-2004684'],
  [house2019742, 'bin-2019742'],
  [house2043514, 'bin-2043514'],
  [house2047231, 'bin-2047231'],
  [house2057862, 'bin-2057862'],
  [house2083193, 'bin-2083193'],
  [house2083195, 'bin-2083195'],
  [house2084600, 'bin-2084600'],
  [house2086089, 'bin-2086089'],
  [house2086849, 'bin-2086849'],
  [house2096415, 'bin-2096415'],
  [house2096911, 'bin-2096911'],
  [house2097352, 'bin-2097352'],
  [house2097446, 'bin-2097446'],
  [house2114529, 'bin-2114529'],
  [house2116006, 'bin-2116006'],
  [house3000261, 'bin-3000261'],
  [house3000324, 'bin-3000324'],
  [house3000543, 'bin-3000543'],
  [house3000575, 'bin-3000575'],
  [house3001642, 'bin-3001642'],
  [house3004798, 'bin-3004798'],
  [house3010833, 'bin-3010833'],
  [house3018376, 'bin-3018376'],
  [house3019495, 'bin-3019495'],
  [house3022144, 'bin-3022144'],
  [house3029636, 'bin-3029636'],
  [house3031049, 'bin-3031049'],
  [house3033033, 'bin-3033033'],
  [house3033058, 'bin-3033058'],
  [house3043654, 'bin-3043654'],
  [house3047351, 'bin-3047351'],
  [house3054908, 'bin-3054908'],
  [house3055373, 'bin-3055373'],
  [house3057491, 'bin-3057491'],
  [house3059185, 'bin-3059185'],
  [house3064901, 'bin-3064901'],
  [house3115676, 'bin-3115676'],
  [house3118485, 'bin-3118485'],
  [house3134492, 'bin-3134492'],
  [house3182645, 'bin-3182645'],
  [house3208316, 'bin-3208316'],
  [house3219819, 'bin-3219819'],
  [house3329063, 'bin-3329063'],
  [house3329154, 'bin-3329154'],
  [house3329465, 'bin-3329465'],
  [house3330521, 'bin-3330521'],
  [house3332518, 'bin-3332518'],
  [house3335929, 'bin-3335929'],
  [house3336006, 'bin-3336006'],
  [house3381924, 'bin-3381924'],
  [house3395389, 'bin-3395389'],
  [house4009594, 'bin-4009594'],
  [house4015673, 'bin-4015673'],
  [house4016337, 'bin-4016337'],
  [house4144493, 'bin-4144493'],
  [house4193437, 'bin-4193437'],
  [house4315254, 'bin-4315254'],
  [house4436902, 'bin-4436902'],
  [house4540097, 'bin-4540097'],
  [house5004569, 'bin-5004569'],
  [house5010721, 'bin-5010721'],
  [house5013545, 'bin-5013545'],
  [house5037353, 'bin-5037353'],
  [house5042117, 'bin-5042117'],
  [house5086916, 'bin-5086916'],
  [house5095191, 'bin-5095191'],
  [house5113291, 'bin-5113291'],
  [house5161873, 'bin-5161873'],
  [house1000061, 'bin-1000061'],
  [house1000812, 'bin-1000812'],
  [house1000829, 'bin-1000829'],
  [house1000835, 'bin-1000835'],
  [house1000859, 'bin-1000859'],
  [house1001009, 'bin-1001009'],
  [house1001012, 'bin-1001012'],
  [house1001064, 'bin-1001064'],
  [house1001235, 'bin-1001235'],
  [house1001355, 'bin-1001355'],
  [house1001422, 'bin-1001422'],
  [house1001591, 'bin-1001591'],
  [house1001678, 'bin-1001678'],
  [house1001885, 'bin-1001885'],
  [house1001967, 'bin-1001967'],
  [house1003224, 'bin-1003224'],
  [house1004263, 'bin-1004263'],
  [house1004784, 'bin-1004784'],
  [house1006311, 'bin-1006311'],
  [house1006952, 'bin-1006952'],
  [house1007941, 'bin-1007941'],
  [house1008240, 'bin-1008240'],
  [house1008454, 'bin-1008454'],
  [house1008491, 'bin-1008491'],
  [house1008662, 'bin-1008662'],
  [house1008774, 'bin-1008774'],
  [house1008823, 'bin-1008823'],
  [house1008831, 'bin-1008831'],
  [house1008847, 'bin-1008847'],
  [house1009722, 'bin-1009722'],
  [house1010699, 'bin-1010699'],
  [house1011151, 'bin-1011151'],
  [house1011691, 'bin-1011691'],
  [house1014235, 'bin-1014235'],
  [house1015150, 'bin-1015150'],
  [house1015316, 'bin-1015316'],
  [house1015530, 'bin-1015530'],
  [house1015575, 'bin-1015575'],
  [house1015650, 'bin-1015650'],
  [house1015900, 'bin-1015900'],
  [house1016041, 'bin-1016041'],
  [house1016055, 'bin-1016055'],
  [house1016064, 'bin-1016064'],
  [house1016240, 'bin-1016240'],
  [house1016921, 'bin-1016921'],
  [house1016926, 'bin-1016926'],
  [house1017839, 'bin-1017839'],
  [house1018039, 'bin-1018039'],
  [house1019118, 'bin-1019118'],
  [house1020079, 'bin-1020079'],
  [house1020152, 'bin-1020152'],
  [house1022679, 'bin-1022679'],
  [house1024651, 'bin-1024651'],
  [house1024685, 'bin-1024685'],
  [house1024708, 'bin-1024708'],
  [house1024709, 'bin-1024709'],
  [house1024712, 'bin-1024712'],
  [house1024715, 'bin-1024715'],
  [house1024717, 'bin-1024717'],
  [house1024728, 'bin-1024728'],
  [house1024739, 'bin-1024739'],
  [house1024753, 'bin-1024753'],
  [house1024755, 'bin-1024755'],
  [house1024762, 'bin-1024762'],
  [house1024772, 'bin-1024772'],
  [house1024783, 'bin-1024783'],
  [house1024792, 'bin-1024792'],
  [house1024793, 'bin-1024793'],
  [house1024820, 'bin-1024820'],
  [house1025009, 'bin-1025009'],
  [house1030262, 'bin-1030262'],
  [house1031141, 'bin-1031141'],
  [house1031230, 'bin-1031230'],
  [house1031370, 'bin-1031370'],
  [house1031371, 'bin-1031371'],
  [house1031645, 'bin-1031645'],
  [house1032193, 'bin-1032193'],
  [house1033195, 'bin-1033195'],
  [house1033308, 'bin-1033308'],
  [house1033929, 'bin-1033929'],
  [house1033933, 'bin-1033933'],
  [house1034200, 'bin-1034200'],
  [house1034213, 'bin-1034213'],
  [house1034223, 'bin-1034223'],
  [house1034531, 'bin-1034531'],
  [house1035420, 'bin-1035420'],
  [house1035460, 'bin-1035460'],
  [house1035710, 'bin-1035710'],
  [house1038032, 'bin-1038032'],
  [house1038659, 'bin-1038659'],
  [house1039660, 'bin-1039660'],
  [house1043977, 'bin-1043977'],
  [house1043992, 'bin-1043992'],
  [house1046926, 'bin-1046926'],
  [house1046977, 'bin-1046977'],
  [house1046984, 'bin-1046984'],
  [house1047074, 'bin-1047074'],
  [house1047101, 'bin-1047101'],
  [house1047486, 'bin-1047486'],
  [house1047509, 'bin-1047509'],
  [house1047595, 'bin-1047595'],
  [house1048792, 'bin-1048792'],
  [house1051394, 'bin-1051394'],
  [house1052012, 'bin-1052012'],
  [house1052335, 'bin-1052335'],
  [house1056607, 'bin-1056607'],
  [house1056719, 'bin-1056719'],
  [house1057054, 'bin-1057054'],
  [house1057065, 'bin-1057065'],
  [house1057186, 'bin-1057186'],
  [house1057187, 'bin-1057187'],
  [house1057188, 'bin-1057188'],
  [house1057312, 'bin-1057312'],
  [house1057331, 'bin-1057331'],
  [house1057372, 'bin-1057372'],
  [house1058250, 'bin-1058250'],
  [house1058276, 'bin-1058276'],
  [house1059332, 'bin-1059332'],
  [house1059835, 'bin-1059835'],
  [house1063096, 'bin-1063096'],
  [house1063381, 'bin-1063381'],
  [house1063403, 'bin-1063403'],
  [house1066992, 'bin-1066992'],
  [house1076254, 'bin-1076254'],
  [house1076316, 'bin-1076316'],
  [house1078701, 'bin-1078701'],
  [house1080669, 'bin-1080669'],
  [house1080677, 'bin-1080677'],
  [house1080841, 'bin-1080841'],
  [house1080842, 'bin-1080842'],
  [house1081578, 'bin-1081578'],
  [house1081602, 'bin-1081602'],
  [house1082351, 'bin-1082351'],
  [house1082757, 'bin-1082757'],
  [house1084464, 'bin-1084464'],
  [house1086188, 'bin-1086188'],
  [house1087066, 'bin-1087066'],
  [house1087728, 'bin-1087728'],
  [house1087756, 'bin-1087756'],
  [house1088405, 'bin-1088405'],
  [house1088447, 'bin-1088447'],
  [house1088760, 'bin-1088760'],
  [house1089271, 'bin-1089271'],
  [house2000677, 'bin-2000677'],
  [house2002459, 'bin-2002459'],
  [house2003313, 'bin-2003313'],
  [house2018226, 'bin-2018226'],
  [house2097032, 'bin-2097032'],
  [house2102052, 'bin-2102052'],
  [house3000256, 'bin-3000256'],
  [house3000350, 'bin-3000350'],
  [house3001915, 'bin-3001915'],
  [house3002009, 'bin-3002009'],
  [house3002076, 'bin-3002076'],
  [house3002558, 'bin-3002558'],
  [house3008877, 'bin-3008877'],
  [house3020373, 'bin-3020373'],
  [house3024627, 'bin-3024627'],
  [house3029628, 'bin-3029628'],
  [house3029665, 'bin-3029665'],
  [house3029670, 'bin-3029670'],
  [house3029748, 'bin-3029748'],
  [house3052609, 'bin-3052609'],
  [house3053009, 'bin-3053009'],
  [house3053020, 'bin-3053020'],
  [house3056953, 'bin-3056953'],
  [house3059154, 'bin-3059154'],
  [house3064408, 'bin-3064408'],
  [house3116871, 'bin-3116871'],
  [house3117845, 'bin-3117845'],
  [house3124536, 'bin-3124536'],
  [house3146153, 'bin-3146153'],
  [house3247005, 'bin-3247005'],
  [house3259310, 'bin-3259310'],
  [house3335288, 'bin-3335288'],
  [house3335867, 'bin-3335867'],
  [house3339260, 'bin-3339260'],
  [house4000465, 'bin-4000465'],
  [house4000698, 'bin-4000698'],
  [house4001353, 'bin-4001353'],
  [house4147452, 'bin-4147452'],
  [house4208869, 'bin-4208869'],
  [house4210048, 'bin-4210048'],
  [house4215624, 'bin-4215624'],
  [house4437132, 'bin-4437132'],
  [house4438077, 'bin-4438077'],
  [house4442434, 'bin-4442434'],
  [house4448767, 'bin-4448767'],
  [house4458851, 'bin-4458851'],
  [house4464056, 'bin-4464056'],
  [house4538714, 'bin-4538714'],
  [house4539849, 'bin-4539849'],
  [house5000063, 'bin-5000063'],
  [house1000020, 'bin-1000020'],
  [house1000025, 'bin-1000025'],
  [house1000029, 'bin-1000029'],
  [house1000042, 'bin-1000042'],
  [house1000043, 'bin-1000043'],
  [house1000807, 'bin-1000807'],
  [house1000809, 'bin-1000809'],
  [house1000810, 'bin-1000810'],
  [house1000820, 'bin-1000820'],
  [house1000821, 'bin-1000821'],
  [house1000823, 'bin-1000823'],
  [house1000824, 'bin-1000824'],
  [house1000874, 'bin-1000874'],
  [house1000876, 'bin-1000876'],
  [house1001024, 'bin-1001024'],
  [house1001025, 'bin-1001025'],
  [house1001029, 'bin-1001029'],
  [house1001031, 'bin-1001031'],
  [house1001037, 'bin-1001037'],
  [house1001060, 'bin-1001060'],
  [house1001084, 'bin-1001084'],
  [house1001108, 'bin-1001108'],
  [house1001143, 'bin-1001143'],
  [house1001227, 'bin-1001227'],
  [house1001230, 'bin-1001230'],
  [house1001237, 'bin-1001237'],
  [house1001241, 'bin-1001241'],
  [house1001242, 'bin-1001242'],
  [house1001249, 'bin-1001249'],
  [house1001280, 'bin-1001280'],
  [house1001320, 'bin-1001320'],
  [house1001354, 'bin-1001354'],
  [house1001835, 'bin-1001835'],
  [house1002288, 'bin-1002288'],
  [house1003374, 'bin-1003374'],
  [house1003388, 'bin-1003388'],
  [house1006644, 'bin-1006644'],
  [house1006818, 'bin-1006818'],
  [house1006836, 'bin-1006836'],
  [house1007378, 'bin-1007378'],
  [house1008626, 'bin-1008626'],
  [house1010379, 'bin-1010379'],
  [house1011170, 'bin-1011170'],
  [house1011698, 'bin-1011698'],
  [house1012280, 'bin-1012280'],
  [house1012311, 'bin-1012311'],
  [house1013560, 'bin-1013560'],
  [house1015177, 'bin-1015177'],
  [house1015764, 'bin-1015764'],
  [house1015937, 'bin-1015937'],
  [house1016004, 'bin-1016004'],
  [house1016063, 'bin-1016063'],
  [house1016131, 'bin-1016131'],
  [house1016304, 'bin-1016304'],
  [house1016749, 'bin-1016749'],
  [house1016880, 'bin-1016880'],
  [house1017019, 'bin-1017019'],
  [house1017084, 'bin-1017084'],
  [house1017097, 'bin-1017097'],
  [house1017124, 'bin-1017124'],
  [house1017181, 'bin-1017181'],
  [house1017594, 'bin-1017594'],
  [house1017597, 'bin-1017597'],
  [house1017602, 'bin-1017602'],
  [house1018279, 'bin-1018279'],
  [house1018895, 'bin-1018895'],
  [house1019119, 'bin-1019119'],
  [house1022577, 'bin-1022577'],
  [house1022665, 'bin-1022665'],
  [house1023163, 'bin-1023163'],
  [house1024663, 'bin-1024663'],
  [house1024737, 'bin-1024737'],
  [house1024788, 'bin-1024788'],
  [house1024795, 'bin-1024795'],
  [house1024982, 'bin-1024982'],
  [house1024993, 'bin-1024993'],
  [house1030880, 'bin-1030880'],
  [house1033718, 'bin-1033718'],
  [house1034203, 'bin-1034203'],
  [house1034207, 'bin-1034207'],
  [house1034208, 'bin-1034208'],
  [house1034215, 'bin-1034215'],
  [house1034346, 'bin-1034346'],
  [house1034517, 'bin-1034517'],
  [house1034786, 'bin-1034786'],
  [house1034827, 'bin-1034827'],
  [house1035053, 'bin-1035053'],
  [house1035404, 'bin-1035404'],
  [house1035434, 'bin-1035434'],
  [house1035712, 'bin-1035712'],
  [house1035713, 'bin-1035713'],
  [house1035780, 'bin-1035780'],
  [house1035792, 'bin-1035792'],
  [house1036061, 'bin-1036061'],
  [house1036151, 'bin-1036151'],
  [house1036224, 'bin-1036224'],
  [house1036460, 'bin-1036460'],
  [house1036890, 'bin-1036890'],
  [house1037547, 'bin-1037547'],
  [house1037988, 'bin-1037988'],
  [house1037996, 'bin-1037996'],
  [house1038577, 'bin-1038577'],
  [house1043957, 'bin-1043957'],
  [house1046670, 'bin-1046670'],
  [house1046765, 'bin-1046765'],
  [house1046842, 'bin-1046842'],
  [house1047971, 'bin-1047971'],
  [house1048902, 'bin-1048902'],
  [house1056039, 'bin-1056039'],
  [house1058803, 'bin-1058803'],
  [house1059496, 'bin-1059496'],
  [house1062235, 'bin-1062235'],
  [house1062244, 'bin-1062244'],
  [house1063531, 'bin-1063531'],
  [house1064262, 'bin-1064262'],
  [house1064361, 'bin-1064361'],
  [house1069344, 'bin-1069344'],
  [house1071438, 'bin-1071438'],
  [house1072695, 'bin-1072695'],
  [house1073539, 'bin-1073539'],
  [house1074330, 'bin-1074330'],
  [house1076265, 'bin-1076265'],
  [house1076680, 'bin-1076680'],
  [house1077403, 'bin-1077403'],
  [house1077426, 'bin-1077426'],
  [house1078940, 'bin-1078940'],
  [house1079143, 'bin-1079143'],
  [house1079146, 'bin-1079146'],
  [house1079215, 'bin-1079215'],
  [house1079216, 'bin-1079216'],
  [house1079245, 'bin-1079245'],
  [house1079992, 'bin-1079992'],
  [house1080606, 'bin-1080606'],
  [house1081059, 'bin-1081059'],
  [house1081966, 'bin-1081966'],
  [house1083094, 'bin-1083094'],
  [house1083181, 'bin-1083181'],
  [house1083247, 'bin-1083247'],
  [house1083346, 'bin-1083346'],
  [house1085950, 'bin-1085950'],
  [house1085972, 'bin-1085972'],
  [house1086164, 'bin-1086164'],
  [house1087119, 'bin-1087119'],
  [house1087152, 'bin-1087152'],
  [house1087170, 'bin-1087170'],
  [house1087184, 'bin-1087184'],
  [house1088533, 'bin-1088533'],
  [house1089746, 'bin-1089746'],
  [house2002870, 'bin-2002870'],
  [house2005755, 'bin-2005755'],
  [house2014129, 'bin-2014129'],
  [house2028890, 'bin-2028890'],
  [house2098784, 'bin-2098784'],
  [house2118170, 'bin-2118170'],
  [house3000259, 'bin-3000259'],
  [house3002108, 'bin-3002108'],
  [house3021055, 'bin-3021055'],
  [house3026500, 'bin-3026500'],
  [house3026581, 'bin-3026581'],
  [house3061568, 'bin-3061568'],
  [house3071480, 'bin-3071480'],
  [house3250346, 'bin-3250346'],
  [house3319505, 'bin-3319505'],
  [house3385667, 'bin-3385667'],
  [house3397012, 'bin-3397012'],
  [house3398591, 'bin-3398591'],
  [house4079979, 'bin-4079979'],
  [house4112147, 'bin-4112147'],
  [house4430341, 'bin-4430341'],
  [house5000187, 'bin-5000187'],
  [house1001100, 'bin-1001100'],
  [house1005602, 'bin-1005602'],
  [house1009433, 'bin-1009433'],
  [house1017089, 'bin-1017089'],
  [house1019100, 'bin-1019100'],
  [house1034035, 'bin-1034035'],
  [house1034221, 'bin-1034221'],
  [house1036205, 'bin-1036205'],
  [house1043990, 'bin-1043990'],
  [house1051479, 'bin-1051479'],
  [house1076192, 'bin-1076192'],
  [house1083136, 'bin-1083136'],
  [house1087469, 'bin-1087469'],
  [house1000828, 'bin-1000828'],
  [house1001674, 'bin-1001674'],
  [house1001905, 'bin-1001905'],
  [house1004990, 'bin-1004990'],
  [house1014951, 'bin-1014951'],
  [house1015277, 'bin-1015277'],
  [house1035778, 'bin-1035778'],
  [house1036082, 'bin-1036082'],
  [house1036465, 'bin-1036465'],
  [house1080939, 'bin-1080939'],
  [house1087537, 'bin-1087537'],
  [house1087769, 'bin-1087769'],
  [house1087954, 'bin-1087954'],
  [house4039452, 'bin-4039452'],
  [house1001047, 'bin-1001047'],
  [house1003778, 'bin-1003778'],
  [house1008423, 'bin-1008423'],
  [house1015700, 'bin-1015700'],
  [house1018103, 'bin-1018103'],
  [house1019520, 'bin-1019520'],
  [house1034796, 'bin-1034796'],
  [house1035462, 'bin-1035462'],
  [house1039787, 'bin-1039787'],
  [house1048696, 'bin-1048696'],
  [house1081886, 'bin-1081886'],
  [house2000493, 'bin-2000493'],
  [house3337157, 'bin-3337157'],
  [house1001004, 'bin-1001004'],
  [house1007207, 'bin-1007207'],
  [house1015393, 'bin-1015393'],
  [house1017016, 'bin-1017016'],
  [house1035728, 'bin-1035728'],
  [house1057375, 'bin-1057375'],
  [house1079153, 'bin-1079153'],
  [house1080959, 'bin-1080959'],
  [house2012406, 'bin-2012406'],
  [house2013545, 'bin-2013545'],
  [house2082433, 'bin-2082433'],
  [house3001084, 'bin-3001084'],
  [house3057479, 'bin-3057479'],
  [house3059187, 'bin-3059187'],
  [house3396582, 'bin-3396582'],
  [house4005016, 'bin-4005016'],
  [house1000808, 'bin-1000808'],
  [house1016130, 'bin-1016130'],
  [house1041224, 'bin-1041224'],
  [house1077229, 'bin-1077229'],
  [house1079877, 'bin-1079877'],
  [house1080930, 'bin-1080930'],
  [house4436691, 'bin-4436691'],
  [house1007253, 'bin-1007253'],
  [house1013720, 'bin-1013720'],
  [house1015385, 'bin-1015385'],
  [house1015386, 'bin-1015386'],
  [house1015387, 'bin-1015387'],
  [house1019795, 'bin-1019795'],
  [house1019942, 'bin-1019942'],
  [house1019944, 'bin-1019944'],
  [house1038002, 'bin-1038002'],
  [house1038003, 'bin-1038003'],
  [house1046764, 'bin-1046764'],
  [house1046986, 'bin-1046986'],
  [house1057277, 'bin-1057277'],
  [house1079928, 'bin-1079928'],
  [house1087558, 'bin-1087558'],
  [house3002221, 'chauncey'],
  [house3002327, 'joralemon-58'],
  [house1009860, 'grove-16'],
  [house4043494, 'armstrong-house'],
  [house5042188, 'austen-house'],
  [house1009847, 'commerce-39'],
  [house1009848, 'commerce-41'],
  [house1009830, 'bedford-half'],
  [house3001785, 'willow-151'],
  [house1009862, 'bedford-95'],
  [house3001784, 'willow-155'],
  [house3001782, 'willow-159'],
  [house3001980, 'pierrepont-76'],
  [house3001783, 'willow-157'],
  [house2000228, 'bertine-419'],
  [house5000820, 'westervelt-344'],
  [house2000229, 'bertine-417'],
  [house5000494, 'westervelt-327'],
  [latimer, 'latimer'],
  [edenwald, 'edenwald'],
  [lighthouse, 'lighthouse-museum'],
  [licLibrary, 'lic-library'],
  [conference, 'conference-house'],
  [lefferts, 'lefferts'],
  [tredwell, 'tredwell'],
  [keeper, 'keeper-house'],
  [woodrow, 'woodrow'],
  [house, 'joralemon'],
  [carriage, 'carriage-house'],
  [hall, 'abingdon'],
])

test('each new street study replaces exactly one matched map part, including on a shared tile', () => {
  const rows = ['nyc', 'districts'].flatMap((k) => JSON.parse(read(`records/${k}`)))
  const { cells } = footprintIndex(rows)
  const seen = []
  for (const key of new Set([...sites.keys()].map((s) => s.tile.join(',')))) {
    const [x, y] = key.split(',').map(Number)
    const extra =
      existsSync(new URL(`../public/records/bins/${x}-${y}.gz`, import.meta.url)) ? footprintIndex(JSON.parse(read(`records/bins/${x}-${y}`))).cells : undefined
    const layers = decode(read(`harbor/14-${x}-${y}`))
    const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y, extra), null, null, {
      study: studiesFor(key),
    })
    // The library and row houses have dedicated mesh tests but share these tiles.
    const neighbors = new Set([grange, ...terrace].filter((s) => s.tile.join(',') === key).map((s) => s.bin))
    // Multi-part sites contribute several matched parts per BIN.
    const parts = circle.filter((p) => p.tx === x && y === 6156).map((p) => p.bin)
    if (key === garden.tile.join(',')) {
      for (const p of garden.parts) if (!p.unassigned) parts.push(garden.bin)
      for (const p of penn.parts) if (p.bin) parts.push(p.bin)
    }
    let shopCount = 0
    for (const batch of batches.filter((b) => b.studies)) {
      partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
      const { position, index, detail, buildings, studies } = batch
      const g = new BufferGeometry()
      g.userData = { buildings, studies }
      g.setIndex(new BufferAttribute(index, 1))
      g.setAttribute('detail', new BufferAttribute(detail, 3))
      const original = index.slice()
      for (const { slot, count } of studies) {
        const [, , first, end, bin] = buildings.slice(slot, slot + 5)
        if (!bin) continue // The merged shop shell is checked separately.
        // The Fifth Avenue storefront shares Cronyn House's tile, not its BIN.
        if (key === fifth.tile && bin === fifth.bin) {
          shopCount++
          continue
        }
        if (bufferCounts.has(`${key}/${bin}`)) continue // Checked below on every buffer tile.
        const part = parts.indexOf(bin)
        if (part !== -1) {
          parts.splice(part, 1)
          continue
        }
        if (neighbors.delete(bin)) continue
        const entry = [...sites].find(([s]) => s.bin === bin)
        assert.ok(entry, `unexpected study ${bin} on ${key}`)
        seen.push(bin)
        const split = first + count
        const stop = unlisted.find((p) => p.walk === entry[1])
        const sample = indexSurface(position, original.subarray(split, end))
        assert.equal(sample(stop.x, stop.z, -2), -2)
        // Extra relief for the Austen dormers and the pierced Westervelt veranda.
        const budget = bin === 5042188 || bin === 5000820 ? 14500 : 12000
        assert.ok(count > 0 && end - split > 0 && end - split <= 3 * budget)
        for (const illustrated of [true, false, true]) {
          applySelection(g, null, null, illustrated)
          const expected = original.slice(first, end)
          if (illustrated) expected.fill(0, 0, count)
          else expected.fill(0, count)
          assert.deepEqual(index.slice(first, end), expected)
        }
      }
    }
    assert.deepEqual(parts, [])
    assert.equal(neighbors.size, 0)
    assert.equal(shopCount, key === fifth.tile ? 1 : 0)
  }
  assert.deepEqual(seen.sort(), [...sites.keys()].map((s) => s.bin).sort())
})

test('135 Joralemon: two dormers above the pitched roof, not a third floor; porch and stair stand clear', () => {
  const mesh = new Batch()
  drawStudy(mesh, house)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const local = position.slice(),
    span = Math.hypot(16, 3)
  for (let i = 0; i < local.length; i += 3) {
    const dx = position[i] - (1812 * TILE) / 4096,
      dz = position[i + 2] - (5120 * TILE) / 4096
    const x = (16 * dx + 3 * dz) / span,
      out = (16 * dz - 3 * dx) / span,
      h = position[i + 1] + 0.68
    local.set([x, h, out], i)
    assert.ok(h < 12.88 && out < 5.35)
    if (detail[i + 2] > 9.125) assert.ok(h < 10.24 && (h < 7.46 || h > 8.77))
  }
  const at = indexSurface(local, index)
  const close = (actual, expected) =>
    assert.ok(Math.abs(actual - expected) < 0.06, `${actual} vs ${expected}`)
  close(at(3.5, -5.24), 12.12)
  close(at(3.5, -0.44), 9.13)
  for (const x of [1.91, 4.88]) close(at(x, -0.44), 10.67)
  close(at(3.5, 1.98), 5.02)
  for (let i = 1; i < 8; i++) close(at(6, 2.17 + i * 0.27), 1.405 * (1 - i / 8))
  assert.equal(at(3.5, 5.7, -2), -2)
})

test('individual walks land at the surveyed camera, not the nearest fallback corner', () => {
  // Use the same street refresh as pedestrian.drop, including cars and
  // furniture. The bare tile and the detailed sidewalk can differ in height.
  const tiles = new Map()
  function mesh({ position, index, roads }) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    geometry.setIndex(new BufferAttribute(index, 1))
    const obj = new Mesh(geometry)
    obj.userData.roads = roads
    return obj
  }
  function tileAt(x, z) {
    const tx = ORIGIN[0] + Math.floor(x / TILE), ty = ORIGIN[1] + Math.floor(z / TILE)
    const key = `${tx}-${ty}`
    if (!tiles.has(key)) {
      tiles.set(key, buildTile(read(`harbor/14-${key}`), tx, ty).map(mesh))
    }
    return tiles.get(key)
  }
  const view = {
    tileAt, ground: () => -2, street: streets(new Group(), undefined, mesh),
    landmarks: mesh({ position: new Float32Array(), index: new Uint16Array() }),
    setWalking() {},
  }
  const missed = []
  for (const walk of sites.values()) {
    const stop = unlisted.find((p) => p.walk === walk)
    const pose = {}
    const ok = pedestrian(view, pose).drop({ ...stop, y: 1 })
    if (!ok || pose.x !== stop.x || pose.z !== stop.z) missed.push(walk)
  }
  assert.deepEqual(missed, [])
})

test('neighboring tiles keep every recorded buffer copy in Geometry only', () => {
  const rows = ['nyc', 'districts'].flatMap((k) => JSON.parse(read(`records/${k}`)))
  const { cells } = footprintIndex(rows)
  const bufferSeen = new Map()
  for (const key of new Set([...bufferCounts.keys()].map((k) => k.split('/')[0]))) {
    const [x, y] = key.split(',').map(Number)
    const extra =
      existsSync(new URL(`../public/records/bins/${x}-${y}.gz`, import.meta.url)) ? footprintIndex(JSON.parse(read(`records/bins/${x}-${y}`))).cells : undefined
    const layers = decode(read(`harbor/14-${x}-${y}`))
    const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y, extra), null, null, {
      study: studiesFor(key),
    })
    for (const batch of batches.filter((b) => b.studies)) {
      const { position, index, detail, buildings, studies } = batch
      const g = new BufferGeometry()
      g.userData = { buildings, studies }
      g.setIndex(new BufferAttribute(index, 1))
      g.setAttribute('detail', new BufferAttribute(detail, 3))
      const original = index.slice()
      for (const { slot, count } of studies) {
        const [, , first, end, bin] = buildings.slice(slot, slot + 5)
        const buffer = `${key}/${bin}`
        if (bufferCounts.has(buffer)) {
          checkBuffer(g, original, first, end, count)
          bufferSeen.set(buffer, (bufferSeen.get(buffer) ?? 0) + 1)
          continue
        }
      }
    }
  }
  assert.deepEqual(bufferSeen, bufferCounts)
})
