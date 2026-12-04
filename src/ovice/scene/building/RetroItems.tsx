// What a floor in the RetroFuture look draws for its list: the office
// furniture after the owner's sheets (`../retro/office`, their `OF-` codes) in
// place of the plain furniture, each where the RetroFuture model it took over
// from stood, and as large, so that whoever sits, and whatever stands on a
// table, is where it was. The gauge, a little radio on feet, stands on the
// summary shelf where there is one, else on the floor under the wall where
// its strip hung. What has no model is not drawn.
import type { ReactNode } from 'react'
import { OfficeComputer } from '../retro/office/a/OfficeComputer'
import { OfficeDesk } from '../retro/office/a/OfficeDesk'
import { OfficeHub } from '../retro/office/a/OfficeHub'
import { OfficeLoopTable } from '../retro/office/a/OfficeLoopTable'
import { OfficeScreenBench } from '../retro/office/a/OfficeScreenBench'
import { OfficeStoryBoard } from '../retro/office/a/OfficeStoryBoard'
import { OfficeTable } from '../retro/office/a/OfficeTable'
import { OfficeWhiteboard } from '../retro/office/a/OfficeWhiteboard'
import { ArchiveShelf } from '../retro/office/b/ArchiveShelf'
import { Bookshelf } from '../retro/office/b/Bookshelf'
import { CardPile } from '../retro/office/b/CardPile'
import { Compactor } from '../retro/office/b/Compactor'
import { Folders } from '../retro/office/b/Folders'
import { MoodBoard } from '../retro/office/b/MoodBoard'
import { SummaryShelf } from '../retro/office/b/SummaryShelf'
import { WallCubes } from '../retro/office/b/WallCubes'
import { OfficeBackdrop } from '../retro/office/c/Backdrop'
import { OfficeCoatStand } from '../retro/office/c/CoatStand'
import { OfficeGauge } from '../retro/office/c/Gauge'
import { OfficeMailbox } from '../retro/office/c/Mailbox'
import { OfficeReception } from '../retro/office/c/Reception'
import { OfficeServerRack } from '../retro/office/c/ServerRack'
import { OfficeStudioLight } from '../retro/office/c/StudioLight'
import { OfficeTestLight } from '../retro/office/c/TestLight'
import { Armchair } from '../retro/office/d/Armchair'
import { Cup } from '../retro/office/d/Cup'
import { Drawer } from '../retro/office/d/Drawer'
import { Lamp } from '../retro/office/d/Lamp'
import { PartitionScreen } from '../retro/office/d/PartitionScreen'
import { Plant } from '../retro/office/d/Plant'
import { Rug } from '../retro/office/d/Rug'
import { Sectional } from '../retro/office/d/Sectional'
import { SideTable } from '../retro/office/d/SideTable'
import { Stool } from '../retro/office/d/Stool'
import { Laptop } from '../retro/office/f/Laptop'
import { OfficeChair } from '../retro/office/f/OfficeChair'
import { RoundRug } from '../retro/office/f/RoundRug'
import { Baked } from '../retro/Baked'
import { SUMMARY_SHELF } from './measures'
import type { Item } from './plan'
import { KEEP_UNMERGED } from './StaticMerge'

/** The measures the sheets' models are made to, which a floor's own measures stretch them to. */
const OF = {
  table: { length: 1.8, depth: 0.6 },
  rug: { width: 3.8, depth: 2.3 },
  roundRug: { radius: 1 },
  cards: 6,
  /** The steps the archive shelf fills in (see its model). */
  shelfSteps: 6,
} as const
/** How much lower the hub stands than drawn: its canopy's top under the walls' tops, well under the shade over a resting floor. */
const HUB_FIT = 2.64 / 2.72
/**
 * Where each sheet's model stands, against the point the floor's list gives (x across, y up, z out, before the
 * thing's turn): where the RetroFuture model it took over from stood. A board that hung on a wall by its middle
 * hangs there still (`hung`, how far below that point its foot is); one that stood on the floor before the wall
 * stands there now (`floor`).
 */
