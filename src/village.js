import { Batch } from './tiles.js'
import { ace14, entrance, stairMouth } from './ace14.js'
import { cubbyhole } from './cubbyhole.js'
import { villageDetail } from './village-detail.js'
import { eighthCorner } from './eighth-corner.js'
import { stonewall } from './stonewall.js'
import { christopherPark } from './christopher-park.js'
import { sheridan, sheridanDoor, sheridanStair } from './sheridan.js'

// Model in world metres; keep the two neighbourhoods independently culled.
function model(build) {
  return () => {
    const batch = new Batch()
    build(batch)
    return batch.pack()
  }
}

// The 2014 survey and older footprint extract still describe a demolished
// low-rise on the same BIN. Attach the filing only to the new mesh.
const filing = {
  bin: 1080217,
  address: '256 West 14th Street',
  floors: 10,
  source: '76 Eighth Avenue · NYC DOB job 121192690 · 120 ft filed height',
}

export function villageScenes() {
  const eighth = {
    illustration: true,
    area: { x: 65, z: -2740 },
    models: {
      ace14: model(ace14),
      cubbyhole: model(cubbyhole),
      villageDetail: model(villageDetail),
      eighthCorner: model((batch) => {
        eighthCorner(batch)
        batch.buildings.push(129.87, -2839.38, 0, batch.indices.length, filing.bin)
      }),
    },
    stationName: 'ace14',
    stationId: entrance.station,
  }
  const christopher = {
    illustration: true,
    area: { x: 130, z: -2190 },
    models: {
      sheridan: model(sheridan),
      sheridanDoor: model(sheridanDoor),
      stonewall: model(stonewall),
      christopherPark: model(christopherPark),
    },
    stationName: 'sheridan',
    stationId: '133',
  }
  return {
    districts: [eighth, christopher],
    filing,
    modeledStair(e) {
      return (
        (eighth.group?.visible && Math.hypot(e.x - stairMouth.x, e.z - stairMouth.z) < 0.1) ||
        (christopher.group?.visible && sheridanStair(e))
      )
    },
  }
}
