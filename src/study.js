import { ORIGIN, TILE } from './geo.js'
import { fifth, hudson, openingStudy } from './shop-openings.js'
import { pennStudy } from './penn-plaza.js'
import { gardenStudy } from './madison-square-garden.js'
import { circleStudies } from './circle.js'
import { rowHouse } from './row-house.js'
import terrace from './studies/sylvan-roofs.json' with { type: 'json' }
import { lettering } from './lettering.js'
import library from './studies/1061938.json' with { type: 'json' }
import { draw as house1006785 } from './house-1006785.js'
import spec1006785 from '../surveys/1006785.json' with { type: 'json' }
import { draw as house1013717 } from './house-1013717.js'
import spec1013717 from '../surveys/1013717.json' with { type: 'json' }
import { draw as house1014131 } from './house-1014131.js'
import spec1014131 from '../surveys/1014131.json' with { type: 'json' }
import { draw as house1019827 } from './house-1019827.js'
import spec1019827 from '../surveys/1019827.json' with { type: 'json' }
import { draw as house1026377 } from './house-1026377.js'
import spec1026377 from '../surveys/1026377.json' with { type: 'json' }
import { draw as house1034834 } from './house-1034834.js'
import spec1034834 from '../surveys/1034834.json' with { type: 'json' }
import { draw as house1034842 } from './house-1034842.js'
import spec1034842 from '../surveys/1034842.json' with { type: 'json' }
import { draw as house1035417 } from './house-1035417.js'
import spec1035417 from '../surveys/1035417.json' with { type: 'json' }
import { draw as house1036492 } from './house-1036492.js'
import spec1036492 from '../surveys/1036492.json' with { type: 'json' }
import { draw as house1044768 } from './house-1044768.js'
import spec1044768 from '../surveys/1044768.json' with { type: 'json' }
import { draw as house1047079 } from './house-1047079.js'
import spec1047079 from '../surveys/1047079.json' with { type: 'json' }
import { draw as house1047422 } from './house-1047422.js'
import spec1047422 from '../surveys/1047422.json' with { type: 'json' }
import { draw as house1064455 } from './house-1064455.js'
import spec1064455 from '../surveys/1064455.json' with { type: 'json' }
import { draw as house1064497 } from './house-1064497.js'
import spec1064497 from '../surveys/1064497.json' with { type: 'json' }
import { draw as house1073036 } from './house-1073036.js'
import spec1073036 from '../surveys/1073036.json' with { type: 'json' }
import { draw as house1083198 } from './house-1083198.js'
import spec1083198 from '../surveys/1083198.json' with { type: 'json' }
import { draw as house2007870 } from './house-2007870.js'
import spec2007870 from '../surveys/2007870.json' with { type: 'json' }
import { draw as house2009573 } from './house-2009573.js'
import spec2009573 from '../surveys/2009573.json' with { type: 'json' }
import { draw as house2015263 } from './house-2015263.js'
import spec2015263 from '../surveys/2015263.json' with { type: 'json' }
import { draw as house2018252 } from './house-2018252.js'
import spec2018252 from '../surveys/2018252.json' with { type: 'json' }
import { draw as house2019288 } from './house-2019288.js'
import spec2019288 from '../surveys/2019288.json' with { type: 'json' }
import { draw as house2021838 } from './house-2021838.js'
import spec2021838 from '../surveys/2021838.json' with { type: 'json' }
import { draw as house2025381 } from './house-2025381.js'
import spec2025381 from '../surveys/2025381.json' with { type: 'json' }
import { draw as house2053752 } from './house-2053752.js'
import spec2053752 from '../surveys/2053752.json' with { type: 'json' }
import { draw as house3004925 } from './house-3004925.js'
import spec3004925 from '../surveys/3004925.json' with { type: 'json' }
import { draw as house3022105 } from './house-3022105.js'
import spec3022105 from '../surveys/3022105.json' with { type: 'json' }
import { draw as house3040218 } from './house-3040218.js'
import spec3040218 from '../surveys/3040218.json' with { type: 'json' }
import { draw as house3057833 } from './house-3057833.js'
import spec3057833 from '../surveys/3057833.json' with { type: 'json' }
import { draw as house3058185 } from './house-3058185.js'
import spec3058185 from '../surveys/3058185.json' with { type: 'json' }
import { draw as house3062158 } from './house-3062158.js'
import spec3062158 from '../surveys/3062158.json' with { type: 'json' }
import { draw as house3071366 } from './house-3071366.js'
import spec3071366 from '../surveys/3071366.json' with { type: 'json' }
import { draw as house3104423 } from './house-3104423.js'
import spec3104423 from '../surveys/3104423.json' with { type: 'json' }
import { draw as house3118362 } from './house-3118362.js'
import spec3118362 from '../surveys/3118362.json' with { type: 'json' }
import { draw as house3190442 } from './house-3190442.js'
import spec3190442 from '../surveys/3190442.json' with { type: 'json' }
import { draw as house3207285 } from './house-3207285.js'
import spec3207285 from '../surveys/3207285.json' with { type: 'json' }
import { draw as house3348863 } from './house-3348863.js'
import spec3348863 from '../surveys/3348863.json' with { type: 'json' }
import { draw as house4003522 } from './house-4003522.js'
import spec4003522 from '../surveys/4003522.json' with { type: 'json' }
import { draw as house4006862 } from './house-4006862.js'
import spec4006862 from '../surveys/4006862.json' with { type: 'json' }
import { draw as house4079228 } from './house-4079228.js'
import spec4079228 from '../surveys/4079228.json' with { type: 'json' }
import { draw as house4112345 } from './house-4112345.js'
import spec4112345 from '../surveys/4112345.json' with { type: 'json' }
import { draw as house4168433 } from './house-4168433.js'
import spec4168433 from '../surveys/4168433.json' with { type: 'json' }
import { draw as house4168474 } from './house-4168474.js'
import spec4168474 from '../surveys/4168474.json' with { type: 'json' }
import { draw as house4437193 } from './house-4437193.js'
import spec4437193 from '../surveys/4437193.json' with { type: 'json' }
import { draw as house4444054 } from './house-4444054.js'
import spec4444054 from '../surveys/4444054.json' with { type: 'json' }
import { draw as house5082852 } from './house-5082852.js'
import spec5082852 from '../surveys/5082852.json' with { type: 'json' }
import { draw as house5083022 } from './house-5083022.js'
import spec5083022 from '../surveys/5083022.json' with { type: 'json' }
import { draw as house5106984 } from './house-5106984.js'
import spec5106984 from '../surveys/5106984.json' with { type: 'json' }
import { draw as house5107516 } from './house-5107516.js'
import spec5107516 from '../surveys/5107516.json' with { type: 'json' }
import { draw as house1000866 } from './house-1000866.js'
import spec1000866 from '../surveys/1000866.json' with { type: 'json' }
import { draw as house1001110 } from './house-1001110.js'
import spec1001110 from '../surveys/1001110.json' with { type: 'json' }
import { draw as house1001233 } from './house-1001233.js'
import spec1001233 from '../surveys/1001233.json' with { type: 'json' }
import { draw as house1001238 } from './house-1001238.js'
import spec1001238 from '../surveys/1001238.json' with { type: 'json' }
import { draw as house1001655 } from './house-1001655.js'
import spec1001655 from '../surveys/1001655.json' with { type: 'json' }
import { draw as house1003065 } from './house-1003065.js'
import spec1003065 from '../surveys/1003065.json' with { type: 'json' }
import { draw as house1003919 } from './house-1003919.js'
import spec1003919 from '../surveys/1003919.json' with { type: 'json' }
import { draw as house1004283 } from './house-1004283.js'
import spec1004283 from '../surveys/1004283.json' with { type: 'json' }
import { draw as house1005808 } from './house-1005808.js'
import spec1005808 from '../surveys/1005808.json' with { type: 'json' }
import { draw as house1007397 } from './house-1007397.js'
import spec1007397 from '../surveys/1007397.json' with { type: 'json' }
import { draw as house1007585 } from './house-1007585.js'
import spec1007585 from '../surveys/1007585.json' with { type: 'json' }
import { draw as house1007810 } from './house-1007810.js'
import spec1007810 from '../surveys/1007810.json' with { type: 'json' }
import { draw as house1008082 } from './house-1008082.js'
import spec1008082 from '../surveys/1008082.json' with { type: 'json' }
import { draw as house1008298 } from './house-1008298.js'
import spec1008298 from '../surveys/1008298.json' with { type: 'json' }
import { draw as house1008983 } from './house-1008983.js'
import spec1008983 from '../surveys/1008983.json' with { type: 'json' }
import { draw as house1009577 } from './house-1009577.js'
import spec1009577 from '../surveys/1009577.json' with { type: 'json' }
import { draw as house1009739 } from './house-1009739.js'
import spec1009739 from '../surveys/1009739.json' with { type: 'json' }
import { draw as house1010252 } from './house-1010252.js'
import spec1010252 from '../surveys/1010252.json' with { type: 'json' }
import { draw as house1012281 } from './house-1012281.js'
import spec1012281 from '../surveys/1012281.json' with { type: 'json' }
import { draw as house1012319 } from './house-1012319.js'
import spec1012319 from '../surveys/1012319.json' with { type: 'json' }
import { draw as house1012876 } from './house-1012876.js'
import spec1012876 from '../surveys/1012876.json' with { type: 'json' }
import { draw as house1013557 } from './house-1013557.js'
import spec1013557 from '../surveys/1013557.json' with { type: 'json' }
import { draw as house1013721 } from './house-1013721.js'
import spec1013721 from '../surveys/1013721.json' with { type: 'json' }
import { draw as house1014018 } from './house-1014018.js'
import spec1014018 from '../surveys/1014018.json' with { type: 'json' }
import { draw as house1014970 } from './house-1014970.js'
import spec1014970 from '../surveys/1014970.json' with { type: 'json' }
import { draw as house1015246 } from './house-1015246.js'
import spec1015246 from '../surveys/1015246.json' with { type: 'json' }
import { draw as house1015388 } from './house-1015388.js'
import spec1015388 from '../surveys/1015388.json' with { type: 'json' }
import { draw as house1019943 } from './house-1019943.js'
import spec1019943 from '../surveys/1019943.json' with { type: 'json' }
import { draw as house1025091 } from './house-1025091.js'
import spec1025091 from '../surveys/1025091.json' with { type: 'json' }
import { draw as house1032564 } from './house-1032564.js'
import spec1032564 from '../surveys/1032564.json' with { type: 'json' }
import { draw as house1033646 } from './house-1033646.js'
import spec1033646 from '../surveys/1033646.json' with { type: 'json' }
import { draw as house1034795 } from './house-1034795.js'
import spec1034795 from '../surveys/1034795.json' with { type: 'json' }
import { draw as house1034798 } from './house-1034798.js'
import spec1034798 from '../surveys/1034798.json' with { type: 'json' }
import { draw as house1035433 } from './house-1035433.js'
import spec1035433 from '../surveys/1035433.json' with { type: 'json' }
import { draw as house1035736 } from './house-1035736.js'
import spec1035736 from '../surveys/1035736.json' with { type: 'json' }
import { draw as house1038224 } from './house-1038224.js'
import spec1038224 from '../surveys/1038224.json' with { type: 'json' }
import { draw as house1038908 } from './house-1038908.js'
import spec1038908 from '../surveys/1038908.json' with { type: 'json' }
import { draw as house1044180 } from './house-1044180.js'
import spec1044180 from '../surveys/1044180.json' with { type: 'json' }
import { draw as house1044191 } from './house-1044191.js'
import spec1044191 from '../surveys/1044191.json' with { type: 'json' }
import { draw as house1047080 } from './house-1047080.js'
import spec1047080 from '../surveys/1047080.json' with { type: 'json' }
import { draw as house1047927 } from './house-1047927.js'
import spec1047927 from '../surveys/1047927.json' with { type: 'json' }
import { draw as house1048645 } from './house-1048645.js'
import spec1048645 from '../surveys/1048645.json' with { type: 'json' }
import { draw as house1055236 } from './house-1055236.js'
import spec1055236 from '../surveys/1055236.json' with { type: 'json' }
import { draw as house1057276 } from './house-1057276.js'
import spec1057276 from '../surveys/1057276.json' with { type: 'json' }
import { draw as house1061250 } from './house-1061250.js'
import spec1061250 from '../surveys/1061250.json' with { type: 'json' }
import { draw as house1078965 } from './house-1078965.js'
import spec1078965 from '../surveys/1078965.json' with { type: 'json' }
import { draw as house1079026 } from './house-1079026.js'
import spec1079026 from '../surveys/1079026.json' with { type: 'json' }
import { draw as house1082079 } from './house-1082079.js'
import spec1082079 from '../surveys/1082079.json' with { type: 'json' }
import { draw as house1083910 } from './house-1083910.js'
import spec1083910 from '../surveys/1083910.json' with { type: 'json' }
import { draw as house1084189 } from './house-1084189.js'
import spec1084189 from '../surveys/1084189.json' with { type: 'json' }
import { draw as house2002893 } from './house-2002893.js'
import spec2002893 from '../surveys/2002893.json' with { type: 'json' }
import { draw as house2005751 } from './house-2005751.js'
import spec2005751 from '../surveys/2005751.json' with { type: 'json' }
import { draw as house2007587 } from './house-2007587.js'
import spec2007587 from '../surveys/2007587.json' with { type: 'json' }
import { draw as house2012219 } from './house-2012219.js'
import spec2012219 from '../surveys/2012219.json' with { type: 'json' }
import { draw as house2042960 } from './house-2042960.js'
import spec2042960 from '../surveys/2042960.json' with { type: 'json' }
import { draw as house2057020 } from './house-2057020.js'
import spec2057020 from '../surveys/2057020.json' with { type: 'json' }
import { draw as house2063175 } from './house-2063175.js'
import spec2063175 from '../surveys/2063175.json' with { type: 'json' }
import { draw as house2067131 } from './house-2067131.js'
import spec2067131 from '../surveys/2067131.json' with { type: 'json' }
import { draw as house2082401 } from './house-2082401.js'
import spec2082401 from '../surveys/2082401.json' with { type: 'json' }
import { draw as house2097100 } from './house-2097100.js'
import spec2097100 from '../surveys/2097100.json' with { type: 'json' }
import { draw as house2114843 } from './house-2114843.js'
import spec2114843 from '../surveys/2114843.json' with { type: 'json' }
import { draw as house3001891 } from './house-3001891.js'
import spec3001891 from '../surveys/3001891.json' with { type: 'json' }
import { draw as house3001917 } from './house-3001917.js'
import spec3001917 from '../surveys/3001917.json' with { type: 'json' }
import { draw as house3002006 } from './house-3002006.js'
import spec3002006 from '../surveys/3002006.json' with { type: 'json' }
import { draw as house3002010 } from './house-3002010.js'
import spec3002010 from '../surveys/3002010.json' with { type: 'json' }
import { draw as house3029501 } from './house-3029501.js'
import spec3029501 from '../surveys/3029501.json' with { type: 'json' }
import { draw as house3045224 } from './house-3045224.js'
import spec3045224 from '../surveys/3045224.json' with { type: 'json' }
import { draw as house3046408 } from './house-3046408.js'
import spec3046408 from '../surveys/3046408.json' with { type: 'json' }
import { draw as house3055034 } from './house-3055034.js'
import spec3055034 from '../surveys/3055034.json' with { type: 'json' }
import { draw as house3055341 } from './house-3055341.js'
import spec3055341 from '../surveys/3055341.json' with { type: 'json' }
import { draw as house3055495 } from './house-3055495.js'
import spec3055495 from '../surveys/3055495.json' with { type: 'json' }
import { draw as house3057384 } from './house-3057384.js'
import spec3057384 from '../surveys/3057384.json' with { type: 'json' }
import { draw as house3058036 } from './house-3058036.js'
import spec3058036 from '../surveys/3058036.json' with { type: 'json' }
import { draw as house3063566 } from './house-3063566.js'
import spec3063566 from '../surveys/3063566.json' with { type: 'json' }
import { draw as house3073751 } from './house-3073751.js'
import spec3073751 from '../surveys/3073751.json' with { type: 'json' }
import { draw as house3108829 } from './house-3108829.js'
import spec3108829 from '../surveys/3108829.json' with { type: 'json' }
import { draw as house3137508 } from './house-3137508.js'
import spec3137508 from '../surveys/3137508.json' with { type: 'json' }
import { draw as house3164290 } from './house-3164290.js'
import spec3164290 from '../surveys/3164290.json' with { type: 'json' }
import { draw as house3170991 } from './house-3170991.js'
import spec3170991 from '../surveys/3170991.json' with { type: 'json' }
import { draw as house3217044 } from './house-3217044.js'
import spec3217044 from '../surveys/3217044.json' with { type: 'json' }
import { draw as house3240121 } from './house-3240121.js'
import spec3240121 from '../surveys/3240121.json' with { type: 'json' }
import { draw as house3244270 } from './house-3244270.js'
import spec3244270 from '../surveys/3244270.json' with { type: 'json' }
import { draw as house3253001 } from './house-3253001.js'
import spec3253001 from '../surveys/3253001.json' with { type: 'json' }
import { draw as house3330611 } from './house-3330611.js'
import spec3330611 from '../surveys/3330611.json' with { type: 'json' }
import { draw as house3398190 } from './house-3398190.js'
import spec3398190 from '../surveys/3398190.json' with { type: 'json' }
import { draw as house4004505 } from './house-4004505.js'
import spec4004505 from '../surveys/4004505.json' with { type: 'json' }
import { draw as house4031256 } from './house-4031256.js'
import spec4031256 from '../surveys/4031256.json' with { type: 'json' }
import { draw as house4060683 } from './house-4060683.js'
import spec4060683 from '../surveys/4060683.json' with { type: 'json' }
import { draw as house4081481 } from './house-4081481.js'
import spec4081481 from '../surveys/4081481.json' with { type: 'json' }
import { draw as house4113403 } from './house-4113403.js'
import spec4113403 from '../surveys/4113403.json' with { type: 'json' }
import { draw as house4113540 } from './house-4113540.js'
import spec4113540 from '../surveys/4113540.json' with { type: 'json' }
import { draw as house4131148 } from './house-4131148.js'
import spec4131148 from '../surveys/4131148.json' with { type: 'json' }
import { draw as house4208845 } from './house-4208845.js'
import spec4208845 from '../surveys/4208845.json' with { type: 'json' }
import { draw as house4437128 } from './house-4437128.js'
import spec4437128 from '../surveys/4437128.json' with { type: 'json' }
import { draw as house4437355 } from './house-4437355.js'
import spec4437355 from '../surveys/4437355.json' with { type: 'json' }
import { draw as house4438667 } from './house-4438667.js'
import spec4438667 from '../surveys/4438667.json' with { type: 'json' }
import { draw as house4439752 } from './house-4439752.js'
import spec4439752 from '../surveys/4439752.json' with { type: 'json' }
import { draw as house5008392 } from './house-5008392.js'
import spec5008392 from '../surveys/5008392.json' with { type: 'json' }
import { draw as house5095332 } from './house-5095332.js'
import spec5095332 from '../surveys/5095332.json' with { type: 'json' }
import { draw as house1000019 } from './house-1000019.js'
import spec1000019 from '../surveys/1000019.json' with { type: 'json' }
import { draw as house1000827 } from './house-1000827.js'
import spec1000827 from '../surveys/1000827.json' with { type: 'json' }
import { draw as house1001013 } from './house-1001013.js'
import spec1001013 from '../surveys/1001013.json' with { type: 'json' }
import { draw as house1001363 } from './house-1001363.js'
import spec1001363 from '../surveys/1001363.json' with { type: 'json' }
import { draw as house1001632 } from './house-1001632.js'
import spec1001632 from '../surveys/1001632.json' with { type: 'json' }
import { draw as house1001675 } from './house-1001675.js'
import spec1001675 from '../surveys/1001675.json' with { type: 'json' }
import { draw as house1001871 } from './house-1001871.js'
import spec1001871 from '../surveys/1001871.json' with { type: 'json' }
import { draw as house1001964 } from './house-1001964.js'
import spec1001964 from '../surveys/1001964.json' with { type: 'json' }
import { draw as house1002347 } from './house-1002347.js'
import spec1002347 from '../surveys/1002347.json' with { type: 'json' }
import { draw as house1002648 } from './house-1002648.js'
import spec1002648 from '../surveys/1002648.json' with { type: 'json' }
import { draw as house1003077 } from './house-1003077.js'
import spec1003077 from '../surveys/1003077.json' with { type: 'json' }
import { draw as house1003301 } from './house-1003301.js'
import spec1003301 from '../surveys/1003301.json' with { type: 'json' }
import { draw as house1003424 } from './house-1003424.js'
import spec1003424 from '../surveys/1003424.json' with { type: 'json' }
import { draw as house1003567 } from './house-1003567.js'
import spec1003567 from '../surveys/1003567.json' with { type: 'json' }
import { draw as house1005465 } from './house-1005465.js'
import spec1005465 from '../surveys/1005465.json' with { type: 'json' }
import { draw as house1005912 } from './house-1005912.js'
import spec1005912 from '../surveys/1005912.json' with { type: 'json' }
import { draw as house1006616 } from './house-1006616.js'
import spec1006616 from '../surveys/1006616.json' with { type: 'json' }
import { draw as house1006642 } from './house-1006642.js'
import spec1006642 from '../surveys/1006642.json' with { type: 'json' }
import { draw as house1007227 } from './house-1007227.js'
import spec1007227 from '../surveys/1007227.json' with { type: 'json' }
import { draw as house1007252 } from './house-1007252.js'
import spec1007252 from '../surveys/1007252.json' with { type: 'json' }
import { draw as house1008002 } from './house-1008002.js'
import spec1008002 from '../surveys/1008002.json' with { type: 'json' }
import { draw as house1008046 } from './house-1008046.js'
import spec1008046 from '../surveys/1008046.json' with { type: 'json' }
import { draw as house1008509 } from './house-1008509.js'
import spec1008509 from '../surveys/1008509.json' with { type: 'json' }
import { draw as house1008788 } from './house-1008788.js'
import spec1008788 from '../surveys/1008788.json' with { type: 'json' }
import { draw as house1009118 } from './house-1009118.js'
import spec1009118 from '../surveys/1009118.json' with { type: 'json' }
import { draw as house1009540 } from './house-1009540.js'
import spec1009540 from '../surveys/1009540.json' with { type: 'json' }
import { draw as house1009582 } from './house-1009582.js'
import spec1009582 from '../surveys/1009582.json' with { type: 'json' }
import { draw as house1015759 } from './house-1015759.js'
import spec1015759 from '../surveys/1015759.json' with { type: 'json' }
import { draw as house1016085 } from './house-1016085.js'
import spec1016085 from '../surveys/1016085.json' with { type: 'json' }
import { draw as house1016184 } from './house-1016184.js'
import spec1016184 from '../surveys/1016184.json' with { type: 'json' }
import { draw as house1017198 } from './house-1017198.js'
import spec1017198 from '../surveys/1017198.json' with { type: 'json' }
import { draw as house1017208 } from './house-1017208.js'
import spec1017208 from '../surveys/1017208.json' with { type: 'json' }
import { draw as house1017991 } from './house-1017991.js'
import spec1017991 from '../surveys/1017991.json' with { type: 'json' }
import { draw as house1018003 } from './house-1018003.js'
import spec1018003 from '../surveys/1018003.json' with { type: 'json' }
import { draw as house1019078 } from './house-1019078.js'
import spec1019078 from '../surveys/1019078.json' with { type: 'json' }
import { draw as house1019495 } from './house-1019495.js'
import spec1019495 from '../surveys/1019495.json' with { type: 'json' }
import { draw as house1019876 } from './house-1019876.js'
import spec1019876 from '../surveys/1019876.json' with { type: 'json' }
import { draw as house1022052 } from './house-1022052.js'
import spec1022052 from '../surveys/1022052.json' with { type: 'json' }
import { draw as house1022552 } from './house-1022552.js'
import spec1022552 from '../surveys/1022552.json' with { type: 'json' }
import { draw as house1025013 } from './house-1025013.js'
import spec1025013 from '../surveys/1025013.json' with { type: 'json' }
import { draw as house1031642 } from './house-1031642.js'
import spec1031642 from '../surveys/1031642.json' with { type: 'json' }
import { draw as house1032188 } from './house-1032188.js'
import spec1032188 from '../surveys/1032188.json' with { type: 'json' }
import { draw as house1032497 } from './house-1032497.js'
import spec1032497 from '../surveys/1032497.json' with { type: 'json' }
import { draw as house1032623 } from './house-1032623.js'
import spec1032623 from '../surveys/1032623.json' with { type: 'json' }
import { draw as house1032652 } from './house-1032652.js'
import spec1032652 from '../surveys/1032652.json' with { type: 'json' }
import { draw as house1032754 } from './house-1032754.js'
import spec1032754 from '../surveys/1032754.json' with { type: 'json' }
import { draw as house1032758 } from './house-1032758.js'
import spec1032758 from '../surveys/1032758.json' with { type: 'json' }
import { draw as house1033199 } from './house-1033199.js'
import spec1033199 from '../surveys/1033199.json' with { type: 'json' }
import { draw as house1033290 } from './house-1033290.js'
import spec1033290 from '../surveys/1033290.json' with { type: 'json' }
import { draw as house1033904 } from './house-1033904.js'
import spec1033904 from '../surveys/1033904.json' with { type: 'json' }
import { draw as house1034085 } from './house-1034085.js'
import spec1034085 from '../surveys/1034085.json' with { type: 'json' }
import { draw as house1034114 } from './house-1034114.js'
import spec1034114 from '../surveys/1034114.json' with { type: 'json' }
import { draw as house1034797 } from './house-1034797.js'
import spec1034797 from '../surveys/1034797.json' with { type: 'json' }
import { draw as house1034799 } from './house-1034799.js'
import spec1034799 from '../surveys/1034799.json' with { type: 'json' }
import { draw as house1034835 } from './house-1034835.js'
import spec1034835 from '../surveys/1034835.json' with { type: 'json' }
import { draw as house1035743 } from './house-1035743.js'
import spec1035743 from '../surveys/1035743.json' with { type: 'json' }
import { draw as house1036163 } from './house-1036163.js'
import spec1036163 from '../surveys/1036163.json' with { type: 'json' }
import { draw as house1036488 } from './house-1036488.js'
import spec1036488 from '../surveys/1036488.json' with { type: 'json' }
import { draw as house1038672 } from './house-1038672.js'
import spec1038672 from '../surveys/1038672.json' with { type: 'json' }
import { draw as house1039815 } from './house-1039815.js'
import spec1039815 from '../surveys/1039815.json' with { type: 'json' }
import { draw as house1043838 } from './house-1043838.js'
import spec1043838 from '../surveys/1043838.json' with { type: 'json' }
import { draw as house1043976 } from './house-1043976.js'
import spec1043976 from '../surveys/1043976.json' with { type: 'json' }
import { draw as house1046823 } from './house-1046823.js'
import spec1046823 from '../surveys/1046823.json' with { type: 'json' }
import { draw as house1046973 } from './house-1046973.js'
import spec1046973 from '../surveys/1046973.json' with { type: 'json' }
import { draw as house1046979 } from './house-1046979.js'
import spec1046979 from '../surveys/1046979.json' with { type: 'json' }
import { draw as house1046985 } from './house-1046985.js'
import spec1046985 from '../surveys/1046985.json' with { type: 'json' }
import { draw as house1047011 } from './house-1047011.js'
import spec1047011 from '../surveys/1047011.json' with { type: 'json' }
import { draw as house1047012 } from './house-1047012.js'
import spec1047012 from '../surveys/1047012.json' with { type: 'json' }
import { draw as house1047024 } from './house-1047024.js'
import spec1047024 from '../surveys/1047024.json' with { type: 'json' }
import { draw as house1047437 } from './house-1047437.js'
import spec1047437 from '../surveys/1047437.json' with { type: 'json' }
import { draw as house1047698 } from './house-1047698.js'
import spec1047698 from '../surveys/1047698.json' with { type: 'json' }
import { draw as house1047699 } from './house-1047699.js'
import spec1047699 from '../surveys/1047699.json' with { type: 'json' }
import { draw as house1048402 } from './house-1048402.js'
import spec1048402 from '../surveys/1048402.json' with { type: 'json' }
import { draw as house1049964 } from './house-1049964.js'
import spec1049964 from '../surveys/1049964.json' with { type: 'json' }
import { draw as house1051438 } from './house-1051438.js'
import spec1051438 from '../surveys/1051438.json' with { type: 'json' }
import { draw as house1051440 } from './house-1051440.js'
import spec1051440 from '../surveys/1051440.json' with { type: 'json' }
import { draw as house1051499 } from './house-1051499.js'
import spec1051499 from '../surveys/1051499.json' with { type: 'json' }
import { draw as house1051699 } from './house-1051699.js'
import spec1051699 from '../surveys/1051699.json' with { type: 'json' }
import { draw as house1053152 } from './house-1053152.js'
import spec1053152 from '../surveys/1053152.json' with { type: 'json' }
import { draw as house1054123 } from './house-1054123.js'
import spec1054123 from '../surveys/1054123.json' with { type: 'json' }
import { draw as house1055048 } from './house-1055048.js'
import spec1055048 from '../surveys/1055048.json' with { type: 'json' }
import { draw as house1055257 } from './house-1055257.js'
import spec1055257 from '../surveys/1055257.json' with { type: 'json' }
import { draw as house1055907 } from './house-1055907.js'
import spec1055907 from '../surveys/1055907.json' with { type: 'json' }
import { draw as house1057093 } from './house-1057093.js'
import spec1057093 from '../surveys/1057093.json' with { type: 'json' }
import { draw as house1057095 } from './house-1057095.js'
import spec1057095 from '../surveys/1057095.json' with { type: 'json' }
import { draw as house1057146 } from './house-1057146.js'
import spec1057146 from '../surveys/1057146.json' with { type: 'json' }
import { draw as house1057150 } from './house-1057150.js'
import spec1057150 from '../surveys/1057150.json' with { type: 'json' }
import { draw as house1057225 } from './house-1057225.js'
import spec1057225 from '../surveys/1057225.json' with { type: 'json' }
import { draw as house1057367 } from './house-1057367.js'
import spec1057367 from '../surveys/1057367.json' with { type: 'json' }
import { draw as house1057928 } from './house-1057928.js'
import spec1057928 from '../surveys/1057928.json' with { type: 'json' }
import { draw as house1058350 } from './house-1058350.js'
import spec1058350 from '../surveys/1058350.json' with { type: 'json' }
import { draw as house1058818 } from './house-1058818.js'
import spec1058818 from '../surveys/1058818.json' with { type: 'json' }
import { draw as house1059551 } from './house-1059551.js'
import spec1059551 from '../surveys/1059551.json' with { type: 'json' }
import { draw as house1060013 } from './house-1060013.js'
import spec1060013 from '../surveys/1060013.json' with { type: 'json' }
import { draw as house1060283 } from './house-1060283.js'
import spec1060283 from '../surveys/1060283.json' with { type: 'json' }
import { draw as house1060987 } from './house-1060987.js'
import spec1060987 from '../surveys/1060987.json' with { type: 'json' }
import { draw as house1062894 } from './house-1062894.js'
import spec1062894 from '../surveys/1062894.json' with { type: 'json' }
import { draw as house1063249 } from './house-1063249.js'
import spec1063249 from '../surveys/1063249.json' with { type: 'json' }
import { draw as house1064328 } from './house-1064328.js'
import spec1064328 from '../surveys/1064328.json' with { type: 'json' }
import { draw as house1067571 } from './house-1067571.js'
import spec1067571 from '../surveys/1067571.json' with { type: 'json' }
import { draw as house1073031 } from './house-1073031.js'
import spec1073031 from '../surveys/1073031.json' with { type: 'json' }
import { draw as house1073877 } from './house-1073877.js'
import spec1073877 from '../surveys/1073877.json' with { type: 'json' }
import { draw as house1074157 } from './house-1074157.js'
import spec1074157 from '../surveys/1074157.json' with { type: 'json' }
import { draw as house1075642 } from './house-1075642.js'
import spec1075642 from '../surveys/1075642.json' with { type: 'json' }
import { draw as house1076761 } from './house-1076761.js'
import spec1076761 from '../surveys/1076761.json' with { type: 'json' }
import { draw as house1076762 } from './house-1076762.js'
import spec1076762 from '../surveys/1076762.json' with { type: 'json' }
import { draw as house1078948 } from './house-1078948.js'
import spec1078948 from '../surveys/1078948.json' with { type: 'json' }
import { draw as house1079661 } from './house-1079661.js'
import spec1079661 from '../surveys/1079661.json' with { type: 'json' }
import { draw as house1080084 } from './house-1080084.js'
import spec1080084 from '../surveys/1080084.json' with { type: 'json' }
import { draw as house1080803 } from './house-1080803.js'
import spec1080803 from '../surveys/1080803.json' with { type: 'json' }
import { draw as house1081239 } from './house-1081239.js'
import spec1081239 from '../surveys/1081239.json' with { type: 'json' }
import { draw as house1081274 } from './house-1081274.js'
import spec1081274 from '../surveys/1081274.json' with { type: 'json' }
import { draw as house1081331 } from './house-1081331.js'
import spec1081331 from '../surveys/1081331.json' with { type: 'json' }
import { draw as house1081823 } from './house-1081823.js'
import spec1081823 from '../surveys/1081823.json' with { type: 'json' }
import { draw as house1081864 } from './house-1081864.js'
import spec1081864 from '../surveys/1081864.json' with { type: 'json' }
import { draw as house1082164 } from './house-1082164.js'
import spec1082164 from '../surveys/1082164.json' with { type: 'json' }
import { draw as house1082165 } from './house-1082165.js'
import spec1082165 from '../surveys/1082165.json' with { type: 'json' }
import { draw as house1082499 } from './house-1082499.js'
import spec1082499 from '../surveys/1082499.json' with { type: 'json' }
import { draw as house1083200 } from './house-1083200.js'
import spec1083200 from '../surveys/1083200.json' with { type: 'json' }
import { draw as house1083301 } from './house-1083301.js'
import spec1083301 from '../surveys/1083301.json' with { type: 'json' }
import { draw as house1083731 } from './house-1083731.js'
import spec1083731 from '../surveys/1083731.json' with { type: 'json' }
import { draw as house1083874 } from './house-1083874.js'
import spec1083874 from '../surveys/1083874.json' with { type: 'json' }
import { draw as house1084034 } from './house-1084034.js'
import spec1084034 from '../surveys/1084034.json' with { type: 'json' }
import { draw as house1084075 } from './house-1084075.js'
import spec1084075 from '../surveys/1084075.json' with { type: 'json' }
import { draw as house1084846 } from './house-1084846.js'
import spec1084846 from '../surveys/1084846.json' with { type: 'json' }
import { draw as house1087257 } from './house-1087257.js'
import spec1087257 from '../surveys/1087257.json' with { type: 'json' }
import { draw as house1087525 } from './house-1087525.js'
import spec1087525 from '../surveys/1087525.json' with { type: 'json' }
import { draw as house1087907 } from './house-1087907.js'
import spec1087907 from '../surveys/1087907.json' with { type: 'json' }
import { draw as house2000081 } from './house-2000081.js'
import spec2000081 from '../surveys/2000081.json' with { type: 'json' }
import { draw as house2004684 } from './house-2004684.js'
import spec2004684 from '../surveys/2004684.json' with { type: 'json' }
import { draw as house2019742 } from './house-2019742.js'
import spec2019742 from '../surveys/2019742.json' with { type: 'json' }
import { draw as house2043514 } from './house-2043514.js'
import spec2043514 from '../surveys/2043514.json' with { type: 'json' }
import { draw as house2047231 } from './house-2047231.js'
import spec2047231 from '../surveys/2047231.json' with { type: 'json' }
import { draw as house2057862 } from './house-2057862.js'
import spec2057862 from '../surveys/2057862.json' with { type: 'json' }
import { draw as house2083193 } from './house-2083193.js'
import spec2083193 from '../surveys/2083193.json' with { type: 'json' }
import { draw as house2083195 } from './house-2083195.js'
import spec2083195 from '../surveys/2083195.json' with { type: 'json' }
import { draw as house2084600 } from './house-2084600.js'
import spec2084600 from '../surveys/2084600.json' with { type: 'json' }
import { draw as house2086089 } from './house-2086089.js'
import spec2086089 from '../surveys/2086089.json' with { type: 'json' }
import { draw as house2086849 } from './house-2086849.js'
import spec2086849 from '../surveys/2086849.json' with { type: 'json' }
import { draw as house2096415 } from './house-2096415.js'
import spec2096415 from '../surveys/2096415.json' with { type: 'json' }
import { draw as house2096911 } from './house-2096911.js'
import spec2096911 from '../surveys/2096911.json' with { type: 'json' }
import { draw as house2097352 } from './house-2097352.js'
import spec2097352 from '../surveys/2097352.json' with { type: 'json' }
import { draw as house2097446 } from './house-2097446.js'
import spec2097446 from '../surveys/2097446.json' with { type: 'json' }
import { draw as house2114529 } from './house-2114529.js'
import spec2114529 from '../surveys/2114529.json' with { type: 'json' }
import { draw as house2116006 } from './house-2116006.js'
import spec2116006 from '../surveys/2116006.json' with { type: 'json' }
import { draw as house3000261 } from './house-3000261.js'
import spec3000261 from '../surveys/3000261.json' with { type: 'json' }
import { draw as house3000324 } from './house-3000324.js'
import spec3000324 from '../surveys/3000324.json' with { type: 'json' }
import { draw as house3000543 } from './house-3000543.js'
import spec3000543 from '../surveys/3000543.json' with { type: 'json' }
import { draw as house3000575 } from './house-3000575.js'
import spec3000575 from '../surveys/3000575.json' with { type: 'json' }
import { draw as house3001642 } from './house-3001642.js'
import spec3001642 from '../surveys/3001642.json' with { type: 'json' }
import { draw as house3004798 } from './house-3004798.js'
import spec3004798 from '../surveys/3004798.json' with { type: 'json' }
import { draw as house3010833 } from './house-3010833.js'
import spec3010833 from '../surveys/3010833.json' with { type: 'json' }
import { draw as house3018376 } from './house-3018376.js'
import spec3018376 from '../surveys/3018376.json' with { type: 'json' }
import { draw as house3019495 } from './house-3019495.js'
import spec3019495 from '../surveys/3019495.json' with { type: 'json' }
import { draw as house3022144 } from './house-3022144.js'
import spec3022144 from '../surveys/3022144.json' with { type: 'json' }
import { draw as house3029636 } from './house-3029636.js'
import spec3029636 from '../surveys/3029636.json' with { type: 'json' }
import { draw as house3031049 } from './house-3031049.js'
import spec3031049 from '../surveys/3031049.json' with { type: 'json' }
import { draw as house3033033 } from './house-3033033.js'
import spec3033033 from '../surveys/3033033.json' with { type: 'json' }
import { draw as house3033058 } from './house-3033058.js'
import spec3033058 from '../surveys/3033058.json' with { type: 'json' }
import { draw as house3043654 } from './house-3043654.js'
import spec3043654 from '../surveys/3043654.json' with { type: 'json' }
import { draw as house3047351 } from './house-3047351.js'
import spec3047351 from '../surveys/3047351.json' with { type: 'json' }
import { draw as house3054908 } from './house-3054908.js'
import spec3054908 from '../surveys/3054908.json' with { type: 'json' }
import { draw as house3055373 } from './house-3055373.js'
import spec3055373 from '../surveys/3055373.json' with { type: 'json' }
import { draw as house3057491 } from './house-3057491.js'
import spec3057491 from '../surveys/3057491.json' with { type: 'json' }
import { draw as house3059185 } from './house-3059185.js'
import spec3059185 from '../surveys/3059185.json' with { type: 'json' }
import { draw as house3064901 } from './house-3064901.js'
import spec3064901 from '../surveys/3064901.json' with { type: 'json' }
import { draw as house3115676 } from './house-3115676.js'
import spec3115676 from '../surveys/3115676.json' with { type: 'json' }
import { draw as house3118485 } from './house-3118485.js'
import spec3118485 from '../surveys/3118485.json' with { type: 'json' }
import { draw as house3134492 } from './house-3134492.js'
import spec3134492 from '../surveys/3134492.json' with { type: 'json' }
import { draw as house3182645 } from './house-3182645.js'
import spec3182645 from '../surveys/3182645.json' with { type: 'json' }
import { draw as house3208316 } from './house-3208316.js'
import spec3208316 from '../surveys/3208316.json' with { type: 'json' }
import { draw as house3219819 } from './house-3219819.js'
import spec3219819 from '../surveys/3219819.json' with { type: 'json' }
import { draw as house3329063 } from './house-3329063.js'
import spec3329063 from '../surveys/3329063.json' with { type: 'json' }
import { draw as house3329154 } from './house-3329154.js'
import spec3329154 from '../surveys/3329154.json' with { type: 'json' }
import { draw as house3329465 } from './house-3329465.js'
import spec3329465 from '../surveys/3329465.json' with { type: 'json' }
import { draw as house3330521 } from './house-3330521.js'
import spec3330521 from '../surveys/3330521.json' with { type: 'json' }
import { draw as house3332518 } from './house-3332518.js'
import spec3332518 from '../surveys/3332518.json' with { type: 'json' }
import { draw as house3335929 } from './house-3335929.js'
import spec3335929 from '../surveys/3335929.json' with { type: 'json' }
import { draw as house3336006 } from './house-3336006.js'
import spec3336006 from '../surveys/3336006.json' with { type: 'json' }
import { draw as house3381924 } from './house-3381924.js'
import spec3381924 from '../surveys/3381924.json' with { type: 'json' }
import { draw as house3395389 } from './house-3395389.js'
import spec3395389 from '../surveys/3395389.json' with { type: 'json' }
import { draw as house4009594 } from './house-4009594.js'
import spec4009594 from '../surveys/4009594.json' with { type: 'json' }
import { draw as house4015673 } from './house-4015673.js'
import spec4015673 from '../surveys/4015673.json' with { type: 'json' }
import { draw as house4016337 } from './house-4016337.js'
import spec4016337 from '../surveys/4016337.json' with { type: 'json' }
import { draw as house4144493 } from './house-4144493.js'
import spec4144493 from '../surveys/4144493.json' with { type: 'json' }
import { draw as house4193437 } from './house-4193437.js'
import spec4193437 from '../surveys/4193437.json' with { type: 'json' }
import { draw as house4315254 } from './house-4315254.js'
import spec4315254 from '../surveys/4315254.json' with { type: 'json' }
import { draw as house4436902 } from './house-4436902.js'
import spec4436902 from '../surveys/4436902.json' with { type: 'json' }
import { draw as house4540097 } from './house-4540097.js'
import spec4540097 from '../surveys/4540097.json' with { type: 'json' }
import { draw as house5004569 } from './house-5004569.js'
import spec5004569 from '../surveys/5004569.json' with { type: 'json' }
import { draw as house5010721 } from './house-5010721.js'
import spec5010721 from '../surveys/5010721.json' with { type: 'json' }
import { draw as house5013545 } from './house-5013545.js'
import spec5013545 from '../surveys/5013545.json' with { type: 'json' }
import { draw as house5037353 } from './house-5037353.js'
import spec5037353 from '../surveys/5037353.json' with { type: 'json' }
import { draw as house5042117 } from './house-5042117.js'
import spec5042117 from '../surveys/5042117.json' with { type: 'json' }
import { draw as house5086916 } from './house-5086916.js'
import spec5086916 from '../surveys/5086916.json' with { type: 'json' }
import { draw as house5095191 } from './house-5095191.js'
import spec5095191 from '../surveys/5095191.json' with { type: 'json' }
import { draw as house5113291 } from './house-5113291.js'
import spec5113291 from '../surveys/5113291.json' with { type: 'json' }
import { draw as house5161873 } from './house-5161873.js'
import spec5161873 from '../surveys/5161873.json' with { type: 'json' }
import { draw as house1000061 } from './house-1000061.js'
import spec1000061 from '../surveys/1000061.json' with { type: 'json' }
import { draw as house1000812 } from './house-1000812.js'
import spec1000812 from '../surveys/1000812.json' with { type: 'json' }
import { draw as house1000829 } from './house-1000829.js'
import spec1000829 from '../surveys/1000829.json' with { type: 'json' }
import { draw as house1000835 } from './house-1000835.js'
import spec1000835 from '../surveys/1000835.json' with { type: 'json' }
import { draw as house1000859 } from './house-1000859.js'
import spec1000859 from '../surveys/1000859.json' with { type: 'json' }
import { draw as house1001009 } from './house-1001009.js'
import spec1001009 from '../surveys/1001009.json' with { type: 'json' }
import { draw as house1001012 } from './house-1001012.js'
import spec1001012 from '../surveys/1001012.json' with { type: 'json' }
import { draw as house1001064 } from './house-1001064.js'
import spec1001064 from '../surveys/1001064.json' with { type: 'json' }
import { draw as house1001235 } from './house-1001235.js'
import spec1001235 from '../surveys/1001235.json' with { type: 'json' }
import { draw as house1001355 } from './house-1001355.js'
import spec1001355 from '../surveys/1001355.json' with { type: 'json' }
import { draw as house1001422 } from './house-1001422.js'
import spec1001422 from '../surveys/1001422.json' with { type: 'json' }
import { draw as house1001591 } from './house-1001591.js'
import spec1001591 from '../surveys/1001591.json' with { type: 'json' }
import { draw as house1001678 } from './house-1001678.js'
import spec1001678 from '../surveys/1001678.json' with { type: 'json' }
import { draw as house1001885 } from './house-1001885.js'
import spec1001885 from '../surveys/1001885.json' with { type: 'json' }
import { draw as house1001967 } from './house-1001967.js'
import spec1001967 from '../surveys/1001967.json' with { type: 'json' }
import { draw as house1003224 } from './house-1003224.js'
import spec1003224 from '../surveys/1003224.json' with { type: 'json' }
import { draw as house1004263 } from './house-1004263.js'
import spec1004263 from '../surveys/1004263.json' with { type: 'json' }
import { draw as house1004784 } from './house-1004784.js'
import spec1004784 from '../surveys/1004784.json' with { type: 'json' }
import { draw as house1006311 } from './house-1006311.js'
import spec1006311 from '../surveys/1006311.json' with { type: 'json' }
import { draw as house1006952 } from './house-1006952.js'
import spec1006952 from '../surveys/1006952.json' with { type: 'json' }
import { draw as house1007941 } from './house-1007941.js'
import spec1007941 from '../surveys/1007941.json' with { type: 'json' }
import { draw as house1008240 } from './house-1008240.js'
import spec1008240 from '../surveys/1008240.json' with { type: 'json' }
import { draw as house1008454 } from './house-1008454.js'
import spec1008454 from '../surveys/1008454.json' with { type: 'json' }
import { draw as house1008491 } from './house-1008491.js'
import spec1008491 from '../surveys/1008491.json' with { type: 'json' }
import { draw as house1008662 } from './house-1008662.js'
import spec1008662 from '../surveys/1008662.json' with { type: 'json' }
import { draw as house1008774 } from './house-1008774.js'
import spec1008774 from '../surveys/1008774.json' with { type: 'json' }
import { draw as house1008823 } from './house-1008823.js'
import spec1008823 from '../surveys/1008823.json' with { type: 'json' }
import { draw as house1008831 } from './house-1008831.js'
import spec1008831 from '../surveys/1008831.json' with { type: 'json' }
import { draw as house1008847 } from './house-1008847.js'
import spec1008847 from '../surveys/1008847.json' with { type: 'json' }
import { draw as house1009722 } from './house-1009722.js'
import spec1009722 from '../surveys/1009722.json' with { type: 'json' }
import { draw as house1010699 } from './house-1010699.js'
import spec1010699 from '../surveys/1010699.json' with { type: 'json' }
import { draw as house1011151 } from './house-1011151.js'
import spec1011151 from '../surveys/1011151.json' with { type: 'json' }
import { draw as house1011691 } from './house-1011691.js'
import spec1011691 from '../surveys/1011691.json' with { type: 'json' }
import { draw as house1014235 } from './house-1014235.js'
import spec1014235 from '../surveys/1014235.json' with { type: 'json' }
import { draw as house1015150 } from './house-1015150.js'
import spec1015150 from '../surveys/1015150.json' with { type: 'json' }
import { draw as house1015316 } from './house-1015316.js'
import spec1015316 from '../surveys/1015316.json' with { type: 'json' }
import { draw as house1015530 } from './house-1015530.js'
import spec1015530 from '../surveys/1015530.json' with { type: 'json' }
import { draw as house1015575 } from './house-1015575.js'
import spec1015575 from '../surveys/1015575.json' with { type: 'json' }
import { draw as house1015650 } from './house-1015650.js'
import spec1015650 from '../surveys/1015650.json' with { type: 'json' }
import { draw as house1015900 } from './house-1015900.js'
import spec1015900 from '../surveys/1015900.json' with { type: 'json' }
import { draw as house1016041 } from './house-1016041.js'
import spec1016041 from '../surveys/1016041.json' with { type: 'json' }
import { draw as house1016055 } from './house-1016055.js'
import spec1016055 from '../surveys/1016055.json' with { type: 'json' }
import { draw as house1016064 } from './house-1016064.js'
import spec1016064 from '../surveys/1016064.json' with { type: 'json' }
import { draw as house1016240 } from './house-1016240.js'
import spec1016240 from '../surveys/1016240.json' with { type: 'json' }
import { draw as house1016921 } from './house-1016921.js'
import spec1016921 from '../surveys/1016921.json' with { type: 'json' }
import { draw as house1016926 } from './house-1016926.js'
import spec1016926 from '../surveys/1016926.json' with { type: 'json' }
import { draw as house1017839 } from './house-1017839.js'
import spec1017839 from '../surveys/1017839.json' with { type: 'json' }
import { draw as house1018039 } from './house-1018039.js'
import spec1018039 from '../surveys/1018039.json' with { type: 'json' }
import { draw as house1019118 } from './house-1019118.js'
import spec1019118 from '../surveys/1019118.json' with { type: 'json' }
import { draw as house1020079 } from './house-1020079.js'
import spec1020079 from '../surveys/1020079.json' with { type: 'json' }
import { draw as house1020152 } from './house-1020152.js'
import spec1020152 from '../surveys/1020152.json' with { type: 'json' }
import { draw as house1022679 } from './house-1022679.js'
import spec1022679 from '../surveys/1022679.json' with { type: 'json' }
import { draw as house1024651 } from './house-1024651.js'
import spec1024651 from '../surveys/1024651.json' with { type: 'json' }
import { draw as house1024685 } from './house-1024685.js'
import spec1024685 from '../surveys/1024685.json' with { type: 'json' }
import { draw as house1024708 } from './house-1024708.js'
import spec1024708 from '../surveys/1024708.json' with { type: 'json' }
import { draw as house1024709 } from './house-1024709.js'
import spec1024709 from '../surveys/1024709.json' with { type: 'json' }
import { draw as house1024712 } from './house-1024712.js'
import spec1024712 from '../surveys/1024712.json' with { type: 'json' }
import { draw as house1024715 } from './house-1024715.js'
import spec1024715 from '../surveys/1024715.json' with { type: 'json' }
import { draw as house1024717 } from './house-1024717.js'
import spec1024717 from '../surveys/1024717.json' with { type: 'json' }
import { draw as house1024728 } from './house-1024728.js'
import spec1024728 from '../surveys/1024728.json' with { type: 'json' }
import { draw as house1024739 } from './house-1024739.js'
import spec1024739 from '../surveys/1024739.json' with { type: 'json' }
import { draw as house1024753 } from './house-1024753.js'
import spec1024753 from '../surveys/1024753.json' with { type: 'json' }
import { draw as house1024755 } from './house-1024755.js'
import spec1024755 from '../surveys/1024755.json' with { type: 'json' }
import { draw as house1024762 } from './house-1024762.js'
import spec1024762 from '../surveys/1024762.json' with { type: 'json' }
import { draw as house1024772 } from './house-1024772.js'
import spec1024772 from '../surveys/1024772.json' with { type: 'json' }
import { draw as house1024783 } from './house-1024783.js'
import spec1024783 from '../surveys/1024783.json' with { type: 'json' }
import { draw as house1024792 } from './house-1024792.js'
import spec1024792 from '../surveys/1024792.json' with { type: 'json' }
import { draw as house1024793 } from './house-1024793.js'
import spec1024793 from '../surveys/1024793.json' with { type: 'json' }
import { draw as house1024820 } from './house-1024820.js'
import spec1024820 from '../surveys/1024820.json' with { type: 'json' }
import { draw as house1025009 } from './house-1025009.js'
import spec1025009 from '../surveys/1025009.json' with { type: 'json' }
import { draw as house1030262 } from './house-1030262.js'
import spec1030262 from '../surveys/1030262.json' with { type: 'json' }
import { draw as house1031141 } from './house-1031141.js'
import spec1031141 from '../surveys/1031141.json' with { type: 'json' }
import { draw as house1031230 } from './house-1031230.js'
import spec1031230 from '../surveys/1031230.json' with { type: 'json' }
import { draw as house1031370 } from './house-1031370.js'
import spec1031370 from '../surveys/1031370.json' with { type: 'json' }
import { draw as house1031371 } from './house-1031371.js'
import spec1031371 from '../surveys/1031371.json' with { type: 'json' }
import { draw as house1031645 } from './house-1031645.js'
import spec1031645 from '../surveys/1031645.json' with { type: 'json' }
import { draw as house1032193 } from './house-1032193.js'
import spec1032193 from '../surveys/1032193.json' with { type: 'json' }
import { draw as house1033195 } from './house-1033195.js'
import spec1033195 from '../surveys/1033195.json' with { type: 'json' }
import { draw as house1033308 } from './house-1033308.js'
import spec1033308 from '../surveys/1033308.json' with { type: 'json' }
import { draw as house1033929 } from './house-1033929.js'
import spec1033929 from '../surveys/1033929.json' with { type: 'json' }
import { draw as house1033933 } from './house-1033933.js'
import spec1033933 from '../surveys/1033933.json' with { type: 'json' }
import { draw as house1034200 } from './house-1034200.js'
import spec1034200 from '../surveys/1034200.json' with { type: 'json' }
import { draw as house1034213 } from './house-1034213.js'
import spec1034213 from '../surveys/1034213.json' with { type: 'json' }
import { draw as house1034223 } from './house-1034223.js'
import spec1034223 from '../surveys/1034223.json' with { type: 'json' }
import { draw as house1034531 } from './house-1034531.js'
import spec1034531 from '../surveys/1034531.json' with { type: 'json' }
import { draw as house1035420 } from './house-1035420.js'
import spec1035420 from '../surveys/1035420.json' with { type: 'json' }
import { draw as house1035460 } from './house-1035460.js'
import spec1035460 from '../surveys/1035460.json' with { type: 'json' }
import { draw as house1035710 } from './house-1035710.js'
import spec1035710 from '../surveys/1035710.json' with { type: 'json' }
import { draw as house1038032 } from './house-1038032.js'
import spec1038032 from '../surveys/1038032.json' with { type: 'json' }
import { draw as house1038659 } from './house-1038659.js'
import spec1038659 from '../surveys/1038659.json' with { type: 'json' }
import { draw as house1039660 } from './house-1039660.js'
import spec1039660 from '../surveys/1039660.json' with { type: 'json' }
import { draw as house1043977 } from './house-1043977.js'
import spec1043977 from '../surveys/1043977.json' with { type: 'json' }
import { draw as house1043992 } from './house-1043992.js'
import spec1043992 from '../surveys/1043992.json' with { type: 'json' }
import { draw as house1046926 } from './house-1046926.js'
import spec1046926 from '../surveys/1046926.json' with { type: 'json' }
import { draw as house1046977 } from './house-1046977.js'
import spec1046977 from '../surveys/1046977.json' with { type: 'json' }
import { draw as house1046984 } from './house-1046984.js'
import spec1046984 from '../surveys/1046984.json' with { type: 'json' }
import { draw as house1047074 } from './house-1047074.js'
import spec1047074 from '../surveys/1047074.json' with { type: 'json' }
import { draw as house1047101 } from './house-1047101.js'
import spec1047101 from '../surveys/1047101.json' with { type: 'json' }
import { draw as house1047486 } from './house-1047486.js'
import spec1047486 from '../surveys/1047486.json' with { type: 'json' }
import { draw as house1047509 } from './house-1047509.js'
import spec1047509 from '../surveys/1047509.json' with { type: 'json' }
import { draw as house1047595 } from './house-1047595.js'
import spec1047595 from '../surveys/1047595.json' with { type: 'json' }
import { draw as house1048792 } from './house-1048792.js'
import spec1048792 from '../surveys/1048792.json' with { type: 'json' }
import { draw as house1051394 } from './house-1051394.js'
import spec1051394 from '../surveys/1051394.json' with { type: 'json' }
import { draw as house1052012 } from './house-1052012.js'
import spec1052012 from '../surveys/1052012.json' with { type: 'json' }
import { draw as house1052335 } from './house-1052335.js'
import spec1052335 from '../surveys/1052335.json' with { type: 'json' }
import { draw as house1056607 } from './house-1056607.js'
import spec1056607 from '../surveys/1056607.json' with { type: 'json' }
import { draw as house1056719 } from './house-1056719.js'
import spec1056719 from '../surveys/1056719.json' with { type: 'json' }
import { draw as house1057054 } from './house-1057054.js'
import spec1057054 from '../surveys/1057054.json' with { type: 'json' }
import { draw as house1057065 } from './house-1057065.js'
import spec1057065 from '../surveys/1057065.json' with { type: 'json' }
import { draw as house1057186 } from './house-1057186.js'
import spec1057186 from '../surveys/1057186.json' with { type: 'json' }
import { draw as house1057187 } from './house-1057187.js'
import spec1057187 from '../surveys/1057187.json' with { type: 'json' }
import { draw as house1057188 } from './house-1057188.js'
import spec1057188 from '../surveys/1057188.json' with { type: 'json' }
import { draw as house1057312 } from './house-1057312.js'
import spec1057312 from '../surveys/1057312.json' with { type: 'json' }
import { draw as house1057331 } from './house-1057331.js'
import spec1057331 from '../surveys/1057331.json' with { type: 'json' }
import { draw as house1057372 } from './house-1057372.js'
import spec1057372 from '../surveys/1057372.json' with { type: 'json' }
import { draw as house1058250 } from './house-1058250.js'
import spec1058250 from '../surveys/1058250.json' with { type: 'json' }
import { draw as house1058276 } from './house-1058276.js'
import spec1058276 from '../surveys/1058276.json' with { type: 'json' }
import { draw as house1059332 } from './house-1059332.js'
import spec1059332 from '../surveys/1059332.json' with { type: 'json' }
import { draw as house1059835 } from './house-1059835.js'
import spec1059835 from '../surveys/1059835.json' with { type: 'json' }
import { draw as house1063096 } from './house-1063096.js'
import spec1063096 from '../surveys/1063096.json' with { type: 'json' }
import { draw as house1063381 } from './house-1063381.js'
import spec1063381 from '../surveys/1063381.json' with { type: 'json' }
import { draw as house1063403 } from './house-1063403.js'
import spec1063403 from '../surveys/1063403.json' with { type: 'json' }
import { draw as house1066992 } from './house-1066992.js'
import spec1066992 from '../surveys/1066992.json' with { type: 'json' }
import { draw as house1076254 } from './house-1076254.js'
import spec1076254 from '../surveys/1076254.json' with { type: 'json' }
import { draw as house1076316 } from './house-1076316.js'
import spec1076316 from '../surveys/1076316.json' with { type: 'json' }
import { draw as house1078701 } from './house-1078701.js'
import spec1078701 from '../surveys/1078701.json' with { type: 'json' }
import { draw as house1080669 } from './house-1080669.js'
import spec1080669 from '../surveys/1080669.json' with { type: 'json' }
import { draw as house1080677 } from './house-1080677.js'
import spec1080677 from '../surveys/1080677.json' with { type: 'json' }
import { draw as house1080841 } from './house-1080841.js'
import spec1080841 from '../surveys/1080841.json' with { type: 'json' }
import { draw as house1080842 } from './house-1080842.js'
import spec1080842 from '../surveys/1080842.json' with { type: 'json' }
import { draw as house1081578 } from './house-1081578.js'
import spec1081578 from '../surveys/1081578.json' with { type: 'json' }
import { draw as house1081602 } from './house-1081602.js'
import spec1081602 from '../surveys/1081602.json' with { type: 'json' }
import { draw as house1082351 } from './house-1082351.js'
import spec1082351 from '../surveys/1082351.json' with { type: 'json' }
import { draw as house1082757 } from './house-1082757.js'
import spec1082757 from '../surveys/1082757.json' with { type: 'json' }
import { draw as house1084464 } from './house-1084464.js'
import spec1084464 from '../surveys/1084464.json' with { type: 'json' }
import { draw as house1086188 } from './house-1086188.js'
import spec1086188 from '../surveys/1086188.json' with { type: 'json' }
import { draw as house1087066 } from './house-1087066.js'
import spec1087066 from '../surveys/1087066.json' with { type: 'json' }
import { draw as house1087728 } from './house-1087728.js'
import spec1087728 from '../surveys/1087728.json' with { type: 'json' }
import { draw as house1087756 } from './house-1087756.js'
import spec1087756 from '../surveys/1087756.json' with { type: 'json' }
import { draw as house1088405 } from './house-1088405.js'
import spec1088405 from '../surveys/1088405.json' with { type: 'json' }
import { draw as house1088447 } from './house-1088447.js'
import spec1088447 from '../surveys/1088447.json' with { type: 'json' }
import { draw as house1088760 } from './house-1088760.js'
import spec1088760 from '../surveys/1088760.json' with { type: 'json' }
import { draw as house1089271 } from './house-1089271.js'
import spec1089271 from '../surveys/1089271.json' with { type: 'json' }
import { draw as house2000677 } from './house-2000677.js'
import spec2000677 from '../surveys/2000677.json' with { type: 'json' }
import { draw as house2002459 } from './house-2002459.js'
import spec2002459 from '../surveys/2002459.json' with { type: 'json' }
import { draw as house2003313 } from './house-2003313.js'
import spec2003313 from '../surveys/2003313.json' with { type: 'json' }
import { draw as house2018226 } from './house-2018226.js'
import spec2018226 from '../surveys/2018226.json' with { type: 'json' }
import { draw as house2097032 } from './house-2097032.js'
import spec2097032 from '../surveys/2097032.json' with { type: 'json' }
import { draw as house2102052 } from './house-2102052.js'
import spec2102052 from '../surveys/2102052.json' with { type: 'json' }
import { draw as house3000256 } from './house-3000256.js'
import spec3000256 from '../surveys/3000256.json' with { type: 'json' }
import { draw as house3000350 } from './house-3000350.js'
import spec3000350 from '../surveys/3000350.json' with { type: 'json' }
import { draw as house3001915 } from './house-3001915.js'
import spec3001915 from '../surveys/3001915.json' with { type: 'json' }
import { draw as house3002009 } from './house-3002009.js'
import spec3002009 from '../surveys/3002009.json' with { type: 'json' }
import { draw as house3002076 } from './house-3002076.js'
import spec3002076 from '../surveys/3002076.json' with { type: 'json' }
import { draw as house3002558 } from './house-3002558.js'
import spec3002558 from '../surveys/3002558.json' with { type: 'json' }
import { draw as house3008877 } from './house-3008877.js'
import spec3008877 from '../surveys/3008877.json' with { type: 'json' }
import { draw as house3020373 } from './house-3020373.js'
import spec3020373 from '../surveys/3020373.json' with { type: 'json' }
import { draw as house3024627 } from './house-3024627.js'
import spec3024627 from '../surveys/3024627.json' with { type: 'json' }
import { draw as house3029628 } from './house-3029628.js'
import spec3029628 from '../surveys/3029628.json' with { type: 'json' }
import { draw as house3029665 } from './house-3029665.js'
import spec3029665 from '../surveys/3029665.json' with { type: 'json' }
import { draw as house3029670 } from './house-3029670.js'
import spec3029670 from '../surveys/3029670.json' with { type: 'json' }
import { draw as house3029748 } from './house-3029748.js'
import spec3029748 from '../surveys/3029748.json' with { type: 'json' }
import { draw as house3052609 } from './house-3052609.js'
import spec3052609 from '../surveys/3052609.json' with { type: 'json' }
import { draw as house3053009 } from './house-3053009.js'
import spec3053009 from '../surveys/3053009.json' with { type: 'json' }
import { draw as house3053020 } from './house-3053020.js'
import spec3053020 from '../surveys/3053020.json' with { type: 'json' }
import { draw as house3056953 } from './house-3056953.js'
import spec3056953 from '../surveys/3056953.json' with { type: 'json' }
import { draw as house3059154 } from './house-3059154.js'
import spec3059154 from '../surveys/3059154.json' with { type: 'json' }
import { draw as house3064408 } from './house-3064408.js'
import spec3064408 from '../surveys/3064408.json' with { type: 'json' }
import { draw as house3116871 } from './house-3116871.js'
import spec3116871 from '../surveys/3116871.json' with { type: 'json' }
import { draw as house3117845 } from './house-3117845.js'
import spec3117845 from '../surveys/3117845.json' with { type: 'json' }
import { draw as house3124536 } from './house-3124536.js'
import spec3124536 from '../surveys/3124536.json' with { type: 'json' }
import { draw as house3146153 } from './house-3146153.js'
import spec3146153 from '../surveys/3146153.json' with { type: 'json' }
import { draw as house3247005 } from './house-3247005.js'
import spec3247005 from '../surveys/3247005.json' with { type: 'json' }
import { draw as house3259310 } from './house-3259310.js'
import spec3259310 from '../surveys/3259310.json' with { type: 'json' }
import { draw as house3335288 } from './house-3335288.js'
import spec3335288 from '../surveys/3335288.json' with { type: 'json' }
import { draw as house3335867 } from './house-3335867.js'
import spec3335867 from '../surveys/3335867.json' with { type: 'json' }
import { draw as house3339260 } from './house-3339260.js'
import spec3339260 from '../surveys/3339260.json' with { type: 'json' }
import { draw as house4000465 } from './house-4000465.js'
import spec4000465 from '../surveys/4000465.json' with { type: 'json' }
import { draw as house4000698 } from './house-4000698.js'
import spec4000698 from '../surveys/4000698.json' with { type: 'json' }
import { draw as house4001353 } from './house-4001353.js'
import spec4001353 from '../surveys/4001353.json' with { type: 'json' }
import { draw as house4147452 } from './house-4147452.js'
import spec4147452 from '../surveys/4147452.json' with { type: 'json' }
import { draw as house4208869 } from './house-4208869.js'
import spec4208869 from '../surveys/4208869.json' with { type: 'json' }
import { draw as house4210048 } from './house-4210048.js'
import spec4210048 from '../surveys/4210048.json' with { type: 'json' }
import { draw as house4215624 } from './house-4215624.js'
import spec4215624 from '../surveys/4215624.json' with { type: 'json' }
import { draw as house4437132 } from './house-4437132.js'
import spec4437132 from '../surveys/4437132.json' with { type: 'json' }
import { draw as house4438077 } from './house-4438077.js'
import spec4438077 from '../surveys/4438077.json' with { type: 'json' }
import { draw as house4442434 } from './house-4442434.js'
import spec4442434 from '../surveys/4442434.json' with { type: 'json' }
import { draw as house4448767 } from './house-4448767.js'
import spec4448767 from '../surveys/4448767.json' with { type: 'json' }
import { draw as house4458851 } from './house-4458851.js'
import spec4458851 from '../surveys/4458851.json' with { type: 'json' }
import { draw as house4464056 } from './house-4464056.js'
import spec4464056 from '../surveys/4464056.json' with { type: 'json' }
import { draw as house4538714 } from './house-4538714.js'
import spec4538714 from '../surveys/4538714.json' with { type: 'json' }
import { draw as house4539849 } from './house-4539849.js'
import spec4539849 from '../surveys/4539849.json' with { type: 'json' }
import { draw as house5000063 } from './house-5000063.js'
import spec5000063 from '../surveys/5000063.json' with { type: 'json' }
import { draw as house1000020 } from './house-1000020.js'
import spec1000020 from '../surveys/1000020.json' with { type: 'json' }
import { draw as house1000025 } from './house-1000025.js'
import spec1000025 from '../surveys/1000025.json' with { type: 'json' }
import { draw as house1000029 } from './house-1000029.js'
import spec1000029 from '../surveys/1000029.json' with { type: 'json' }
import { draw as house1000042 } from './house-1000042.js'
import spec1000042 from '../surveys/1000042.json' with { type: 'json' }
import { draw as house1000043 } from './house-1000043.js'
import spec1000043 from '../surveys/1000043.json' with { type: 'json' }
import { draw as house1000807 } from './house-1000807.js'
import spec1000807 from '../surveys/1000807.json' with { type: 'json' }
import { draw as house1000809 } from './house-1000809.js'
import spec1000809 from '../surveys/1000809.json' with { type: 'json' }
import { draw as house1000810 } from './house-1000810.js'
import spec1000810 from '../surveys/1000810.json' with { type: 'json' }
import { draw as house1000820 } from './house-1000820.js'
import spec1000820 from '../surveys/1000820.json' with { type: 'json' }
import { draw as house1000821 } from './house-1000821.js'
import spec1000821 from '../surveys/1000821.json' with { type: 'json' }
import { draw as house1000823 } from './house-1000823.js'
import spec1000823 from '../surveys/1000823.json' with { type: 'json' }
import { draw as house1000824 } from './house-1000824.js'
import spec1000824 from '../surveys/1000824.json' with { type: 'json' }
import { draw as house1000874 } from './house-1000874.js'
import spec1000874 from '../surveys/1000874.json' with { type: 'json' }
import { draw as house1000876 } from './house-1000876.js'
import spec1000876 from '../surveys/1000876.json' with { type: 'json' }
import { draw as house1001024 } from './house-1001024.js'
import spec1001024 from '../surveys/1001024.json' with { type: 'json' }
import { draw as house1001025 } from './house-1001025.js'
import spec1001025 from '../surveys/1001025.json' with { type: 'json' }
import { draw as house1001029 } from './house-1001029.js'
import spec1001029 from '../surveys/1001029.json' with { type: 'json' }
import { draw as house1001031 } from './house-1001031.js'
import spec1001031 from '../surveys/1001031.json' with { type: 'json' }
import { draw as house1001037 } from './house-1001037.js'
import spec1001037 from '../surveys/1001037.json' with { type: 'json' }
import { draw as house1001060 } from './house-1001060.js'
import spec1001060 from '../surveys/1001060.json' with { type: 'json' }
import { draw as house1001084 } from './house-1001084.js'
import spec1001084 from '../surveys/1001084.json' with { type: 'json' }
import { draw as house1001108 } from './house-1001108.js'
import spec1001108 from '../surveys/1001108.json' with { type: 'json' }
import { draw as house1001143 } from './house-1001143.js'
import spec1001143 from '../surveys/1001143.json' with { type: 'json' }
import { draw as house1001227 } from './house-1001227.js'
import spec1001227 from '../surveys/1001227.json' with { type: 'json' }
import { draw as house1001230 } from './house-1001230.js'
import spec1001230 from '../surveys/1001230.json' with { type: 'json' }
import { draw as house1001237 } from './house-1001237.js'
import spec1001237 from '../surveys/1001237.json' with { type: 'json' }
import { draw as house1001241 } from './house-1001241.js'
import spec1001241 from '../surveys/1001241.json' with { type: 'json' }
import { draw as house1001242 } from './house-1001242.js'
import spec1001242 from '../surveys/1001242.json' with { type: 'json' }
import { draw as house1001249 } from './house-1001249.js'
import spec1001249 from '../surveys/1001249.json' with { type: 'json' }
import { draw as house1001280 } from './house-1001280.js'
import spec1001280 from '../surveys/1001280.json' with { type: 'json' }
import { draw as house1001320 } from './house-1001320.js'
import spec1001320 from '../surveys/1001320.json' with { type: 'json' }
import { draw as house1001354 } from './house-1001354.js'
import spec1001354 from '../surveys/1001354.json' with { type: 'json' }
import { draw as house1001835 } from './house-1001835.js'
import spec1001835 from '../surveys/1001835.json' with { type: 'json' }
import { draw as house1002288 } from './house-1002288.js'
import spec1002288 from '../surveys/1002288.json' with { type: 'json' }
import { draw as house1003374 } from './house-1003374.js'
import spec1003374 from '../surveys/1003374.json' with { type: 'json' }
import { draw as house1003388 } from './house-1003388.js'
import spec1003388 from '../surveys/1003388.json' with { type: 'json' }
import { draw as house1006644 } from './house-1006644.js'
import spec1006644 from '../surveys/1006644.json' with { type: 'json' }
import { draw as house1006818 } from './house-1006818.js'
import spec1006818 from '../surveys/1006818.json' with { type: 'json' }
import { draw as house1006836 } from './house-1006836.js'
import spec1006836 from '../surveys/1006836.json' with { type: 'json' }
import { draw as house1007378 } from './house-1007378.js'
import spec1007378 from '../surveys/1007378.json' with { type: 'json' }
import { draw as house1008626 } from './house-1008626.js'
import spec1008626 from '../surveys/1008626.json' with { type: 'json' }
import { draw as house1010379 } from './house-1010379.js'
import spec1010379 from '../surveys/1010379.json' with { type: 'json' }
import { draw as house1011170 } from './house-1011170.js'
import spec1011170 from '../surveys/1011170.json' with { type: 'json' }
import { draw as house1011698 } from './house-1011698.js'
import spec1011698 from '../surveys/1011698.json' with { type: 'json' }
import { draw as house1012280 } from './house-1012280.js'
import spec1012280 from '../surveys/1012280.json' with { type: 'json' }
import { draw as house1012311 } from './house-1012311.js'
import spec1012311 from '../surveys/1012311.json' with { type: 'json' }
import { draw as house1013560 } from './house-1013560.js'
import spec1013560 from '../surveys/1013560.json' with { type: 'json' }
import { draw as house1015177 } from './house-1015177.js'
import spec1015177 from '../surveys/1015177.json' with { type: 'json' }
import { draw as house1015764 } from './house-1015764.js'
import spec1015764 from '../surveys/1015764.json' with { type: 'json' }
import { draw as house1015937 } from './house-1015937.js'
import spec1015937 from '../surveys/1015937.json' with { type: 'json' }
import { draw as house1016004 } from './house-1016004.js'
import spec1016004 from '../surveys/1016004.json' with { type: 'json' }
import { draw as house1016063 } from './house-1016063.js'
import spec1016063 from '../surveys/1016063.json' with { type: 'json' }
import { draw as house1016131 } from './house-1016131.js'
import spec1016131 from '../surveys/1016131.json' with { type: 'json' }
import { draw as house1016304 } from './house-1016304.js'
import spec1016304 from '../surveys/1016304.json' with { type: 'json' }
import { draw as house1016749 } from './house-1016749.js'
import spec1016749 from '../surveys/1016749.json' with { type: 'json' }
import { draw as house1016880 } from './house-1016880.js'
import spec1016880 from '../surveys/1016880.json' with { type: 'json' }
import { draw as house1017019 } from './house-1017019.js'
import spec1017019 from '../surveys/1017019.json' with { type: 'json' }
import { draw as house1017084 } from './house-1017084.js'
import spec1017084 from '../surveys/1017084.json' with { type: 'json' }
import { draw as house1017097 } from './house-1017097.js'
import spec1017097 from '../surveys/1017097.json' with { type: 'json' }
import { draw as house1017124 } from './house-1017124.js'
import spec1017124 from '../surveys/1017124.json' with { type: 'json' }
import { draw as house1017181 } from './house-1017181.js'
import spec1017181 from '../surveys/1017181.json' with { type: 'json' }
import { draw as house1017594 } from './house-1017594.js'
import spec1017594 from '../surveys/1017594.json' with { type: 'json' }
import { draw as house1017597 } from './house-1017597.js'
import spec1017597 from '../surveys/1017597.json' with { type: 'json' }
import { draw as house1017602 } from './house-1017602.js'
import spec1017602 from '../surveys/1017602.json' with { type: 'json' }
import { draw as house1018279 } from './house-1018279.js'
import spec1018279 from '../surveys/1018279.json' with { type: 'json' }
import { draw as house1018895 } from './house-1018895.js'
import spec1018895 from '../surveys/1018895.json' with { type: 'json' }
import { draw as house1019119 } from './house-1019119.js'
import spec1019119 from '../surveys/1019119.json' with { type: 'json' }
import { draw as house1022577 } from './house-1022577.js'
import spec1022577 from '../surveys/1022577.json' with { type: 'json' }
import { draw as house1022665 } from './house-1022665.js'
import spec1022665 from '../surveys/1022665.json' with { type: 'json' }
import { draw as house1023163 } from './house-1023163.js'
import spec1023163 from '../surveys/1023163.json' with { type: 'json' }
import { draw as house1024663 } from './house-1024663.js'
import spec1024663 from '../surveys/1024663.json' with { type: 'json' }
import { draw as house1024737 } from './house-1024737.js'
import spec1024737 from '../surveys/1024737.json' with { type: 'json' }
import { draw as house1024788 } from './house-1024788.js'
import spec1024788 from '../surveys/1024788.json' with { type: 'json' }
import { draw as house1024795 } from './house-1024795.js'
import spec1024795 from '../surveys/1024795.json' with { type: 'json' }
import { draw as house1024982 } from './house-1024982.js'
import spec1024982 from '../surveys/1024982.json' with { type: 'json' }
import { draw as house1024993 } from './house-1024993.js'
import spec1024993 from '../surveys/1024993.json' with { type: 'json' }
import { draw as house1030880 } from './house-1030880.js'
import spec1030880 from '../surveys/1030880.json' with { type: 'json' }
import { draw as house1033718 } from './house-1033718.js'
import spec1033718 from '../surveys/1033718.json' with { type: 'json' }
import { draw as house1034203 } from './house-1034203.js'
import spec1034203 from '../surveys/1034203.json' with { type: 'json' }
import { draw as house1034207 } from './house-1034207.js'
import spec1034207 from '../surveys/1034207.json' with { type: 'json' }
import { draw as house1034208 } from './house-1034208.js'
import spec1034208 from '../surveys/1034208.json' with { type: 'json' }
import { draw as house1034215 } from './house-1034215.js'
import spec1034215 from '../surveys/1034215.json' with { type: 'json' }
import { draw as house1034346 } from './house-1034346.js'
import spec1034346 from '../surveys/1034346.json' with { type: 'json' }
import { draw as house1034517 } from './house-1034517.js'
import spec1034517 from '../surveys/1034517.json' with { type: 'json' }
import { draw as house1034786 } from './house-1034786.js'
import spec1034786 from '../surveys/1034786.json' with { type: 'json' }
import { draw as house1034827 } from './house-1034827.js'
import spec1034827 from '../surveys/1034827.json' with { type: 'json' }
import { draw as house1035053 } from './house-1035053.js'
import spec1035053 from '../surveys/1035053.json' with { type: 'json' }
import { draw as house1035404 } from './house-1035404.js'
import spec1035404 from '../surveys/1035404.json' with { type: 'json' }
import { draw as house1035434 } from './house-1035434.js'
import spec1035434 from '../surveys/1035434.json' with { type: 'json' }
import { draw as house1035712 } from './house-1035712.js'
import spec1035712 from '../surveys/1035712.json' with { type: 'json' }
import { draw as house1035713 } from './house-1035713.js'
import spec1035713 from '../surveys/1035713.json' with { type: 'json' }
import { draw as house1035780 } from './house-1035780.js'
import spec1035780 from '../surveys/1035780.json' with { type: 'json' }
import { draw as house1035792 } from './house-1035792.js'
import spec1035792 from '../surveys/1035792.json' with { type: 'json' }
import { draw as house1036061 } from './house-1036061.js'
import spec1036061 from '../surveys/1036061.json' with { type: 'json' }
import { draw as house1036151 } from './house-1036151.js'
import spec1036151 from '../surveys/1036151.json' with { type: 'json' }
import { draw as house1036224 } from './house-1036224.js'
import spec1036224 from '../surveys/1036224.json' with { type: 'json' }
import { draw as house1036460 } from './house-1036460.js'
import spec1036460 from '../surveys/1036460.json' with { type: 'json' }
import { draw as house1036890 } from './house-1036890.js'
import spec1036890 from '../surveys/1036890.json' with { type: 'json' }
import { draw as house1037547 } from './house-1037547.js'
import spec1037547 from '../surveys/1037547.json' with { type: 'json' }
import { draw as house1037988 } from './house-1037988.js'
import spec1037988 from '../surveys/1037988.json' with { type: 'json' }
import { draw as house1037996 } from './house-1037996.js'
import spec1037996 from '../surveys/1037996.json' with { type: 'json' }
import { draw as house1038577 } from './house-1038577.js'
import spec1038577 from '../surveys/1038577.json' with { type: 'json' }
import { draw as house1043957 } from './house-1043957.js'
import spec1043957 from '../surveys/1043957.json' with { type: 'json' }
import { draw as house1046670 } from './house-1046670.js'
import spec1046670 from '../surveys/1046670.json' with { type: 'json' }
import { draw as house1046765 } from './house-1046765.js'
import spec1046765 from '../surveys/1046765.json' with { type: 'json' }
import { draw as house1046842 } from './house-1046842.js'
import spec1046842 from '../surveys/1046842.json' with { type: 'json' }
import { draw as house1047971 } from './house-1047971.js'
import spec1047971 from '../surveys/1047971.json' with { type: 'json' }
import { draw as house1048902 } from './house-1048902.js'
import spec1048902 from '../surveys/1048902.json' with { type: 'json' }
import { draw as house1056039 } from './house-1056039.js'
import spec1056039 from '../surveys/1056039.json' with { type: 'json' }
import { draw as house1058803 } from './house-1058803.js'
import spec1058803 from '../surveys/1058803.json' with { type: 'json' }
import { draw as house1059496 } from './house-1059496.js'
import spec1059496 from '../surveys/1059496.json' with { type: 'json' }
import { draw as house1062235 } from './house-1062235.js'
import spec1062235 from '../surveys/1062235.json' with { type: 'json' }
import { draw as house1062244 } from './house-1062244.js'
import spec1062244 from '../surveys/1062244.json' with { type: 'json' }
import { draw as house1063531 } from './house-1063531.js'
import spec1063531 from '../surveys/1063531.json' with { type: 'json' }
import { draw as house1064262 } from './house-1064262.js'
import spec1064262 from '../surveys/1064262.json' with { type: 'json' }
import { draw as house1064361 } from './house-1064361.js'
import spec1064361 from '../surveys/1064361.json' with { type: 'json' }
import { draw as house1069344 } from './house-1069344.js'
import spec1069344 from '../surveys/1069344.json' with { type: 'json' }
import { draw as house1071438 } from './house-1071438.js'
import spec1071438 from '../surveys/1071438.json' with { type: 'json' }
import { draw as house1072695 } from './house-1072695.js'
import spec1072695 from '../surveys/1072695.json' with { type: 'json' }
import { draw as house1073539 } from './house-1073539.js'
import spec1073539 from '../surveys/1073539.json' with { type: 'json' }
import { draw as house1074330 } from './house-1074330.js'
import spec1074330 from '../surveys/1074330.json' with { type: 'json' }
import { draw as house1076265 } from './house-1076265.js'
import spec1076265 from '../surveys/1076265.json' with { type: 'json' }
import { draw as house1076680 } from './house-1076680.js'
import spec1076680 from '../surveys/1076680.json' with { type: 'json' }
import { draw as house1077403 } from './house-1077403.js'
import spec1077403 from '../surveys/1077403.json' with { type: 'json' }
import { draw as house1077426 } from './house-1077426.js'
import spec1077426 from '../surveys/1077426.json' with { type: 'json' }
import { draw as house1078940 } from './house-1078940.js'
import spec1078940 from '../surveys/1078940.json' with { type: 'json' }
import { draw as house1079143 } from './house-1079143.js'
import spec1079143 from '../surveys/1079143.json' with { type: 'json' }
import { draw as house1079146 } from './house-1079146.js'
import spec1079146 from '../surveys/1079146.json' with { type: 'json' }
import { draw as house1079215 } from './house-1079215.js'
import spec1079215 from '../surveys/1079215.json' with { type: 'json' }
import { draw as house1079216 } from './house-1079216.js'
import spec1079216 from '../surveys/1079216.json' with { type: 'json' }
import { draw as house1079245 } from './house-1079245.js'
import spec1079245 from '../surveys/1079245.json' with { type: 'json' }
import { draw as house1079992 } from './house-1079992.js'
import spec1079992 from '../surveys/1079992.json' with { type: 'json' }
import { draw as house1080606 } from './house-1080606.js'
import spec1080606 from '../surveys/1080606.json' with { type: 'json' }
import { draw as house1081059 } from './house-1081059.js'
import spec1081059 from '../surveys/1081059.json' with { type: 'json' }
import { draw as house1081966 } from './house-1081966.js'
import spec1081966 from '../surveys/1081966.json' with { type: 'json' }
import { draw as house1083094 } from './house-1083094.js'
import spec1083094 from '../surveys/1083094.json' with { type: 'json' }
import { draw as house1083181 } from './house-1083181.js'
import spec1083181 from '../surveys/1083181.json' with { type: 'json' }
import { draw as house1083247 } from './house-1083247.js'
import spec1083247 from '../surveys/1083247.json' with { type: 'json' }
import { draw as house1083346 } from './house-1083346.js'
import spec1083346 from '../surveys/1083346.json' with { type: 'json' }
import { draw as house1085950 } from './house-1085950.js'
import spec1085950 from '../surveys/1085950.json' with { type: 'json' }
import { draw as house1085972 } from './house-1085972.js'
import spec1085972 from '../surveys/1085972.json' with { type: 'json' }
import { draw as house1086164 } from './house-1086164.js'
import spec1086164 from '../surveys/1086164.json' with { type: 'json' }
import { draw as house1087119 } from './house-1087119.js'
import spec1087119 from '../surveys/1087119.json' with { type: 'json' }
import { draw as house1087152 } from './house-1087152.js'
import spec1087152 from '../surveys/1087152.json' with { type: 'json' }
import { draw as house1087170 } from './house-1087170.js'
import spec1087170 from '../surveys/1087170.json' with { type: 'json' }
import { draw as house1087184 } from './house-1087184.js'
import spec1087184 from '../surveys/1087184.json' with { type: 'json' }
import { draw as house1088533 } from './house-1088533.js'
import spec1088533 from '../surveys/1088533.json' with { type: 'json' }
import { draw as house1089746 } from './house-1089746.js'
import spec1089746 from '../surveys/1089746.json' with { type: 'json' }
import { draw as house2002870 } from './house-2002870.js'
import spec2002870 from '../surveys/2002870.json' with { type: 'json' }
import { draw as house2005755 } from './house-2005755.js'
import spec2005755 from '../surveys/2005755.json' with { type: 'json' }
import { draw as house2014129 } from './house-2014129.js'
import spec2014129 from '../surveys/2014129.json' with { type: 'json' }
import { draw as house2028890 } from './house-2028890.js'
import spec2028890 from '../surveys/2028890.json' with { type: 'json' }
import { draw as house2098784 } from './house-2098784.js'
import spec2098784 from '../surveys/2098784.json' with { type: 'json' }
import { draw as house2118170 } from './house-2118170.js'
import spec2118170 from '../surveys/2118170.json' with { type: 'json' }
import { draw as house3000259 } from './house-3000259.js'
import spec3000259 from '../surveys/3000259.json' with { type: 'json' }
import { draw as house3002108 } from './house-3002108.js'
import spec3002108 from '../surveys/3002108.json' with { type: 'json' }
import { draw as house3021055 } from './house-3021055.js'
import spec3021055 from '../surveys/3021055.json' with { type: 'json' }
import { draw as house3026500 } from './house-3026500.js'
import spec3026500 from '../surveys/3026500.json' with { type: 'json' }
import { draw as house3026581 } from './house-3026581.js'
import spec3026581 from '../surveys/3026581.json' with { type: 'json' }
import { draw as house3061568 } from './house-3061568.js'
import spec3061568 from '../surveys/3061568.json' with { type: 'json' }
import { draw as house3071480 } from './house-3071480.js'
import spec3071480 from '../surveys/3071480.json' with { type: 'json' }
import { draw as house3250346 } from './house-3250346.js'
import spec3250346 from '../surveys/3250346.json' with { type: 'json' }
import { draw as house3319505 } from './house-3319505.js'
import spec3319505 from '../surveys/3319505.json' with { type: 'json' }
import { draw as house3385667 } from './house-3385667.js'
import spec3385667 from '../surveys/3385667.json' with { type: 'json' }
import { draw as house3397012 } from './house-3397012.js'
import spec3397012 from '../surveys/3397012.json' with { type: 'json' }
import { draw as house3398591 } from './house-3398591.js'
import spec3398591 from '../surveys/3398591.json' with { type: 'json' }
import { draw as house4079979 } from './house-4079979.js'
import spec4079979 from '../surveys/4079979.json' with { type: 'json' }
import { draw as house4112147 } from './house-4112147.js'
import spec4112147 from '../surveys/4112147.json' with { type: 'json' }
import { draw as house4430341 } from './house-4430341.js'
import spec4430341 from '../surveys/4430341.json' with { type: 'json' }
import { draw as house5000187 } from './house-5000187.js'
import spec5000187 from '../surveys/5000187.json' with { type: 'json' }
import { draw as house1001100 } from './house-1001100.js'
import spec1001100 from '../surveys/1001100.json' with { type: 'json' }
import { draw as house1005602 } from './house-1005602.js'
import spec1005602 from '../surveys/1005602.json' with { type: 'json' }
import { draw as house1009433 } from './house-1009433.js'
import spec1009433 from '../surveys/1009433.json' with { type: 'json' }
import { draw as house1017089 } from './house-1017089.js'
import spec1017089 from '../surveys/1017089.json' with { type: 'json' }
import { draw as house1019100 } from './house-1019100.js'
import spec1019100 from '../surveys/1019100.json' with { type: 'json' }
import { draw as house1034035 } from './house-1034035.js'
import spec1034035 from '../surveys/1034035.json' with { type: 'json' }
import { draw as house1034221 } from './house-1034221.js'
import spec1034221 from '../surveys/1034221.json' with { type: 'json' }
import { draw as house1036205 } from './house-1036205.js'
import spec1036205 from '../surveys/1036205.json' with { type: 'json' }
import { draw as house1043990 } from './house-1043990.js'
import spec1043990 from '../surveys/1043990.json' with { type: 'json' }
import { draw as house1051479 } from './house-1051479.js'
import spec1051479 from '../surveys/1051479.json' with { type: 'json' }
import { draw as house1076192 } from './house-1076192.js'
import spec1076192 from '../surveys/1076192.json' with { type: 'json' }
import { draw as house1083136 } from './house-1083136.js'
import spec1083136 from '../surveys/1083136.json' with { type: 'json' }
import { draw as house1087469 } from './house-1087469.js'
import spec1087469 from '../surveys/1087469.json' with { type: 'json' }
import { draw as house1000828 } from './house-1000828.js'
import spec1000828 from '../surveys/1000828.json' with { type: 'json' }
import { draw as house1001674 } from './house-1001674.js'
import spec1001674 from '../surveys/1001674.json' with { type: 'json' }
import { draw as house1001905 } from './house-1001905.js'
import spec1001905 from '../surveys/1001905.json' with { type: 'json' }
import { draw as house1004990 } from './house-1004990.js'
import spec1004990 from '../surveys/1004990.json' with { type: 'json' }
import { draw as house1014951 } from './house-1014951.js'
import spec1014951 from '../surveys/1014951.json' with { type: 'json' }
import { draw as house1015277 } from './house-1015277.js'
import spec1015277 from '../surveys/1015277.json' with { type: 'json' }
import { draw as house1035778 } from './house-1035778.js'
import spec1035778 from '../surveys/1035778.json' with { type: 'json' }
import { draw as house1036082 } from './house-1036082.js'
import spec1036082 from '../surveys/1036082.json' with { type: 'json' }
import { draw as house1036465 } from './house-1036465.js'
import spec1036465 from '../surveys/1036465.json' with { type: 'json' }
import { draw as house1080939 } from './house-1080939.js'
import spec1080939 from '../surveys/1080939.json' with { type: 'json' }
import { draw as house1087537 } from './house-1087537.js'
import spec1087537 from '../surveys/1087537.json' with { type: 'json' }
import { draw as house1087769 } from './house-1087769.js'
import spec1087769 from '../surveys/1087769.json' with { type: 'json' }
import { draw as house1087954 } from './house-1087954.js'
import spec1087954 from '../surveys/1087954.json' with { type: 'json' }
import { draw as house4039452 } from './house-4039452.js'
import spec4039452 from '../surveys/4039452.json' with { type: 'json' }
import { draw as house1001047 } from './house-1001047.js'
import spec1001047 from '../surveys/1001047.json' with { type: 'json' }
import { draw as house1003778 } from './house-1003778.js'
import spec1003778 from '../surveys/1003778.json' with { type: 'json' }
import { draw as house1008423 } from './house-1008423.js'
import spec1008423 from '../surveys/1008423.json' with { type: 'json' }
import { draw as house1015700 } from './house-1015700.js'
import spec1015700 from '../surveys/1015700.json' with { type: 'json' }
import { draw as house1018103 } from './house-1018103.js'
import spec1018103 from '../surveys/1018103.json' with { type: 'json' }
import { draw as house1019520 } from './house-1019520.js'
import spec1019520 from '../surveys/1019520.json' with { type: 'json' }
import { draw as house1034796 } from './house-1034796.js'
import spec1034796 from '../surveys/1034796.json' with { type: 'json' }
import { draw as house1035462 } from './house-1035462.js'
import spec1035462 from '../surveys/1035462.json' with { type: 'json' }
import { draw as house1039787 } from './house-1039787.js'
import spec1039787 from '../surveys/1039787.json' with { type: 'json' }
import { draw as house1048696 } from './house-1048696.js'
import spec1048696 from '../surveys/1048696.json' with { type: 'json' }
import { draw as house1081886 } from './house-1081886.js'
import spec1081886 from '../surveys/1081886.json' with { type: 'json' }
import { draw as house2000493 } from './house-2000493.js'
import spec2000493 from '../surveys/2000493.json' with { type: 'json' }
import { draw as house3337157 } from './house-3337157.js'
import spec3337157 from '../surveys/3337157.json' with { type: 'json' }
import { draw as house1001004 } from './house-1001004.js'
import spec1001004 from '../surveys/1001004.json' with { type: 'json' }
import { draw as house1007207 } from './house-1007207.js'
import spec1007207 from '../surveys/1007207.json' with { type: 'json' }
import { draw as house1015393 } from './house-1015393.js'
import spec1015393 from '../surveys/1015393.json' with { type: 'json' }
import { draw as house1017016 } from './house-1017016.js'
import spec1017016 from '../surveys/1017016.json' with { type: 'json' }
import { draw as house1035728 } from './house-1035728.js'
import spec1035728 from '../surveys/1035728.json' with { type: 'json' }
import { draw as house1057375 } from './house-1057375.js'
import spec1057375 from '../surveys/1057375.json' with { type: 'json' }
import { draw as house1079153 } from './house-1079153.js'
import spec1079153 from '../surveys/1079153.json' with { type: 'json' }
import { draw as house1080959 } from './house-1080959.js'
import spec1080959 from '../surveys/1080959.json' with { type: 'json' }
import { draw as house2012406 } from './house-2012406.js'
import spec2012406 from '../surveys/2012406.json' with { type: 'json' }
import { draw as house2013545 } from './house-2013545.js'
import spec2013545 from '../surveys/2013545.json' with { type: 'json' }
import { draw as house2082433 } from './house-2082433.js'
import spec2082433 from '../surveys/2082433.json' with { type: 'json' }
import { draw as house3001084 } from './house-3001084.js'
import spec3001084 from '../surveys/3001084.json' with { type: 'json' }
import { draw as house3057479 } from './house-3057479.js'
import spec3057479 from '../surveys/3057479.json' with { type: 'json' }
import { draw as house3059187 } from './house-3059187.js'
import spec3059187 from '../surveys/3059187.json' with { type: 'json' }
import { draw as house3396582 } from './house-3396582.js'
import spec3396582 from '../surveys/3396582.json' with { type: 'json' }
import { draw as house4005016 } from './house-4005016.js'
import spec4005016 from '../surveys/4005016.json' with { type: 'json' }
import { draw as house1000808 } from './house-1000808.js'
import spec1000808 from '../surveys/1000808.json' with { type: 'json' }
import { draw as house1016130 } from './house-1016130.js'
import spec1016130 from '../surveys/1016130.json' with { type: 'json' }
import { draw as house1041224 } from './house-1041224.js'
import spec1041224 from '../surveys/1041224.json' with { type: 'json' }
import { draw as house1077229 } from './house-1077229.js'
import spec1077229 from '../surveys/1077229.json' with { type: 'json' }
import { draw as house1079877 } from './house-1079877.js'
import spec1079877 from '../surveys/1079877.json' with { type: 'json' }
import { draw as house1080930 } from './house-1080930.js'
import spec1080930 from '../surveys/1080930.json' with { type: 'json' }
import { draw as house4436691 } from './house-4436691.js'
import spec4436691 from '../surveys/4436691.json' with { type: 'json' }
import { draw as house1007253 } from './house-1007253.js'
import spec1007253 from '../surveys/1007253.json' with { type: 'json' }
import { draw as house1013720 } from './house-1013720.js'
import spec1013720 from '../surveys/1013720.json' with { type: 'json' }
import { draw as house1015385 } from './house-1015385.js'
import spec1015385 from '../surveys/1015385.json' with { type: 'json' }
import { draw as house1015386 } from './house-1015386.js'
import spec1015386 from '../surveys/1015386.json' with { type: 'json' }
import { draw as house1015387 } from './house-1015387.js'
import spec1015387 from '../surveys/1015387.json' with { type: 'json' }
import { draw as house1019795 } from './house-1019795.js'
import spec1019795 from '../surveys/1019795.json' with { type: 'json' }
import { draw as house1019942 } from './house-1019942.js'
import spec1019942 from '../surveys/1019942.json' with { type: 'json' }
import { draw as house1019944 } from './house-1019944.js'
import spec1019944 from '../surveys/1019944.json' with { type: 'json' }
import { draw as house1038002 } from './house-1038002.js'
import spec1038002 from '../surveys/1038002.json' with { type: 'json' }
import { draw as house1038003 } from './house-1038003.js'
import spec1038003 from '../surveys/1038003.json' with { type: 'json' }
import { draw as house1046764 } from './house-1046764.js'
import spec1046764 from '../surveys/1046764.json' with { type: 'json' }
import { draw as house1046986 } from './house-1046986.js'
import spec1046986 from '../surveys/1046986.json' with { type: 'json' }
import { draw as house1057277 } from './house-1057277.js'
import spec1057277 from '../surveys/1057277.json' with { type: 'json' }
import { draw as house1079928 } from './house-1079928.js'
import spec1079928 from '../surveys/1079928.json' with { type: 'json' }
import { draw as house1087558 } from './house-1087558.js'
import spec1087558 from '../surveys/1087558.json' with { type: 'json' }
import { draw as joralemon } from './joralemon.js'
import joralemonSpec from '../surveys/3002219.json' with { type: 'json' }
import { draw as carriage } from './carriage.js'
import carriageSpec from '../surveys/3002222.json' with { type: 'json' }
import { draw as abingdon } from './abingdon.js'
import abingdonSpec from '../surveys/1011370.json' with { type: 'json' }
import { draw as house3002221 } from './house-3002221.js'
import spec3002221 from '../surveys/3002221.json' with { type: 'json' }
import { draw as house3002327 } from './house-3002327.js'
import spec3002327 from '../surveys/3002327.json' with { type: 'json' }
import { draw as house1009860 } from './house-1009860.js'
import spec1009860 from '../surveys/1009860.json' with { type: 'json' }
import { draw as house4043494 } from './house-4043494.js'
import spec4043494 from '../surveys/4043494.json' with { type: 'json' }
import { draw as house5042188 } from './house-5042188.js'
import spec5042188 from '../surveys/5042188.json' with { type: 'json' }
import { draw as house1009847 } from './house-1009847.js'
import spec1009847 from '../surveys/1009847.json' with { type: 'json' }
import { draw as house1009848 } from './house-1009848.js'
import spec1009848 from '../surveys/1009848.json' with { type: 'json' }
import { draw as house1009830 } from './house-1009830.js'
import spec1009830 from '../surveys/1009830.json' with { type: 'json' }
import { draw as house3001785 } from './house-3001785.js'
import spec3001785 from '../surveys/3001785.json' with { type: 'json' }
import { draw as house1009862 } from './house-1009862.js'
import spec1009862 from '../surveys/1009862.json' with { type: 'json' }
import { draw as house3001784 } from './house-3001784.js'
import spec3001784 from '../surveys/3001784.json' with { type: 'json' }
import { draw as house3001782 } from './house-3001782.js'
import spec3001782 from '../surveys/3001782.json' with { type: 'json' }
import { draw as house3001980 } from './house-3001980.js'
import spec3001980 from '../surveys/3001980.json' with { type: 'json' }
import { draw as house3001783 } from './house-3001783.js'
import spec3001783 from '../surveys/3001783.json' with { type: 'json' }
import { draw as house2000228 } from './house-2000228.js'
import spec2000228 from '../surveys/2000228.json' with { type: 'json' }
import { draw as house5000820 } from './house-5000820.js'
import spec5000820 from '../surveys/5000820.json' with { type: 'json' }
import { draw as house2000229 } from './house-2000229.js'
import spec2000229 from '../surveys/2000229.json' with { type: 'json' }
import { draw as house5000494 } from './house-5000494.js'
import spec5000494 from '../surveys/5000494.json' with { type: 'json' }
import { draw as latimer } from './latimer.js'
import { draw as edenwald } from './edenwald.js'
import { draw as lighthouse } from './lighthouse.js'
import { draw as licLibrary } from './lic-library.js'
import { draw as conference } from './conference.js'
import { draw as lefferts } from './lefferts.js'
import { draw as tredwell } from './tredwell.js'
import { draw as keeper } from './keeper.js'
import latimerSpec from '../surveys/4538072.json' with { type: 'json' }
import edenwaldSpec from '../surveys/2066596.json' with { type: 'json' }
import lighthouseSpec from '../surveys/5157462.json' with { type: 'json' }
import licLibrarySpec from '../surveys/4463561.json' with { type: 'json' }
import conferenceSpec from '../surveys/5087656.json' with { type: 'json' }
import leffertsSpec from '../surveys/3347228.json' with { type: 'json' }
import tredwellSpec from '../surveys/1008785.json' with { type: 'json' }
import keeperSpec from '../surveys/2018218.json' with { type: 'json' }
import { draw as woodrow } from './woodrow.js'
import woodrowSpec from '../surveys/5079725.json' with { type: 'json' }

