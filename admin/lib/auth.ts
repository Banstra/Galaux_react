import { api } from '@galaux/shared-ui';

interface LoginResponse {
    accessToken?: string;
    access_token?: string;
}

export async function login(username: string, password: string): Promise<void> {
    const response = await api.post<LoginResponse>('/auth/login', { username, password });
    const token = response.accessToken ?? response.access_token;

    if (!token) {
        throw new Error('В ответе сервера отсутствует токен доступа');
    }

    document.cookie = `access_token=${token}; path=/; max-age=86400; SameSite=Lax`;
    api.setToken(token);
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