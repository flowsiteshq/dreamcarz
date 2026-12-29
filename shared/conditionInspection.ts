export const conditionViews=["front","rear","driver_side","passenger_side","interior","odometer"] as const;
export type ConditionView=typeof conditionViews[number];
export type InspectionStage="pickup"|"return";
export const conditionGuide:Record<ConditionView,{title:string;instruction:string}>={
  front:{title:"Front of vehicle",instruction:"Stand directly in front. Fit the whole bumper, hood, headlights, grille and windshield in the frame. Add close-ups of chips, cracks or scratches."},
  rear:{title:"Rear of vehicle",instruction:"Fit the whole rear bumper, trunk or hatch, taillights and rear glass in the frame. Add close-ups of dents or damage."},
  driver_side:{title:"Driver’s side",instruction:"Stand back and capture the entire side from front to rear, including both wheels, doors, mirrors and lower panels. Add wheel or damage close-ups."},
  passenger_side:{title:"Passenger’s side",instruction:"Capture the entire opposite side, including both wheels, doors, mirrors and lower panels. Add wheel or damage close-ups."},
  interior:{title:"Interior and cargo area",instruction:"Capture the front seats and dashboard, then add photos of rear seats, carpets, door trim and trunk/cargo area. Document stains, tears and missing items."},
  odometer:{title:"Odometer and fuel gauge",instruction:"Turn on the instrument display while parked. Make total mileage and fuel or battery level clearly legible. Add a second dashboard photo if needed."},
};
export const fuelLevels=["Full","7/8","3/4","5/8","1/2","3/8","1/4","1/8","Empty","EV battery — see notes"] as const;
export function missingConditionViews(photos:ReadonlyArray<{view:string|null}>) {
  const views=new Set(photos.map(p=>p.view));
  return conditionViews.filter(view=>!views.has(view));
}
export function validOdometer(value:number){return Number.isInteger(value)&&value>=0&&value<=2000000;}
export function isRegularInspectionOpen(status:string,stage:InspectionStage){
  return stage==="pickup"?status==="ready_for_pickup":["active_rental","return_pending"].includes(status);
}