// An OFM feature may contain many buildings. Never transfer a survey to
// another part, a buffered copy, or a different revision of the frontage.

// The western tile clips the same church to a triangular sliver. Keep
// its original indices for Geometry but draw the survey only in 4815.
const woodrowClip = {
  bin: woodrowSpec.bin,
  feature: woodrowSpec.feature,
  tile: [4814, 6170],
  ring: [[-36800, 41991], [-36800, 41947], [-36815, 41953]],
}
// The eastern buffer contains an unassigned sliver of the Bronx Library Center.
// Suppress only that exact triangle in Illustrated, retain it in Geometry.
const bronxLibraryClip = {
  bin: undefined,
  feature: 2760554620,
  tile: [4829, 6151],
  ring: [[20416, -36635], [20423, -36635], [20416, -36711]],
}
const byTile = new Map()
const individual = [
  [spec1006785, house1006785],
  [spec1013717, house1013717],
  [spec1014131, house1014131],
  [spec1019827, house1019827],
  [spec1026377, house1026377],
  [spec1034834, house1034834],
  [spec1034842, house1034842],
  [spec1035417, house1035417],
  [spec1036492, house1036492],
  [spec1044768, house1044768],
  [spec1047079, house1047079],
  [spec1047422, house1047422],
  [spec1064455, house1064455],
  [spec1064497, house1064497],
  [spec1073036, house1073036],
  [spec1083198, house1083198],
  [spec2007870, house2007870],
  [spec2009573, house2009573],
  [spec2015263, house2015263],
  [spec2018252, house2018252],
  [spec2019288, house2019288],
  [spec2021838, house2021838],
  [spec2025381, house2025381],
  [spec2053752, house2053752],
  [spec3004925, house3004925],
  [spec3022105, house3022105],
  [spec3040218, house3040218],
  [spec3057833, house3057833],
  [spec3058185, house3058185],
  [spec3062158, house3062158],
  [spec3071366, house3071366],
  [spec3104423, house3104423],
  [spec3118362, house3118362],
  [spec3190442, house3190442],
  [spec3207285, house3207285],
  [spec3348863, house3348863],
  [spec4003522, house4003522],
  [spec4006862, house4006862],
  [spec4079228, house4079228],
  [spec4112345, house4112345],
  [spec4168433, house4168433],
  [spec4168474, house4168474],
  [spec4437193, house4437193],
  [spec4444054, house4444054],
  [spec5082852, house5082852],
  [spec5083022, house5083022],
  [spec5106984, house5106984],
  [spec5107516, house5107516],
  [spec1000866, house1000866],
  [spec1001110, house1001110],
  [spec1001233, house1001233],
  [spec1001238, house1001238],
  [spec1001655, house1001655],
  [spec1003065, house1003065],
  [spec1003919, house1003919],
  [spec1004283, house1004283],
  [spec1005808, house1005808],
  [spec1007397, house1007397],
  [spec1007585, house1007585],
  [spec1007810, house1007810],
  [spec1008082, house1008082],
  [spec1008298, house1008298],
  [spec1008983, house1008983],
  [spec1009577, house1009577],
  [spec1009739, house1009739],
  [spec1010252, house1010252],
  [spec1012281, house1012281],
  [spec1012319, house1012319],
  [spec1012876, house1012876],
  [spec1013557, house1013557],
  [spec1013721, house1013721],
  [spec1014018, house1014018],
  [spec1014970, house1014970],
  [spec1015246, house1015246],
  [spec1015388, house1015388],
  [spec1019943, house1019943],
  [spec1025091, house1025091],
  [spec1032564, house1032564],
  [spec1033646, house1033646],
  [spec1034795, house1034795],
  [spec1034798, house1034798],
  [spec1035433, house1035433],
  [spec1035736, house1035736],
  [spec1038224, house1038224],
  [spec1038908, house1038908],
  [spec1044180, house1044180],
  [spec1044191, house1044191],
  [spec1047080, house1047080],
  [spec1047927, house1047927],
  [spec1048645, house1048645],
  [spec1055236, house1055236],
  [spec1057276, house1057276],
  [spec1061250, house1061250],
  [spec1078965, house1078965],
  [spec1079026, house1079026],
  [spec1082079, house1082079],
  [spec1083910, house1083910],
  [spec1084189, house1084189],
  [spec2002893, house2002893],
  [spec2005751, house2005751],
  [spec2007587, house2007587],
  [spec2012219, house2012219],
  [spec2042960, house2042960],
  [spec2057020, house2057020],
  [spec2063175, house2063175],
  [spec2067131, house2067131],
  [spec2082401, house2082401],
  [spec2097100, house2097100],
  [spec2114843, house2114843],
  [spec3001891, house3001891],
  [spec3001917, house3001917],
  [spec3002006, house3002006],
  [spec3002010, house3002010],
  [spec3029501, house3029501],
  [spec3045224, house3045224],
  [spec3046408, house3046408],
  [spec3055034, house3055034],
  [spec3055341, house3055341],
  [spec3055495, house3055495],
  [spec3057384, house3057384],
  [spec3058036, house3058036],
  [spec3063566, house3063566],
  [spec3073751, house3073751],
  [spec3108829, house3108829],
  [spec3137508, house3137508],
  [spec3164290, house3164290],
  [spec3170991, house3170991],
  [spec3217044, house3217044],
  [spec3240121, house3240121],
  [spec3244270, house3244270],
  [spec3253001, house3253001],
  [spec3330611, house3330611],
  [spec3398190, house3398190],
  [spec4004505, house4004505],
  [spec4031256, house4031256],
  [spec4060683, house4060683],
  [spec4081481, house4081481],
  [spec4113403, house4113403],
  [spec4113540, house4113540],
  [spec4131148, house4131148],
  [spec4208845, house4208845],
  [spec4437128, house4437128],
  [spec4437355, house4437355],
  [spec4438667, house4438667],
  [spec4439752, house4439752],
  [spec5008392, house5008392],
  [spec5095332, house5095332],
  [spec1000019, house1000019],
  [spec1000827, house1000827],
  [spec1001013, house1001013],
  [spec1001363, house1001363],
  [spec1001632, house1001632],
  [spec1001675, house1001675],
  [spec1001871, house1001871],
  [spec1001964, house1001964],
  [spec1002347, house1002347],
  [spec1002648, house1002648],
  [spec1003077, house1003077],
  [spec1003301, house1003301],
  [spec1003424, house1003424],
  [spec1003567, house1003567],
  [spec1005465, house1005465],
  [spec1005912, house1005912],
  [spec1006616, house1006616],
  [spec1006642, house1006642],
  [spec1007227, house1007227],
  [spec1007252, house1007252],
  [spec1008002, house1008002],
  [spec1008046, house1008046],
  [spec1008509, house1008509],
  [spec1008788, house1008788],
  [spec1009118, house1009118],
  [spec1009540, house1009540],
  [spec1009582, house1009582],
  [spec1015759, house1015759],
  [spec1016085, house1016085],
  [spec1016184, house1016184],
  [spec1017198, house1017198],
  [spec1017208, house1017208],
  [spec1017991, house1017991],
  [spec1018003, house1018003],
  [spec1019078, house1019078],
  [spec1019495, house1019495],
  [spec1019876, house1019876],
  [spec1022052, house1022052],
  [spec1022552, house1022552],
  [spec1025013, house1025013],
  [spec1031642, house1031642],
  [spec1032188, house1032188],
  [spec1032497, house1032497],
  [spec1032623, house1032623],
  [spec1032652, house1032652],
  [spec1032754, house1032754],
  [spec1032758, house1032758],
  [spec1033199, house1033199],
  [spec1033290, house1033290],
  [spec1033904, house1033904],
  [spec1034085, house1034085],
  [spec1034114, house1034114],
  [spec1034797, house1034797],
  [spec1034799, house1034799],
  [spec1034835, house1034835],
  [spec1035743, house1035743],
  [spec1036163, house1036163],
  [spec1036488, house1036488],
  [spec1038672, house1038672],
  [spec1039815, house1039815],
  [spec1043838, house1043838],
  [spec1043976, house1043976],
  [spec1046823, house1046823],
  [spec1046973, house1046973],
  [spec1046979, house1046979],
  [spec1046985, house1046985],
  [spec1047011, house1047011],
  [spec1047012, house1047012],
  [spec1047024, house1047024],
  [spec1047437, house1047437],
  [spec1047698, house1047698],
  [spec1047699, house1047699],
  [spec1048402, house1048402],
  [spec1049964, house1049964],
  [spec1051438, house1051438],
  [spec1051440, house1051440],
  [spec1051499, house1051499],
  [spec1051699, house1051699],
  [spec1053152, house1053152],
  [spec1054123, house1054123],
  [spec1055048, house1055048],
  [spec1055257, house1055257],
  [spec1055907, house1055907],
  [spec1057093, house1057093],
  [spec1057095, house1057095],
  [spec1057146, house1057146],
  [spec1057150, house1057150],
  [spec1057225, house1057225],
  [spec1057367, house1057367],
  [spec1057928, house1057928],
  [spec1058350, house1058350],
  [spec1058818, house1058818],
  [spec1059551, house1059551],
  [spec1060013, house1060013],
  [spec1060283, house1060283],
  [spec1060987, house1060987],
  [spec1062894, house1062894],
  [spec1063249, house1063249],
  [spec1064328, house1064328],
  [spec1067571, house1067571],
  [spec1073031, house1073031],
  [spec1073877, house1073877],
  [spec1074157, house1074157],
  [spec1075642, house1075642],
  [spec1076761, house1076761],
  [spec1076762, house1076762],
  [spec1078948, house1078948],
  [spec1079661, house1079661],
  [spec1080084, house1080084],
  [spec1080803, house1080803],
  [spec1081239, house1081239],
  [spec1081274, house1081274],
  [spec1081331, house1081331],
  [spec1081823, house1081823],
  [spec1081864, house1081864],
  [spec1082164, house1082164],
  [spec1082165, house1082165],
  [spec1082499, house1082499],
  [spec1083200, house1083200],
  [spec1083301, house1083301],
  [spec1083731, house1083731],
  [spec1083874, house1083874],
  [spec1084034, house1084034],
  [spec1084075, house1084075],
  [spec1084846, house1084846],
  [spec1087257, house1087257],
  [spec1087525, house1087525],
  [spec1087907, house1087907],
  [spec2000081, house2000081],
  [spec2004684, house2004684],
  [spec2019742, house2019742],
  [spec2043514, house2043514],
  [spec2047231, house2047231],
  [spec2057862, house2057862],
  [spec2083193, house2083193],
  [spec2083195, house2083195],
  [spec2084600, house2084600],
  [spec2086089, house2086089],
  [spec2086849, house2086849],
  [spec2096415, house2096415],
  [spec2096911, house2096911],
  [spec2097352, house2097352],
  [spec2097446, house2097446],
  [spec2114529, house2114529],
  [spec2116006, house2116006],
  [spec3000261, house3000261],
  [spec3000324, house3000324],
  [spec3000543, house3000543],
  [spec3000575, house3000575],
  [spec3001642, house3001642],
  [spec3004798, house3004798],
  [spec3010833, house3010833],
  [spec3018376, house3018376],
  [spec3019495, house3019495],
  [spec3022144, house3022144],
  [spec3029636, house3029636],
  [spec3031049, house3031049],
  [spec3033033, house3033033],
  [spec3033058, house3033058],
  [spec3043654, house3043654],
  [spec3047351, house3047351],
  [spec3054908, house3054908],
  [spec3055373, house3055373],
  [spec3057491, house3057491],
  [spec3059185, house3059185],
  [spec3064901, house3064901],
  [spec3115676, house3115676],
  [spec3118485, house3118485],
  [spec3134492, house3134492],
  [spec3182645, house3182645],
  [spec3208316, house3208316],
  [spec3219819, house3219819],
  [spec3329063, house3329063],
  [spec3329154, house3329154],
  [spec3329465, house3329465],
  [spec3330521, house3330521],
  [spec3332518, house3332518],
  [spec3335929, house3335929],
  [spec3336006, house3336006],
  [spec3381924, house3381924],
  [spec3395389, house3395389],
  [spec4009594, house4009594],
  [spec4015673, house4015673],
  [spec4016337, house4016337],
  [spec4144493, house4144493],
  [spec4193437, house4193437],
  [spec4315254, house4315254],
  [spec4436902, house4436902],
  [spec4540097, house4540097],
  [spec5004569, house5004569],
  [spec5010721, house5010721],
  [spec5013545, house5013545],
  [spec5037353, house5037353],
  [spec5042117, house5042117],
  [spec5086916, house5086916],
  [spec5095191, house5095191],
  [spec5113291, house5113291],
  [spec5161873, house5161873],
  [spec1000061, house1000061],
  [spec1000812, house1000812],
  [spec1000829, house1000829],
  [spec1000835, house1000835],
  [spec1000859, house1000859],
  [spec1001009, house1001009],
  [spec1001012, house1001012],
  [spec1001064, house1001064],
  [spec1001235, house1001235],
  [spec1001355, house1001355],
  [spec1001422, house1001422],
  [spec1001591, house1001591],
  [spec1001678, house1001678],
  [spec1001885, house1001885],
  [spec1001967, house1001967],
  [spec1003224, house1003224],
  [spec1004263, house1004263],
  [spec1004784, house1004784],
  [spec1006311, house1006311],
  [spec1006952, house1006952],
  [spec1007941, house1007941],
  [spec1008240, house1008240],
  [spec1008454, house1008454],
  [spec1008491, house1008491],
  [spec1008662, house1008662],
  [spec1008774, house1008774],
  [spec1008823, house1008823],
  [spec1008831, house1008831],
  [spec1008847, house1008847],
  [spec1009722, house1009722],
  [spec1010699, house1010699],
  [spec1011151, house1011151],
  [spec1011691, house1011691],
  [spec1014235, house1014235],
  [spec1015150, house1015150],
  [spec1015316, house1015316],
  [spec1015530, house1015530],
  [spec1015575, house1015575],
  [spec1015650, house1015650],
  [spec1015900, house1015900],
  [spec1016041, house1016041],
  [spec1016055, house1016055],
  [spec1016064, house1016064],
  [spec1016240, house1016240],
  [spec1016921, house1016921],
  [spec1016926, house1016926],
  [spec1017839, house1017839],
  [spec1018039, house1018039],
  [spec1019118, house1019118],
  [spec1020079, house1020079],
  [spec1020152, house1020152],
  [spec1022679, house1022679],
  [spec1024651, house1024651],
  [spec1024685, house1024685],
  [spec1024708, house1024708],
  [spec1024709, house1024709],
  [spec1024712, house1024712],
  [spec1024715, house1024715],
  [spec1024717, house1024717],
  [spec1024728, house1024728],
  [spec1024739, house1024739],
  [spec1024753, house1024753],
  [spec1024755, house1024755],
  [spec1024762, house1024762],
  [spec1024772, house1024772],
  [spec1024783, house1024783],
  [spec1024792, house1024792],
  [spec1024793, house1024793],
  [spec1024820, house1024820],
  [spec1025009, house1025009],
  [spec1030262, house1030262],
  [spec1031141, house1031141],
  [spec1031230, house1031230],
  [spec1031370, house1031370],
  [spec1031371, house1031371],
  [spec1031645, house1031645],
  [spec1032193, house1032193],
  [spec1033195, house1033195],
  [spec1033308, house1033308],
  [spec1033929, house1033929],
  [spec1033933, house1033933],
  [spec1034200, house1034200],
  [spec1034213, house1034213],
  [spec1034223, house1034223],
  [spec1034531, house1034531],
  [spec1035420, house1035420],
  [spec1035460, house1035460],
  [spec1035710, house1035710],
  [spec1038032, house1038032],
  [spec1038659, house1038659],
  [spec1039660, house1039660],
  [spec1043977, house1043977],
  [spec1043992, house1043992],
  [spec1046926, house1046926],
  [spec1046977, house1046977],
  [spec1046984, house1046984],
  [spec1047074, house1047074],
  [spec1047101, house1047101],
  [spec1047486, house1047486],
  [spec1047509, house1047509],
  [spec1047595, house1047595],
  [spec1048792, house1048792],
  [spec1051394, house1051394],
  [spec1052012, house1052012],
  [spec1052335, house1052335],
  [spec1056607, house1056607],
  [spec1056719, house1056719],
  [spec1057054, house1057054],
  [spec1057065, house1057065],
  [spec1057186, house1057186],
  [spec1057187, house1057187],
  [spec1057188, house1057188],
  [spec1057312, house1057312],
  [spec1057331, house1057331],
  [spec1057372, house1057372],
  [spec1058250, house1058250],
  [spec1058276, house1058276],
  [spec1059332, house1059332],
  [spec1059835, house1059835],
  [spec1063096, house1063096],
  [spec1063381, house1063381],
  [spec1063403, house1063403],
  [spec1066992, house1066992],
  [spec1076254, house1076254],
  [spec1076316, house1076316],
  [spec1078701, house1078701],
  [spec1080669, house1080669],
  [spec1080677, house1080677],
  [spec1080841, house1080841],
  [spec1080842, house1080842],
  [spec1081578, house1081578],
  [spec1081602, house1081602],
  [spec1082351, house1082351],
  [spec1082757, house1082757],
  [spec1084464, house1084464],
  [spec1086188, house1086188],
  [spec1087066, house1087066],
  [spec1087728, house1087728],
  [spec1087756, house1087756],
  [spec1088405, house1088405],
  [spec1088447, house1088447],
  [spec1088760, house1088760],
  [spec1089271, house1089271],
  [spec2000677, house2000677],
  [spec2002459, house2002459],
  [spec2003313, house2003313],
  [spec2018226, house2018226],
  [spec2097032, house2097032],
  [spec2102052, house2102052],
  [spec3000256, house3000256],
  [spec3000350, house3000350],
  [spec3001915, house3001915],
  [spec3002009, house3002009],
  [spec3002076, house3002076],
  [spec3002558, house3002558],
  [spec3008877, house3008877],
  [spec3020373, house3020373],
  [spec3024627, house3024627],
  [spec3029628, house3029628],
  [spec3029665, house3029665],
  [spec3029670, house3029670],
  [spec3029748, house3029748],
  [spec3052609, house3052609],
  [spec3053009, house3053009],
  [spec3053020, house3053020],
  [spec3056953, house3056953],
  [spec3059154, house3059154],
  [spec3064408, house3064408],
  [spec3116871, house3116871],
  [spec3117845, house3117845],
  [spec3124536, house3124536],
  [spec3146153, house3146153],
  [spec3247005, house3247005],
  [spec3259310, house3259310],
  [spec3335288, house3335288],
  [spec3335867, house3335867],
  [spec3339260, house3339260],
  [spec4000465, house4000465],
  [spec4000698, house4000698],
  [spec4001353, house4001353],
  [spec4147452, house4147452],
  [spec4208869, house4208869],
  [spec4210048, house4210048],
  [spec4215624, house4215624],
  [spec4437132, house4437132],
  [spec4438077, house4438077],
  [spec4442434, house4442434],
  [spec4448767, house4448767],
  [spec4458851, house4458851],
  [spec4464056, house4464056],
  [spec4538714, house4538714],
  [spec4539849, house4539849],
  [spec5000063, house5000063],
  [spec1000020, house1000020],
  [spec1000025, house1000025],
  [spec1000029, house1000029],
  [spec1000042, house1000042],
  [spec1000043, house1000043],
  [spec1000807, house1000807],
  [spec1000809, house1000809],
  [spec1000810, house1000810],
  [spec1000820, house1000820],
  [spec1000821, house1000821],
  [spec1000823, house1000823],
  [spec1000824, house1000824],
  [spec1000874, house1000874],
  [spec1000876, house1000876],
  [spec1001024, house1001024],
  [spec1001025, house1001025],
  [spec1001029, house1001029],
  [spec1001031, house1001031],
  [spec1001037, house1001037],
  [spec1001060, house1001060],
  [spec1001084, house1001084],
  [spec1001108, house1001108],
  [spec1001143, house1001143],
  [spec1001227, house1001227],
  [spec1001230, house1001230],
  [spec1001237, house1001237],
  [spec1001241, house1001241],
  [spec1001242, house1001242],
  [spec1001249, house1001249],
  [spec1001280, house1001280],
  [spec1001320, house1001320],
  [spec1001354, house1001354],
  [spec1001835, house1001835],
  [spec1002288, house1002288],
  [spec1003374, house1003374],
  [spec1003388, house1003388],
  [spec1006644, house1006644],
  [spec1006818, house1006818],
  [spec1006836, house1006836],
  [spec1007378, house1007378],
  [spec1008626, house1008626],
  [spec1010379, house1010379],
  [spec1011170, house1011170],
  [spec1011698, house1011698],
  [spec1012280, house1012280],
  [spec1012311, house1012311],
  [spec1013560, house1013560],
  [spec1015177, house1015177],
  [spec1015764, house1015764],
  [spec1015937, house1015937],
  [spec1016004, house1016004],
  [spec1016063, house1016063],
  [spec1016131, house1016131],
  [spec1016304, house1016304],
  [spec1016749, house1016749],
  [spec1016880, house1016880],
  [spec1017019, house1017019],
  [spec1017084, house1017084],
  [spec1017097, house1017097],
  [spec1017124, house1017124],
  [spec1017181, house1017181],
  [spec1017594, house1017594],
  [spec1017597, house1017597],
  [spec1017602, house1017602],
  [spec1018279, house1018279],
  [spec1018895, house1018895],
  [spec1019119, house1019119],
  [spec1022577, house1022577],
  [spec1022665, house1022665],
  [spec1023163, house1023163],
  [spec1024663, house1024663],
  [spec1024737, house1024737],
  [spec1024788, house1024788],
  [spec1024795, house1024795],
  [spec1024982, house1024982],
  [spec1024993, house1024993],
  [spec1030880, house1030880],
  [spec1033718, house1033718],
  [spec1034203, house1034203],
  [spec1034207, house1034207],
  [spec1034208, house1034208],
  [spec1034215, house1034215],
  [spec1034346, house1034346],
  [spec1034517, house1034517],
  [spec1034786, house1034786],
  [spec1034827, house1034827],
  [spec1035053, house1035053],
  [spec1035404, house1035404],
  [spec1035434, house1035434],
  [spec1035712, house1035712],
  [spec1035713, house1035713],
  [spec1035780, house1035780],
  [spec1035792, house1035792],
  [spec1036061, house1036061],
  [spec1036151, house1036151],
  [spec1036224, house1036224],
  [spec1036460, house1036460],
  [spec1036890, house1036890],
  [spec1037547, house1037547],
  [spec1037988, house1037988],
  [spec1037996, house1037996],
  [spec1038577, house1038577],
  [spec1043957, house1043957],
  [spec1046670, house1046670],
  [spec1046765, house1046765],
  [spec1046842, house1046842],
  [spec1047971, house1047971],
  [spec1048902, house1048902],
  [spec1056039, house1056039],
  [spec1058803, house1058803],
  [spec1059496, house1059496],
  [spec1062235, house1062235],
  [spec1062244, house1062244],
  [spec1063531, house1063531],
  [spec1064262, house1064262],
  [spec1064361, house1064361],
  [spec1069344, house1069344],
  [spec1071438, house1071438],
  [spec1072695, house1072695],
  [spec1073539, house1073539],
  [spec1074330, house1074330],
  [spec1076265, house1076265],
  [spec1076680, house1076680],
  [spec1077403, house1077403],
  [spec1077426, house1077426],
  [spec1078940, house1078940],
  [spec1079143, house1079143],
  [spec1079146, house1079146],
  [spec1079215, house1079215],
  [spec1079216, house1079216],
  [spec1079245, house1079245],
  [spec1079992, house1079992],
  [spec1080606, house1080606],
  [spec1081059, house1081059],
  [spec1081966, house1081966],
  [spec1083094, house1083094],
  [spec1083181, house1083181],
  [spec1083247, house1083247],
  [spec1083346, house1083346],
  [spec1085950, house1085950],
  [spec1085972, house1085972],
  [spec1086164, house1086164],
  [spec1087119, house1087119],
  [spec1087152, house1087152],
  [spec1087170, house1087170],
  [spec1087184, house1087184],
  [spec1088533, house1088533],
  [spec1089746, house1089746],
  [spec2002870, house2002870],
  [spec2005755, house2005755],
  [spec2014129, house2014129],
  [spec2028890, house2028890],
  [spec2098784, house2098784],
  [spec2118170, house2118170],
  [spec3000259, house3000259],
  [spec3002108, house3002108],
  [spec3021055, house3021055],
  [spec3026500, house3026500],
  [spec3026581, house3026581],
  [spec3061568, house3061568],
  [spec3071480, house3071480],
  [spec3250346, house3250346],
  [spec3319505, house3319505],
  [spec3385667, house3385667],
  [spec3397012, house3397012],
  [spec3398591, house3398591],
  [spec4079979, house4079979],
  [spec4112147, house4112147],
  [spec4430341, house4430341],
  [spec5000187, house5000187],
  [spec1001100, house1001100],
  [spec1005602, house1005602],
  [spec1009433, house1009433],
  [spec1017089, house1017089],
  [spec1019100, house1019100],
  [spec1034035, house1034035],
  [spec1034221, house1034221],
  [spec1036205, house1036205],
  [spec1043990, house1043990],
  [spec1051479, house1051479],
  [spec1076192, house1076192],
  [spec1083136, house1083136],
  [spec1087469, house1087469],
  [spec1000828, house1000828],
  [spec1001674, house1001674],
  [spec1001905, house1001905],
  [spec1004990, house1004990],
  [spec1014951, house1014951],
  [spec1015277, house1015277],
  [spec1035778, house1035778],
  [spec1036082, house1036082],
  [spec1036465, house1036465],
  [spec1080939, house1080939],
  [spec1087537, house1087537],
  [spec1087769, house1087769],
  [spec1087954, house1087954],
  [spec4039452, house4039452],
  [spec1001047, house1001047],
  [spec1003778, house1003778],
  [spec1008423, house1008423],
  [spec1015700, house1015700],
  [spec1018103, house1018103],
  [spec1019520, house1019520],
  [spec1034796, house1034796],
  [spec1035462, house1035462],
  [spec1039787, house1039787],
  [spec1048696, house1048696],
  [spec1081886, house1081886],
  [spec2000493, house2000493],
  [spec3337157, house3337157],
  [spec1001004, house1001004],
  [spec1007207, house1007207],
  [spec1015393, house1015393],
  [spec1017016, house1017016],
  [spec1035728, house1035728],
  [spec1057375, house1057375],
  [spec1079153, house1079153],
  [spec1080959, house1080959],
  [spec2012406, house2012406],
  [spec2013545, house2013545],
  [spec2082433, house2082433],
  [spec3001084, house3001084],
  [spec3057479, house3057479],
  [spec3059187, house3059187],
  [spec3396582, house3396582],
  [spec4005016, house4005016],
  [spec1000808, house1000808],
  [spec1016130, house1016130],
  [spec1041224, house1041224],
  [spec1077229, house1077229],
  [spec1079877, house1079877],
  [spec1080930, house1080930],
  [spec4436691, house4436691],
  [spec1007253, house1007253],
  [spec1013720, house1013720],
  [spec1015385, house1015385],
  [spec1015386, house1015386],
  [spec1015387, house1015387],
  [spec1019795, house1019795],
  [spec1019942, house1019942],
  [spec1019944, house1019944],
  [spec1038002, house1038002],
  [spec1038003, house1038003],
  [spec1046764, house1046764],
  [spec1046986, house1046986],
  [spec1057277, house1057277],
  [spec1079928, house1079928],
  [spec1087558, house1087558],
  [spec3002221, house3002221],
  [spec3002327, house3002327],
  [spec1009860, house1009860],
  [spec4043494, house4043494],
  [spec5042188, house5042188],
  [spec1009847, house1009847],
  [spec1009848, house1009848],
  [spec1009830, house1009830],
  [spec3001785, house3001785],
  [spec1009862, house1009862],
  [spec3001784, house3001784],
  [spec3001782, house3001782],
  [spec3001980, house3001980],
  [spec3001783, house3001783],
  [spec2000228, house2000228],
  [spec5000820, house5000820],
  [spec2000229, house2000229],
  [spec5000494, house5000494],
  [latimerSpec, latimer],
  [edenwaldSpec, edenwald],
  [lighthouseSpec, lighthouse],
  [licLibrarySpec, licLibrary],
  [conferenceSpec, conference],
  [leffertsSpec, lefferts],
  [tredwellSpec, tredwell],
  [keeperSpec, keeper],
  [woodrowSpec, woodrow],
  [joralemonSpec, joralemon],
  [carriageSpec, carriage],
  [abingdonSpec, abingdon],
]
const drawing = new Map(individual.map(([spec, draw]) => [spec.bin, draw]))
for (const spec of [library, woodrowClip, bronxLibraryClip, ...terrace, ...individual.map(([spec]) => spec)]) {
  const key = spec.tile.join(',')
  if (!byTile.has(key)) byTile.set(key, new Map())
  byTile.get(key).set(spec.bin, spec)
}
const special = new Map([fifth, hudson].map((site) => [site.tile, openingStudy(site)]))
const pennTile = '4824,6157'
special.set(pennTile, (...args) => gardenStudy(...args) ?? pennStudy(...args))
// A neighboring tile may repeat all or part of a surveyed wall in its buffer.
// Only hide the recorded copy in Illustrated; leave other parts of the BIN alone.
const buffersByTile = new Map()
for (const [tile, bin, feature, height, ring] of [
  ['4825,6156', 1046764, 2048762140, 19, [[4155,534],[4150,531],[4146,539],[4140,536],[4133,549],[4125,545],[4135,523],[4132,522],[4150,490],[4160,496],[4160,524],[4155,534]]],
  ['4823,6160', 1079153, 3112909522, 92, [[3595,-57],[3583,-64],[3593,-64],[3611,-53],[3594,-24],[3580,-33],[3595,-57]]],
  ['4833,6152', 2082433, 2848294240, 10, [[4120,1469],[4116,1451],[4157,1440],[4160,1451],[4160,1459],[4120,1469]]],
  ['4823,6165', 3396582, 2485651250, 22, [[4154,899],[4156,900],[4158,897],[4160,899],[4160,918],[4153,913],[4149,914],[4145,911],[4154,899]]],
  ['4823,6165', 3396582, 2485651250, 22, [[4160,924],[4160,994],[4160,1010],[4140,1035],[4094,999],[4122,964],[4126,967],[4136,954],[4134,953],[4139,947],[4136,945],[4144,936],[4146,938],[4150,932],[4152,934],[4160,924]]],
  ['4827,6157', 4005016, 2805997260, 28, [[11,3134],[-64,3243],[-64,3137],[-38,3099],[11,3134]]],
  ['4824,6159', 1001674, 2862750682, 165, [[-6,3635],[52,3672],[-58,3847],[-64,3843],[-64,3803],[18,3674],[-16,3652],[-6,3635]]],
  ['4824,6159', 1001905, 33633700, 30, [[-54,3221],[-50,3215],[-64,3206],[-64,3188],[-59,3179],[37,3236],[18,3265],[-54,3221]]],
  ['4825,6156', 1036082, 1461172232, 215, [[1781,4125],[1844,4160],[1690,4160],[1687,4159],[1720,4099],[1778,4131],[1781,4125]]],
  ['4824,6157', 1034221, 2661706662, 31, [[4160,2050],[4125,2030],[4158,1971],[4160,1972],[4160,2050]]],
  ['4824,6160', 1001143, 2780763692, 20, [[-57,1991],[-34,2016],[-46,2026],[-64,2006],[-64,1957],[-45,1980],[-57,1991]]],
  ['4823,6160', 1001320, 36963790, 19, [[4160,1713],[4142,1685],[4159,1674],[4152,1663],[4160,1657],[4160,1713]]],
  ['4823,6159', 1002288, 2496642630, 24, [[4159,2811],[4145,2803],[4160,2777],[4160,2810],[4159,2811]]],
  ['4824,6158', 1006818, 33574330, 17, [[3106,4160],[3105,4138],[3112,4138],[3111,4130],[3118,4129],[3116,4107],[3140,4105],[3163,4118],[3164,4136],[3150,4137],[3152,4160],[3106,4160]]],
  ['4824,6159', 1006836, 33403970, 24, [[3296,-64],[3282,-38],[3235,-64],[3296,-64]]],
  ['4823,6158', 1011170, 2496653440, 15, [[4160,3364],[4142,3368],[4131,3311],[4160,3305],[4160,3364]]],
  ['4824,6158', 1011698, 2478508330, 26, [[-28,1737],[-30,1736],[-64,1798],[-64,1706],[-23,1728],[-28,1737]]],
  ['4825,6158', 1017019, 2866071822, 92, [[-64,198],[-49,206],[-64,234],[-64,198]]],
  ['4824,6157', 1017084, 2652748622, 15, [[4102,4120],[4149,4146],[4142,4160],[4079,4160],[4102,4120]]],
  ['4825,6157', 1017084, 2652748622, 15, [[6,4120],[53,4146],[46,4160],[-17,4160],[6,4120]]],
  ['4825,6158', 1017084, 2652748622, 15, [[6,24],[53,50],[-11,166],[-59,139],[6,24]]],
  ['4825,6157', 1017124, 2651492260, 19, [[22,3848],[-64,3801],[-42,3761],[8,3789],[15,3776],[51,3796],[22,3848]]],
  ['4824,6157', 1017602, 2652999830, 31, [[4160,3011],[4158,3014],[4100,2982],[4137,2914],[4160,2926],[4160,3011]]],
  ['4825,6158', 1018279, 2478642150, 16, [[-22,841],[-21,840],[-24,838],[-9,810],[36,835],[20,865],[-22,841]]],
  ['4825,6158', 1018895, 2481431210, 21, [[423,-24],[404,-34],[420,-64],[442,-64],[437,-56],[434,-57],[427,-44],[432,-41],[423,-24]]],
  ['4824,6155', 1030880, 2692419310, 19, [[4160,3516],[4101,3484],[4100,3481],[4102,3478],[4105,3477],[4106,3478],[4116,3460],[4113,3458],[4132,3423],[4160,3438],[4160,3516]]],
  ['4824,6155', 1033718, 2708982032, 40, [[4160,3076],[4109,3048],[4122,3026],[4126,3028],[4141,3000],[4160,3010],[4160,3076]]],
  ['4825,6157', 1034203, 35631880, 42, [[-64,2026],[-38,2040],[-54,2070],[-64,2064],[-64,2026]]],
  ['4824,6157', 1034215, 2652729940, 57, [[4137,2148],[4107,2131],[4134,2082],[4160,2097],[4160,2105],[4137,2148]]],
  ['4825,6156', 1046670, 2651479750, 55, [[4138,800],[4141,793],[4114,778],[4128,754],[4160,771],[4160,805],[4157,810],[4138,800]]],
  ['4825,6156', 1046765, 2048762140, 19, [[4132,522],[4124,517],[4118,527],[4112,524],[4136,482],[4150,490],[4132,522]]],
  ['4826,6155', 1046842, 2669265620, 74, [[-15,3931],[44,3963],[11,4022],[-12,4009],[-6,3998],[-15,3992],[-18,3998],[-44,3984],[-15,3931]]],
  ['4826,6156', 1047971, 2668696430, 45, [[680,2],[653,50],[637,41],[641,35],[641,30],[624,21],[619,31],[605,23],[631,-25],[680,2]]],
  ['4826,6156', 1048902, 2646223290, 5, [[1644,-5],[1672,-58],[1681,-62],[1705,-49],[1704,-40],[1676,13],[1644,-5]]],
  ['4826,6154', 1056039, 36236630, 25, [[-64,2121],[-27,2142],[-34,2154],[-30,2156],[-31,2158],[-27,2160],[-44,2190],[-52,2187],[-59,2199],[-64,2196],[-64,2121]]],
  ['4826,6154', 1058803, 35716050, 24, [[2677,28],[2633,3],[2651,-30],[2637,-38],[2650,-62],[2709,-30],[2677,28]]],
  ['4826,6154', 1059496, 36295540, 32, [[-16,1510],[-49,1569],[-64,1560],[-64,1536],[-42,1496],[-16,1510]]],
  ['4826,6152', 1062235, 36607160, 13, [[2861,4089],[2890,4106],[2860,4160],[2849,4160],[2829,4149],[2861,4089]]],
  ['4826,6153', 1062244, 36282640, 11, [[2700,-29],[2685,-37],[2700,-64],[2719,-64],[2700,-29]]],
  ['4826,6152', 1063531, 2718820390, 15, [[4160,407],[4153,420],[4156,422],[4135,459],[4130,456],[4129,458],[4075,429],[4081,419],[4078,417],[4090,396],[4093,397],[4098,387],[4109,393],[4118,378],[4149,396],[4151,392],[4160,397],[4160,407]]],
  ['4826,6151', 1064361, 2750609830, 20, [[4148,2438],[4148,2441],[4160,2444],[4160,2510],[4121,2500],[4124,2484],[4123,2484],[4125,2476],[4126,2477],[4130,2460],[4129,2460],[4136,2435],[4148,2438]]],
  ['4827,6154', 1074330, 36257080, 14, [[-47,2954],[-16,2971],[-23,2983],[-33,2978],[-62,3031],[-64,3030],[-64,2984],[-47,2954]]],
  ['4826,6154', 1076680, 2712859170, 35, [[36,1657],[38,1660],[38,1663],[35,1666],[33,1666],[30,1663],[30,1658],[24,1655],[-41,1773],[-64,1761],[-64,1591],[40,1649],[36,1657]]],
  ['4823,6159', 1077426, 2780932252, 40, [[3404,4160],[3410,4150],[3404,4146],[3421,4116],[3494,4160],[3404,4160]]],
  ['4823,6159', 1079146, 11015128672, 17, [[3735,4160],[3746,4144],[3772,4160],[3735,4160]]],
  ['4823,6160', 1079215, 2780422580, 33, [[3815,19],[3801,10],[3800,12],[3684,-61],[3686,-64],[3867,-64],[3815,19]]],
  ['4823,6160', 1079216, 1094581250, 68, [[3886,61],[3868,50],[3887,18],[3865,4],[3846,36],[3816,17],[3867,-64],[3874,-64],[3897,-49],[3882,-23],[3903,-11],[3918,-37],[3939,-24],[3886,61]]],
  ['4825,6157', 1081059, 2651492900, 43, [[-51,1962],[-61,1980],[-64,1978],[-64,1955],[-51,1962]]],
  ['4824,6159', 1081966, 36976950, 15, [[3841,4160],[3837,4111],[3882,4107],[3887,4160],[3841,4160]]],
  ['4827,6152', 2002870, 36607340, 18, [[3045,4122],[3011,4107],[2994,4147],[3022,4160],[2944,4160],[2976,4091],[2971,4089],[2986,4055],[3060,4088],[3045,4122]]],
  ['4829,6153', 2005755, 37436230, 15, [[18,2883],[-24,2936],[-51,2915],[-37,2897],[-41,2894],[-37,2889],[-33,2893],[-27,2885],[-22,2889],[-17,2882],[-37,2866],[-30,2857],[-24,2861],[-19,2854],[18,2883]]],
  ['4828,6151', 2014129, 2760618820, 18, [[3112,-64],[3107,-55],[3109,-50],[3105,-43],[3097,-40],[3088,-46],[3081,-33],[3065,-42],[3068,-48],[3052,-58],[3048,-52],[3042,-56],[3045,-61],[3043,-63],[3043,-64],[3112,-64]]],
  ['4825,6163', 3026500, 2418104090, 14, [[-9,209],[38,239],[20,266],[-26,236],[-9,209]]],
  ['4825,6163', 3026581, 2418119690, 29, [[-64,263],[-28,286],[-26,282],[-14,290],[-21,301],[-24,299],[-43,329],[-38,333],[-43,340],[-42,341],[-55,361],[-56,360],[-61,368],[-64,367],[-64,263]]],
  ['4826,6160', 3071480, 2411593170, 16, [[4150,2400],[4137,2350],[4123,2354],[4119,2338],[4160,2327],[4160,2397],[4150,2400]]],
  ['4824,6160', 3250346, 2418237040, 18, [[3277,4141],[3281,4141],[3281,4160],[3171,4160],[3172,4132],[3223,4134],[3224,4120],[3258,4121],[3258,4125],[3278,4125],[3277,4141]]],
  ['4824,6167', 3385667, 2488455990, 21, [[4160,2041],[4085,2052],[4079,2009],[4160,1997],[4160,2041]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3110,4160],[3112,4159],[3112,4160],[3110,4160]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3114,4160],[3120,4155],[3124,4160],[3114,4160]]],
  ['4831,6159', 4079979, 2505372770, 14, [[3149,4160],[3160,4152],[3155,4145],[3203,4110],[3201,4107],[3214,4098],[3216,4101],[3218,4100],[3245,4137],[3213,4160],[3149,4160]]],
  ['4831,6157', 4112147, 2846208550, 18, [[3753,-20],[3755,-21],[3766,5],[3750,12],[3756,29],[3723,43],[3700,-12],[3713,-17],[3709,-24],[3723,-30],[3726,-22],[3734,-26],[3729,-38],[3742,-44],[3753,-20]]],
  ['4832,6156', 4430341, 2488660610, 11, [[736,4160],[738,4159],[734,4149],[749,4143],[753,4154],[750,4155],[752,4160],[736,4160]]],
]) {
  if (!buffersByTile.has(tile)) buffersByTile.set(tile, new Map())
  const local = buffersByTile.get(tile)
  if (!local.has(bin)) local.set(bin, [])
  local.get(bin).push({ feature, height, ring })
}

