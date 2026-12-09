// «Запрошений» на мобілці — лише за явною позначкою [invited] у нотатках або якщо гість уже відповів.
// Номер телефону чи email самі по собі не означають, що запрошення надіслано
// (у вебі `isInvitedGuest` рахує і їх, тому тут окрема перевірка).
export function isInvitedGuest(guest: { notes: string | null; respondedAt: string | null }) {
  return (guest.notes ?? "").includes("[invited]") || Boolean(guest.respondedAt);
}
