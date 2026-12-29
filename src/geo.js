import westViews from './west-views.json' with { type: 'json' }

// Local x east, z south, y up. A fixed NYC latitude keeps model units in meters.
export const TILE = (40075016.686 * Math.cos((40.72 * Math.PI) / 180)) / 16384
export const ORIGIN = [4824, 6160]
export const rad = Math.PI / 180
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function project(lon, lat) {
  return {
    x: (((lon + 180) / 360) * 16384 - ORIGIN[0]) * TILE,
    z: ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) * 8192 - ORIGIN[1]) * TILE,
  }
}

export function geographic(x, z) {
  const lon = ((x / TILE + ORIGIN[0]) * 360) / 16384 - 180
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (z / TILE + ORIGIN[1]) / 8192))) / rad
  return { lon, lat }
}

// Longitude, latitude, bearing, altitude, horizontal approach distance, marker height.
function place(name, borough, lon, lat, bearing, alt, distance, height = 10) {
  const { x, z } = project(lon, lat)
  const yaw = bearing * rad
  const pitch = Math.atan2(alt - height * 0.38, distance)
  const view = { x: x - Math.sin(yaw) * distance, z: z + Math.cos(yaw) * distance, y: alt, yaw, pitch }
  if (!height) view.pitch = 0.351
  return { name, borough, x, z, height, view }
}
function parkStop(name, lon, lat, bearing, alt, distance, height) {
  const p = place(name, 'Manhattan', lon, lat, bearing, alt, distance, height)
  p.view.pitch = Math.atan2(alt - height, distance)
  p.park = true
  p.slug = name.toLowerCase().replaceAll(' ', '-')
  return p
}