export function studiesFor(key) {
  const fit = groundStudiesFor(key)
  if (key !== pennTile) return fit
  // Only the Penn Plaza matcher opts into elevated features (the cantilever
  // and two wings). Ordinary studies still never see positive base heights.
  const study = (...args) => fit(...args)
  study.elevated = pennStudy
  return study
}

function groundStudiesFor(key) {
  const primary = primaryStudiesFor(key)
  const buffers = buffersByTile.get(key)
  if (!buffers) return primary
  return (feature, rings, bin) => {
    const copies = buffers.get(bin)
    if (copies && feature.extent === 4096 && rings.length === 1) {
      const points = rings[0]
      for (const copy of copies) {
        if (copy.feature !== feature.id || copy.height !== feature.properties.render_height ||
            feature.properties.render_min_height || copy.ring.length !== points.length) continue
        if (copy.ring.every(([x, y], i) => points[i].x === x && points[i].y === y)) return () => {}
      }
    }
    return primary?.(feature, rings, bin)
  }
}

function primaryStudiesFor(key) {
  const opening =
    key === '4824,6156' || key === '4825,6156'
      ? circleStudies(...key.split(',').map(Number))
      : special.get(key)
  const local = byTile.get(key)
  if (!local) return opening
  const [tx, ty] = key.split(',').map(Number)
  return (feature, rings, bin) => {
    const spec = local.get(bin)
    if (!spec) return opening?.(feature, rings, bin)
    if (feature.id !== spec.feature || feature.extent !== 4096 || rings.length !== 1) return
    const points = rings[0].slice(0, -1)
    if (points.length !== spec.ring.length) return
    const match = (p, [x, z]) =>
      p.x + (tx - ORIGIN[0]) * 4096 === x && p.y + (ty - ORIGIN[1]) * 4096 === z
    const start = points.findIndex((p) => match(p, spec.ring[0]))
    if (
      start >= 0 &&
      spec.ring.every((pair, i) => match(points[(start + points.length - i) % points.length], pair))
    )
      return spec === woodrowClip || spec === bronxLibraryClip ? () => {} : (m) => drawStudy(m, spec)
  }
}

