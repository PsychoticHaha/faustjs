import 'isomorphic-fetch';
import { IncomingMessage, ServerResponse } from 'http';
import { errorLog, getQueryParam } from '../../utils/index.js';
import { Cookies } from './cookie.js';
import { OAuth } from './token.js';

const BACKEND_HEADER = 'x-backend-url';

/** Returns the first header value when a header may be array or string. */
const firstHeaderValue = (value?: string | string[]): string | undefined => {
	if (Array.isArray(value)) {
		return value[0];
	}
	return value;
};

/**
 * Reads the backend override header and returns a normalized URL origin/path
 * pair when valid. This allows multisite requests to target the correct site.
 */
const resolveBackendOverride = (req: IncomingMessage): string | undefined => {
	const raw = firstHeaderValue(req.headers[BACKEND_HEADER] as string | string[] | undefined);
	if (!raw) {
		return undefined;
	}

	try {
		const parsed = new URL(raw);
		return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}`;
	} catch (error) {
		return undefined;
	}
};

export interface AuthorizeResponse {
	accessToken: string;
	accessTokenExpiration: number;
	refreshToken: string;
	refreshTokenExpiration: number;
}

/**
 * A Node handler for processing incoming requests to exchange an Authorization Code
 * for an Access Token using the WordPress API. Once the code is exchanged, this
 * handler stores the Access Token on the cookie (HTTP-only) and redirects to the frontend.
 * 
 * @param {IncomingMessage} req
 * @param {ServerResponse} res
 *
 * @see https://faustjs.org/docs/next/guides/auth
 */
export async function authorizeHandler(
	req: IncomingMessage,
	res: ServerResponse,
): Promise<void> {
	const url = req.url as string;
	const code = getQueryParam(url, 'code');
	const backendOverride = resolveBackendOverride(req);
	const oauth = new OAuth(new Cookies(req, res), {
		siteUrl: backendOverride,
	});
	const refreshToken = oauth.getRefreshToken();

	if (!refreshToken && !code) {
		res.statusCode = 401;
		res.setHeader('Content-Type', 'application/json');
		res.end(JSON.stringify({ error: 'Unauthorized' }));

		return;
	}

	try {
		const result = await oauth.fetch(code);

		if (oauth.isOAuthTokens(result)) {
			oauth.setRefreshToken(result.refreshToken);
			res.statusCode = 200;
			res.end(JSON.stringify(result));
		} else {
			const {
				response: { status },
			} = result;

			if (status > 299) {
				res.statusCode = result.response.status;
			} else {
				res.statusCode = 401;
			}

			/**
			 * If the response to the authorization request does not match
			 * isOAuthTokens, remove the refresh token from the cookie in the case
			 * the token is:
			 * - expired
			 * - invalid
			 * - revoked
			 * - from a different WordPress instance when developing on localhost
			 */
			oauth.setRefreshToken(undefined);

			res.setHeader('Content-Type', 'application/json');
			res.end(JSON.stringify(result.result));
		}
	} catch (e) {
		errorLog('Invalid response for authorize handler:', e);

		res.statusCode = 500;
		res.setHeader('Content-Type', 'application/json');
		res.end(JSON.stringify({ error: 'Internal Server Error' }));
	}
}

/**
 * A Node handler for processing incoming requests to logout an authenticated user.
 * This handler clears the refresh token from the cookie and returns a response.
 *
 * @param {IncomingMessage} req
 * @param {ServerResponse} res
 *
 * @see https://faustjs.org/docs/next/guides/auth
 */
// eslint-disable-next-line @typescript-eslint/require-await
export async function logoutHandler(
	req: IncomingMessage,
	res: ServerResponse,
): Promise<void> {
	// Only allow POST requests, as browsers may pre-fetch GET requests.
	if (req.method !== 'POST') {
		res.statusCode = 405;
		res.end();

		return;
	}

	const backendOverride = resolveBackendOverride(req);
	const oauth = new OAuth(new Cookies(req, res), {
		siteUrl: backendOverride,
	});
	oauth.setRefreshToken(undefined);

	res.statusCode = 205;
	res.end();
}
