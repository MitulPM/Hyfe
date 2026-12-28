import { redirect } from "react-router";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function scopedId(request:Request,key="event",fallback="/app/events"){const id=new URL(request.url).searchParams.get(key);if(!id||!uuid.test(id))throw redirect(fallback);return id;}