export function drawStudy(m, spec) {
  const draw = drawing.get(spec.bin)
  if (draw) return draw(m, spec)
  if (spec.fit?.rearHeight != null) return rowHouse(m, spec)
  // The library photo constrains just the street plane. Carry the laser profile
  // back along both mapped side walls, interpolating the small taper of the lot.
  const [a, b, c, d] = spec.ring.map((p) => p.map((v) => (v * TILE) / 4096))
  const w = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / w,
    v = (b[1] - a[1]) / w
  const grade = -0.68
  const { stone, trim, brick, sash, pane, door } = Object.fromEntries(
    Object.entries(spec.palette).map(([key, hex]) => [key, parseInt(hex, 16)]),
  )
  const height = spec.planes[0][2],
    depth = spec.planes.at(-1)[1]
  const edge = (from, to, t, h) => [
    from[0] + ((to[0] - from[0]) * t) / depth,
    h + grade,
    from[1] + ((to[1] - from[1]) * t) / depth,
  ]
  const left = (t, h) => edge(a, d, t, h),
    right = (t, h) => edge(b, c, t, h)
  const quad = (points, color, light = 1, kind = 0) =>
    m.quad(...points.map((p) => m.vertex(...p, color, light, kind)))
  let prev = -1.32
  for (const [t, T, y, Y] of spec.planes) {
    quad([left(t, y), right(t, y), right(T, Y), left(T, Y)], 0x756e68, 1.06)
    quad([left(t, -1.32), left(T, -1.32), left(T, Y), left(t, y)], brick, 0.74)
    quad([right(t, -1.32), right(T, -1.32), right(T, Y), right(t, y)], brick, 0.89)
    if (prev !== y)
      quad(
        [left(t, prev), right(t, prev), right(t, y), left(t, y)],
        t === 0 ? stone : brick,
        t === 0 ? 1 : 0.79,
        t === 0 ? 0.25 : 0,
      )
    prev = Y
  }
  quad([left(depth, -1.32), right(depth, -1.32), right(depth, prev), left(depth, prev)], brick, 0.69)
  const face = (points, color, kind = 0, light = 1) =>
    quad(
      points.map(([x, y, z]) => [a[0] + u * x - v * z, grade + y, a[1] + v * x + u * z]),
      color,
      light,
      kind || (color === sash || color === door ? 0 : 0.25),
    )
  function panel(l, y, r, h, z, color, back, kind = 0) {
    const ring = (q) => [
      [l, y, q],
      [r, y, q],
      [r, h, q],
      [l, h, q],
    ]
    const front = ring(z)
    face(front, color, kind)
    if (back === undefined) return
    const rear = ring(back)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], rear[j], rear[i]], color, 0, [0.49, 0.79, 1.04, 0.66][i])
    }
  }
  // Course spacing, relief, sash subdivisions and colours are illustrative.
  const [base, , frieze] = spec.levels
  for (let i = 1; i * 0.48 < frieze; i++) {
    const y = i * 0.48,
      joint = y < base ? 0.044 : 0.019
    panel(0, y, w, y + joint, 0.01, 0x988f80)
    for (let x = i % 2 ? 0.83 : 1.66; x < w; x += 1.66) panel(x, y - 0.48, x + joint, y, 0.01, 0xaca493)
  }
  for (const y of spec.levels) {
    panel(0, y - 0.09, w, y, 0.09, 0x9a907d, 0)
    panel(-0.04, y, w + 0.04, y + 0.18, 0.19, trim, 0)
  }
  for (const x of [0, w - 0.32]) panel(x, 0, x + 0.32, height - 0.4, 0.09, stone, 0)
  panel(0, 0, w, 0.59, 0.12, 0x938577, 0)
  for (let x = 0.16; x < w - 0.12; x += 0.21)
    panel(x, height - 0.84, x + 0.116, height - 0.57, 0.24, trim, 0.01)
  for (const [y, z, h] of [
    [-0.58, 0.29, 0.16],
    [-0.42, 0.43, 0.25],
    [-0.17, 0.69, 0.17],
  ])
    panel(-z * 0.5, height + y, w + z * 0.5, height + y + h, z, trim, 0)
  const shadow = 0x958977
  function oval(cx, cy, rx, ry, z, color) {
    const at = (i) => [cx + rx * Math.cos((i * Math.PI) / 8), cy + ry * Math.sin((i * Math.PI) / 8), z]
    for (let i = 0; i < 16; i += 2) face([[cx, cy, z], at(i), at(i + 1), at(i + 2)], color)
  }
  if (spec.ornament.frieze) {
    for (const side of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const x = w / 2 + side * w * (0.211 + 0.022 * i)
        panel(x - 0.11, frieze + 0.24, x + 0.11, frieze + 0.87, 0.06, shadow)
        face(
          [
            [x - 0.13, frieze + 0.53, 0.1],
            [x, frieze + 0.88, 0.1],
            [x + 0.13, frieze + 0.53, 0.1],
            [x, frieze + 0.22, 0.1],
          ],
          trim,
        )
      }
  }
  if (spec.legend)
    lettering({ face }, spec.legend, w / 2, frieze + 0.4, 0.066, w * 0.385, 0.32, 0x846a46, 1.1, 0)

  for (const [kind, l, y, r, h] of spec.openings) {
    const cx = (l + r) / 2,
      rad = (r - l) / 2,
      entry = kind === 'entry',
      arch = entry || kind === 'arch'
    const spring = arch ? h - rad : h
    panel(l - 0.07, y - 0.07, r + 0.07, spring + 0.025, 0.061, sash)
    panel(
      l + 0.04,
      y + 0.05,
      r - 0.04,
      spring - 0.06,
      0.076,
      entry ? 0xa78a62 : pane,
      undefined,
      entry ? 9.25 : 9.375,
    )
    for (const x of [l - 0.18, r + 0.05]) panel(x, y - 0.075, x + 0.13, spring + 0.03, 0.17, stone, 0.01)
    panel(l - 0.14, y - 0.105, r + 0.14, y, 0.21, trim, 0.01)
    panel(l - 0.09, spring - 0.085, r + 0.09, spring + 0.04, 0.13, sash)
    const columns = rad > 0.96 ? 4 : 2
    for (let j = 1; j < columns; j++) {
      const x = l + (j * (r - l)) / columns,
        thickness = j === columns / 2 ? 0.048 : 0.021
      panel(x - thickness, y, x + thickness, spring, 0.104, sash)
    }
    for (let j = 1; j < 4; j++) {
      const p = y + (spring - y) * [0, 0.19, 0.48, 0.72][j]
      const bar = j === 3 && h - y > 3 ? 0.103 : 0.025
      panel(l, p - bar, r, p + bar, 0.108, sash)
    }
    if (arch) {
      const p = (i, r, z) => [
        cx + r * Math.cos((i * Math.PI) / 24),
        spring + r * Math.sin((i * Math.PI) / 24),
        z,
      ]
      for (let i = 0; i < 24; i++) {
        face([p(i, 0, 0.072), p(i, rad, 0.072), p(i + 1, rad, 0.072), p(i + 1, 0, 0.072)], pane, 9.375)
        for (const [lo, hi, z, color] of [
          [rad - 0.07, rad + 0.055, 0.12, sash],
          [rad + 0.055, rad + 0.29, 0.19, trim],
        ])
          face([p(i, lo, z), p(i, hi, z), p(i + 1, hi, z), p(i + 1, lo, z)], color)
        if (i % 2 === 0)
          face(
            [
              p(i, rad + 0.3, 0.05),
              p(i, rad + 0.75, 0.05),
              p(i + 0.105, rad + 0.75, 0.05),
              p(i + 0.105, rad + 0.3, 0.05),
            ],
            shadow,
          )
        if (i % 4 === 0)
          face([p(i, 0, 0.1), p(i, rad, 0.1), p(i + 0.28, rad, 0.1), p(i + 0.28, 0, 0.1)], sash)
      }
      panel(l - 0.075, spring - 0.095, r + 0.075, spring + 0.065, 0.14, sash)
      face(
        [
          [cx - 0.14, h + 0.25, 0.22],
          [cx + 0.14, h + 0.25, 0.22],
          [cx + 0.36, base - 0.09, 0.22],
          [cx - 0.36, base - 0.09, 0.22],
        ],
        trim,
      )
      if (entry) {
        oval(cx, base - 0.77, 0.49, 0.82, 0.225, shadow)
        oval(cx, base - 0.77, 0.37, 0.68, 0.242, trim)
        oval(cx, base - 0.77, 0.26, 0.49, 0.253, 0xb5a58f)
        if (spec.ornament.lanterns)
          for (const x of [l - 1, r + 1]) {
            panel(x - 0.075, 2.25, x + 0.075, 2.74, 0.32, sash, 0.04)
            panel(x - 0.18, 2.62, x + 0.18, 3.32, 0.43, 0xffd99a, 0.13, 9.25)
            for (const y of [2.57, 3.32]) panel(x - 0.26, y, x + 0.26, y + 0.09, 0.49, sash, 0.01)
            for (const dx of [-0.195, 0, 0.195])
              panel(x + dx - 0.024, 2.64, x + dx + 0.024, 3.32, 0.456, sash)
            panel(x - 0.05, 3.41, x + 0.05, 3.55, 0.32, sash, 0.21)
          }
        panel(l - 0.02, 0, r + 0.02, 3.11, 0.118, sash)
        for (const x of [cx - 0.45, cx + 0.45]) {
          panel(x - 0.43, 0, x + 0.43, 2.47, 0.141, door)
          panel(x - 0.32, 0.64, x + 0.32, 2.31, 0.157, 0x273336)
          panel(x - 0.02, 0.94, x + 0.02, 1.38, 0.18, 0xdfb773)
        }
        panel(l - 0.15, 2.92, r + 0.15, 3.03, 0.32, sash, 0.12)
      }
    } else if (kind === 'bow' || kind === 'gable') {
      panel(l - 0.36, h + 0.04, r + 0.36, h + 0.62, 0.18, stone, 0)
      panel(l - 0.54, h + 0.62, r + 0.54, h + 0.77, 0.33, trim, 0)
      for (const x of [l - 0.24, r + 0.07]) {
        panel(x - 0.05, y, x + 0.18, h + 0.59, 0.2, shadow, 0.02)
        panel(x, y, x + 0.14, h + 0.62, 0.235, trim, 0.19)
        panel(x - 0.08, h + 0.1, x + 0.2, h + 0.29, 0.28, stone, 0.15)
      }
      panel(l - 0.19, h + 0.14, r + 0.19, h + 0.24, 0.222, shadow)
      panel(l - 0.31, h + 0.52, r + 0.31, h + 0.62, 0.257, shadow)
      const steps = kind === 'bow' ? 16 : 2
      function crest(i, off) {
        const f = (i * 2) / steps - 1
        return [cx + f * (rad + 0.49), h + 0.77 + off + 0.68 * (1 - f * f), 0.24]
      }
      for (let i = 0; i < steps; i++) {
        const a = crest(i, 0),
          b = crest(i + 1, 0)
        face([[a[0], h + 0.77, 0.21], [b[0], h + 0.77, 0.21], b, a], 0xbbae99)
        face([a, b, crest(i + 1, 0.08), crest(i, 0.08)], shadow)
        face([crest(i, 0.08), crest(i + 1, 0.08), crest(i + 1, 0.18), crest(i, 0.18)], trim)
      }
    }
  }
}
