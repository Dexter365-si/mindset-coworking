import { getAllBookings } from "@/lib/actions/bookings";
import { getSpaces } from "@/lib/actions/spaces";
import { getCoworkers } from "@/lib/actions/coworkers";
import { BookingsClient } from "./bookings-client";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const [bookings, spaces, coworkers] = await Promise.all([
    getAllBookings(),
    getSpaces("SUM"),
    getCoworkers(),
  ]);

  return (
    <BookingsClient
      bookings={bookings}
      spaces={spaces}
      coworkers={coworkers}
    />
  );
}
