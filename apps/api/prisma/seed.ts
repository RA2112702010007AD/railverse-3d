import { PrismaClient, type CoachClassCode as PrismaClassCode } from '@prisma/client';
import type { CoachClassCode } from '@railverse/shared';
import bcrypt from 'bcryptjs';
import { DemoRailwayProvider } from '../src/providers/railway/DemoRailwayProvider.js';

const prisma = new PrismaClient();
const provider = new DemoRailwayProvider();

function toPrismaClassCode(code: CoachClassCode): PrismaClassCode {
  switch (code) {
    case '1A':
      return 'FIRST_AC';
    case '2A':
      return 'SECOND_AC';
    case '3A':
      return 'THIRD_AC';
    case 'SL':
      return 'SL';
    case 'CC':
      return 'CC';
    case 'EC':
      return 'EC';
  }
}

async function seed(): Promise<void> {
  const stations = await provider.getStations();
  for (const stn of stations) {
    await prisma.station.upsert({
      where: { code: stn.code },
      update: { name: stn.name, city: stn.city, state: stn.state, zone: stn.zone, platforms: stn.platforms },
      create: {
        code: stn.code,
        name: stn.name,
        city: stn.city,
        state: stn.state,
        zone: stn.zone,
        platforms: stn.platforms,
      },
    });
  }

  const passwordHash = await bcrypt.hash('RailverseDemo#2026', 10);
  await prisma.user.upsert({
    where: { email: 'traveler@railverse.in' },
    update: {},
    create: {
      id: 'usr-demo-traveler',
      fullName: 'Aarav Rathore',
      email: 'traveler@railverse.in',
      phone: '9829012345',
      passwordHash,
      role: 'USER',
    },
  });

  const trains = await provider.searchTrains({ from: '', to: '', date: '2027-10-14' });
  for (const summary of trains) {
    const origin = await prisma.station.findUniqueOrThrow({ where: { code: summary.originCode } });
    const destination = await prisma.station.findUniqueOrThrow({
      where: { code: summary.destinationCode },
    });

    const train = await prisma.train.upsert({
      where: { trainNumber: summary.trainNumber },
      update: {
        name: summary.name,
        journeyName: summary.journeyName,
        durationLabel: summary.durationLabel,
        trainType: summary.trainType,
        departureTime: summary.departureTime,
        arrivalTime: summary.arrivalTime,
        boardingPlatform: summary.boardingPlatform,
      },
      create: {
        trainNumber: summary.trainNumber,
        name: summary.name,
        journeyName: summary.journeyName,
        durationLabel: summary.durationLabel,
        trainType: summary.trainType,
        departureTime: summary.departureTime,
        arrivalTime: summary.arrivalTime,
        boardingPlatform: summary.boardingPlatform,
        originId: origin.id,
        destinationId: destination.id,
      },
    });

    const stops = await provider.getRouteStops(summary.trainNumber);
    const totalKm = stops[stops.length - 1]?.distanceKm ?? 300;
    const route = await prisma.trainRoute.upsert({
      where: { trainId: train.id },
      update: { totalKm },
      create: { trainId: train.id, totalKm },
    });

    for (const stop of stops) {
      const stopStation = await prisma.station.findUnique({ where: { code: stop.stationCode } });
      if (!stopStation) continue;
      await prisma.routeStop.upsert({
        where: { routeId_sequence: { routeId: route.id, sequence: stop.sequence } },
        update: {
          arrivalTime: stop.arrivalTime,
          departureTime: stop.departureTime,
          distanceKm: stop.distanceKm,
          platform: stop.platform,
          haltMinutes: stop.haltMinutes,
        },
        create: {
          routeId: route.id,
          stationId: stopStation.id,
          sequence: stop.sequence,
          arrivalTime: stop.arrivalTime,
          departureTime: stop.departureTime,
          distanceKm: stop.distanceKm,
          platform: stop.platform,
          haltMinutes: stop.haltMinutes,
        },
      });
    }

    const journey = await prisma.journey.upsert({
      where: { trainId_departureDate: { trainId: train.id, departureDate: summary.departureDate } },
      update: {},
      create: {
        trainId: train.id,
        departureDate: summary.departureDate,
        status: 'SCHEDULED',
      },
    });

    for (const coachSpec of summary.coaches) {
      const pClass = toPrismaClassCode(coachSpec.classCode);
      const trainClass = await prisma.trainClass.upsert({
        where: { trainId_classCode: { trainId: train.id, classCode: pClass } },
        update: {
          className: coachSpec.className,
          displaySubtitle: coachSpec.displaySubtitle,
          layoutLabel: coachSpec.layoutLabel,
          perkLabel: coachSpec.perkLabel,
          baseFareInr: coachSpec.fareInr,
        },
        create: {
          trainId: train.id,
          classCode: pClass,
          className: coachSpec.className,
          displaySubtitle: coachSpec.displaySubtitle,
          layoutLabel: coachSpec.layoutLabel,
          perkLabel: coachSpec.perkLabel,
          baseFareInr: coachSpec.fareInr,
        },
      });

      const coach = await prisma.trainCoach.upsert({
        where: { trainId_coachNumber: { trainId: train.id, coachNumber: coachSpec.coachNumber } },
        update: {
          trainClassId: trainClass.id,
          fareInr: coachSpec.fareInr,
          trackOffsetX: coachSpec.trackOffsetX,
        },
        create: {
          trainId: train.id,
          trainClassId: trainClass.id,
          coachNumber: coachSpec.coachNumber,
          classCode: pClass,
          className: coachSpec.className,
          displaySubtitle: coachSpec.displaySubtitle,
          layoutLabel: coachSpec.layoutLabel,
          perkLabel: coachSpec.perkLabel,
          fareInr: coachSpec.fareInr,
          trackOffsetX: coachSpec.trackOffsetX,
          accentHex: coachSpec.accentHex,
        },
      });

      for (const berth of coachSpec.berths) {
        await prisma.coachSeat.upsert({
          where: { coachId_code: { coachId: coach.id, code: berth.code } },
          update: {},
          create: {
            coachId: coach.id,
            code: berth.code,
            berthNumber: berth.berthNumber,
            row: berth.row,
            column: berth.column,
            bayNumber: berth.bayNumber ?? null,
            position: berth.position,
            status: berth.status,
            fareInr: berth.fareInr,
            localX: berth.localPosition[0],
            localY: berth.localPosition[1],
            localZ: berth.localPosition[2],
            windowSide: berth.windowSide,
          },
        });
      }

      await prisma.availability.upsert({
        where: { journeyId_trainClassId: { journeyId: journey.id, trainClassId: trainClass.id } },
        update: {},
        create: {
          journeyId: journey.id,
          trainClassId: trainClass.id,
          totalUnits: coachSpec.totalUnits,
          availableUnits: coachSpec.availableUnits,
          lockedUnits: 0,
        },
      });

      const existingFare = await prisma.fare.findFirst({
        where: { trainClassId: trainClass.id, isActive: true },
      });
      if (!existingFare) {
        await prisma.fare.create({
          data: {
            trainClassId: trainClass.id,
            baseFareInr: coachSpec.fareInr,
            cateringInr: coachSpec.classCode === 'CC' ? 140 : 0,
            gstPercent: coachSpec.classCode === 'SL' ? 0 : 5,
            convenienceFeeInr: coachSpec.classCode === 'SL' ? 18 : 35,
            currency: 'INR',
            isActive: true,
          },
        });
      }
    }
  }
}

seed()
  .then(async () => {
    console.log('RAILVERSE 3D PostgreSQL seed completed');
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error('RAILVERSE 3D seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
