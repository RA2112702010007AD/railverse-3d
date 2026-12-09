import crypto from 'node:crypto';
import type {
  BerthDTO,
  BerthPosition,
  BookingDTO,
  CancellationDTO,
  CoachClassCode,
  CoachSpecDTO,
  CreateBookingProviderRequest,
  FareBreakdownDTO,
  HoldBerthsRequest,
  HoldBerthsResult,
  RailwayProvider,
  RouteStopDTO,
  StationDTO,
  TrainSearchQuery,
  TrainSummaryDTO,
} from '@railverse/shared';
import { INDIAN_RAIL_METRICS } from '@railverse/shared';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';

const STATIONS: StationDTO[] = [
  { id: 'stn-ju', code: 'JU', name: 'Jodhpur Jn', city: 'Jodhpur', state: 'Rajasthan', zone: 'NWR', platforms: 5 },
  { id: 'stn-jsm', code: 'JSM', name: 'Jaisalmer', city: 'Jaisalmer', state: 'Rajasthan', zone: 'NWR', platforms: 3 },
  { id: 'stn-pkb', code: 'POK', name: 'Pokhran', city: 'Pokhran', state: 'Rajasthan', zone: 'NWR', platforms: 2 },
  { id: 'stn-jp', code: 'JP', name: 'Jaipur Jn', city: 'Jaipur', state: 'Rajasthan', zone: 'NWR', platforms: 7 },
  { id: 'stn-ndls', code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR', platforms: 16 },
  { id: 'stn-bct', code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR', platforms: 9 },
];

const FLOOR_Y = INDIAN_RAIL_METRICS.lhbFloorHeightM;
const STEP_X = INDIAN_RAIL_METRICS.lhbCoachLengthM + INDIAN_RAIL_METRICS.coachGapM;

function berthEyeY(pos: BerthPosition): number {
  if (pos === 'UPPER' || pos === 'SIDE_UPPER') return FLOOR_Y + 2.02;
  if (pos === 'MIDDLE') return FLOOR_Y + 1.48;
  return FLOOR_Y + 1.05;
}

function buildChairCarBerths(fareInr: number, threePlusTwo: boolean): BerthDTO[] {
  const berths: BerthDTO[] = [];
  const rows = threePlusTwo ? 15 : 19;
  const cols: Array<{ letter: string; colIdx: number; z: number; pos: BerthPosition; side: 'NORTH' | 'SOUTH' }> =
    threePlusTwo
      ? [
          { letter: 'A', colIdx: 0, z: -1.2, pos: 'WINDOW', side: 'NORTH' },
          { letter: 'B', colIdx: 1, z: -0.76, pos: 'AISLE', side: 'NORTH' },
          { letter: 'C', colIdx: 2, z: -0.32, pos: 'AISLE', side: 'NORTH' },
          { letter: 'D', colIdx: 3, z: 0.68, pos: 'AISLE', side: 'SOUTH' },
          { letter: 'E', colIdx: 4, z: 1.16, pos: 'WINDOW', side: 'SOUTH' },
        ]
      : [
          { letter: 'A', colIdx: 0, z: -1.16, pos: 'WINDOW', side: 'NORTH' },
          { letter: 'B', colIdx: 1, z: -0.62, pos: 'AISLE', side: 'NORTH' },
          { letter: 'C', colIdx: 2, z: 0.62, pos: 'AISLE', side: 'SOUTH' },
          { letter: 'D', colIdx: 3, z: 1.16, pos: 'WINDOW', side: 'SOUTH' },
        ];

  const demoReservedSet = new Set(['2B', '5C', '8A', '14D']);
  const unavailableSet = new Set(['1A', '1B', '19C', '19D']);
  const startX = -9.2;
  const pitch = threePlusTwo ? 1.25 : 1.0;
  let num = 1;

  for (let r = 1; r <= rows; r += 1) {
    const x = Number((startX + (r - 1) * pitch).toFixed(2));
    for (const col of cols) {
      const code = `${r}${col.letter}`;
      const ey = berthEyeY(col.pos);
      const lookZ = col.side === 'SOUTH' ? 12 : -12;
      berths.push({
        id: `cc-${code}`,
        code,
        berthNumber: num,
        row: r,
        column: col.colIdx,
        position: col.pos,
        status: demoReservedSet.has(code)
          ? 'DEMO_RESERVED'
          : unavailableSet.has(code)
            ? 'UNAVAILABLE'
            : 'AVAILABLE',
        fareInr,
        localPosition: [x, FLOOR_Y, col.z],
        cameraEyePosition: [x, ey, col.z * 0.65],
        cameraLookAt: [x, ey - 0.05, lookZ],
        windowSide: col.side,
      });
      num += 1;
    }
  }
  return berths;
}

function buildExecutiveBerths(fareInr: number): BerthDTO[] {
  const berths: BerthDTO[] = [];
  const rows = 17;
  const cols: Array<{ letter: string; colIdx: number; z: number; side: 'NORTH' | 'SOUTH' }> = [
    { letter: 'A', colIdx: 0, z: -1.08, side: 'NORTH' },
    { letter: 'C', colIdx: 1, z: 1.08, side: 'SOUTH' },
  ];

  const demoReservedSet = new Set(['3A', '7C', '14A']);
  const unavailableSet = new Set(['1A', '17C']);
  const startX = -8.8;
  const pitch = 1.1;
  let num = 1;

  for (let r = 1; r <= rows; r += 1) {
    const x = Number((startX + (r - 1) * pitch).toFixed(2));
    for (const col of cols) {
      const code = `${r}${col.letter}`;
      const ey = berthEyeY('WINDOW');
      berths.push({
        id: `ec-${code}`,
        code,
        berthNumber: num,
        row: r,
        column: col.colIdx,
        position: 'WINDOW',
        status: demoReservedSet.has(code)
          ? 'DEMO_RESERVED'
          : unavailableSet.has(code)
            ? 'UNAVAILABLE'
            : 'AVAILABLE',
        fareInr,
        localPosition: [x, FLOOR_Y, col.z],
        cameraEyePosition: [x, ey, col.z * 0.58],
        cameraLookAt: [x, ey - 0.04, col.side === 'SOUTH' ? 12 : -12],
        windowSide: col.side,
      });
      num += 1;
    }
  }
  return berths;
}

/**
 * Indian Railways AC First Class (1A): Lockable Cabins (4-berth) & Coupes (2-berth) along side corridor.
 */
function buildFirstClass1ABerths(fareInr: number): BerthDTO[] {
  const compartments: Array<{ label: string; x: number; isCoupe: boolean }> = [
    { label: 'Cabin A', x: -8.0, isCoupe: false },
    { label: 'Cabin B', x: -4.0, isCoupe: false },
    { label: 'Cabin C', x: 0.0, isCoupe: false },
    { label: 'Coupe D', x: 4.0, isCoupe: true },
    { label: 'Coupe E', x: 8.0, isCoupe: true },
  ];

  const berths: BerthDTO[] = [];
  let num = 1;

  compartments.forEach((comp, idx) => {
    const slots: Array<{ suffix: string; dx: number; y: number; pos: BerthPosition }> = comp.isCoupe
      ? [
          { suffix: 'LB', dx: -0.95, y: FLOOR_Y, pos: 'LOWER' },
          { suffix: 'UB', dx: -0.95, y: FLOOR_Y + 1.08, pos: 'UPPER' },
        ]
      : [
          { suffix: 'LB1', dx: -1.15, y: FLOOR_Y, pos: 'LOWER' },
          { suffix: 'UB1', dx: -1.15, y: FLOOR_Y + 1.08, pos: 'UPPER' },
          { suffix: 'LB2', dx: 1.15, y: FLOOR_Y, pos: 'LOWER' },
          { suffix: 'UB2', dx: 1.15, y: FLOOR_Y + 1.08, pos: 'UPPER' },
        ];

    slots.forEach((s, slotIdx) => {
      const code = `${comp.label.replace(' ', '')}-${s.suffix}`;
      const bx = Number((comp.x + s.dx).toFixed(2));
      const ey = s.y + 0.58;
      berths.push({
        id: `1a-${code}`,
        code,
        berthNumber: num,
        row: idx + 1,
        column: slotIdx,
        compartmentLabel: comp.label,
        position: comp.isCoupe && slotIdx === 0 ? 'CABIN' : s.pos,
        status:
          num === 3 || num === 10
            ? 'DEMO_RESERVED'
            : num === 1
              ? 'UNAVAILABLE'
              : 'AVAILABLE',
        fareInr,
        localPosition: [bx, s.y, -0.35],
        cameraEyePosition: [comp.x, FLOOR_Y + 1.12, 0.25],
        cameraLookAt: [comp.x, FLOOR_Y + 1.1, -12],
        windowSide: 'NORTH',
      });
      num += 1;
    });
  });

  return berths;
}

/**
 * Indian Railways AC Two Tier (2A), AC Three Tier (3A), and Sleeper (SL) bay-based berth layout.
 */
function buildBayBerths(
  classCode: '2A' | '3A' | 'SL',
  fareInr: number
): BerthDTO[] {
  const bays = classCode === '2A' ? 7 : 8;
  const hasMiddle = classCode === '3A' || classCode === 'SL';
  const berths: BerthDTO[] = [];
  const startX = -8.6;
  const bayPitch = classCode === '2A' ? 2.72 : 2.38;
  const reservedNums = new Set([2, 7, 15, 22, 31, 40]);
  const unavailableNums = new Set([1, 8, 25]);
  let num = 1;

  for (let bay = 1; bay <= bays; bay += 1) {
    const bayCenterX = startX + (bay - 1) * bayPitch;
    const leftX = Number((bayCenterX - 0.72).toFixed(2));
    const rightX = Number((bayCenterX + 0.72).toFixed(2));

    const mainTiers: Array<{ tier: 'LB' | 'MB' | 'UB'; pos: BerthPosition; y: number }> = [
      { tier: 'LB', pos: 'LOWER', y: FLOOR_Y },
      ...(hasMiddle
        ? [{ tier: 'MB' as const, pos: 'MIDDLE' as const, y: FLOOR_Y + 0.68 }]
        : []),
      { tier: 'UB', pos: 'UPPER', y: FLOOR_Y + (hasMiddle ? 1.32 : 1.08) },
    ];

    // Left bank of bay
    for (const t of mainTiers) {
      const code = `${num}-${t.tier}`;
      const ey = berthEyeY(t.pos);
      berths.push({
        id: `${classCode.toLowerCase()}-${code}`,
        code,
        berthNumber: num,
        row: bay,
        column: 0,
        bayNumber: bay,
        position: t.pos,
        status: reservedNums.has(num)
          ? 'DEMO_RESERVED'
          : unavailableNums.has(num)
            ? 'UNAVAILABLE'
            : 'AVAILABLE',
        fareInr,
        localPosition: [leftX, t.y, -0.68],
        cameraEyePosition: [bayCenterX, ey, -0.2],
        cameraLookAt: [bayCenterX, ey - 0.04, -12],
        windowSide: 'NORTH',
      });
      num += 1;
    }

    // Right bank of bay
    for (const t of mainTiers) {
      const code = `${num}-${t.tier}`;
      const ey = berthEyeY(t.pos);
      berths.push({
        id: `${classCode.toLowerCase()}-${code}`,
        code,
        berthNumber: num,
        row: bay,
        column: 1,
        bayNumber: bay,
        position: t.pos,
        status: reservedNums.has(num)
          ? 'DEMO_RESERVED'
          : unavailableNums.has(num)
            ? 'UNAVAILABLE'
            : 'AVAILABLE',
        fareInr,
        localPosition: [rightX, t.y, -0.68],
        cameraEyePosition: [bayCenterX, ey, -0.2],
        cameraLookAt: [bayCenterX, ey - 0.04, -12],
        windowSide: 'NORTH',
      });
      num += 1;
    }

    // Side Lower & Side Upper across the longitudinal aisle (z = +1.08)
    const sideSpecs: Array<{ tier: 'SL' | 'SU'; pos: BerthPosition; y: number }> = [
      { tier: 'SL', pos: 'SIDE_LOWER', y: FLOOR_Y },
      { tier: 'SU', pos: 'SIDE_UPPER', y: FLOOR_Y + 1.12 },
    ];
    for (const s of sideSpecs) {
      const code = `${num}-${s.tier}`;
      const ey = berthEyeY(s.pos);
      berths.push({
        id: `${classCode.toLowerCase()}-${code}`,
        code,
        berthNumber: num,
        row: bay,
        column: 2,
        bayNumber: bay,
        position: s.pos,
        status: reservedNums.has(num)
          ? 'DEMO_RESERVED'
          : unavailableNums.has(num)
            ? 'UNAVAILABLE'
            : 'AVAILABLE',
        fareInr,
        localPosition: [bayCenterX, s.y, 1.08],
        cameraEyePosition: [bayCenterX, ey, 0.72],
        cameraLookAt: [bayCenterX, ey - 0.04, 12],
        windowSide: 'SOUTH',
      });
      num += 1;
    }
  }

  return berths;
}

function makeCoach(params: {
  id: string;
  coachNumber: string;
  classCode: CoachClassCode;
  className: string;
  displaySubtitle: string;
  layoutLabel: string;
  perkLabel: string;
  fareInr: number;
  fareUnitLabel: 'per guest' | 'for two';
  trackOffsetX: number;
  accentHex: string;
  berths: BerthDTO[];
}): CoachSpecDTO {
  return {
    ...params,
    totalUnits: params.berths.length,
    availableUnits: params.berths.filter((b) => b.status === 'AVAILABLE').length,
    isIllustrativeLayout: true,
    layoutSourceLabel: 'Illustrative demo layout · Indian Railways LHB 23.54m spec',
    interiorCameraDefault: {
      position: params.berths[0]?.cameraEyePosition ?? [0, FLOOR_Y + 1.1, 0],
      lookAt: params.berths[0]?.cameraLookAt ?? [0, FLOOR_Y + 1.1, -12],
    },
  };
}

function createHeritageThreeCoachRake(): CoachSpecDTO[] {
  return [
    makeCoach({
      id: 'coach-12490-c3',
      coachNumber: 'C3',
      classCode: 'CC',
      className: 'AC Chair Car',
      displaySubtitle: 'Choose your seat',
      layoutLabel: '76 seats, 2 + 2',
      perkLabel: 'Overhead luggage racks & panoramic glass',
      fareInr: 1850,
      fareUnitLabel: 'per guest',
      trackOffsetX: -STEP_X,
      accentHex: '#B8DFF8',
      berths: buildChairCarBerths(1850, false),
    }),
    makeCoach({
      id: 'coach-12490-e1',
      coachNumber: 'E1',
      classCode: 'EC',
      className: 'Executive Chair Car',
      displaySubtitle: 'Choose your armchair',
      layoutLabel: '34 armchairs, 1 + 1',
      perkLabel: 'Window armchairs, curtains & runner',
      fareInr: 6450,
      fareUnitLabel: 'per guest',
      trackOffsetX: 0,
      accentHex: '#1F7A63',
      berths: buildExecutiveBerths(6450),
    }),
    makeCoach({
      id: 'coach-12490-h1',
      coachNumber: 'H1',
      classCode: '1A',
      className: 'AC First Class',
      displaySubtitle: 'Choose your cabin berth',
      layoutLabel: '3 cabins + 2 coupes (16 berths)',
      perkLabel: 'Lockable doors, ladders & reading lights',
      fareInr: 14800,
      fareUnitLabel: 'per guest',
      trackOffsetX: STEP_X,
      accentHex: '#E6D38A',
      berths: buildFirstClass1ABerths(14800),
    }),
  ];
}

function createFullSixClassRake(): CoachSpecDTO[] {
  return [
    makeCoach({
      id: 'coach-14810-s1',
      coachNumber: 'S1',
      classCode: 'SL',
      className: 'Sleeper',
      displaySubtitle: 'Choose your sleeper berth',
      layoutLabel: '64 berths (LB / MB / UB / SL / SU)',
      perkLabel: 'Barred windows, ceiling fans & ladders',
      fareInr: 520,
      fareUnitLabel: 'per guest',
      trackOffsetX: -STEP_X * 2,
      accentHex: '#60A5FA',
      berths: buildBayBerths('SL', 520),
    }),
    makeCoach({
      id: 'coach-14810-b1',
      coachNumber: 'B1',
      classCode: '3A',
      className: 'AC Three Tier',
      displaySubtitle: 'Choose your 3A berth',
      layoutLabel: '64 berths (LB / MB / UB / SL / SU)',
      perkLabel: 'Sealed AC glass, reading lights & ladders',
      fareInr: 1420,
      fareUnitLabel: 'per guest',
      trackOffsetX: -STEP_X,
      accentHex: '#38BDF8',
      berths: buildBayBerths('3A', 1420),
    }),
    makeCoach({
      id: 'coach-14810-a1',
      coachNumber: 'A1',
      classCode: '2A',
      className: 'AC Two Tier',
      displaySubtitle: 'Choose your 2A berth',
      layoutLabel: '42 berths (LB / UB / SL / SU)',
      perkLabel: 'Privacy curtains, reading lamps & ladders',
      fareInr: 2180,
      fareUnitLabel: 'per guest',
      trackOffsetX: 0,
      accentHex: '#34D399',
      berths: buildBayBerths('2A', 2180),
    }),
    makeCoach({
      id: 'coach-14810-h1',
      coachNumber: 'H1',
      classCode: '1A',
      className: 'AC First Class',
      displaySubtitle: 'Choose your 1A berth',
      layoutLabel: '3 cabins + 2 coupes (16 berths)',
      perkLabel: 'Private lockable cabins & coupes',
      fareInr: 3950,
      fareUnitLabel: 'per guest',
      trackOffsetX: STEP_X,
      accentHex: '#E6D38A',
      berths: buildFirstClass1ABerths(3950),
    }),
    makeCoach({
      id: 'coach-14810-c1',
      coachNumber: 'C1',
      classCode: 'CC',
      className: 'AC Chair Car',
      displaySubtitle: 'Choose your seat',
      layoutLabel: '75 seats, 3 + 2',
      perkLabel: 'Individual armrests & overhead racks',
      fareInr: 980,
      fareUnitLabel: 'per guest',
      trackOffsetX: STEP_X * 2,
      accentHex: '#B8DFF8',
      berths: buildChairCarBerths(980, true),
    }),
    makeCoach({
      id: 'coach-14810-e1',
      coachNumber: 'E1',
      classCode: 'EC',
      className: 'Executive Chair Car',
      displaySubtitle: 'Choose your armchair',
      layoutLabel: '34 armchairs, 1 + 1',
      perkLabel: 'Wide executive armchairs & runner',
      fareInr: 2240,
      fareUnitLabel: 'per guest',
      trackOffsetX: STEP_X * 3,
      accentHex: '#1F7A63',
      berths: buildExecutiveBerths(2240),
    }),
  ];
}

export class DemoRailwayProvider implements RailwayProvider {
  public readonly providerName = 'DemoRailwayProvider';

  private readonly stationsList: StationDTO[];
  private readonly trains: TrainSummaryDTO[];
  private readonly routesByTrain: Map<string, RouteStopDTO[]>;
  private readonly bookings = new Map<string, BookingDTO>();
  private readonly holds = new Map<string, { expiresAt: number; keys: string[] }>();

  constructor() {
    this.stationsList = STATIONS.map((s) => ({ ...s }));
    this.trains = [
      {
        id: 'trn-12490',
        trainNumber: '12490',
        name: 'Thar Heritage Express',
        journeyName: 'Dunes of Jaisalmer',
        durationLabel: '2 nights',
        originCode: 'JU',
        originName: 'Jodhpur Jn',
        destinationCode: 'JSM',
        destinationName: 'Jaisalmer',
        departureTime: '17:30',
        arrivalTime: '22:45',
        departureDate: '2027-10-14',
        boardingPlatform: 'PF 01',
        trainType: 'LHB Heritage Luxury',
        isIllustrativeLayout: true,
        coaches: createHeritageThreeCoachRake(),
      },
      {
        id: 'trn-20483',
        trainNumber: '20483',
        name: 'Marwar Vande Heritage',
        journeyName: 'Golden Sands Express',
        durationLabel: '4h 15m',
        originCode: 'JU',
        originName: 'Jodhpur Jn',
        destinationCode: 'JSM',
        destinationName: 'Jaisalmer',
        departureTime: '06:15',
        arrivalTime: '10:30',
        departureDate: '2027-10-14',
        boardingPlatform: 'PF 02',
        trainType: 'Semi-High Speed',
        isIllustrativeLayout: true,
        coaches: createHeritageThreeCoachRake().slice(0, 2),
      },
      {
        id: 'trn-14810',
        trainNumber: '14810',
        name: 'Jaisalmer Swarna Express',
        journeyName: 'Complete 6-Class Indian Rake',
        durationLabel: '5h 30m',
        originCode: 'JP',
        originName: 'Jaipur Jn',
        destinationCode: 'JSM',
        destinationName: 'Jaisalmer',
        departureTime: '16:10',
        arrivalTime: '21:40',
        departureDate: '2027-10-14',
        boardingPlatform: 'PF 04',
        trainType: 'Full 6-Class Superfast LHB',
        isIllustrativeLayout: true,
        coaches: createFullSixClassRake(),
      },
    ];

    this.routesByTrain = new Map<string, RouteStopDTO[]>([
      [
        '12490',
        [
          { sequence: 1, stationCode: 'JU', stationName: 'Jodhpur Jn', arrivalTime: null, departureTime: '17:30', distanceKm: 0, platform: '1', haltMinutes: 0 },
          { sequence: 2, stationCode: 'POK', stationName: 'Pokhran', arrivalTime: '20:10', departureTime: '20:15', distanceKm: 185, platform: '1', haltMinutes: 5 },
          { sequence: 3, stationCode: 'JSM', stationName: 'Jaisalmer', arrivalTime: '22:45', departureTime: null, distanceKm: 296, platform: '1', haltMinutes: 0 },
        ],
      ],
      [
        '20483',
        [
          { sequence: 1, stationCode: 'JU', stationName: 'Jodhpur Jn', arrivalTime: null, departureTime: '06:15', distanceKm: 0, platform: '2', haltMinutes: 0 },
          { sequence: 2, stationCode: 'JSM', stationName: 'Jaisalmer', arrivalTime: '10:30', departureTime: null, distanceKm: 296, platform: '2', haltMinutes: 0 },
        ],
      ],
      [
        '14810',
        [
          { sequence: 1, stationCode: 'JP', stationName: 'Jaipur Jn', arrivalTime: null, departureTime: '16:10', distanceKm: 0, platform: '4', haltMinutes: 0 },
          { sequence: 2, stationCode: 'JU', stationName: 'Jodhpur Jn', arrivalTime: '18:55', departureTime: '19:05', distanceKm: 313, platform: '1', haltMinutes: 10 },
          { sequence: 3, stationCode: 'JSM', stationName: 'Jaisalmer', arrivalTime: '21:40', departureTime: null, distanceKm: 609, platform: '1', haltMinutes: 0 },
        ],
      ],
    ]);
  }

  public async getStations(query?: string): Promise<StationDTO[]> {
    if (!query || query.trim().length === 0) return this.stationsList;
    const needle = query.trim().toLowerCase();
    return this.stationsList.filter(
      (s) =>
        s.code.toLowerCase().includes(needle) ||
        s.name.toLowerCase().includes(needle) ||
        s.city.toLowerCase().includes(needle)
    );
  }

  public async searchTrains(query: TrainSearchQuery): Promise<TrainSummaryDTO[]> {
    const from = query.from.toUpperCase();
    const to = query.to.toUpperCase();
    const matches = this.trains.filter((t) => {
      if (t.isActive === false) return false;
      const routeMatch =
        (!from && !to) ||
        (t.originCode === from && t.destinationCode === to) ||
        (from === 'JU' && to === 'JSM' && t.trainNumber === '12490');
      const classMatch = query.classCode
        ? t.coaches.some((c) => c.classCode === query.classCode)
        : true;
      return routeMatch && classMatch;
    });
    return matches.map((t) => ({ ...t, departureDate: query.date }));
  }

  public async getTrainDetails(trainNumber: string): Promise<TrainSummaryDTO | null> {
    return this.trains.find((t) => t.trainNumber === trainNumber) ?? null;
  }

  public async getRouteStops(trainNumber: string): Promise<RouteStopDTO[]> {
    return this.routesByTrain.get(trainNumber) ?? [];
  }

  public async getCoaches(trainNumber: string): Promise<CoachSpecDTO[]> {
    const train = await this.getTrainDetails(trainNumber);
    if (!train) throw new NotFoundError(`Train ${trainNumber}`);
    return train.coaches;
  }

  public async getCoachAvailability(
    trainNumber: string,
    coachNumber: string
  ): Promise<CoachSpecDTO | null> {
    const coaches = await this.getCoaches(trainNumber);
    return coaches.find((c) => c.coachNumber.toUpperCase() === coachNumber.toUpperCase()) ?? null;
  }

  public async calculateFare(
    trainNumber: string,
    classCode: CoachClassCode,
    unitCount: number
  ): Promise<FareBreakdownDTO> {
    const coaches = await this.getCoaches(trainNumber);
    const coach = coaches.find((c) => c.classCode === classCode);
    if (!coach) throw new NotFoundError(`Class ${classCode} on train ${trainNumber}`);

    const baseFareInr = coach.fareInr * unitCount;
    const cateringChargeInr = classCode === 'CC' ? 140 * unitCount : 0;
    const gstInr = classCode === 'SL' ? 0 : Math.round((baseFareInr + cateringChargeInr) * 0.05);
    const convenienceFeeInr = classCode === 'SL' ? 18 : 35;

    return {
      trainNumber,
      coachNumber: coach.coachNumber,
      classCode,
      unitCount,
      baseFareInr,
      cateringChargeInr,
      gstInr,
      convenienceFeeInr,
      totalFareInr: baseFareInr + cateringChargeInr + gstInr + convenienceFeeInr,
      currency: 'INR',
    };
  }

  public async holdBerths(request: HoldBerthsRequest): Promise<HoldBerthsResult> {
    const coach = await this.getCoachAvailability(request.trainNumber, request.coachNumber);
    if (!coach) throw new NotFoundError(`Coach ${request.coachNumber}`);

    const held: BerthDTO[] = [];
    const keys: string[] = [];

    for (const code of request.berthCodes) {
      const berth = coach.berths.find((b) => b.code.toUpperCase() === code.toUpperCase());
      if (!berth) throw new NotFoundError(`Berth ${code} in coach ${request.coachNumber}`);
      if (berth.status !== 'AVAILABLE') {
        throw new ConflictError(`Berth ${code} is currently ${berth.status}`);
      }
      berth.status = 'SELECTED';
      held.push(berth);
      keys.push(`${request.trainNumber}:${request.coachNumber}:${berth.code}`);
    }

    coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;
    const holdToken = `HOLD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const ttlMs = (request.holdSeconds ?? 600) * 1000;
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();
    this.holds.set(holdToken, { expiresAt: Date.now() + ttlMs, keys });

    return { holdToken, expiresAt, berths: held };
  }

  public async createBooking(request: CreateBookingProviderRequest): Promise<BookingDTO> {
    const train = await this.getTrainDetails(request.trainNumber);
    if (!train) throw new NotFoundError(`Train ${request.trainNumber}`);

    const coach = train.coaches.find(
      (c) => c.coachNumber.toUpperCase() === request.coachNumber.toUpperCase()
    );
    if (!coach) throw new NotFoundError(`Coach ${request.coachNumber}`);

    const unitCount = Math.max(1, request.passengers.length);
    const preferredCode = request.preferredBerthCode ?? request.berthCodes?.[0];
    const prefType = request.passengers[0]?.berthPreference;

    // Separate backend simulated allocation honoring berth preference type where available
    const available = coach.berths.filter((b) => b.status === 'AVAILABLE');
    if (available.length < unitCount) {
      throw new ConflictError(`Not enough available units in coach ${coach.coachNumber}`);
    }

    const allocatedBerths: BerthDTO[] = [];
    for (let i = 0; i < unitCount; i += 1) {
      const targetPref = request.passengers[i]?.berthPreference ?? prefType;
      const pool = coach.berths.filter(
        (b) => b.status === 'AVAILABLE' && !allocatedBerths.some((a) => a.id === b.id)
      );
      // Prefer a different berth matching the preference type to clearly demonstrate simulated backend allocation,
      // falling back to any matching preference or any available berth.
      const matchingDifferent = pool.find(
        (b) => b.position === targetPref && b.code !== preferredCode
      );
      const matchingAny = pool.find((b) => b.position === targetPref);
      const chosen = matchingDifferent ?? matchingAny ?? pool[0];
      if (!chosen) throw new ConflictError('No simulated berths available for allocation');
      chosen.status = 'DEMO_RESERVED';
      allocatedBerths.push(chosen);
    }

    coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;
    const allocatedCodes = allocatedBerths.map((b) => b.code);

    const fare = await this.calculateFare(
      request.trainNumber,
      coach.classCode,
      allocatedCodes.length
    );

    const refHex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const bookingRef = `RV-DEMO-${refHex.slice(0, 4)}-${refHex.slice(4, 8)}`;
    const booking: BookingDTO = {
      id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      bookingReference: bookingRef,
      pnr: bookingRef,
      isDemoBooking: true,
      documentNotice: 'SIMULATED DEMO BOOKING — NOT A VALID INDIAN RAILWAYS TRAVEL DOCUMENT',
      userId: request.userId,
      trainNumber: train.trainNumber,
      trainName: train.name,
      journeyName: train.journeyName,
      originCode: train.originCode,
      originName: train.originName,
      destinationCode: train.destinationCode,
      destinationName: train.destinationName,
      departureDate: request.departureDate,
      boardingTime: train.departureTime,
      platform: train.boardingPlatform,
      coachNumber: coach.coachNumber,
      classCode: coach.classCode,
      className: coach.className,
      berthCodes: allocatedCodes,
      preferredBerthCode: preferredCode,
      allocationNote:
        'Simulated demo allocation based on your 3D berth preference (not a real Indian Railways / IRCTC reservation)',
      passengers: request.passengers,
      fare,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString(),
    };

    this.bookings.set(booking.id, booking);
    return booking;
  }

  public async confirmBooking(bookingId: string): Promise<BookingDTO> {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new NotFoundError(`Booking ${bookingId}`);

    const coach = await this.getCoachAvailability(booking.trainNumber, booking.coachNumber);
    if (coach) {
      for (const code of booking.berthCodes) {
        const berth = coach.berths.find((b) => b.code === code);
        if (berth) berth.status = 'DEMO_RESERVED';
      }
      coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;
    }

    booking.status = 'CONFIRMED';
    booking.confirmedAt = new Date().toISOString();
    return booking;
  }

  public async cancelBooking(bookingId: string, reason: string): Promise<CancellationDTO> {
    const booking = this.bookings.get(bookingId);
    if (!booking) throw new NotFoundError(`Booking ${bookingId}`);
    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking is already cancelled');
    }

    const coach = await this.getCoachAvailability(booking.trainNumber, booking.coachNumber);
    if (coach) {
      for (const code of booking.berthCodes) {
        const berth = coach.berths.find((b) => b.code === code);
        if (berth) berth.status = 'AVAILABLE';
      }
      coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;
    }

    booking.status = 'CANCELLED';
    const cancellationFeeInr = Math.round(booking.fare.totalFareInr * 0.1);
    const refundAmountInr = Math.max(0, booking.fare.totalFareInr - cancellationFeeInr);

    return {
      id: `can-${crypto.randomUUID().slice(0, 8)}`,
      bookingId: booking.id,
      bookingReference: booking.bookingReference,
      pnr: booking.pnr,
      reason,
      status: 'CANCELLED',
      refundAmountInr,
      cancellationFeeInr,
      cancelledAt: new Date().toISOString(),
    };
  }

  public async getBookingByPnr(pnr: string): Promise<BookingDTO | null> {
    for (const booking of this.bookings.values()) {
      if (booking.pnr === pnr) return booking;
    }
    return null;
  }

  public async getBookingById(bookingId: string): Promise<BookingDTO | null> {
    return this.bookings.get(bookingId) ?? null;
  }

  public async listBookingsByUser(userId: string): Promise<BookingDTO[]> {
    return Array.from(this.bookings.values()).filter((b) => b.userId === userId);
  }

  public listAllBookings(): BookingDTO[] {
    return Array.from(this.bookings.values());
  }

  // ---- Admin Catalog & Inventory Controls (Demo Store) ----

  public listAllTrainsAdmin(): TrainSummaryDTO[] {
    return this.trains.map((t) => ({ ...t, isActive: t.isActive !== false }));
  }

  public createDemoTrain(input: {
    trainNumber: string;
    name: string;
    journeyName: string;
    originCode: string;
    destinationCode: string;
    departureTime: string;
    arrivalTime: string;
    departureDate: string;
    durationLabel: string;
    boardingPlatform: string;
    trainType: string;
    coachClasses: CoachClassCode[];
    baseFareScale: number;
  }): TrainSummaryDTO {
    if (this.trains.some((t) => t.trainNumber === input.trainNumber)) {
      throw new ConflictError(`Demo train #${input.trainNumber} already exists`);
    }
    const origin = this.stationsList.find((s) => s.code === input.originCode);
    const destination = this.stationsList.find((s) => s.code === input.destinationCode);
    if (!origin) throw new NotFoundError(`Origin station ${input.originCode}`);
    if (!destination) throw new NotFoundError(`Destination station ${input.destinationCode}`);
    if (origin.code === destination.code) {
      throw new ConflictError('Origin and destination stations must differ');
    }

    const templateCoaches = createFullSixClassRake();
    const selectedCoaches = templateCoaches
      .filter((c) => input.coachClasses.includes(c.classCode))
      .map((c, idx) => {
        const scaledFare = Math.round(c.fareInr * input.baseFareScale);
        return {
          ...c,
          id: `coach-${input.trainNumber}-${c.coachNumber}`,
          fareInr: scaledFare,
          trackOffsetX: idx * STEP_X,
          berths: c.berths.map((b) => ({
            ...b,
            id: `${input.trainNumber}-${b.id}`,
            fareInr: scaledFare,
          })),
        };
      });

    const newTrain: TrainSummaryDTO = {
      id: `trn-${input.trainNumber}`,
      trainNumber: input.trainNumber,
      name: input.name,
      journeyName: input.journeyName,
      durationLabel: input.durationLabel,
      originCode: origin.code,
      originName: origin.name,
      destinationCode: destination.code,
      destinationName: destination.name,
      departureTime: input.departureTime,
      arrivalTime: input.arrivalTime,
      departureDate: input.departureDate,
      boardingPlatform: input.boardingPlatform,
      trainType: input.trainType,
      isIllustrativeLayout: true,
      isActive: true,
      coaches: selectedCoaches,
    };

    this.trains.push(newTrain);
    this.routesByTrain.set(newTrain.trainNumber, [
      {
        sequence: 1,
        stationCode: origin.code,
        stationName: origin.name,
        arrivalTime: null,
        departureTime: input.departureTime,
        distanceKm: 0,
        platform: input.boardingPlatform,
        haltMinutes: 0,
      },
      {
        sequence: 2,
        stationCode: destination.code,
        stationName: destination.name,
        arrivalTime: input.arrivalTime,
        departureTime: null,
        distanceKm: 420,
        platform: '1',
        haltMinutes: 0,
      },
    ]);

    return { ...newTrain };
  }

  public updateDemoTrain(
    trainNumber: string,
    patch: {
      name?: string;
      journeyName?: string;
      departureTime?: string;
      arrivalTime?: string;
      departureDate?: string;
      durationLabel?: string;
      boardingPlatform?: string;
      isActive?: boolean;
    }
  ): TrainSummaryDTO {
    const train = this.trains.find((t) => t.trainNumber === trainNumber);
    if (!train) throw new NotFoundError(`Demo train #${trainNumber}`);

    if (patch.name !== undefined) train.name = patch.name;
    if (patch.journeyName !== undefined) train.journeyName = patch.journeyName;
    if (patch.departureTime !== undefined) train.departureTime = patch.departureTime;
    if (patch.arrivalTime !== undefined) train.arrivalTime = patch.arrivalTime;
    if (patch.departureDate !== undefined) train.departureDate = patch.departureDate;
    if (patch.durationLabel !== undefined) train.durationLabel = patch.durationLabel;
    if (patch.boardingPlatform !== undefined) train.boardingPlatform = patch.boardingPlatform;
    if (patch.isActive !== undefined) train.isActive = patch.isActive;

    return { ...train, isActive: train.isActive !== false };
  }

  public createStation(station: Omit<StationDTO, 'id'>): StationDTO {
    if (this.stationsList.some((s) => s.code.toUpperCase() === station.code.toUpperCase())) {
      throw new ConflictError(`Station ${station.code} already exists`);
    }
    const created: StationDTO = {
      ...station,
      id: `stn-${station.code.toLowerCase()}`,
      code: station.code.toUpperCase(),
    };
    this.stationsList.push(created);
    return created;
  }

  public updateRouteStops(trainNumber: string, stops: RouteStopDTO[]): RouteStopDTO[] {
    const train = this.trains.find((t) => t.trainNumber === trainNumber);
    if (!train) throw new NotFoundError(`Demo train #${trainNumber}`);
    const sorted = [...stops].sort((a, b) => a.sequence - b.sequence);
    this.routesByTrain.set(trainNumber, sorted);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (first?.departureTime) train.departureTime = first.departureTime;
    if (last?.arrivalTime) train.arrivalTime = last.arrivalTime;
    return sorted;
  }

  public updateCoachInventory(
    trainNumber: string,
    coachNumber: string,
    patch: { fareInr?: number; berthCode?: string; berthStatus?: BerthDTO['status'] }
  ): CoachSpecDTO {
    const train = this.trains.find((t) => t.trainNumber === trainNumber);
    if (!train) throw new NotFoundError(`Demo train #${trainNumber}`);
    const coach = train.coaches.find(
      (c) => c.coachNumber.toUpperCase() === coachNumber.toUpperCase()
    );
    if (!coach) throw new NotFoundError(`Coach ${coachNumber} on train ${trainNumber}`);

    if (patch.fareInr !== undefined) {
      coach.fareInr = patch.fareInr;
      coach.berths.forEach((b) => {
        b.fareInr = patch.fareInr!;
      });
    }

    if (patch.berthCode && patch.berthStatus) {
      const targetBerth = coach.berths.find(
        (b) => b.code.toUpperCase() === patch.berthCode!.toUpperCase()
      );
      if (!targetBerth) throw new NotFoundError(`Berth ${patch.berthCode} in coach ${coachNumber}`);
      targetBerth.status = patch.berthStatus;
      coach.availableUnits = coach.berths.filter((b) => b.status === 'AVAILABLE').length;
    }

    return coach;
  }
}
