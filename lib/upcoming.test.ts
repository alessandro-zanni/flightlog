import { expect, test } from "bun:test";
import { upcomingFlights } from "./upcoming";

const f = (id: number, date: string, extra = {}) => ({ id, date, from: "BLQ", to: "BCN", airline: "Ryanair", ...extra });

test("from today on, soonest first, one past midnight included", () => {
  const list = [
    f(1, "2026-12-27"),
    f(2, "2026-12-20", { time: "19:00:00" }),
    f(3, "2026-12-20", { time: "07:00:00" }),
    f(4, "2026-12-19", { time: "22:30:00", estimatedTime: "00:15:00" }),
    f(5, "2026-12-19", { time: "22:30:00" }),
  ];
  expect(upcomingFlights(list, "2026-12-20").map((x) => x.id)).toEqual([4, 3, 2, 1]);
});

test("local times with their zone, unknown values as null", () => {
  const [x] = upcomingFlights([f(1, "2026-12-19", { time: "22:30:00", estimatedTime: "00:15:00", gate: "12", status: "checked_in" })], "2026-12-19");
  expect(x).toMatchObject({
    status: "checked_in",
    pnr: null,
    departure: { airport: "BLQ", city: "Bologna", timeZone: "Europe/Rome", time: "22:30", estimatedTime: "00:15", estimatedDate: "2026-12-20", gate: "12", terminal: null },
    arrival: { airport: "BCN", timeZone: "Europe/Madrid", time: null },
  });
  expect(upcomingFlights([f(1, "2026-12-19")], "2026-12-19")[0].departure).toMatchObject({ time: null, estimatedTime: null, estimatedDate: null });
});
