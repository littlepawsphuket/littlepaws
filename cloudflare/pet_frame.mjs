// Apply to the wrapper on the dashboard, and directly to standalone portraits.
// Keep the existing sizes and let small thumbnails scale down their corners.
export const petFrame = `box-sizing:border-box;object-fit:cover;
  border-radius:min(19px,30%)!important;border:2px solid #fffaf1;
  box-shadow:0 0 0 1px #80563230,0 3px 7px #58361718`;

export const staffPetFrames = `
body.staff-app[data-theme] img:is(
  .customer-dog-photo,.pet-photo-preview,
  [src^="/api/customers/"][src*="/dogs/"][src$="/photo"],
  [src^="/api/booking-requests/"][src*="/photo/"],
  [src="/static/little-paws-icon.png"],
  .guest-pets img,.record-dog-photos img,.care-pet-cards img,#care-roster img
):not(.dog-avatar>img){${petFrame}}
`;