function rooftop(slug, name, borough, x, z, bearing, alt, distance, height) {
  const { lon, lat } = geographic(x, z)
  const stop = place(name, borough, lon, lat, bearing, alt, distance, height)
  stop.slug = slug
  stop.view.pitch = Math.atan2(alt - height, distance)
  return stop
}
function sidewalk(walk, name, x, z, yaw, pitch, deck, borough = 'Manhattan') {
  const { lon, lat } = geographic(x, z)
  return {
    ...place(name, borough, lon, lat, yaw, 58, 78, 12),
    walk,
    streetView: { yaw: yaw * rad, pitch: pitch * rad, entry: true, deck },
  }
}
function garden(...args) {
  const stop = sidewalk(...args)
  stop.streetView.garden = true
  return stop
}
// Retain older shared camera links without advertising these as landmarks.
export const unlisted = [
  sidewalk('bin-1006785', '21 Stuyvesant Street', 1308.262, -1774.462, 319.258, -15.8, -0.68, 'Manhattan'),
  sidewalk('bin-1013717', '241 West 14th Street', 201.4, -2830.952, 77.1581, -20.2, -0.68, 'Manhattan'),
  sidewalk('bin-1014131', '236 West 23rd Street', 588.757, -3426.167, 227.215, -14.5, -0.68, 'Manhattan'),
  sidewalk('bin-1019827', '223 East 25th Street', 1922.621, -2854.325, 18.202, -19.7, -0.68, 'Manhattan'),
  sidewalk('bin-1026377', '432 West 44th Street', 911.377, -5168.012, 228.4588, -12.65, -0.68, 'Manhattan'),
  sidewalk('bin-1034834', '10 West 56th Street', 2422.278, -5423.952, 227.615, -22.9, -0.68, 'Manhattan'),
  sidewalk('bin-1034842', '30 West 56th Street', 2360.788, -5460.003, 234.2536, -21.65, -0.68, 'Manhattan'),
  sidewalk('bin-1035417', '17 East 47th Street', 2244.141, -4688.401, 349.7299, -24, -0.68, 'Manhattan'),
  sidewalk('bin-1036492', '116 East 55th Street', 2788.242, -5129.603, 209.4746, -16.2, -0.68, 'Manhattan'),
  sidewalk('bin-1044768', '346 East 69th Street', 3840.845, -5831.867, 198.1041, -26.94, -0.68, 'Manhattan'),
  sidewalk('bin-1047079', '60 East 93rd Street', 4136.04, -7907.606, 204.762, -20, -0.68, 'Manhattan'),
  sidewalk('bin-1047422', '7 East 95th Street', 4081.38, -8119.711, 58.762, -16.7, -0.68, 'Manhattan'),
  sidewalk('bin-1064455', '178 Bennett Avenue', 5885.978, -15833.365, 248.8451, -19.75, -0.68, 'Manhattan'),
  sidewalk('bin-1064497', 'Church of St. Jude', 7097.355, -16617.478, 160.4717, -12.6, -0.68, 'Manhattan'),
  sidewalk('bin-1073036', '1130 Fifth Avenue', 3965.479, -8084.08, 83.233, -12.65, -0.68, 'Manhattan'),
  sidewalk('bin-1083198', 'Blackwell House', 4440.459, -5176.17, 132.407, -13.5, -0.9, 'Manhattan'),
  sidewalk('bin-2007870', 'Grand Concourse Library', 7896.861, -14462.566, 36.518, -8.5, -0.68, 'Bronx'),
  sidewalk('bin-2009573', 'Tremont Library', 8880.305, -14734.431, 125.0205, -12.45, -0.725, 'Bronx'),
  sidewalk('bin-2015263', 'Jerome Park Library', 8662.049, -17314.261, 173.682, -3.9, -0.68, 'Bronx'),
  sidewalk('bin-2018252', 'Valentine–Varian House', 10486.817, -18217.013, 105.0149, -13.67, -0.68, 'Bronx'),
  sidewalk('bin-2019288', 'Woodlawn Heights Library', 11482.618, -20800.649, 213.6544, -12.93, -0.68, 'Bronx'),
  sidewalk('bin-2021838', 'Soundview Library', 11891.057, -11644.484, 30.8968, -5.86, -0.68, 'Bronx'),
  sidewalk('bin-2025381', 'Clason’s Point Library', 10905.174, -12926.88, 274.727, -2.53, -0.68, 'Bronx'),
  sidewalk('bin-2053752', 'Allerton Library', 11840.678, -17030.26, 85.4928, -10.75, -0.68, 'Bronx'),
  sidewalk('bin-3004925', '440 Clinton Street', 454.721, 3617.018, 290.846, -16.8, -0.68, 'Brooklyn'),
  sidewalk('bin-3022105', '271 9th Street', 1388.352, 4910.424, 6.436, -25.4, -0.68, 'Brooklyn'),
  sidewalk('bin-3040218', 'Saratoga Library', 7516.889, 3235.187, 249.4, -5.4, -0.68, 'Brooklyn'),
  sidewalk('bin-3057833', '70 Lefferts Place', 3642.172, 3642.588, 195.652, -16.7073, -0.68, 'Brooklyn'),
  sidewalk('bin-3058185', 'Wunsch Building', 1579.901, 2196.871, 52.525, -14.7, -0.9, 'Brooklyn'),
  sidewalk('bin-3062158', '66 North 6th Street', 3574.539, -600.282, 213.4, -13.1, -0.68, 'Brooklyn'),
  sidewalk('bin-3071366', 'Bushwick–Boerum Substation', 5446.395, 852.246, 152.413, -16.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3104423', '5224 Tilden Avenue', 6460.489, 7304.479, 153.288, -11.8978, -0.68, 'Brooklyn'),
  sidewalk('bin-3118362', 'Cortelyou Library', 3193.006, 8155.944, 40.449, -5.2, -2, 'Brooklyn'),
  sidewalk('bin-3190442', '2138 McDonald Avenue', 2615.413, 12641.914, 265.853, -11.95, -0.68, 'Brooklyn'),
  sidewalk('bin-3207285', 'Joost Van Nuyse House', 5110.033, 9544.687, 262.3, -9.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3348863', 'Brooklyn Music School', 2256.277, 3084.997, 220.733, -12.5, -0.68, 'Brooklyn'),
  sidewalk('bin-4003522', '31-11 Thomson Avenue', 5793, -3437.3, 22, -8.5, -0.68, 'Queens'),
  sidewalk('bin-4006862', 'Astoria Center of Israel', 6702.499, -6189.782, 117.4234, -11.6, -0.68, 'Queens'),
  sidewalk('bin-4079228', 'Ralph Bunche House', 14083.7, 817.9, 189.1, -13.2, -0.68, 'Queens'),
  sidewalk('bin-4112345', 'Flushing Friends Meeting House', 14629.05, -5470.6, 117.5, -14.8, -0.68, 'Queens'),
  sidewalk('bin-4168433', 'Cornelius Van Wyck House', 21221.6, -6615.91, 232.1, -10.18, -0.68, 'Queens'),
  sidewalk('bin-4168474', 'Allen-Beville House', 21372.73, -6565.516, 97.1912, -10.4, -0.68, 'Queens'),
  sidewalk('bin-4437193', 'Langston Hughes Community Library', 11433.028, -4816.866, 23.9675, -6.8, -0.68, 'Queens'),
  sidewalk('bin-4444054', 'Fresh Meadows Library', 18726.443, -3094.056, 226.4193, -2.22, -0.68, 'Queens'),
  sidewalk('bin-5082852', 'Seguine Mansion', -16334.94, 22109.548, 346.176, -14.8, -1.78, 'Staten Island'),
  sidewalk('bin-5083022', '5910 Amboy Road', -16909.25, 20929.832, 170.4895, -11.9, -0.68, 'Staten Island'),
  sidewalk('bin-5106984', 'Temple Emanu-El', -10915.886, 9085.081, 276.6125, -18.5, -0.68, 'Staten Island'),
  sidewalk('bin-5107516', 'Billiou-Stillwell-Perine House', -8129.601, 13411.646, 71.787, -6.25, -0.68, 'Staten Island'),
  sidewalk('bin-1000866', '100 Old Slip', -379.1951, 1165.9707, 94.1223, -18.1, -0.68, 'Manhattan'),
  sidewalk('bin-1001110', 'John Street Methodist Church', -347.655, 517.147, 190.6384, -17.2, -0.68, 'Manhattan'),
  sidewalk('bin-1001233', '14 Vesey Street', -475.945, 248.118, 64.0111, -18.7, -0.68, 'Manhattan'),
  sidewalk('bin-1001238', '22 Barclay Street', -488.095, 126.228, 164.805, -10.95, -0.68, 'Manhattan'),
  sidewalk('bin-1001655', '8 Thomas Street', -136.746, -237.896, 173.8852, -23.3, -0.68, 'Manhattan'),
  sidewalk('bin-1003065', 'Odd Fellows Hall', 456.385, -668.972, 170.3948, -16.5, -0.68, 'Manhattan'),
  sidewalk('bin-1003919', '97 Bowery', 711.59, -393.339, 116.303, -19.0, -0.68, 'Manhattan'),
  sidewalk('bin-1004283', '180 Stanton Street', 1685.604, -674.141, 1.2658, -13.25, -0.68, 'Manhattan'),
  sidewalk('bin-1005808', '415 East 6th Street', 1560.68, -1344.888, 13.9562, -17.5, -0.68, 'Manhattan'),
  sidewalk('bin-1007397', '222 Bowery', 900.047, -891.322, 297.163, -15.35, -0.68, 'Manhattan'),
  sidewalk('bin-1007585', '101 Spring Street', 351.53, -1046.015, 60.175, -19, -0.68, 'Manhattan'),
  sidewalk('bin-1007810', '116 Sullivan Street', 107.5652, -1346.4023, 290.5978, -19.35, -0.68, 'Manhattan'),
  sidewalk('bin-1008082', '203 Prince Street', 79.031, -1421.734, 36.4912, -16.4, -0.68, 'Manhattan'),
  sidewalk('bin-1008298', '272 Avenue of the Americas', 146.069, -1716.282, 136.6284, -17.1, -0.68, 'Manhattan'),
  sidewalk('bin-1008983', '125 East 11th Street', 1228.63, -1959.985, 45.3095, -21, -0.68, 'Manhattan'),
  sidewalk('bin-1009577', '24 West 12th Street', 693.01, -2366.838, 187.2214, -19, -0.68, 'Manhattan'),
  sidewalk('bin-1009739', '278 Spring Street', -251.825, -1323.996, 185.7991, -18.25, -0.68, 'Manhattan'),
  sidewalk('bin-1010252', 'Church of St. Joseph in Greenwich Village', 301.524, -2046.908, 319.635, -12, -0.68, 'Manhattan'),
  sidewalk('bin-1012281', '512 West 19th Street', -253.606, -3534.239, 158.1948, -20.8, -0.68, 'Manhattan'),
  sidewalk('bin-1012319', '154 Eleventh Avenue', -318.195, -3796.315, 115.89, -17, -0.68, 'Manhattan'),
  sidewalk('bin-1012876', '446 West 36th Street', 552.346, -4636.231, 201.9837, -16.6, -0.68, 'Manhattan'),
  sidewalk('bin-1013557', 'West Side Jewish Center', 720.307, -4334.321, 19.086, -17.05, -0.68, 'Manhattan'),
  sidewalk('bin-1013721', '229 West 14th Street', 255.8375, -2803.6488, 353.5241, -18.9, -0.68, 'Manhattan'),
  sidewalk('bin-1014018', '243 West 20th Street', 422.342, -3230.49, 41.963, -16.4, -0.68, 'Manhattan'),
  sidewalk('bin-1014970', 'Japanese American United Church', 752.238, -3472.06, 124.3623, -11.8, -0.68, 'Manhattan'),
  sidewalk('bin-1015246', 'Church of the Holy Innocents', 1356.277, -4279.848, 232.4085, -23.7, -0.68, 'Manhattan'),
  sidewalk('bin-1015388', '17 West 16th Street', 835.508, -2657.997, 352.7841, -14, -0.68, 'Manhattan'),
  sidewalk('bin-1019943', '208 East 30th Street', 2070.991, -3220.366, 254.829, -15.5, -0.68, 'Manhattan'),
  sidewalk('bin-1025091', '339 West 47th Street', 1241.399, -5258.671, 74.2278, -14, -0.68, 'Manhattan'),
  sidewalk('bin-1032564', 'Ohab Zedek', 2959.75, -8758.626, 215.1752, -21.5, -0.68, 'Manhattan'),
  sidewalk('bin-1033646', 'Advent Lutheran Church', 2594.287, -8778.235, 92.996, -16.14, -0.68, 'Manhattan'),
  sidewalk('bin-1034795', '15 West 54th Street', 2305.099, -5291.455, 37.1075, -21.2, -0.68, 'Manhattan'),
  sidewalk('bin-1034798', '7 West 54th Street', 2337.598, -5273.153, 14.548, -21.75, -0.68, 'Manhattan'),
  sidewalk('bin-1035433', '5 East 48th Street', 2213.56, -4795.031, 60.9711, -21.75, -0.68, 'Manhattan'),
  sidewalk('bin-1035736', '4 East 54th Street', 2455.266, -5226.217, 183.097, -22.3, -0.68, 'Manhattan'),
  sidewalk('bin-1038224', '219 East 49th Street', 2831.451, -4540.12, 15.731, -16, -0.68, 'Manhattan'),
  sidewalk('bin-1038908', '327 East 47th Street', 2982.676, -4276.882, 55.398, -22, -0.68, 'Manhattan'),
  sidewalk('bin-1044180', 'Yorkville Library', 4018.461, -6680.398, 189.23, -13.2, -0.68, 'Manhattan'),
  sidewalk('bin-1044191', '250 East 79th Street', 4124.3511, -6602.4207, 273.0272, -12.8, -0.68, 'Manhattan'),
  sidewalk('bin-1047080', '56 East 93rd Street', 4115.95, -7916.876, 212.6612, -28, -0.68, 'Manhattan'),
  sidewalk('bin-1047927', '1025 Park Avenue', 3929.097, -7320.646, 149.2949, -15, -0.665, 'Manhattan'),
  sidewalk('bin-1048645', 'Hungarian House of New York', 4111.709, -6895.733, 39.905, -10.5, -0.68, 'Manhattan'),
  sidewalk('bin-1055236', 'Harry Belafonte 115th Street Library', 4244.148, -9886.458, 0.1871, -21.7, -0.68, 'Manhattan'),
  sidewalk('bin-1057276', '319 West 107th Street', 2932.8503, -9884.9631, 21.7726, -21.5, -0.68, 'Manhattan'),
  sidewalk('bin-1061250', '465 West 142nd Street', 4684.843, -12143.188, 10.243, -19.3, -0.68, 'Manhattan'),
  sidewalk('bin-1078965', '54 Pearl Street', -653.2443, 1160.3076, 121.6, -15.4, -0.68, 'Manhattan'),
  sidewalk('bin-1079026', 'Bialystoker Synagogue', 1763.712, -162.955, 299.541, -16.4, -0.68, 'Manhattan'),
  sidewalk('bin-1082079', '1745 First Avenue', 4760.566, -7317.809, 349.8378, -22, -0.68, 'Manhattan'),
  sidewalk('bin-1083910', '540 East 76th Street', 4578.654, -6069.458, 229.681, -10.2, -0.68, 'Manhattan'),
  sidewalk('bin-1084189', 'Morris-Jumel Mansion', 5495.658, -13405.244, 45.96, -13.75, -1.78, 'Manhattan'),
  sidewalk('bin-2002893', 'Andrew Freedman Home', 7077.96, -13214.011, 303.5638, -15.25, -1.78, 'Bronx'),
  sidewalk('bin-2005751', 'St. Athanasius Church', 9203.496, -11667.849, 49.3887, -15, -0.68, 'Bronx'),
  sidewalk('bin-2007587', 'Tremont Baptist Church', 8609.763, -14952.152, 268.1529, -20.6, -0.68, 'Bronx'),
  sidewalk('bin-2012219', 'Our Lady of Mount Carmel', 9931.3733, -15692.4094, 345.8205, -18.7, -0.68, 'Bronx'),
  sidewalk('bin-2042960', 'Church of Saint Dominic', 11510.541, -14518.199, 290.0171, -21, -0.68, 'Bronx'),
  sidewalk('bin-2057020', 'Church of the Immaculate Conception', 11774.226, -18151.497, 185.9292, -19, -0.68, 'Bronx'),
  sidewalk('bin-2063175', 'Wakefield Library', 12155.425, -19760.411, 122.665, -7, -0.68, 'Bronx'),
  sidewalk('bin-2067131', 'Public School 15', 14586.819, -19731.586, 103.7032, -13.25, -0.68, 'Bronx'),
  sidewalk('bin-2082401', '175 Belden Street', 18718.331, -13880.937, 30.8562, -12.6, -0.68, 'Bronx'),
  sidewalk('bin-2097100', 'Immaculate Conception Church', 7234.949, -11465.1689, 13.5232, -48.7, -0.68, 'Bronx'),
  sidewalk('bin-2114843', 'Van Cortlandt House Museum', 9194.627, -19718.426, 11.154, -13.7, -0.9, 'Bronx'),
  sidewalk('bin-3001891', '125 Henry Street', 880.681, 1916.415, 70.604, -20.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3001917', '50 Monroe Place', 940.635, 2106.6, 357.188, -26.6, -0.725, 'Brooklyn'),
  sidewalk('bin-3002006', 'Center for Brooklyn History', 1004.597, 2108.733, 234.336, -19.35, -0.68, 'Brooklyn'),
  sidewalk('bin-3002010', '134 Pierrepont Street', 989.254, 2105.35, 151.093, -21, -0.68, 'Brooklyn'),
  sidewalk('bin-3029501', 'Congregation Kol Israel', 3850.056, 4607.926, 5.4691, -13.2, -0.68, 'Brooklyn'),
  sidewalk('bin-3045224', '767 Putnam Avenue', 6162.526, 3092.19, 357.448, -19.5, -0.68, 'Brooklyn'),
  sidewalk('bin-3046408', 'Macon Library', 5805.308, 3465.975, 40.732, -8.65, -0.68, 'Brooklyn'),
  sidewalk('bin-3055034', 'Caroline Ladd Pratt House', 3003.159, 2549.533, 51.5523, -14.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3055341', 'Apostolic Faith Church', 3224.853, 2872.855, 13.433, -14.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3055495', 'Clinton Hill Library', 3218.524, 2953.87, 275.2893, -3, -0.68, 'Brooklyn'),
  sidewalk('bin-3057384', 'Bedford Library', 4061.912, 3555.847, 229.3014, -9.5, -0.68, 'Brooklyn'),
  sidewalk('bin-3058036', 'Walt Whitman Library', 2189.138, 2174.71, 69.0311, -10, -0.68, 'Brooklyn'),
  sidewalk('bin-3063566', 'Williamsburg Art & Historical Center', 3375.031, 390.71, 65.13, -21.7, -0.68, 'Brooklyn'),
  sidewalk('bin-3073751', 'DeKalb Library', 6375.976, 2104.4, 186.674, -11.7, -0.68, 'Brooklyn'),
  sidewalk('bin-3108829', '203 East 37th Street', 5136.826, 6875.744, 75.7706, -14.7, -0.68, 'Brooklyn'),
  sidewalk('bin-3137508', 'Congregation Beth El of Boro Park', 1406.209, 9037.8, 308.097, -18.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3164290', 'Saitta House', -1031.958, 10742.764, 32.581, -14.8, -0.68, 'Brooklyn'),
  sidewalk('bin-3170991', 'Young Israel of Flatbush', 3235.756, 9640.78, 218.814, -13.8, -0.68, 'Brooklyn'),
  sidewalk('bin-3217044', 'Flatlands Dutch Reformed Church', 5677.893, 9978.13, 104.547, -11.6, -0.9, 'Brooklyn'),
  sidewalk('bin-3240121', 'Hendrick I. Lott House', 6025.031, 11489.008, 195.7207, -6.5, -0.68, 'Brooklyn'),
  sidewalk('bin-3244270', '2915 Ocean Parkway', 3070.405, 14912.497, 110.095, -15.8, -0.68, 'Brooklyn'),
  sidewalk('bin-3253001', 'New Lots Community Church', 9945.978, 5445.371, 176.0539, -17.5, -0.68, 'Brooklyn'),
  sidewalk('bin-3330611', 'Saint Saviour High School', 2293.556, 5204.106, 251.1684, -20.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3398190', 'South Brooklyn Community High School', -874.364, 4001.62, 126.329, -5.8, -0.68, 'Brooklyn'),
  sidewalk('bin-4004505', '37-20 29th Street', 5990.082, -4604.783, 273.798, -10.6, -0.68, 'Queens'),
  sidewalk('bin-4031256', 'Woodside Community Church', 8182.262, -3408.973, 127.0218, -13.5, -0.68, 'Queens'),
  sidewalk('bin-4060683', 'Church of the Transfiguration', 8672.757, -1104.238, 325.3031, -16.7, -0.68, 'Queens'),
  sidewalk('bin-4081481', 'Vander Ende–Onderdonk House', 7098.797, 336.058, 262.04, -9.8, -1.56, 'Queens'),
  sidewalk('bin-4113403', 'Bowne House', 15084.238, -5430.093, 42.6002, -9, -0.68, 'Queens'),
  sidewalk('bin-4113540', 'Voelker Orth Museum', 15848.765, -5627.227, 347.165, -9.68, -0.68, 'Queens'),
  sidewalk('bin-4131148', 'Bay Terrace Library', 19172.514, -7627.744, 285.8342, -4.1, -0.68, 'Queens'),
  sidewalk('bin-4208845', 'La Casina', 17244.934, 1087.646, 38.3268, -7.2, -0.68, 'Queens'),
  sidewalk('bin-4437128', 'P.S. 212Q', 10032.197, -4351.247, 80.294, -21.1, -0.68, 'Queens'),
  sidewalk('bin-4437355', 'Congregation Tifereth Israel', 12728.956, -3160.371, 171.3493, -12.53, -0.68, 'Queens'),
  sidewalk('bin-4438667', 'King Manor Museum', 16893.768, 1237.85, 338.9625, -12.85, -1.78, 'Queens'),
  sidewalk('bin-4439752', 'St Monica’s Church façade', 17399.379, 1336.596, 273.98, -18, -0.68, 'Queens'),
  sidewalk('bin-5008392', 'Gardiner-Tyler House', -9143.941, 10073.176, 16.6651, -7, -0.68, 'Staten Island'),
  sidewalk('bin-5095332', 'Jacques Marchais Museum of Tibetan Art', -11349.479, 15294.672, 133.3145, -1.4, -0.68, 'Staten Island'),
  sidewalk('bin-1000019', '8 State Street', -845.2182, 1289.7894, 46.1567, -19.4, -0.68, 'Manhattan'),
  sidewalk('bin-1001363', 'The Peck Slip School', 100.217, 573.336, 103.0829, -14, -0.68, 'Manhattan'),
  sidewalk('bin-1001632', '287 Broadway', -161.0198, -72.0827, -75.288, -21, -0.68, 'Manhattan'),
  sidewalk('bin-1002347', '254 Canal Street', 295.5808, -501.8058, 260.3033, -14.7, -0.68, 'Manhattan'),
  sidewalk('bin-1003077', '149 Mulberry Street', 550.23, -561.133, 288.676, -17.5, -0.68, 'Manhattan'),
  sidewalk('bin-1003424', 'Chatham Square Library', 645.381, 35.532, 194.6764, -20.5, -0.68, 'Manhattan'),
  sidewalk('bin-1005465', 'Kehila Kedosha Janina', 1073.664, -489.5345, 347.8257, -12.6, -0.68, 'Manhattan'),
  sidewalk('bin-1005912', 'St. Nicholas of Myra Orthodox Church', 1825.033, -1557.341, 246.9747, -26.6, -0.68, 'Manhattan'),
  sidewalk('bin-1006616', 'The Ukrainian Museum', 1208.484, -1552.715, 211.024, -17.75, -0.68, 'Manhattan'),
  sidewalk('bin-1007227', '440 Broome Street', 324.197, -872.426, 88.343, -16.5, -0.68, 'Manhattan'),
  sidewalk('bin-1008046', 'Saint Anthony of Padua Church', 204.311, -1530.123, 174.8131, -16.5, -0.9, 'Manhattan'),
  sidewalk('bin-1008509', '380 Lafayette Street', 873.517, -1474.786, 337.0815, -18.6, -0.68, 'Manhattan'),
  sidewalk('bin-1009118', '25 East 10th Street', 896.9937, -2058.5116, 38.6785, -20.6, -0.68, 'Manhattan'),
  sidewalk('bin-1009540', 'Church of the Ascension', 721.521, -2171.496, 314, -23.8, -0.68, 'Manhattan'),
  sidewalk('bin-1017208', '58 Park Avenue', 2040.5409, -3937.8772, -58.5973, -24, -0.68, 'Manhattan'),
  sidewalk('bin-1019078', '57 Park Avenue', 2041.195, -3938.114, 139.823, -19.65, -0.68, 'Manhattan'),
  sidewalk('bin-1019876', 'St. Illuminator’s Armenian Apostolic Cathedral', 1989.794, -2995.765, 38.081, -17.7, -0.68, 'Manhattan'),
  sidewalk('bin-1025013', 'St. Luke’s Lutheran Church', 1291.958, -5145.743, 188.4384, -23.5, -0.68, 'Manhattan'),
  sidewalk('bin-1032188', 'West-Park Presbyterian Church', 2424.901, -8206.2, 73.9888, -20, -0.68, 'Manhattan'),
  sidewalk('bin-1032497', 'Trinity School', 2729.3995, -8505.6892, 48.3663, -23.2, -0.68, 'Manhattan'),
  sidewalk('bin-1032652', "All Angels' Church", 1989.704, -7891.77, 74.0687, -20.6, -0.68, 'Manhattan'),
  sidewalk('bin-1033199', 'Saint Ignatius of Antioch Church', 2226.616, -8422.412, 146.9543, -16.5, -0.68, 'Manhattan'),
  sidewalk('bin-1033290', 'B’nai Jeshurun', 2333.588, -8451.476, 2.697, -22, -0.68, 'Manhattan'),
  sidewalk('bin-1034797', '11 West 54th Street', 2320.6915, -5282.6449, 39.8904, -30.5, -0.68, 'Manhattan'),
  sidewalk('bin-1034799', '5 West 54th Street', 2343.24, -5270.144, 18.4724, -21.8, -0.68, 'Manhattan'),
  sidewalk('bin-1034835', '12 West 56th Street', 2419.593, -5427.156, 246.444, -18.5, -0.68, 'Manhattan'),
  sidewalk('bin-1035743', '19 East 54th Street', 2505.598, -5177.974, 22.8143, -21.8, -0.68, 'Manhattan'),
  sidewalk('bin-1036163', 'Saint Agnes Church', 2480.411, -4193.095, 354.9217, -21.7, -0.68, 'Manhattan'),
  sidewalk('bin-1036488', 'Central Synagogue', 2868.388, -5085.046, 250.7142, -20.7, -0.68, 'Manhattan'),
  sidewalk('bin-1038672', '304 East 44th Street', 2803.915, -4118.535, 212.395, -23, -0.68, 'Manhattan'),
  sidewalk('bin-1043838', '239–241 East 62nd Street', 3391.729, -5431.525, 20.1045, -16, -0.68, 'Manhattan'),
  sidewalk('bin-1046823', 'Park Avenue Christian Church', 3917.8354, -7299.9078, -93.064, -15.9, -0.68, 'Manhattan'),
  sidewalk('bin-1047011', 'James A. Burden House', 3932.033, -7835.931, 352.111, -22, -0.68, 'Manhattan'),
  sidewalk('bin-1047437', '12 East 96th Street', 4134.775, -8184.096, 211.3571, -9.2, -0.68, 'Manhattan'),
  sidewalk('bin-1047698', '1015 Park Avenue', 3891.931, -7289.25, 123.5082, -16.25, -0.68, 'Manhattan'),
  sidewalk('bin-1049964', '339 East 84th Street', 4435.594, -6899.011, 58.837, -19.8, -0.68, 'Manhattan'),
  sidewalk('bin-1051438', '7 East 96th Street', 4119.483, -8191.122, 16.388, -15.7, -0.68, 'Manhattan'),
  sidewalk('bin-1051440', 'Lucy Drexel Dahlgren House', 4134.774, -8183.774, 52.956, -14.8, -0.68, 'Manhattan'),
  sidewalk('bin-1051699', 'Saint Francis de Sales Church', 4427.183, -8020.422, 17.341, -19.5, -0.68, 'Manhattan'),
  sidewalk('bin-1054123', 'Langston Hughes House', 5352.858, -10409.288, 189.751, -15.1, -0.68, 'Manhattan'),
  sidewalk('bin-1055048', 'Masjid Malcolm Shabazz', 4556.441, -9830.657, 226.796, -15.8, -0.68, 'Manhattan'),
  sidewalk('bin-1055257', '35 West 96th Street', 3180.681, -8713.492, 0.2919, -20.8, -0.68, 'Manhattan'),
  sidewalk('bin-1055907', '164 West 100th Street', 3021.092, -9206.837, 166.7846, -23.8, -0.68, 'Manhattan'),
  sidewalk('bin-1057095', '318 West 100th Street', 2653.4746, -9403.0381, 204.5182, -25.8, -0.68, 'Manhattan'),
  sidewalk('bin-1057150', '329 West 101st Street', 2705.73765, -9448.27914, -5.22789, -23, -0.68, 'Manhattan'),
  sidewalk('bin-1058350', 'Mother African Methodist Episcopal Zion Church', 5253.74, -11390.815, 202.171, -23.75, -0.68, 'Manhattan'),
  sidewalk('bin-1059551', 'St. Joseph of the Holy Family', 4213.433, -10837.713, 347.3075, -9.0, -0.68, 'Manhattan'),
  sidewalk('bin-1060013', 'Abyssinian Baptist Church', 5272.777, -11467.67, 200.048, -27.8, -0.68, 'Manhattan'),
  sidewalk('bin-1060283', '221 West 138th Street', 5097.661, -11559.17, 66.82, -18.5, -0.86, 'Manhattan'),
  sidewalk('bin-1062894', 'Saint Rose of Lima', 5480.621, -13844.172, 210.811, -22.25, -0.68, 'Manhattan'),
  sidewalk('bin-1063249', 'Church of Our Lady of Esperanza', 4826.4233, -13384.5544, 236.4773, -21.85, -0.68, 'Manhattan'),
  sidewalk('bin-1064328', 'Dyckman Street Parks Building', 6149.829, -17249.691, 216.4364, -13.35, -0.68, 'Manhattan'),
  sidewalk('bin-1067571', '208 West 13th Street', 237.994, -2710.25, 168.8672, -21.8, -0.68, 'Manhattan'),
  sidewalk('bin-1073877', 'St. Joseph’s Church, Yorkville', 4705.542, -7053.0391, 238.797, -31, -0.68, 'Manhattan'),
  sidewalk('bin-1075642', 'Islamic Cultural Center of New York', 4638.278, -7925.609, 35.2524, -16.5, -0.68, 'Manhattan'),
  sidewalk('bin-1076761', '16 Chittenden Avenue', 5413.142, -15765.465, 159.354, -14, -0.9, 'Manhattan'),
  sidewalk('bin-1078948', 'First Chinese Presbyterian Church', 804.531, 109.5477, 310.317, -17.5, -0.68, 'Manhattan'),
  sidewalk('bin-1080084', '393 Lafayette Street', 894.958, -1547.103, 81.7715, -19.5, -0.68, 'Manhattan'),
  sidewalk('bin-1080803', 'Calvary Church', 1397.138, -2798.983, 105.782, -15, -0.68, 'Manhattan'),
  sidewalk('bin-1081331', 'St. Nicholas Russian Orthodox Cathedral', 4191.934, -8252.364, 28.8842, -24.6, -0.68, 'Manhattan'),
  sidewalk('bin-1081864', 'Hispanic Society of America', 4842.252, -13335.291, 192.0533, -11.4, -2, 'Manhattan'),
  sidewalk('bin-1084075', 'Aaron Davis Hall', 4412.8264, -11581.3916, 179.5477, -19.1, -0.68, 'Manhattan'),
  sidewalk('bin-1087257', '135 West 4th Street', 323.297, -1918.316, 3.4374, -23.7, -0.68, 'Manhattan'),
  sidewalk('bin-2000081', 'Saint Ann’s Episcopal Church', 7301.816, -10491.452, 16.782, -17.8, -2, 'Bronx'),
  sidewalk('bin-2019742', 'St. Barnabas Church', 11659.004, -20980.847, 115.2972, -19.6, -0.68, 'Bronx'),
  sidewalk('bin-2057862', 'Lisanti Chapel', 11903.164, -18526.759, 198.1013, -8.9, -0.68, 'Bronx'),
  sidewalk('bin-2086089', 'William E. Dodge House', 7660.1868, -20171.9538, 200.8799, -15.9, -0.68, 'Bronx'),
  sidewalk('bin-2096911', 'Holy Cross Catholic Church', 11950.842, -11539.709, 57.5857, -9.8, -0.68, 'Bronx'),
  sidewalk('bin-2116006', 'Bronx Library Center', 9268.69, -16578.06, -53.77, -13.7, -0.68, 'Bronx'),
  sidewalk('bin-3000261', 'Brooklyn Friends School', 1322.116, 2354.838, 92.6, -15.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3000575', 'Baptist Temple', 2023.012, 3080.309, 319.909, -21.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3001642', 'Plymouth Church', 915.026, 1679.259, 338.241, -19.1, -0.68, 'Brooklyn'),
  sidewalk('bin-3010833', 'Sunset Park Courthouse', -321.204, 7013.021, 181.751, -14, -0.68, 'Brooklyn'),
  sidewalk('bin-3018376', 'Pacific Library', 2123.127, 3389.554, 82.5118, -21.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3019495', 'Brooklyn Conservatory of Music', 2480.969, 4251.929, 321.189, -16, -0.68, 'Brooklyn'),
  sidewalk('bin-3022144', 'Park Slope Library', 1701.392, 5065.767, 137.157, -10.4, -0.68, 'Brooklyn'),
  sidewalk('bin-3029636', '41 Eastern Parkway', 3101.818, 4592.914, 4.88, -19.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3033033', '770 Eastern Parkway', 5151.024, 4970.946, 175.5871, -12, -0.68, 'Brooklyn'),
  sidewalk('bin-3033058', 'Jewish Children’s Museum', 5199.846, 4976.22, 137.594, -17.3, -0.68, 'Brooklyn'),
  sidewalk('bin-3043654', '1084 Lafayette Avenue', 6330.665, 2383.034, 136.98, -21, -0.68, 'Brooklyn'),
  sidewalk('bin-3047351', '461 Decatur Street', 6687.25, 3513.527, 350.244, -15.7, -0.68, 'Brooklyn'),
  sidewalk('bin-3054908', 'St. Mary’s Episcopal Church', 3644.387, 2369.519, -56.288, -24, -0.68, 'Brooklyn'),
  sidewalk('bin-3057491', 'Hanson Place Seventh-day Adventist Church', 2503.417, 3155.823, 141.4593, -11.6, -0.68, 'Brooklyn'),
  sidewalk('bin-3059185', '30 Lafayette Avenue', 2158.353, 3007.093, 120.081, -13.9, -0.73, 'Brooklyn'),
  sidewalk('bin-3064901', 'Greenpoint Reformed Church', 4127.241, -1726.841, 178.9, -8.1, -0.68, 'Brooklyn'),
  sidewalk('bin-3115676', 'Congregational Church of the Evangel', 4001.887, 6297.046, 231.754, -12, -0.68, 'Brooklyn'),
  sidewalk('bin-3118485', 'Church of the Holy Innocents', 3435.678, 7732.555, 122.4875, -13.5, -0.68, 'Brooklyn'),
  sidewalk('bin-3134492', 'Congregation Magen David', 1472.054, 11012.563, 25.2428, -15, -0.68, 'Brooklyn'),
  sidewalk('bin-3182645', 'Wyckoff-Bennett Homestead', 4426.143, 11472.198, 83.1453, -11.4, -2, 'Brooklyn'),
  sidewalk('bin-3208316', 'East Midwood Jewish Center', 4055.054, 10201.792, 74.308, -16.9, -0.68, 'Brooklyn'),
  sidewalk('bin-3219819', 'Baxter House', 6324.696, 10398.754, 284.386, -8, -0.68, 'Brooklyn'),
  sidewalk('bin-3329154', '2202 60th Street', 2113.3, 10872.468, 116.3, -18.9, -0.68, 'Brooklyn'),
  sidewalk('bin-3329465', 'Sts. Constantine and Helen Greek Orthodox Cathedral', 1080.073, 2571.714, 191.407, -18.17, -0.68, 'Brooklyn'),
  sidewalk('bin-3330521', 'Coignet Building', 1329.45, 4312.345, 214.173, -11.15, -0.68, 'Brooklyn'),
  sidewalk('bin-3336006', '236 Kane Street', 753.737, 3146.195, 181.76, -16.7, -0.68, 'Brooklyn'),
  sidewalk('bin-3381924', 'Flatbush Dutch Reformed Church', 3833.7239, 7120.0898, 297.222, -21.8, -0.68, 'Brooklyn'),
  sidewalk('bin-4009594', 'Frank Sinatra School of the Arts', 6708.677, -4717.242, 257.5529, -17.9, -0.68, 'Queens'),
  sidewalk('bin-4015673', 'Steinway Mansion', 8979.397, -7224.358, 102.9326, -15, -0.68, 'Queens'),
  sidewalk('bin-4016337', 'Saint Irene Chrysovalantou', 7907.627, -6505.419, 61.069, -13.2, -0.68, 'Queens'),
  sidewalk('bin-4144493', 'Rabbinical Seminary of America', 15702.818, -1026.853, 102.482, -10.8, -0.68, 'Queens'),
  sidewalk('bin-4436902', 'Trinity Lutheran Church', 7174.25, -5373.51, 217.6612, -15.45, -0.68, 'Queens'),
  sidewalk('bin-5010721', 'Immanuel Union Church', -10784.99, 10446.55, 66.9689, -12.3, -0.68, 'Staten Island'),
  sidewalk('bin-5013545', 'Saint Paul’s Memorial Church', -6362.228, 9097.683, 64.546, -16, -0.68, 'Staten Island'),
  sidewalk('bin-5042117', 'St Mary’s Church', -5378.095, 10896.136, 59.6645, -17.4, -0.68, 'Staten Island'),
  sidewalk('bin-5161873', "Voorlezer's House", -12101.235, 15866.379, 325.2541, -8.1, -0.68, 'Staten Island'),
  sidewalk('chauncey', '129 Joralemon Street', 795.288, 2330.468, 10.125, -23.4913, -0.68, 'Brooklyn'),
  sidewalk('joralemon-58', '58 Joralemon Street', 547.774, 2264.696, 172.658, -17.4065, -0.68, 'Brooklyn'),
  sidewalk('grove-16', '16 Grove Street', -147.567, -2057.955, 157.38, -17.7617, -0.68, 'Manhattan'),
  sidewalk('armstrong-house', '34-56 107th Street', 12027.5, -4516.4, 308.862, -17.6471, -0.68, 'Queens'),
  sidewalk('austen-house', 'Alice Austen House', -4974.2, 10976.62, 219.0, -10.1643, -1.56, 'Staten Island'),
  sidewalk('commerce-39', '39 Commerce Street', -147.074, -1949.23, 96.505, -20.6265, -0.68, 'Manhattan'),
  sidewalk('commerce-41', '41 Commerce Street', -146.7, -1949.72, 23.171, -13.5791, -0.68, 'Manhattan'),
  sidewalk('bedford-half', '75½ Bedford Street', -77.275, -1947.009, 243.435, -14.8969, -0.68, 'Manhattan'),
  sidewalk('willow-151', '151 Willow Street', 664.208, 1918.751, 109.95, -10.4851, -0.68, 'Brooklyn'),
  sidewalk('bedford-95', '95 Bedford Street', -113.757, -2032.544, 241.369, -25.7831, -0.68, 'Manhattan'),
  sidewalk('willow-155', '155 Willow Street', 648.158, 1928.317, 111.742, -15.9225, -0.68, 'Brooklyn'),
  sidewalk('willow-159', '159 Willow Street', 644.668, 1938.053, 127.415, -17.6987, -0.68, 'Brooklyn'),
  sidewalk('pierrepont-76', '76 Pierrepont Street', 809.607, 2043.263, 201.251, -20.7984, -0.68, 'Brooklyn'),
  sidewalk('willow-157', '157 Willow Street', 648.225, 1927.563, 136.895, -15.5845, -0.68, 'Brooklyn'),
  sidewalk('bertine-419', '419 East 136th Street, Bronx', 6825.565, -10420.608, 2.716, -30.4412, -0.68, 'Bronx'),
  sidewalk('westervelt-344', '344 Westervelt Avenue', -6590, 8262.9, 271.813, -13.0061, -0.68, 'Staten Island'),
  sidewalk('bertine-417', '417 East 136th Street, Bronx', 6816.041, -10426.918, 44.225, -33.0024, -0.68, 'Bronx'),
  sidewalk('westervelt-327', '327 Westervelt Avenue', -6584.8, 8207.7, 111.493, -16.9023, -0.68, 'Staten Island'),
  sidewalk('latimer', 'Lewis Howard Latimer House', 14742.3, -5807.393, 266.44, -14.5531, undefined, 'Queens'),
  sidewalk('edenwald', 'Edenwald Library', 13762.6, -19476.638, 323.028, -3.2086, -0.68, 'Bronx'),
  sidewalk('lighthouse-museum', 'National Lighthouse Museum', -5863.328, 8125.561, 182.216, -14.8511, -1.56, 'Staten Island'),
  sidewalk('lic-library', 'Long Island City Library', 5470.121, -4867.222, 325.441, -15.1834, -0.68, 'Queens'),
  sidewalk('conference-house', 'Conference House', -21053.734, 23438.79, 63.831, -13.6765, -1.56, 'Staten Island'),
  sidewalk('lefferts', 'Lefferts Historic House', 3405.199, 5507.809, 244.951, -5.4431, -0.68, 'Brooklyn'),
  sidewalk('tredwell', 'Merchant’s House Museum', 971.313, -1500.078, 2.301, -21.5260, -0.68, 'Manhattan'),
  sidewalk('keeper-house', 'Williamsbridge Reservoir Keeper’s House', 10805.355, -18376.758, 13.951, -12.7655, -0.68, 'Bronx'),
  sidewalk('woodrow', 'Woodrow United Methodist Church', -16639.123, 19026.747, 337.748, -20.4546, -0.9, 'Staten Island'),
  sidewalk('joralemon', '135 Joralemon Street', 824.198, 2327.821, 357.237, -18.4492, -0.68, 'Brooklyn'),
  sidewalk('carriage-house', '123 Joralemon Street', 774.763, 2317.563, 63.962, -19.1368, -0.68, 'Brooklyn'),
  sidewalk('abingdon', '607 Hudson Street', -159.584, -2608.324, 282.437, -14.0948, -0.68, 'Manhattan'),
  sidewalk('henrietta', 'Henrietta Hudson', -229.899, -1900.354, 55.51346, -3.15, -0.68),
  sidewalk('gingers', "Ginger's Bar", 1648.937, 4737.065, 148.9056, -4.47, -0.68, 'Brooklyn'),
  sidewalk('stonewall', 'Stonewall Inn', 152.9, -2195.5, -16, -8, -0.68),
  sidewalk('sheridan', 'Christopher Street · Seventh Avenue', 74.3, -2179.5, -129, 8, -0.68),
  sidewalk('christopher-park', 'Christopher Park', 131.4, -2182.1, -60, 6, -0.665),
  sidewalk('ace-14', '14 Street · Eighth Avenue', 121.414, -2855.732, 143, 11, -0.68),
  sidewalk('cubbyhole', 'Cubbyhole', 7.7, -2630.7, 49, -9, -0.68),
  {
    name: 'Columbus Monument · Marble figure',
    borough: 'Manhattan',
    slug: 'columbus',
    x: 1857,
    z: -6025.85,
    height: 22.48,
    view: {
      x: 1854.4,
      z: -6018.29,
      y: 20.5,
      yaw: Math.atan2(1857 - 1854.4, 6025.85 - 6018.29),
      pitch: 0.02,
    },
  },
  sidewalk('circle-west', 'Columbus Circle · Twin towers', 1924.801, -6020.282, -69.53, -36),
  sidewalk('arts-design', 'Museum of Arts and Design', 1868.17, -6025.375, -164.83, -21, -0.69),
  sidewalk('circle-north', 'Columbus Circle · Globe', 1889.167, -6108.634, -96.54, -13),
  sidewalk('park-61', 'Central Park West · West 61st Street', 1939.826, -6152.585, -4.02, -21),
  sidewalk('century', 'The Century · Central Park West', 1970.853, -6208.561, 7.36, -41),
  ...westViews.map((row) => sidewalk(...row)),
  sidewalk('mamouns', "Mamoun's Falafel", 301.733, -1814.336, -112.156, -10, -0.68),
  sidewalk('bens', "Ben's Pizzeria", 315.001, -1818.393, -47.722, -3, -0.68),
  sidewalk('reggio', 'Caffe Reggio', 307.813, -1823.475, -110.884, -11, -0.68),
  sidewalk('circo', "Circo's Pastry Shop", 6801.35, 1380.04, -141.84, -7, -0.68, 'Brooklyn'),
  sidewalk('lemon', 'Mr. Lemon', 7069.77, 1582.71, 180, -5, -0.68, 'Brooklyn'),
  sidewalk('nonna', 'Flowers by Nonna', 8970.568, 669.858, 61.39, -4, -0.68, 'Queens'),
  sidewalk('valentino', 'Valentino Food Market', 9000.146, 785.524, -70.028, -7, -0.68, 'Queens'),
  sidewalk('toms', 'Tom’s Restaurant', 3237.2, -10187.7, 73, -8),
  sidewalk('kolache', 'Kings Kolache', 7062.417, 651.933, -9.61, -10, -0.68, 'Brooklyn'),
  {
    ...place('Wonderville · Broadway', 'Brooklyn', -73.92740259, 40.69252364, -155, 35, 51, 10),
    walk: 'wonderville',
    streetView: { yaw: -155 * rad, pitch: -7 * rad, entry: true },
  },
]
// The two stops have distinct map targets, but G should switch directly
// between them without dropping a walker onto the building footprint.
const resistor = sidewalk(
  'resistor',
  'NYC Resistor',
  1858.944,
  3361.043,
  147.001,
  -16,
  -0.68,
  'Brooklyn',
)
const radio = rooftop(
  'resistor-roof',
  'NYC Resistor · Rooftop',
  'Brooklyn',
  1886.55,
  3385.84,
  18,
  45,
  23,
  19,
)
radio.landing = resistor
resistor.returnView = radio.view
export const places = [
  place('Lower Manhattan', 'Manhattan', -74.0106, 40.7055, 21, 700, 1610, 0),
  garden('needle', 'Cleopatra’s Needle · Obelisk', 3265.06, -7312.71, 276, -27, 28.54),
  garden('hamilton', 'Alexander Hamilton · East Drive', 3324.62, -7466.5, 300, -9, 31.85),
  garden('untermyer', 'Conservatory Garden · Untermyer Fountain', 4389.61, -8940.76, -61, -1, 0.58),
  garden('bow', 'Bow Bridge · Lake crossing', 2700.63, -6900.126, 148.73, 1, 16.4),
  garden('balto', 'Balto', 2782.04, -6239.02, 248, 1, 17.18),
  garden('bears', 'Group of Bears', 3370.2, -7068.8, 13, -2.65, 4.34),
  garden('arcade', 'Bethesda Terrace · Minton Tile Arcade', 2772.415, -6659.513, 16.21, -15, 14.72),
  garden('terrace', 'Bethesda Terrace · Grand Stair', 2780.526, -6687.407, 196.21, -7, 14.68),
  garden('belvedere', 'Belvedere Castle', 2939.639, -7284.448, 104, -16, 39.54),
  garden('shakespeare', 'Literary Walk · William Shakespeare', 2667.86, -6214.89, -62, -11, 20.8),
  garden('burns', 'Literary Walk · Robert Burns', 2651.71, -6260.21, -73, -8, 20.8),
  garden('scott', 'Literary Walk · Sir Walter Scott', 2655.42, -6259.01, 107, -11, 20.8),
  garden('halleck', 'Literary Walk · Fitz-Greene Halleck', 2672.58, -6317.27, 106, -7, 20.4),

  place('One World Trade Center', 'Manhattan', -74.013187, 40.713, 78, 410, 1200, 542),
  {
    ...place('Brooklyn Bridge', 'Brooklyn', -73.99636, 40.70569, -62, 215, 915, 46),
    slug: 'brooklyn-bridge',
  },
  {
    ...place('Manhattan Bridge', 'Manhattan', -73.99037, 40.7068, 112, 174, 680, 50),
    slug: 'manhattan-bridge',
  },
  {
    ...place('Williamsburg Bridge', 'Brooklyn', -73.97214, 40.71358, -15, 220, 810, 102),
    slug: 'williamsburg-bridge',
  },
  {
    ...place('Queensboro Bridge', 'Queens', -73.95401, 40.75662, 12, 166, 566, 58),
    slug: 'queensboro-bridge',
  },
  place('Empire State Building', 'Manhattan', -73.98566, 40.74844, 30, 410, 1070, 444),
  parkStop('Central Park', -73.97145, 40.7765, 29, 435, 795, 18),
  place('Statue of Liberty', 'Manhattan', -74.04453, 40.68925, -32, 101, 300, 93),
  place('DUMBO', 'Brooklyn', -73.9903, 40.7035, 150, 240, 900, 45),
  place('Long Island City', 'Queens', -73.9417, 40.748, 82, 330, 1250, 210),
  place('Yankee Stadium', 'The Bronx', -73.9263, 40.82964, 45, 235, 710, 50),
  place('St. George', 'Staten Island', -74.074, 40.6433, 211, 220, 940, 24),
  place('The Battery', 'Manhattan', -74.0169, 40.703, 55, 190, 750),
  place('Governors Island', 'Manhattan', -74.0169, 40.6895, -8, 300, 960),
  place('Chrysler Building', 'Manhattan', -73.97537, 40.75162, -52, 330, 960, 319),
  place('Hudson Yards', 'Manhattan', -74.0018, 40.754, 97, 410, 1350, 387),
  place('Times Square', 'Manhattan', -73.9855, 40.758, 29, 330, 1040, 110),
  { ...place('Bushwick', 'Brooklyn', -73.9207, 40.695, 32, 210, 295), slug: 'bushwick' },
  { ...place('Ridgewood', 'Queens', -73.904, 40.7058, 38, 194, 275), slug: 'ridgewood' },
  { ...place('Harlem', 'Manhattan', -73.945, 40.809, 29, 220, 340), slug: 'harlem' },
  sidewalk('strand', 'Strand Book Store', 1072.586, -2140.991, 60, -10, -0.68),
  sidewalk('generation', 'Generation Records', 399.145, -1668.564, 175.179, -10, -0.68),
  resistor,
  radio,
  rooftop('ridgewood-roofs', 'Ridgewood · Backyard roofs', 'Queens', 8785, 710, 33, 52, 55, 7),
  rooftop('bushwick-roofs', 'Bushwick · Knickerbocker rooftops', 'Brooklyn', 6851, 1410, 58, 64, 61, 12),
  sidewalk('bushwick', 'Suydam Street · Bushwick', 6799.91, 1261.96, 48, -5, undefined, 'Brooklyn'),
  sidewalk('fresh-pond', 'Fresh Pond Road · Ridgewood', 8876.55, 527.68, 149, -4, undefined, 'Queens'),
  sidewalk('sylvan', 'Sylvan Terrace', 5420.566, -13466.328, 119.21, -8, -0.83),
  sidewalk('grange-library', 'Hamilton Grange Library', 4694.25, -12415.382, 36.03, -16.65),
  sidewalk('west-145', 'West 145th Street · Harlem', 4736.53, -12415.15, 98, -5),
  sidewalk(
    'snug',
    'Snug Harbor · Chinese Scholar’s Garden',
    -8474.488,
    8022.706,
    0,
    3,
    undefined,
    'Staten Island',
  ),
  sidewalk('fortgreene', 'Fort Greene Park · Monument', 2320.4, 2380.21, 139.6, -12, -0.78, 'Brooklyn'),
  sidewalk(
    'nybg',
    'New York Botanical Garden · Palm House',
    10285.406,
    -16659.812,
    5.63,
    -12,
    -0.78,
    'The Bronx',
  ),
  sidewalk('columbus', 'Columbus Circle', 1837.38, -6008.79, 49, -22, -0.69),
  sidewalk(
    'armyp',
    'Grand Army Plaza · Soldiers’ and Sailors’ Arch',
    2868.78,
    4560,
    0,
    -5,
    -0.88,
    'Brooklyn',
  ),
  sidewalk('little', 'Little Island · South Bridge', -505.292, -3069.569, -61, -6, 2.64),
  sidewalk('highwalk', 'High Bridge · Aqueduct', 6240.085, -14300.307, 275, 6, 21, 'The Bronx'),
  sidewalk('coney', 'Coney Island · Parachute Jump', 1780.527, 15694.023, -82.11, -12, 1.59, 'Brooklyn'),
  sidewalk('gantry', 'Gantry Plaza State Park', 3837.882, -3424.754, -76, -11, -0.7, 'Queens'),
  sidewalk(
    'richmond',
    'Historic Richmond Town · Third County Courthouse',
    -11964.254,
    15861.872,
    170,
    -10.5,
    undefined,
    'Staten Island',
  ),
  sidewalk('prospect', 'Prospect Park · Boathouse', 3208.44, 5934.65, 64, -2, 1.94, 'Brooklyn'),
  sidewalk(
    'unisphere',
    'Flushing Meadows Corona Park · Unisphere',
    13475.4,
    -3575.515,
    -64,
    -13,
    undefined,
    'Queens',
  ),
  sidewalk('knoll', 'Green Central Knoll · Playground', 5957.5, 1280, 16, -5, -1.29, 'Brooklyn'),
  sidewalk(
    'poe',
    'Poe Park · Edgar Allan Poe Cottage',
    9245.355,
    -16875.115,
    23,
    -6,
    undefined,
    'The Bronx',
  ),
  sidewalk('schurz', 'Carl Schurz Park · Hoop Stairs', 5047.667, -6767.479, 117.19, -4.33),
  sidewalk('gracie', 'Gracie Mansion', 5181.239, -6897.628, -61, -5, 4.485),
  sidewalk('maria', 'María Hernández Park', 6761.8, 1189.3, 216.87, 5, undefined, 'Brooklyn'),
  sidewalk('jackie', 'Jackie Robinson Park · Bandshell', 5229.275, -12376.246, -81, -9, 1.61),
  sidewalk(
    'heisser',
    'Heisser Triangle · War Memorial',
    7253.22,
    1702.843,
    18,
    -4,
    undefined,
    'Brooklyn',
  ),
  sidewalk('farm', 'Harlem River Park · Waterfront', 5880, -10866, -22, 7),
  sidewalk('grange', 'St. Nicholas Park · Hamilton Grange', 4779.408, -11990.115, 188, -8, -0.369),
  sidewalk('grover', 'Grover Cleveland Playground', 7835.165, 305.048, -56, -8, undefined, 'Queens'),
  sidewalk('morningside', 'Morningside Park · Waterfall', 3809.203, -10015.932, -70, -4, 0.28),
  sidewalk('marcus', 'Marcus Garvey Park · Fire Watchtower', 5083.887, -10059.429, 163.55, -15, 20.45),
  place('Williamsburg', 'Brooklyn', -73.9624, 40.7174, 127, 260, 1140, 60),
  place('Prospect Park', 'Brooklyn', -73.969, 40.66, 14, 360, 1210),
  place('Fort Greene Park', 'Brooklyn', -73.9746, 40.6914, 28, 158, 375),
  {
    ...place('Washington Square Park', 'Manhattan', -73.99746988, 40.73065836, 26, 82, 98, 18),
    walk: 'washington-square',
    streetView: { yaw: 26 * rad, pitch: -7 * rad, entry: true },
  },
  {
    ...place('Washington Square Arch', 'Manhattan', -73.99692157, 40.73144555, 213, 43, 64, 22),
    walk: 'arch',
    streetView: { yaw: 213 * rad, pitch: -18 * rad, entry: true },
  },
  {
    ...place('Columbus Avenue parking lots', 'Manhattan', -73.9653735, 40.794278, 29, 84, 45, 1),
    slug: 'parking',
  },
  sidewalk('holley', 'Washington Square · Holley Plaza', 481.84, -1922.3, 32.56, -4, -0.845),
  sidewalk('garibaldi', 'Washington Square · Garibaldi', 590.3, -1842.26, 32.56, -7, -0.845),
  sidewalk('chess', 'Washington Square Chess Tables', 402, -1915.8, 337, 20),
  sidewalk('picnic', 'Washington Square Picnic Tables', 454, -1995, 303, 10),
  sidewalk('park-house', 'Washington Square Park House', 486.1, -1882.6, 235, -4),
  sidewalk('dog-run', 'Washington Square Dog Run', 452.8, -1874.3, 187, 16),
  sidewalk('small-dogs', 'Robin Kovary Run for Small Dogs', 538.9, -1811.68, 184, 18),
  sidewalk('grand-central', 'Grand Central Terminal', 2225.36, -4230.55, -9, -41),
  sidewalk('exchange', 'New York Stock Exchange', -575.95, 802.03, -64.84, -32),
  sidewalk('flatiron', 'Flatiron Building', 1215.2, -3100.5, 180, -28),
  sidewalk('times-square', 'Times Square · Broadway', 1559, -4955, 25, -17),
  sidewalk('duffy', 'Duffy Square · Red Steps', 1586.12, -5009.87, 29.5, -16),
  sidewalk('bryant', 'Bryant Park', 1658.691, -4456.904, 100, 3),
  sidewalk('pac', 'Perelman Performing Arts Center', -726.79, 179.9, 14.23, -23),
  sidewalk('liberty-park', 'Liberty Park · St. Nicholas', -811.42, 410, 119, -20, 7.92),
  {
    ...place(
      'World Trade Center · Memorial Plaza',
      'Manhattan',
      ...Object.values(geographic(-773, 266)),
      29,
      185,
      223,
      14,
    ),
    slug: 'memorial-plaza',
  },
  sidewalk('museum', '9/11 Memorial Museum', -737, 253, 173, -28),
  sidewalk('glade', 'Memorial Glade', -837.71, 310.62, 21.28, 4),
  sidewalk('survivor-tree', 'Survivor Tree', -810.5, 298, 210, -12),
  sidewalk('memorial', '9/11 Memorial', -787.4374, 231.6182, 10.36, 16),
  sidewalk('south-pool', 'South Pool · 9/11 Memorial', -789, 354, 27, 17),
  sidewalk('oculus', 'The Oculus', -698, 211, 137, -17.5),
  sidewalk('low', 'Columbia University · Low Library', 3503.92, -10419.04, 29, -13),
  sidewalk('amnh', 'American Museum of Natural History', 2647.62, -7434.47, 299, -22),
  sidewalk('apollo', 'Apollo Theater', 4538.69, -10655.93, -11, -18),
  sidewalk('guggenheim', 'Guggenheim Museum', 3752.79, -7696.6, 98, -21),
  sidewalk('met', 'Metropolitan Museum of Art', 3528.05, -7228.29, 299, -13),
  sidewalk('st-john', 'Cathedral of St. John the Divine', 3468.56, -10049.09, 119, -16),
  sidewalk('yorkville', 'Yorkville Bank', 4157.32, -7145.68, 85, -15),
  {
    ...place('Kosciuszko Street · J', 'Brooklyn', -73.9278445, 40.692852, 326, 33, 64, 14),
    walk: 'kosciuszko',
    streetView: { yaw: 326 * rad, pitch: -10 * rad, entry: true },
  },
  {
    ...place('Fifth Avenue & 34th Street', 'Manhattan', -73.9845462, 40.7484516, 26, 15, 33, 4),
    walk: 'fifth',
  },
  {
    ...place('Hudson Avenue · Vinegar Hill', 'Brooklyn', -73.981038, 40.7034848, 7, 33, 49, 10),
    walk: 'brooklyn',
    streetView: { yaw: -102 * rad, pitch: -13 * rad },
  },
  {
    ...place('Pacific Street · Boerum Hill', 'Brooklyn', -73.98645616, 40.68670888, 27, 35, 54, 12),
    walk: 'brownstones',
    streetView: { yaw: 46 * rad, pitch: -14 * rad },
  },
  {
    ...place('Union Square · 14th Street', 'Manhattan', -73.99025855, 40.73451546, -61, 59, 90, 9),
    walk: 'union-square',
    streetView: { yaw: -69 * rad, pitch: 4 * rad },
  },
  {
    ...place('Union Square Park', 'Manhattan', -73.99010984, 40.73616049, 35, 100, 136, 12),
    walk: 'union-park',
    streetView: { yaw: 83 * rad, pitch: -0.035, plaza: true },
  },
  place('Bryant Park', 'Manhattan', -73.9836, 40.7536, 29, 242, 240),
  place('Flushing Meadows Corona Park', 'Queens', -73.8448, 40.7464, 23, 280, 740),
  place('Van Cortlandt Park', 'The Bronx', -73.8937, 40.8975, 44, 290, 750),
  place('Clove Lakes Park', 'Staten Island', -74.1139, 40.6202, 12, 230, 620),
  place('Citi Field', 'Queens', -73.8458, 40.7571, 120, 230, 780, 44),
  place('Coney Island', 'Brooklyn', -73.979, 40.573, 5, 210, 870, 34),
  parkStop('Bow Bridge', -73.9717707, 40.7757602, -59, 25, 62, 16),
  parkStop('Bethesda Fountain', -73.970832, 40.774315, 17, 26, 33, 17),
  parkStop('Sheep Meadow', -73.9745, 40.7716, 206, 64, 220, 21),
  parkStop('Great Lawn', -73.9666, 40.7812, 27, 213, 405, 30),
]

const nw = project(-74.27, 40.93),
  se = project(-73.69, 40.49)
const picks = [
  'resistor',
  'bow',
  'fifth',
  'arcade',
  'unisphere',
  'met',
  'coney',
  'highwalk',
  'richmond',
  'gantry',
  'grand-central',
  'belvedere',
  'bushwick',
  'guggenheim',
  'times-square',
  'apollo',
  'nybg',
  'kosciuszko',
]
export const featured = picks.map((key) => places.find((p) => p.walk === key))

export function constrain(p) {
  p.x = clamp(p.x, nw.x, se.x)
  p.z = clamp(p.z, nw.z, se.z)
  p.y = clamp(p.y, 15, 1550)
  p.pitch = clamp(p.pitch, -12 * rad, 88 * rad)
  p.yaw = angle(p.yaw)
  return p
}

export function move(p, forward, sideways) {
  p.x += Math.sin(p.yaw) * forward + Math.cos(p.yaw) * sideways
  p.z += -Math.cos(p.yaw) * forward + Math.sin(p.yaw) * sideways
  return constrain(p)
}

export function interpolate(a, b, t) {
  const u = t * t * (3 - 2 * t)
  const p = {}
  for (const k of ['x', 'y', 'z', 'pitch']) p[k] = a[k] + (b[k] - a[k]) * u
  p.yaw = a.yaw + angle(b.yaw - a.yaw) * u
  p.y += Math.min(Math.hypot(a.x - b.x, a.z - b.z) * 0.2, 680) * Math.sin(Math.PI * u)
  return constrain(p)
}

// Closest tiles first; allow a half-diagonal at the edge of the view cone.
export function visible(p, vertical, aspect) {
  const list = []
  const side = Math.tan(vertical) * aspect
  const halfFov =
    p.pitch + vertical >= Math.PI / 2
      ? Math.PI
      : Math.atan2(side, Math.cos(p.pitch) - Math.sin(p.pitch) * Math.tan(vertical)) + 0.1
  // Once even the top corners face down, limit requests to the visible ground.
  const range =
    p.pitch > vertical ? ((p.y + 5) * Math.hypot(1, side)) / Math.sin(p.pitch - vertical) : Infinity
  const limit = Math.min(5530, range) + TILE * 0.71
  const cx = Math.floor(p.x / TILE),
    cz = Math.floor(p.z / TILE)
  for (let i = cx - 4; i <= cx + 4; i++)
    for (let j = cz - 4; j <= cz + 4; j++) {
      const dx = (i + 0.5) * TILE - p.x,
        dz = (j + 0.5) * TILE - p.z
      const distance = Math.hypot(dx, dz)
      const delta = Math.abs(angle(Math.atan2(dx, -dz) - p.yaw))
      const extra = Math.asin(Math.min(1, (TILE * 0.71) / distance))
      if (distance > limit || (distance > TILE * 0.71 && delta > halfFov + extra)) continue
      const x = i + ORIGIN[0],
        y = j + ORIGIN[1]
      list.push({ key: `${x},${y}`, x, y, distance, priority: distance * (1 + 0.24 * delta) })
    }
  return list.sort((a, b) => a.priority - b.priority)
}
