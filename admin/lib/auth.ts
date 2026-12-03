import { api } from '@galaux/shared-ui';
import { AuthResponseDto } from '@galaux/core-types';

export async function login(username: string, password: string): Promise<AuthResponseDto> {
    const response = await api.post<AuthResponseDto>('/auth/login', { username, password });

    document.cookie = `access_token=${response.accessToken}; path=/; max-age=86400; SameSite=Lax`;

    api.setToken(response.accessToken);

    return response;
}

export function logout() {
    document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    api.setToken(null);
}

export function initAuth() {
    const match = document.cookie.match(/(^| )access_token=([^;]+)/);
    const token = match ? match[2] : null;
    if (token) {
        api.setToken(token);
    }
}