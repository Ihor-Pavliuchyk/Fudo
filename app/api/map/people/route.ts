// Legacy location display disabled: communities never expose user positions.
export async function GET(){return Response.json({sharing:false,people:[]},{headers:{'Cache-Control':'private, no-store'}});}
