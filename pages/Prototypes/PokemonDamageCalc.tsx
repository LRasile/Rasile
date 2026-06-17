import { useState, useEffect, useCallback, useRef } from 'react'
import { formatPokemonName, CHAMPIONS_NAMES } from '../../lib/PokemonService'

// All mega + regional + form variants available in Champions
const POKEMON_VARIANTS = [
  'venusaur-mega','charizard-mega-x','charizard-mega-y','blastoise-mega','beedrill-mega','pidgeot-mega',
  'alakazam-mega','slowbro-mega','gengar-mega','kangaskhan-mega','pinsir-mega','gyarados-mega',
  'aerodactyl-mega','ampharos-mega','steelix-mega','scizor-mega','heracross-mega','houndoom-mega',
  'tyranitar-mega','gardevoir-mega','sableye-mega','aggron-mega','medicham-mega','manectric-mega',
  'sharpedo-mega','camerupt-mega','altaria-mega','banette-mega','absol-mega','glalie-mega',
  'lopunny-mega','garchomp-mega','lucario-mega','abomasnow-mega','gallade-mega','audino-mega',
  'clefable-mega','victreebel-mega','starmie-mega','dragonite-mega','meganium-mega','feraligatr-mega',
  'skarmory-mega','chimecho-mega','froslass-mega','emboar-mega','excadrill-mega','chandelure-mega',
  'golurk-mega','chesnaught-mega','delphox-mega','greninja-mega','floette-mega','meowstic-mega',
  'hawlucha-mega','crabominable-mega','drampa-mega','scovillain-mega','glimmora-mega',
  'raichu-alola','ninetales-alola','arcanine-hisui','slowbro-galar','slowking-galar',
  'tauros-paldea-combat','typhlosion-hisui','samurott-hisui','zoroark-hisui',
  'stunfisk-galar','goodra-hisui','avalugg-hisui','decidueye-hisui',
  'palafin-hero','palafin-zero','basculegion-male','basculegion-female',
  'lycanroc-midnight','lycanroc-dusk','aegislash-blade',
  'rotom-heat','rotom-wash','rotom-frost','rotom-fan','rotom-mow',
]

const POKEMON_SEARCH_LIST = [...Array.from(CHAMPIONS_NAMES), ...POKEMON_VARIANTS].sort()

// ─── Type Chart ───────────────────────────────────────────────────────────────

const SE: Record<string, string[]> = {
  Normal: [],
  Fire: ['Grass', 'Ice', 'Bug', 'Steel'],
  Water: ['Fire', 'Ground', 'Rock'],
  Electric: ['Water', 'Flying'],
  Grass: ['Water', 'Ground', 'Rock'],
  Ice: ['Grass', 'Ground', 'Flying', 'Dragon'],
  Fighting: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'],
  Poison: ['Grass', 'Fairy'],
  Ground: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'],
  Flying: ['Grass', 'Fighting', 'Bug'],
  Psychic: ['Fighting', 'Poison'],
  Bug: ['Grass', 'Psychic', 'Dark'],
  Rock: ['Fire', 'Ice', 'Flying', 'Bug'],
  Ghost: ['Psychic', 'Ghost'],
  Dragon: ['Dragon'],
  Dark: ['Psychic', 'Ghost'],
  Steel: ['Ice', 'Rock', 'Fairy'],
  Fairy: ['Fighting', 'Dragon', 'Dark'],
}
const NVE: Record<string, string[]> = {
  Normal: ['Rock', 'Steel'],
  Fire: ['Fire', 'Water', 'Rock', 'Dragon'],
  Water: ['Water', 'Grass', 'Dragon'],
  Electric: ['Electric', 'Grass', 'Dragon'],
  Grass: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'],
  Ice: ['Water', 'Ice'],
  Fighting: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'],
  Poison: ['Poison', 'Ground', 'Rock', 'Ghost'],
  Ground: ['Grass', 'Bug'],
  Flying: ['Electric', 'Rock', 'Steel'],
  Psychic: ['Psychic', 'Steel'],
  Bug: ['Fire', 'Fighting', 'Flying', 'Ghost', 'Steel', 'Fairy'],
  Rock: ['Fighting', 'Ground', 'Steel'],
  Ghost: ['Dark'],
  Dragon: ['Steel'],
  Dark: ['Fighting', 'Dark', 'Fairy'],
  Steel: ['Fire', 'Water', 'Electric', 'Steel'],
  Fairy: ['Fire', 'Poison', 'Steel'],
}
const IMM: Record<string, string[]> = {
  Normal: ['Ghost'], Electric: ['Ground'], Fighting: ['Ghost'],
  Ground: ['Flying'], Poison: ['Steel'], Psychic: ['Dark'],
  Ghost: ['Normal'], Dragon: ['Fairy'],
}

function typeEffectiveness(atkType: string, defTypes: string[]): number {
  let mult = 1
  for (const def of defTypes) {
    if (IMM[atkType]?.includes(def)) return 0
    if (SE[atkType]?.includes(def)) mult *= 2
    if (NVE[atkType]?.includes(def)) mult *= 0.5
  }
  return mult
}

// ─── Natures ──────────────────────────────────────────────────────────────────

type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'
const NATURES: Record<string, { plus: StatKey | null; minus: StatKey | null }> = {
  Hardy: { plus: null, minus: null }, Docile: { plus: null, minus: null },
  Serious: { plus: null, minus: null }, Bashful: { plus: null, minus: null },
  Quirky: { plus: null, minus: null },
  Lonely: { plus: 'atk', minus: 'def' }, Brave: { plus: 'atk', minus: 'spe' },
  Adamant: { plus: 'atk', minus: 'spa' }, Naughty: { plus: 'atk', minus: 'spd' },
  Bold: { plus: 'def', minus: 'atk' }, Relaxed: { plus: 'def', minus: 'spe' },
  Impish: { plus: 'def', minus: 'spa' }, Lax: { plus: 'def', minus: 'spd' },
  Timid: { plus: 'spe', minus: 'atk' }, Hasty: { plus: 'spe', minus: 'def' },
  Jolly: { plus: 'spe', minus: 'spa' }, Naive: { plus: 'spe', minus: 'spd' },
  Modest: { plus: 'spa', minus: 'atk' }, Mild: { plus: 'spa', minus: 'def' },
  Quiet: { plus: 'spa', minus: 'spe' }, Rash: { plus: 'spa', minus: 'spd' },
  Calm: { plus: 'spd', minus: 'atk' }, Gentle: { plus: 'spd', minus: 'def' },
  Sassy: { plus: 'spd', minus: 'spe' }, Careful: { plus: 'spd', minus: 'spa' },
}

// Champions: IVs are always 31, 1 SP = 8 EVs → floor(EV/4) = sp*2
function calcStat(base: number, sp: number, level: number, nature: string, stat: StatKey): number {
  const contrib = 31 + sp * 2 // 31 IV + floor(sp*8 / 4) = 31 + sp*2
  if (stat === 'hp') return Math.floor((2 * base + contrib) * level / 100) + level + 10
  const n = NATURES[nature] ?? NATURES['Hardy']
  const nm = n.plus === stat ? 1.1 : n.minus === stat ? 0.9 : 1.0
  return Math.floor((Math.floor((2 * base + contrib) * level / 100) + 5) * nm)
}

