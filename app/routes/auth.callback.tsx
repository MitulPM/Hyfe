import { authCallback } from "../server/auth";

export const loader = async ({ request }: { request: Request }) => {
	return authCallback(request);
};