const AT = {
  computer: [0, 0, 0.11],
  sectional: [0.242, 0, 0.244],
  storyBoard: [0, 0, 0.35],
  whiteboard: [0, 0, 0.07],
  compactor: [0, 0, -0.032],
  wallCubes: { hung: 0.526, out: 0.2 },
  moodBoard: { hung: 0.7, out: 0.1 },
} as const
/** The summary shelf as drawn: its depth and the height of its top, which the gauge stands on. */
const SUMMARY_DRAWN = { depth: 0.66, top: 1.12 } as const
/** The gauge as drawn: its depth; and how much larger than drawn it stands on the floor, on its own. */
const GAUGE_DRAWN = { depth: 0.24, alone: 1.5 } as const

/**
 * The sheet's model for a thing of a floor's list, placed where the list has
 * it; null where there is none, and nothing is drawn.
 */
export function retroThing(item: Item, items: readonly Item[] = []): ReactNode | null {
  const position = [...item.at] as [number, number, number]
  const rotation = [0, item.yaw ?? 0, 0] as [number, number, number]
  const on = (at: readonly number[], node: ReactNode) => (
    <group position={position} rotation={rotation}>
      <group position={[at[0], at[1], at[2]]}>{node}</group>
    </group>
  )
  /** On the floor under the point the list gives: a board the list hangs on the wall that stands on the floor before it. */
  const floored = (at: readonly number[], node: ReactNode) => (
    <group position={[position[0], 0, position[2]]} rotation={rotation}>
      <group position={[at[0], at[1], at[2]]}>{node}</group>
    </group>
  )
  switch (item.kind) {
    case 'officeChair':
      return <OfficeChair position={position} rotation={rotation} />
    case 'stool':
      return <Stool position={position} rotation={rotation} />
    case 'table':
      return <OfficeTable position={position} rotation={rotation} scale={[item.length / OF.table.length, 1, item.depth / OF.table.depth]} />
    case 'desk':
      return <OfficeDesk position={position} rotation={rotation} />
    case 'computer':
      return on(AT.computer, <OfficeComputer />)
    case 'laptop':
      // It opens toward +z; whoever sits at it is on its -z side, as at the laptop it stands for.
      return on([0, 0, 0], <Laptop rotation-y={Math.PI} />)
    case 'serverRack':
      return <OfficeServerRack position={position} rotation={rotation} />
    case 'armchair':
      return <Armchair position={position} rotation={rotation} />
    case 'loopTable':
      return <OfficeLoopTable position={position} rotation={rotation} />
    case 'plant':
      return <Plant position={position} rotation={rotation} />
    case 'whiteboard':
      // It hung on the wall by its middle; the sheet's stands on the floor before the wall.
      return floored(AT.whiteboard, <OfficeWhiteboard />)
    case 'storyBoard':
      return floored(AT.storyBoard, <OfficeStoryBoard />)
    case 'screenBench':
      return <OfficeScreenBench position={position} rotation={rotation} />
    case 'folders':
      return <Folders position={position} rotation={rotation} />
    case 'cup':
      return <Cup position={position} rotation={rotation} />
    case 'rug':
      return <Rug position={position} rotation={rotation} scale={[item.width / OF.rug.width, 1, item.depth / OF.rug.depth]} />
    case 'roundRug':
      return <RoundRug position={position} rotation={rotation} scale={[item.radius / OF.roundRug.radius, 1, item.radius / OF.roundRug.radius]} />
    case 'testLight':
      // It lights up while the floor is drawn: kept out of the floor's merge, as all that changes is.
      return (
        <group name="testLight" userData={KEEP_UNMERGED}>
          <OfficeTestLight position={position} rotation={rotation} state={item.state} />
        </group>
      )
    case 'drawer':
      return <Drawer position={position} rotation={rotation} />
    case 'bookshelf':
      return <Bookshelf position={position} rotation={rotation} />
    case 'coatStand':
      return <OfficeCoatStand position={position} rotation={rotation} />
    case 'lamp':
      return <Lamp position={position} rotation={rotation} />
    case 'sideTable':
      return <SideTable position={position} rotation={rotation} />
    case 'hub':
      // The round table and its stools on their rug, under its canopy: the sheet's hub is all of a piece.
      return <OfficeHub position={position} rotation={rotation} scale={[1, HUB_FIT, 1]} />
    case 'partitionScreen':
      return <PartitionScreen position={position} rotation={rotation} />
    case 'sectional':
      // The plain sofa's seats are not round its origin: the sheet's sofa stands where the RetroFuture one did.
      return on(AT.sectional, <Sectional />)
    case 'reception':
      return <OfficeReception position={position} rotation={rotation} />
    case 'wallCubes':
      // Hung by its middle, its back to the wall.
      return on([0, -AT.wallCubes.hung, AT.wallCubes.out], <WallCubes />)
    case 'moodBoard':
      return on([0, -AT.moodBoard.hung, AT.moodBoard.out], <MoodBoard />)
    case 'archiveShelf': {
      // It fills while the floor is drawn, so it is kept out of the floor's merge; each fill of it is baked into a mesh or two of its own.
      const step = Math.round(Math.min(1, Math.max(0, item.fill)) * OF.shelfSteps)
      return (
        <group name="archiveShelf" userData={KEEP_UNMERGED}>
          <Baked of={`of-archive-shelf:${step}`} position={position} rotation={rotation}>
            <ArchiveShelf fill={step / OF.shelfSteps} />
          </Baked>
        </group>
      )
    }
    case 'compactor':
      return on(AT.compactor, <Compactor />)
    case 'summaryShelf': {
      // The summary shelf carries the gauge: it shows what the gauge of the list shows. Its back to the wall the list's shelf stood against.
      const gauge = items.find((other) => other.kind === 'gauge')
      const fill = gauge?.kind === 'gauge' ? gauge.fill : 0
      const forward = (SUMMARY_DRAWN.depth - SUMMARY_SHELF.depth) / 2
      return (
        <group position={position} rotation={rotation}>
          <SummaryShelf position-z={forward} />
          {gauge && <OfficeGauge name="summaryShelfGauge" fill={fill} needleData={KEEP_UNMERGED} position={[0, SUMMARY_DRAWN.top, forward]} />}
        </group>
      )
    }
    case 'gauge':
      // On the summary shelf, where there is one; else on the floor before the wall it hung on. Its needle, which turns as the context fills, is kept out of the floor's merge.
      return items.some((other) => other.kind === 'summaryShelf')
        ? <></>
        : floored([0, 0, (GAUGE_DRAWN.depth * GAUGE_DRAWN.alone) / 2 + 0.02], <OfficeGauge fill={item.fill} needleData={KEEP_UNMERGED} scale={GAUGE_DRAWN.alone} />)
    case 'mailbox':
      // Its sign lights up as cards come: it is kept out of the floor's merge, with all of it.
      return (
        <group name="mailbox" userData={KEEP_UNMERGED}>
          <Baked of={`of-mailbox:${item.raised}`} position={position} rotation={rotation}>
            <OfficeMailbox raised={item.raised} />
          </Baked>
        </group>
      )
    case 'cardPile':
      // It grows and shrinks as cards come and are answered: it is kept out of the floor's merge.
      return (
        <group name="cardPile" userData={KEEP_UNMERGED}>
          {item.count > 0 && (
            <Baked of="of-card-pile" position={position} rotation={rotation} scale={[1, Math.min(item.count, 12) / OF.cards, 1]}>
              <CardPile />
            </Baked>
          )}
        </group>
      )
    case 'backdrop':
      return <OfficeBackdrop position={position} rotation={rotation} />
    case 'studioLight':
      return <OfficeStudioLight position={position} rotation={rotation} />
    default:
      return null
  }
}