function applyBoost(stat: number, boost: number): number {
  const b = Math.max(-6, Math.min(6, boost))
  return b >= 0 ? Math.floor(stat * (2 + b) / 2) : Math.floor(stat * 2 / (2 - b))
}

// ─── Damage Calculator ────────────────────────────────────────────────────────

interface CalcInputs {
  level: number; bp: number; atkStat: number; defStat: number
  atkBoost: number; defBoost: number; stab: boolean; typeEff: number
  weather: string; terrain: string; moveType: string; category: 'Physical' | 'Special'
  atkItem: string; defItem: string; reflect: boolean; lightScreen: boolean
  critHit: boolean; burned: boolean; doubles: boolean; spread: boolean
}

function calcRolls(i: CalcInputs): number[] {
  if (i.typeEff === 0 || i.bp === 0) return Array(16).fill(0)

  const atk = applyBoost(i.atkStat, i.critHit ? Math.max(0, i.atkBoost) : i.atkBoost)
  const def = applyBoost(i.defStat, i.critHit ? Math.min(0, i.defBoost) : i.defBoost)

  const base = Math.floor(Math.floor(Math.floor(2 * i.level / 5 + 2) * i.bp * atk / def) / 50) + 2

  let mod = 1.0
  const screen = i.category === 'Physical' ? i.reflect : i.lightScreen
  if (screen && !i.critHit) mod *= 0.5
  if (i.weather === 'Sun')  { if (i.moveType === 'Fire') mod *= 1.5; if (i.moveType === 'Water') mod *= 0.5 }
  if (i.weather === 'Rain') { if (i.moveType === 'Water') mod *= 1.5; if (i.moveType === 'Fire') mod *= 0.5 }
  if (i.critHit) mod *= 1.5
  if (i.stab) mod *= 1.5
  mod *= i.typeEff
  if (i.burned && i.category === 'Physical') mod *= 0.5
  if (i.terrain === 'Electric Terrain' && i.moveType === 'Electric') mod *= 1.3
  if (i.terrain === 'Grassy Terrain' && i.moveType === 'Grass') mod *= 1.3
  if (i.terrain === 'Psychic Terrain' && i.moveType === 'Psychic') mod *= 1.3
  if (i.terrain === 'Misty Terrain' && i.moveType === 'Dragon') mod *= 0.5
  if (i.atkItem === 'Life Orb') mod *= 1.3
  if (i.atkItem === 'Choice Band' && i.category === 'Physical') mod *= 1.5
  if (i.atkItem === 'Choice Specs' && i.category === 'Special') mod *= 1.5
  if (i.atkItem === 'Expert Belt' && i.typeEff > 1) mod *= 1.2
  if (i.doubles && i.spread) mod *= 0.75

  return Array.from({ length: 16 }, (_, idx) => Math.floor(base * mod * (85 + idx) / 100))
}

// ─── Move Data ────────────────────────────────────────────────────────────────

type Category = 'Physical' | 'Special' | 'Status'
interface Move { name: string; bp: number; type: string; cat: Category; spread?: boolean }

