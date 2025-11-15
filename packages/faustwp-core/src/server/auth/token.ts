import 'isomorphic-fetch';
import isNil from 'lodash/isNil.js';
import isString from 'lodash/isString.js';
import isNumber from 'lodash/isNumber.js';
import { Cookies } from './cookie.js';
import { warnLog } from '../../utils/index.js';
import { getWpSecret } from '../../lib/getWpSecret.js';
import { getWpUrl } from '../../lib/getWpUrl.js';

/**
 * Options for configuring OAuth requests.
 */
export interface OAuthOptions {
	/**
	 * Optional WordPress site URL override. When provided it is used instead of
	 * the global `getWpUrl()` value, allowing per-request multisite backends.
	 */
	siteUrl?: string;
}

export type OAuthTokenResponse =
	| OAuthTokens
	| { error: boolean; response: Response; result: any };

export interface OAuthTokens {
	accessToken: string;
	accessTokenExpiration: number;
	refreshToken: string;
	refreshTokenExpiration: number;
}

export class OAuth {
	private cookies: Cookies;

	private tokenKey: string;

	private siteUrl: string;

	/**
	 * Initializes a new OAuth helper with the provided cookie store and
	 * optional site URL override.
	 */
	constructor(cookies: Cookies, options?: OAuthOptions) {
		this.cookies = cookies;
		this.siteUrl = this.normalizeSiteUrl(options?.siteUrl ?? getWpUrl());
		this.tokenKey = `${this.siteUrl.replace(
			/[^!#$%&'*+\-.^_`|~0-9A-Za-z]/g,
			'',
		)}-rt`; // Sanitize URL to make cookie key RFC 6265 sec 4.1.1 compliant.
	}

	/**
	 * Normalizes a site URL by parsing it and removing trailing slashes. Falls
	 * back to a simple trim when URL parsing fails.
	 */
	private normalizeSiteUrl(url: string): string {
		try {
			const parsed = new URL(url);
			return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}`;
		} catch (error) {
			return url.replace(/\/$/, '');
		}
	}

	/** Returns the refresh token from the cookie jar, if present. */
	public getRefreshToken(): string | undefined {
		return this.cookies.getCookie(this.tokenKey);
	}

	/**
	 * Stores the refresh token cookie or clears it when the token is empty.
	 */
	public setRefreshToken(token?: string, expires?: number): void {
		if (!isString(token) || token.length === 0) {
			this.cookies.removeCookie(this.tokenKey);
		}

		let maxAge: number | undefined = 2592000;
		let expiresIn: Date | undefined;

		if (isNumber(expires)) {
			expiresIn = new Date(expires * 1000);
			maxAge = undefined;
		}

		this.cookies.setCookie(this.tokenKey, token as string, {
			expires: expiresIn,
			maxAge,
			path: '/',
			sameSite: 'strict',
			secure: true,
			httpOnly: true,
		});
	}

	/**
	 * Exchanges an authorization code or refresh token for new OAuth tokens.
	 */
	public async fetch(code?: string): Promise<OAuthTokenResponse> {
		const wpUrl = this.siteUrl || getWpUrl();
		const apiClientSecret = getWpSecret();

		if (!apiClientSecret) {
			throw new Error(
				'The apiClientSecret must be specified to use the auth middleware',
			);
		}

		let response = await fetch(`${wpUrl}/?rest_route=/faustwp/v1/authorize`, {
			headers: {
				'Content-Type': 'application/json',
				'x-faustwp-secret': apiClientSecret,
			},
			method: 'POST',
			body: JSON.stringify({
				code,
				refreshToken: this.getRefreshToken(),
			}),
		});

		if (response.status === 404) {
			// Check for the deprecated authorize endpoint.
			response = await fetch(`${wpUrl}/?rest_route=/wpac/v1/authorize`, {
				headers: {
					'Content-Type': 'application/json',
					'x-wpe-headless-secret': apiClientSecret,
				},
				method: 'POST',
				body: JSON.stringify({
					code,
					refreshToken: this.getRefreshToken(),
				}),
			});

			if (response.status !== 404) {
				warnLog(
					'Authentication and post previews will soon be incompatible with ' +
						'your version of the FaustWP plugin. Please update to the latest' +
						' version.',
				);
			}
		}

		const result = await response.json();

		if (!response.ok) {
			return {
				error: true,
				response,
				result,
			};
		}

		return result as OAuthTokens;
	}

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types, class-methods-use-this
	public isOAuthTokens(value: any): value is OAuthTokens {
		const castedValue: OAuthTokens = value;

		return (
			!isNil(castedValue) &&
			isString(castedValue.accessToken) &&
			isString(castedValue.refreshToken) &&
			isNumber(castedValue.accessTokenExpiration) &&
			isNumber(castedValue.refreshTokenExpiration)
		);
	}
}
