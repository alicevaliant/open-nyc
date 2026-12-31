[out:csv(::type,::id,::lat,::lon,name,shop,amenity,tourism,leisure,craft,office,healthcare,"addr:housenumber","addr:street",religion;false;"	")][timeout:240];
area(3600175905)->.nyc;
(
 nwr["name"]["shop"](area.nyc);
 nwr["name"]["amenity"~"^(restaurant|cafe|bar|pub|biergarten|fast_food|food_court|ice_cream|bank|pharmacy|cinema|theatre|nightclub|library|post_office|clinic|dentist|doctors|hospital|veterinary|arts_centre|studio|community_centre|events_venue|music_venue|marketplace|social_facility|college|university|school|music_school|language_school|driving_school|place_of_worship|police|fire_station|townhall|courthouse|car_rental|car_wash|fuel|internet_cafe|coworking_space|hookah_lounge|stripclub|gambling|animal_shelter|childcare|kindergarten)$"](area.nyc);
 nwr["name"]["tourism"~"^(hotel|hostel|motel|guest_house|museum|gallery|attraction|artwork|theme_park|zoo|aquarium|viewpoint)$"](area.nyc);
 nwr["name"]["leisure"~"^(fitness_centre|sports_centre|dance|bowling_alley|amusement_arcade|escape_game|hackerspace|stadium|garden|ice_rink|swimming_pool|miniature_golf|adult_gaming_centre)$"](area.nyc);
 nwr["name"]["craft"](area.nyc);
 nwr["name"]["office"](area.nyc);
 nwr["name"]["club"](area.nyc);
);
out center;