const MOVES: Move[] = [
  // Normal
  { name: 'Tackle', bp: 40, type: 'Normal', cat: 'Physical' },
  { name: 'Body Slam', bp: 85, type: 'Normal', cat: 'Physical' },
  { name: 'Return (max)', bp: 102, type: 'Normal', cat: 'Physical' },
  { name: 'Facade', bp: 70, type: 'Normal', cat: 'Physical' },
  { name: 'Extreme Speed', bp: 80, type: 'Normal', cat: 'Physical' },
  { name: 'Hyper Voice', bp: 90, type: 'Normal', cat: 'Special', spread: true },
  { name: 'Boomburst', bp: 140, type: 'Normal', cat: 'Special', spread: true },
  { name: 'Tri Attack', bp: 80, type: 'Normal', cat: 'Special' },
  // Fire
  { name: 'Flamethrower', bp: 90, type: 'Fire', cat: 'Special' },
  { name: 'Fire Blast', bp: 110, type: 'Fire', cat: 'Special' },
  { name: 'Heat Wave', bp: 95, type: 'Fire', cat: 'Special', spread: true },
  { name: 'Overheat', bp: 130, type: 'Fire', cat: 'Special' },
  { name: 'Fire Punch', bp: 75, type: 'Fire', cat: 'Physical' },
  { name: 'Flare Blitz', bp: 120, type: 'Fire', cat: 'Physical' },
  { name: 'Pyro Ball', bp: 120, type: 'Fire', cat: 'Physical' },
  // Water
  { name: 'Scald', bp: 80, type: 'Water', cat: 'Special' },
  { name: 'Surf', bp: 90, type: 'Water', cat: 'Special', spread: true },
  { name: 'Hydro Pump', bp: 110, type: 'Water', cat: 'Special' },
  { name: 'Origin Pulse', bp: 110, type: 'Water', cat: 'Special', spread: true },
  { name: 'Waterfall', bp: 80, type: 'Water', cat: 'Physical' },
  { name: 'Liquidation', bp: 85, type: 'Water', cat: 'Physical' },
  { name: 'Aqua Jet', bp: 40, type: 'Water', cat: 'Physical' },
  { name: 'Wave Crash', bp: 120, type: 'Water', cat: 'Physical' },
  // Electric
  { name: 'Thunderbolt', bp: 90, type: 'Electric', cat: 'Special' },
  { name: 'Thunder', bp: 110, type: 'Electric', cat: 'Special' },
  { name: 'Discharge', bp: 80, type: 'Electric', cat: 'Special', spread: true },
  { name: 'Wild Charge', bp: 90, type: 'Electric', cat: 'Physical' },
  { name: 'Volt Switch', bp: 70, type: 'Electric', cat: 'Special' },
  { name: 'Electroweb', bp: 55, type: 'Electric', cat: 'Special', spread: true },
  { name: 'Thunder Punch', bp: 75, type: 'Electric', cat: 'Physical' },
  // Grass
  { name: 'Giga Drain', bp: 75, type: 'Grass', cat: 'Special' },
  { name: 'Energy Ball', bp: 90, type: 'Grass', cat: 'Special' },
  { name: 'Leaf Storm', bp: 130, type: 'Grass', cat: 'Special' },
  { name: 'Power Whip', bp: 120, type: 'Grass', cat: 'Physical' },
  { name: 'Wood Hammer', bp: 120, type: 'Grass', cat: 'Physical' },
  { name: 'Bullet Seed', bp: 25, type: 'Grass', cat: 'Physical' },
  // Ice
  { name: 'Ice Beam', bp: 90, type: 'Ice', cat: 'Special' },
  { name: 'Blizzard', bp: 110, type: 'Ice', cat: 'Special', spread: true },
  { name: 'Freeze-Dry', bp: 70, type: 'Ice', cat: 'Special' },
  { name: 'Ice Punch', bp: 75, type: 'Ice', cat: 'Physical' },
  { name: 'Icicle Crash', bp: 85, type: 'Ice', cat: 'Physical' },
  { name: 'Icicle Spear', bp: 25, type: 'Ice', cat: 'Physical' },
  { name: 'Icy Wind', bp: 55, type: 'Ice', cat: 'Special', spread: true },
  { name: 'Glacial Lance', bp: 120, type: 'Ice', cat: 'Physical', spread: true },
  // Fighting
  { name: 'Close Combat', bp: 120, type: 'Fighting', cat: 'Physical' },
  { name: 'Focus Blast', bp: 120, type: 'Fighting', cat: 'Special' },
  { name: 'Drain Punch', bp: 75, type: 'Fighting', cat: 'Physical' },
  { name: 'Mach Punch', bp: 40, type: 'Fighting', cat: 'Physical' },
  { name: 'Superpower', bp: 120, type: 'Fighting', cat: 'Physical' },
  { name: 'Body Press', bp: 80, type: 'Fighting', cat: 'Physical' },
  { name: 'Sacred Sword', bp: 90, type: 'Fighting', cat: 'Physical' },
  { name: 'Aura Sphere', bp: 80, type: 'Fighting', cat: 'Special' },
  // Poison
  { name: 'Sludge Bomb', bp: 90, type: 'Poison', cat: 'Special' },
  { name: 'Sludge Wave', bp: 95, type: 'Poison', cat: 'Special', spread: true },
  { name: 'Gunk Shot', bp: 120, type: 'Poison', cat: 'Physical' },
  { name: 'Poison Jab', bp: 80, type: 'Poison', cat: 'Physical' },
  // Ground
  { name: 'Earthquake', bp: 100, type: 'Ground', cat: 'Physical', spread: true },
  { name: 'Earth Power', bp: 90, type: 'Ground', cat: 'Special' },
  { name: 'Precipice Blades', bp: 120, type: 'Ground', cat: 'Physical', spread: true },
  { name: 'High Horsepower', bp: 95, type: 'Ground', cat: 'Physical' },
  // Flying
  { name: 'Brave Bird', bp: 120, type: 'Flying', cat: 'Physical' },
  { name: 'Hurricane', bp: 110, type: 'Flying', cat: 'Special' },
  { name: 'Air Slash', bp: 75, type: 'Flying', cat: 'Special' },
  { name: 'Dual Wingbeat', bp: 40, type: 'Flying', cat: 'Physical' },
  // Psychic
  { name: 'Psychic', bp: 90, type: 'Psychic', cat: 'Special' },
  { name: 'Psyshock', bp: 80, type: 'Psychic', cat: 'Special' },
  { name: 'Expanding Force', bp: 80, type: 'Psychic', cat: 'Special', spread: true },
  { name: 'Stored Power', bp: 20, type: 'Psychic', cat: 'Special' },
  { name: 'Zen Headbutt', bp: 80, type: 'Psychic', cat: 'Physical' },
  // Bug
  { name: 'U-turn', bp: 70, type: 'Bug', cat: 'Physical' },
  { name: 'Bug Buzz', bp: 90, type: 'Bug', cat: 'Special' },
  { name: 'Leech Life', bp: 80, type: 'Bug', cat: 'Physical' },
  // Rock
  { name: 'Stone Edge', bp: 100, type: 'Rock', cat: 'Physical' },
  { name: 'Rock Slide', bp: 75, type: 'Rock', cat: 'Physical', spread: true },
  { name: 'Power Gem', bp: 80, type: 'Rock', cat: 'Special' },
  // Ghost
  { name: 'Shadow Ball', bp: 80, type: 'Ghost', cat: 'Special' },
  { name: 'Shadow Claw', bp: 70, type: 'Ghost', cat: 'Physical' },
  { name: 'Shadow Sneak', bp: 40, type: 'Ghost', cat: 'Physical' },
  { name: 'Astral Barrage', bp: 120, type: 'Ghost', cat: 'Special', spread: true },
  { name: 'Poltergeist', bp: 110, type: 'Ghost', cat: 'Physical' },
  // Dragon
  { name: 'Outrage', bp: 120, type: 'Dragon', cat: 'Physical' },
  { name: 'Draco Meteor', bp: 130, type: 'Dragon', cat: 'Special' },
  { name: 'Dragon Pulse', bp: 85, type: 'Dragon', cat: 'Special' },
  { name: 'Dragon Claw', bp: 80, type: 'Dragon', cat: 'Physical' },
  { name: 'Scale Shot', bp: 25, type: 'Dragon', cat: 'Physical' },
  { name: 'Dragon Darts', bp: 50, type: 'Dragon', cat: 'Physical' },
  // Dark
  { name: 'Crunch', bp: 80, type: 'Dark', cat: 'Physical' },
  { name: 'Dark Pulse', bp: 80, type: 'Dark', cat: 'Special' },
  { name: 'Knock Off', bp: 65, type: 'Dark', cat: 'Physical' },
  { name: 'Sucker Punch', bp: 70, type: 'Dark', cat: 'Physical' },
  { name: 'Wicked Blow', bp: 80, type: 'Dark', cat: 'Physical' },
  { name: 'Foul Play', bp: 95, type: 'Dark', cat: 'Physical' },
  { name: 'Snarl', bp: 55, type: 'Dark', cat: 'Special', spread: true },
  // Steel
  { name: 'Iron Head', bp: 80, type: 'Steel', cat: 'Physical' },
  { name: 'Flash Cannon', bp: 80, type: 'Steel', cat: 'Special' },
  { name: 'Bullet Punch', bp: 40, type: 'Steel', cat: 'Physical' },
  { name: 'Steel Beam', bp: 140, type: 'Steel', cat: 'Special' },
  { name: 'Sunsteel Strike', bp: 100, type: 'Steel', cat: 'Physical' },
  { name: 'Meteor Mash', bp: 90, type: 'Steel', cat: 'Physical' },
  // Fairy
  { name: 'Moonblast', bp: 95, type: 'Fairy', cat: 'Special' },
  { name: 'Play Rough', bp: 90, type: 'Fairy', cat: 'Physical' },
  { name: 'Dazzling Gleam', bp: 80, type: 'Fairy', cat: 'Special', spread: true },
  { name: 'Spirit Break', bp: 75, type: 'Fairy', cat: 'Physical' },
  { name: 'Moongeist Beam', bp: 100, type: 'Ghost', cat: 'Special' },
  // Status
  { name: 'Protect', bp: 0, type: 'Normal', cat: 'Status' },
  { name: 'Tailwind', bp: 0, type: 'Flying', cat: 'Status' },
  { name: 'Trick Room', bp: 0, type: 'Psychic', cat: 'Status' },
  { name: 'Wide Guard', bp: 0, type: 'Rock', cat: 'Status' },
  { name: 'Follow Me', bp: 0, type: 'Normal', cat: 'Status' },
  { name: 'Helping Hand', bp: 0, type: 'Normal', cat: 'Status' },
]

