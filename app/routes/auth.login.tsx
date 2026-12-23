import { googleLogin } from "../server/auth";

export const loader = async ({ request }: { request: Request }) => {
	return googleLogin(request);
};