const ALL_TYPES = ['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy']
const POPULAR_NATURES = ['Jolly', 'Adamant', 'Timid', 'Modest']
const NATURE_OPTIONS = [...POPULAR_NATURES, '─────────', ...Object.keys(NATURES).filter(n => !POPULAR_NATURES.includes(n))]
const ITEMS = ['None','Life Orb','Choice Band','Choice Specs','Choice Scarf','Leftovers','Rocky Helmet','Assault Vest','Expert Belt','Eviolite','Focus Sash','Black Sludge','Sitrus Berry','Lum Berry','Power Herb','Weakness Policy']
const WEATHERS = ['None', 'Sun', 'Rain', 'Sand', 'Hail/Snow']
const TERRAINS = ['None', 'Electric Terrain', 'Grassy Terrain', 'Misty Terrain', 'Psychic Terrain']
const BOOST_VALS = [-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6]

type BaseStats = Record<StatKey, number>

interface Slot {
  search: string; name: string; sprite: string | null
  level: number; nature: string
  sps: BaseStats; boosts: Record<string, number>
  item: string; burned: boolean
  baseStats: BaseStats | null; types: string[]
  abilities: string[]
  moves: Array<Move | null>
  isLoading: boolean; error: string
}

interface PinnedSet {
  id: string
  label: string
  name: string; sprite: string | null
  level: number; nature: string
  sps: BaseStats; boosts: Record<string, number>
  item: string; burned: boolean
  baseStats: BaseStats; types: string[]
  moves: Array<Move | null>
}

function spSummary(sps: BaseStats): string {
  const labels: Record<StatKey, string> = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }
  const parts = (Object.keys(sps) as StatKey[]).filter(k => sps[k] > 0).map(k => `${sps[k]} ${labels[k]}`)
  return parts.length > 0 ? parts.join(' / ') : 'No SPs'
}

function totalSp(sps: BaseStats): number {
  return (Object.values(sps) as number[]).reduce((a, b) => a + b, 0)
}

const LS_KEY = 'pdc_pinned_sets'

const defaultStats = (): BaseStats => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 })
const defaultSlot = (): Slot => ({
  search: '', name: '', sprite: null,
  level: 50, nature: 'Hardy',
  sps: defaultStats(),
  boosts: { atk: 0, def: 0, spa: 0, spd: 0 },
  item: 'None', burned: false,
  baseStats: null, types: [], abilities: [],
  moves: [null, null, null, null],
  isLoading: false, error: '',
})

// ─── Component ────────────────────────────────────────────────────────────────

export default function PokemonDamageCalc() {
  const [attacker, setAttacker] = useState<Slot>(defaultSlot())
  const [defender, setDefender] = useState<Slot>(defaultSlot())
  const [moveSearch, setMoveSearch] = useState('')
  const [moveBp, setMoveBp] = useState(90)
  const [moveType, setMoveType] = useState('Normal')
  const [moveCat, setMoveCat] = useState<Category>('Special')
  const [weather, setWeather] = useState('None')
  const [terrain, setTerrain] = useState('None')
  const [reflect, setReflect] = useState(false)
  const [lightScreen, setLightScreen] = useState(false)
  const [critHit, setCritHit] = useState(false)
  const [doubles, setDoubles] = useState(true)
  const [spread, setSpread] = useState(false)
  const [selectedMoveIdx, setSelectedMoveIdx] = useState(-1)
  const [pinnedSets, setPinnedSets] = useState<PinnedSet[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]') } catch { return [] }
  })
  const [moveSuggestions, setMoveSuggestions] = useState<Move[]>([])
  const [showMoveDrop, setShowMoveDrop] = useState(false)
  const [moveLoading, setMoveLoading] = useState(false)
  const [moveError, setMoveError] = useState('')
  const moveRef = useRef<HTMLDivElement>(null)

  async function fetchMove(name: string) {
    const slug = name.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
    if (!slug) return
    // Check local list first — no API call needed
    const local = MOVES.find(m => m.name.toLowerCase() === name.toLowerCase())
    if (local) { setMoveBp(local.bp); setMoveType(local.type); setMoveCat(local.cat); setMoveError(''); return }
    setMoveLoading(true)
    setMoveError('')
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/move/${slug}`)
      if (!res.ok) throw new Error('not found')
      const data = await res.json()
      setMoveBp(data.power ?? 0)
      setMoveType(data.type.name.charAt(0).toUpperCase() + data.type.name.slice(1))
      const dc = data.damage_class.name
      setMoveCat(dc === 'physical' ? 'Physical' : dc === 'special' ? 'Special' : 'Status')
    } catch {
      setMoveError(`"${name}" not found`)
    } finally {
      setMoveLoading(false)
    }
  }

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(pinnedSets))
  }, [pinnedSets])

  function pinSlot(slot: Slot, label: string) {
    if (!slot.baseStats) return
    const set: PinnedSet = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label,
      name: slot.name, sprite: slot.sprite,
      level: slot.level, nature: slot.nature,
      sps: { ...slot.sps }, boosts: { ...slot.boosts },
      item: slot.item, burned: slot.burned,
      baseStats: { ...slot.baseStats }, types: [...slot.types],
      moves: [...slot.moves],
    }
    setPinnedSets(prev => [set, ...prev])
  }

  function loadSet(set: PinnedSet, side: 'attacker' | 'defender') {
    const setter = side === 'attacker' ? setAttacker : setDefender
    setter(prev => ({
      ...prev,
      search: set.name, name: set.name, sprite: set.sprite,
      level: set.level, nature: set.nature,
      sps: { ...set.sps }, boosts: { ...set.boosts },
      item: set.item, burned: set.burned,
      baseStats: { ...set.baseStats }, types: [...set.types],
      moves: [...set.moves],
      error: '', isLoading: false,
    }))
  }

  function removePin(id: string) {
    setPinnedSets(prev => prev.filter(s => s.id !== id))
  }

  function renamePin(id: string, label: string) {
    setPinnedSets(prev => prev.map(s => s.id === id ? { ...s, label } : s))
  }

  // Close move dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (moveRef.current && !moveRef.current.contains(e.target as Node)) setShowMoveDrop(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Move search filter
  useEffect(() => {
    if (!moveSearch) { setMoveSuggestions([]); return }
    const q = moveSearch.toLowerCase()
    setMoveSuggestions(MOVES.filter(m => m.name.toLowerCase().includes(q)).slice(0, 8))
    setShowMoveDrop(true)
  }, [moveSearch])

  // Fetch Pokemon from PokeAPI
  const fetchPokemon = useCallback(async (name: string, side: 'attacker' | 'defender') => {
    const slug = name.toLowerCase().trim().replace(/\s+/g, '-')
    if (!slug) return
    const set = side === 'attacker' ? setAttacker : setDefender
    set(prev => ({ ...prev, isLoading: true, error: '' }))
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${slug}`)
      if (!res.ok) throw new Error('Not found')
      const data = await res.json()
      const statMap: Record<string, StatKey> = {
        'hp': 'hp', 'attack': 'atk', 'defense': 'def',
        'special-attack': 'spa', 'special-defense': 'spd', 'speed': 'spe'
      }
      const baseStats = defaultStats()
      data.stats.forEach((s: { stat: { name: string }; base_stat: number }) => {
        const key = statMap[s.stat.name]
        if (key) baseStats[key] = s.base_stat
      })
      const types: string[] = data.types.map((t: { type: { name: string } }) =>
        t.type.name.charAt(0).toUpperCase() + t.type.name.slice(1)
      )
      const abilities: string[] = data.abilities.map((a: { ability: { name: string } }) =>
        a.ability.name.split('-').map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
      )
      set(prev => ({
        ...prev, name: data.name, baseStats, types, abilities,
        sprite: data.sprites?.front_default ?? null,
        isLoading: false, error: '',
      }))
    } catch {
      set(prev => ({ ...prev, isLoading: false, error: `"${name}" not found` }))
    }
  }, [])

  function handleSearch(e: React.KeyboardEvent<HTMLInputElement>, side: 'attacker' | 'defender') {
    if (e.key === 'Enter') {
      const val = (e.target as HTMLInputElement).value
      fetchPokemon(val, side)
    }
  }

  function updateSlot(side: 'attacker' | 'defender', patch: Partial<Slot>) {
    const set = side === 'attacker' ? setAttacker : setDefender
    set(prev => ({ ...prev, ...patch }))
  }

  function updateSp(side: 'attacker' | 'defender', stat: StatKey, val: number) {
    const set = side === 'attacker' ? setAttacker : setDefender
    set(prev => ({ ...prev, sps: { ...prev.sps, [stat]: Math.max(0, Math.min(32, val || 0)) } }))
  }

  // ─── Calculate result ──────────────────────────────────────────────────────

  const result = (() => {
    if (!attacker.baseStats || !defender.baseStats || moveBp === 0 || moveCat === 'Status') return null

    const atkStatKey: StatKey = moveCat === 'Physical' ? 'atk' : 'spa'
    const defStatKey: StatKey = moveCat === 'Physical' ? 'def' : 'spd'

    const atkStat = calcStat(attacker.baseStats[atkStatKey], attacker.sps[atkStatKey], attacker.level, attacker.nature, atkStatKey)
    const defStat = calcStat(defender.baseStats[defStatKey], defender.sps[defStatKey], defender.level, defender.nature, defStatKey)
    const defHp = calcStat(defender.baseStats.hp, defender.sps.hp, defender.level, defender.nature, 'hp')

    const stab = attacker.types.includes(moveType)
    const typeEff = typeEffectiveness(moveType, defender.types)

    const rolls = calcRolls({
      level: attacker.level, bp: moveBp,
      atkStat, defStat,
      atkBoost: attacker.boosts.atk ?? 0,
      defBoost: defender.boosts.def ?? 0,
      stab, typeEff, weather, terrain, moveType,
      category: moveCat,
      atkItem: attacker.item, defItem: defender.item,
      reflect, lightScreen, critHit,
      burned: attacker.burned, doubles, spread,
    })

    const minDmg = rolls[0], maxDmg = rolls[15]
    const minPct = defHp > 0 ? (minDmg / defHp * 100).toFixed(1) : '0'
    const maxPct = defHp > 0 ? (maxDmg / defHp * 100).toFixed(1) : '0'

    // KO chance: how many rolls OHKO
    const ohkoCount = rolls.filter(r => r >= defHp).length
    const twoHkoCount = rolls.filter(r => r * 2 >= defHp).length

    return { rolls, minDmg, maxDmg, minPct, maxPct, defHp, ohkoCount, twoHkoCount, stab, typeEff }
  })()

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 1rem 4rem' }}>
      <div className="pageHeader">
        <p className="pageEyebrow">Prototype</p>
        <h1 className="pageTitle">Damage Calculator</h1>
        <p className="pageSubtitle">Gen 6+ damage formula — type chart, STAB, weather, terrain, items, and stat stages.</p>
      </div>

      {/* Pinned Sets */}
      {pinnedSets.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.4, marginBottom: '0.6rem' }}>
            Pinned Sets ({pinnedSets.length})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {pinnedSets.map(set => (
              <PinnedSetCard key={set.id} set={set}
                onLoad={loadSet} onRemove={removePin} onRename={renamePin} />
            ))}
          </div>
        </div>
      )}

      {/* Result + Move side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        {/* Result Banner */}
        <div>
          {/* Attacker move picker */}
          {attacker.moves.some(m => m !== null) && (
            <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              {attacker.moves.map((m, i) => m ? (
                <button key={i}
                  onClick={() => {
                    setMoveSearch(m.name); setMoveBp(m.bp); setMoveType(m.type); setMoveCat(m.cat)
                    setSpread(m.spread ?? false); setSelectedMoveIdx(i); setMoveError('')
                  }}
                  style={{
                    border: `1px solid ${selectedMoveIdx === i ? '#3b82f6' : 'rgba(100,116,139,0.3)'}`,
                    borderRadius: 6, padding: '0.3rem 0.65rem', fontSize: '0.82rem',
                    cursor: 'pointer', color: 'inherit', fontWeight: selectedMoveIdx === i ? 700 : 400,
                    background: selectedMoveIdx === i ? 'rgba(59,130,246,0.15)' : 'rgba(100,116,139,0.06)',
                  }}>
                  {m.name}
                  <span style={{ fontSize: '0.68rem', opacity: 0.5, marginLeft: 5 }}>{m.type}</span>
                </button>
              ) : null)}
            </div>
          )}
          {result ? (
            <div style={{
              background: resultColor(result.typeEff),
              borderRadius: 10, padding: '1rem 1.5rem',
              border: '1px solid rgba(0,0,0,0.08)', height: '100%', boxSizing: 'border-box',
            }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.6, marginBottom: 4 }}>
                    {result.typeEff === 0 ? 'No Effect' : result.typeEff >= 2 ? `Super Effective (${result.typeEff}x)` : result.typeEff <= 0.5 ? `Not Very Effective (${result.typeEff}x)` : result.stab ? 'STAB' : 'Neutral'}
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'monospace', lineHeight: 1 }}>
                    {result.minDmg}–{result.maxDmg}
                    <span style={{ fontSize: '1rem', fontWeight: 500, marginLeft: 8, opacity: 0.7 }}>
                      ({result.minPct}–{result.maxPct}% of HP)
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {result.ohkoCount > 0 && (
                    <Pill color="#dc2626">{result.ohkoCount === 16 ? 'Guaranteed OHKO' : `${result.ohkoCount}/16 OHKO`}</Pill>
                  )}
                  {result.ohkoCount === 0 && result.twoHkoCount > 0 && (
                    <Pill color="#d97706">{result.twoHkoCount === 16 ? 'Guaranteed 2HKO' : `${result.twoHkoCount}/16 2HKO`}</Pill>
                  )}
                  {result.ohkoCount === 0 && result.twoHkoCount === 0 && (
                    <Pill color="#64748b">3HKO or more</Pill>
                  )}
                </div>
              </div>
              {/* Roll distribution bar */}
              <div style={{ display: 'flex', gap: 2, marginTop: '0.75rem', alignItems: 'flex-end', height: 32 }}>
                {result.rolls.map((r, i) => {
                  const pct = result.defHp > 0 ? r / result.defHp : 0
                  const h = Math.max(4, Math.min(32, Math.round(pct * 32)))
                  const isKo = r >= result.defHp
                  return (
                    <div key={i} title={`${r} (${(pct * 100).toFixed(1)}%)`}
                      style={{ flex: 1, height: h, background: isKo ? '#dc2626' : '#3b82f6', borderRadius: 2, opacity: 0.8 }} />
                  )
                })}
              </div>
            </div>
          ) : (
            <div style={{
              borderRadius: 10, padding: '1rem 1.5rem',
              border: '1px dashed rgba(0,0,0,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              minHeight: 120, opacity: 0.4, fontSize: '0.85rem', textAlign: 'center',
            }}>
              Select two Pokémon and a move to see damage
            </div>
          )}
        </div>

        {/* Move Panel */}
        <Card label="Move">
          <div ref={moveRef} style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: 2 }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Move name</label>
              {moveLoading && <span style={{ fontSize: '0.68rem', opacity: 0.5 }}>fetching...</span>}
              {moveError && <span style={{ fontSize: '0.68rem', color: '#dc2626' }}>{moveError}</span>}
            </div>
            <input
              style={inputStyle}
              placeholder="Search or press Enter to look up any move..."
              value={moveSearch}
              onChange={e => { setMoveSearch(e.target.value); setMoveError(''); setSelectedMoveIdx(-1) }}
              onFocus={() => moveSearch && setShowMoveDrop(true)}
              onKeyDown={e => { if (e.key === 'Enter') { fetchMove(moveSearch); setShowMoveDrop(false) } }}
            />
            {showMoveDrop && moveSuggestions.length > 0 && (
              <div className="pokemon-dropdown-box">
                {moveSuggestions.map(m => (
                  <div key={m.name} className="pokemon-dropdown-item"
                    style={{ padding: '0.4rem 0.75rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onMouseDown={() => {
                      setMoveSearch(m.name); setMoveBp(m.bp); setMoveType(m.type); setMoveCat(m.cat)
                      setSpread(m.spread ?? false); setShowMoveDrop(false); setMoveError('')
                    }}>
                    <span>{m.name}</span>
                    <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>{m.type} · {m.cat} · {m.bp} BP</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Base Power</label>
              <input type="number" style={inputStyle} min={0} max={250} value={moveBp}
                onChange={e => setMoveBp(Number(e.target.value))} />
            </div>
            <div>
              <label style={labelStyle}>Type</label>
              <select className="pdc-select" style={selectStyle} value={moveType} onChange={e => setMoveType(e.target.value)}>
                {ALL_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select className="pdc-select" style={selectStyle} value={moveCat} onChange={e => setMoveCat(e.target.value as Category)}>
                <option>Physical</option><option>Special</option><option>Status</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <CheckBox label="Critical Hit" checked={critHit} onChange={setCritHit} />
          </div>
        </Card>
      </div>

      {/* Attacker + Defender */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <SlotPanel label="Attacker" slot={attacker} side="attacker"
          onSearch={handleSearch} onUpdate={updateSlot} onSp={updateSp}
          onFetch={fetchPokemon} showBurned={true} onPin={pinSlot} />
        <SlotPanel label="Defender" slot={defender} side="defender"
          onSearch={handleSearch} onUpdate={updateSlot} onSp={updateSp}
          onFetch={fetchPokemon} showBurned={false} onPin={pinSlot} />
      </div>

      {/* Field Conditions */}
      <Card label="Field Conditions">
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <CheckBox label="Doubles" checked={doubles} onChange={setDoubles} />
          {doubles && <CheckBox label="Spread move (×0.75)" checked={spread} onChange={setSpread} />}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <div>
            <label style={labelStyle}>Weather</label>
            <select className="pdc-select" style={selectStyle} value={weather} onChange={e => setWeather(e.target.value)}>
              {WEATHERS.map(w => <option key={w}>{w}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Terrain</label>
            <select className="pdc-select" style={selectStyle} value={terrain} onChange={e => setTerrain(e.target.value)}>
              {TERRAINS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <CheckBox label="Reflect (defender's side)" checked={reflect} onChange={setReflect} />
          <CheckBox label="Light Screen (defender's side)" checked={lightScreen} onChange={setLightScreen} />
        </div>
      </Card>
    </div>
  )
}

// ─── SlotPanel ────────────────────────────────────────────────────────────────

interface SlotPanelProps {
  label: string; slot: Slot; side: 'attacker' | 'defender'; showBurned: boolean
  onSearch: (e: React.KeyboardEvent<HTMLInputElement>, side: 'attacker' | 'defender') => void
  onUpdate: (side: 'attacker' | 'defender', patch: Partial<Slot>) => void
  onSp: (side: 'attacker' | 'defender', stat: StatKey, val: number) => void
  onFetch: (name: string, side: 'attacker' | 'defender') => void
  onPin: (slot: Slot, label: string) => void
}

function SlotPanel({ label, slot, side, showBurned, onSearch, onUpdate, onSp, onFetch, onPin }: SlotPanelProps) {
  const stats: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
  const statLabels: Record<StatKey, string> = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }
  const [pokemonSuggestions, setPokemonSuggestions] = useState<string[]>([])
  const [showPokemonDrop, setShowPokemonDrop] = useState(false)
  const [highlightedPokemon, setHighlightedPokemon] = useState(-1)
  const pokemonRef = useRef<HTMLDivElement>(null)
  const [moveDrafts, setMoveDrafts] = useState<string[]>(() => slot.moves.map(m => m?.name ?? ''))
  const [activeMoveSlot, setActiveMoveSlot] = useState(-1)
  const [moveSlotSugs, setMoveSlotSugs] = useState<Move[]>([])

  useEffect(() => {
    setMoveDrafts(slot.moves.map(m => m?.name ?? ''))
  }, [slot.moves])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (pokemonRef.current && !pokemonRef.current.contains(e.target as Node)) setShowPokemonDrop(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handlePokemonInput(val: string) {
    onUpdate(side, { search: val })
    if (val.length < 2) { setPokemonSuggestions([]); setShowPokemonDrop(false); return }
    const q = val.toLowerCase()
    const matches = POKEMON_SEARCH_LIST.filter(name =>
      name.includes(q) || formatPokemonName(name).toLowerCase().includes(q)
    ).slice(0, 10)
    setPokemonSuggestions(matches)
    setShowPokemonDrop(matches.length > 0)
    setHighlightedPokemon(-1)
  }

  function selectPokemon(name: string) {
    onUpdate(side, { search: name })
    onFetch(name, side)
    setShowPokemonDrop(false)
    setPokemonSuggestions([])
  }

  function handleMoveSlotInput(idx: number, val: string) {
    const newDrafts = [...moveDrafts]; newDrafts[idx] = val; setMoveDrafts(newDrafts)
    setActiveMoveSlot(idx)
    if (val.length > 0) {
      const q = val.toLowerCase()
      setMoveSlotSugs(MOVES.filter(m => m.name.toLowerCase().includes(q)).slice(0, 6))
    } else {
      setMoveSlotSugs([])
      const newMoves = [...slot.moves]; newMoves[idx] = null
      onUpdate(side, { moves: newMoves })
    }
  }

  function selectMoveSlot(idx: number, m: Move) {
    const newDrafts = [...moveDrafts]; newDrafts[idx] = m.name; setMoveDrafts(newDrafts)
    const newMoves = [...slot.moves]; newMoves[idx] = { name: m.name, bp: m.bp, type: m.type, cat: m.cat, spread: m.spread }
    onUpdate(side, { moves: newMoves })
    setActiveMoveSlot(-1); setMoveSlotSugs([])
  }

  function handlePokemonKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlightedPokemon(i => Math.min(i + 1, pokemonSuggestions.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlightedPokemon(i => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') {
      e.preventDefault()
      const target = highlightedPokemon >= 0 ? pokemonSuggestions[highlightedPokemon] : pokemonSuggestions[0]
      if (target) { selectPokemon(target) }
      else { onFetch(slot.search, side); setShowPokemonDrop(false) }
    } else if (e.key === 'Escape') { setShowPokemonDrop(false) }
    onSearch(e, side)
  }

  return (
    <Card label={label}>
      {/* Pokemon search */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
        <div ref={pokemonRef} style={{ flex: 1, position: 'relative' }}>
          <label style={labelStyle}>Pokémon</label>
          <input
            style={{ ...inputStyle, borderColor: slot.error ? '#dc2626' : undefined }}
            placeholder="charizard, charizard-mega-x..."
            value={slot.search}
            onChange={e => handlePokemonInput(e.target.value)}
            onFocus={() => pokemonSuggestions.length > 0 && setShowPokemonDrop(true)}
            onKeyDown={handlePokemonKeyDown}
          />
          {slot.error && <div style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: 2 }}>{slot.error}</div>}
          {showPokemonDrop && pokemonSuggestions.length > 0 && (
            <div className="pokemon-dropdown-box">
              {pokemonSuggestions.map((name, i) => {
                const isMega = name.includes('mega')
                const isRegional = name.includes('-alola') || name.includes('-galar') || name.includes('-hisui') || name.includes('-paldea')
                return (
                  <div key={name} className="pokemon-dropdown-item"
                    style={{ padding: '0.35rem 0.75rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: i === highlightedPokemon ? 'rgba(59,130,246,0.12)' : undefined }}
                    onMouseDown={() => selectPokemon(name)}
                    onMouseEnter={() => setHighlightedPokemon(i)}>
                    <span style={{ fontWeight: isMega ? 600 : undefined }}>{formatPokemonName(name)}</span>
                    {(isMega || isRegional) && (
                      <span style={{ fontSize: '0.7rem', opacity: 0.45, marginLeft: 6 }}>
                        {isMega ? 'Mega' : 'Regional'}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
        {slot.sprite && <img src={slot.sprite} alt={slot.name} width={48} height={48} style={{ imageRendering: 'pixelated' }} />}
      </div>

      {slot.name && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, opacity: 0.8 }}>
            {formatPokemonName(slot.name)}
            {slot.types.length > 0 && <span style={{ fontWeight: 400, marginLeft: 6, opacity: 0.6 }}>{slot.types.join(' / ')}</span>}
          </div>
          {slot.baseStats && (
            <button
              onClick={() => onPin(slot, formatPokemonName(slot.name))}
              title="Pin this set"
              style={{
                background: 'none', border: '1px solid #cbd5e1', borderRadius: 5,
                padding: '0.15rem 0.5rem', fontSize: '0.75rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap',
                color: 'inherit', opacity: 0.7,
              }}
            >
              📌 Pin set
            </button>
          )}
        </div>
      )}
      {slot.isLoading && <div style={{ fontSize: '0.82rem', opacity: 0.5, marginTop: 4 }}>Loading...</div>}

      {/* Level + Nature + Item */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.75rem' }}>
        <div>
          <label style={labelStyle}>Level</label>
          <input type="number" style={inputStyle} min={1} max={100} value={slot.level}
            onChange={e => onUpdate(side, { level: Math.max(1, Math.min(100, Number(e.target.value))) })} />
        </div>
        <div>
          <label style={labelStyle}>Nature</label>
          <select className="pdc-select" style={selectStyle} value={slot.nature} onChange={e => { if (e.target.value !== '─────────') onUpdate(side, { nature: e.target.value }) }}>
            {NATURE_OPTIONS.map(n => <option key={n} value={n} disabled={n === '─────────'}>{n}</option>)}
          </select>
        </div>
      </div>

      <div style={{ marginTop: '0.5rem' }}>
        <label style={labelStyle}>Item</label>
        <select className="pdc-select" style={selectStyle} value={slot.item} onChange={e => onUpdate(side, { item: e.target.value })}>
          {ITEMS.map(i => <option key={i}>{i}</option>)}
        </select>
      </div>

      {/* Stats table */}
      {slot.baseStats && (
        <div style={{ marginTop: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2.5rem 2.5rem 3rem 3.5rem', gap: '2px 4px', fontSize: '0.72rem', fontWeight: 600, opacity: 0.5, textAlign: 'center', flex: 1 }}>
              <span>Stat</span><span>Base</span><span>SP</span><span>Final</span>
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, opacity: 0.5 }}>
              {totalSp(slot.sps)}/66 SP
            </div>
          </div>
          {stats.map(s => {
            const base = slot.baseStats![s]
            const sp = slot.sps[s]
            const final = calcStat(base, sp, slot.level, slot.nature, s)
            const n = NATURES[slot.nature]
            const natureUp = n?.plus === s, natureDown = n?.minus === s
            const spUsed = totalSp(slot.sps)
            const remainingSp = 66 - spUsed
            return (
              <div key={s} style={{ display: 'grid', gridTemplateColumns: '2.5rem 2.5rem 3rem 3.5rem', gap: '2px 4px', alignItems: 'center', marginBottom: 2 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: natureUp ? '#16a34a' : natureDown ? '#dc2626' : undefined }}>
                  {statLabels[s]}
                </span>
                <span style={{ fontSize: '0.78rem', textAlign: 'center', opacity: 0.7 }}>{base}</span>
                <input type="number" min={0} max={Math.min(32, sp + remainingSp)} value={sp}
                  onChange={e => onSp(side, s, Number(e.target.value))}
                  style={{ ...inputStyle, padding: '1px 4px', fontSize: '0.78rem', textAlign: 'center',
                    borderColor: sp === 32 ? '#f59e0b' : undefined }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}>{final}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Boosts */}
      <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {(['atk', 'def', 'spa', 'spd'] as StatKey[]).map(s => (
          <div key={s}>
            <label style={{ ...labelStyle, display: 'block', textAlign: 'center' }}>{s === 'spa' ? 'SpA' : s === 'spd' ? 'SpD' : s.charAt(0).toUpperCase() + s.slice(1)} boost</label>
            <select className="pdc-select" style={{ ...selectStyle, width: 60 }}
              value={slot.boosts[s] ?? 0}
              onChange={e => onUpdate(side, { boosts: { ...slot.boosts, [s]: Number(e.target.value) } })}>
              {BOOST_VALS.map(v => <option key={v} value={v}>{v > 0 ? `+${v}` : v}</option>)}
            </select>
          </div>
        ))}
      </div>

      {showBurned && (
        <div style={{ marginTop: '0.5rem' }}>
          <CheckBox label="Burned (halves physical damage)" checked={slot.burned} onChange={v => onUpdate(side, { burned: v })} />
        </div>
      )}

      {/* Move slots */}
      <div style={{ marginTop: '0.75rem' }}>
        <label style={labelStyle}>Moves</label>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{ position: 'relative', marginBottom: 4 }}>
            <input
              style={{ ...inputStyle, fontSize: '0.82rem', padding: '0.25rem 0.5rem' }}
              placeholder={`Move ${i + 1}`}
              value={moveDrafts[i]}
              onChange={e => handleMoveSlotInput(i, e.target.value)}
              onFocus={() => { if (moveDrafts[i]) { const q = moveDrafts[i].toLowerCase(); setMoveSlotSugs(MOVES.filter(m => m.name.toLowerCase().includes(q)).slice(0, 6)); setActiveMoveSlot(i) } }}
              onBlur={() => setTimeout(() => { setActiveMoveSlot(-1); setMoveSlotSugs([]) }, 150)}
            />
            {activeMoveSlot === i && moveSlotSugs.length > 0 && (
              <div className="pokemon-dropdown-box">
                {moveSlotSugs.map(m => (
                  <div key={m.name} className="pokemon-dropdown-item"
                    style={{ padding: '0.35rem 0.75rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onMouseDown={() => selectMoveSlot(i, m)}>
                    <span style={{ fontSize: '0.85rem' }}>{m.name}</span>
                    <span style={{ fontSize: '0.72rem', opacity: 0.5 }}>{m.type} · {m.cat} · {m.bp}BP</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── PinnedSetCard ────────────────────────────────────────────────────────────

interface PinnedSetCardProps {
  set: PinnedSet
  onLoad: (set: PinnedSet, side: 'attacker' | 'defender') => void
  onRemove: (id: string) => void
  onRename: (id: string, label: string) => void
}

function PinnedSetCard({ set, onLoad, onRemove, onRename }: PinnedSetCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(set.label)

  function commitRename() {
    onRename(set.id, draft.trim() || set.label)
    setEditing(false)
  }

  return (
    <div className="pdc-pinned" style={{
      borderRadius: 8, padding: '0.6rem 0.75rem', display: 'flex', alignItems: 'center',
      gap: '0.6rem', minWidth: 0,
    }}>
      {set.sprite && (
        <img src={set.sprite} alt={set.name} width={36} height={36}
          style={{ imageRendering: 'pixelated', flexShrink: 0 }} />
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        {editing ? (
          <input
            autoFocus value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditing(false) }}
            style={{ ...inputStyle, padding: '0.1rem 0.3rem', fontSize: '0.82rem', width: '100%' }}
          />
        ) : (
          <div style={{ fontSize: '0.82rem', fontWeight: 700, lineHeight: 1.2, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
            onDoubleClick={() => { setDraft(set.label); setEditing(true) }}
            title="Double-click to rename">
            {set.label}
          </div>
        )}
        <div style={{ fontSize: '0.7rem', opacity: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          L{set.level} · {set.nature} · {set.item !== 'None' ? set.item : 'No item'}
        </div>
        <div style={{ fontSize: '0.65rem', opacity: 0.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {spSummary(set.sps)}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexShrink: 0 }}>
        <button onClick={() => onLoad(set, 'attacker')}
          style={{ ...pinBtnStyle, background: 'rgba(59,130,246,0.1)', borderColor: 'rgba(59,130,246,0.3)', color: '#2563eb' }}>
          → Atk
        </button>
        <button onClick={() => onLoad(set, 'defender')}
          style={{ ...pinBtnStyle, background: 'rgba(100,116,139,0.1)', borderColor: 'rgba(100,116,139,0.3)' }}>
          → Def
        </button>
        <button onClick={() => onRemove(set.id)}
          style={{ ...pinBtnStyle, background: 'none', borderColor: 'rgba(220,38,38,0.25)', color: '#dc2626' }}>
          ×
        </button>
      </div>
    </div>
  )
}

const pinBtnStyle: React.CSSProperties = {
  border: '1px solid #cbd5e1', borderRadius: 4, padding: '0.1rem 0.4rem',
  fontSize: '0.7rem', cursor: 'pointer', background: 'none', color: 'inherit',
  fontWeight: 600, lineHeight: 1.4,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="pdc-card" style={{ borderRadius: 10, padding: '1rem' }}>
      <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.45, marginBottom: '0.6rem' }}>{label}</div>
      {children}
    </div>
  )
}

function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span style={{ background: color, color: '#fff', borderRadius: 6, padding: '0.25rem 0.75rem', fontSize: '0.85rem', fontWeight: 700 }}>
      {children}
    </span>
  )
}

function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.85rem', userSelect: 'none' }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} style={{ width: 14, height: 14, cursor: 'pointer' }} />
      {label}
    </label>
  )
}

function resultColor(typeEff: number): string {
  if (typeEff === 0) return 'rgba(100,116,139,0.12)'
  if (typeEff >= 4) return 'rgba(220,38,38,0.12)'
  if (typeEff >= 2) return 'rgba(234,179,8,0.12)'
  if (typeEff <= 0.25) return 'rgba(100,116,139,0.08)'
  if (typeEff <= 0.5) return 'rgba(100,116,139,0.1)'
  return 'rgba(59,130,246,0.08)'
}

const inputStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', padding: '0.35rem 0.6rem',
  fontSize: '0.88rem', borderRadius: 4, border: '1px solid #cbd5e1',
  color: 'inherit', outline: 'none',
}

const selectStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', padding: '0.35rem 0.5rem',
  fontSize: '0.88rem', borderRadius: 4, border: '1px solid #cbd5e1',
  color: 'inherit', cursor: 'pointer',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.72rem', fontWeight: 600,
  letterSpacing: '0.05em', opacity: 0.55, marginBottom: 2, textTransform: 'uppercase',
}
