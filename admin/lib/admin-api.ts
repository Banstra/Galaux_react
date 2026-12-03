'use client';

import { api } from '@galaux/shared-ui';
import { initAuth } from './auth';

export const adminApi = {
    get<T>(endpoint: string): Promise<T> {
        initAuth();
        return api.get<T>(endpoint);
    },
    post<T>(endpoint: string, body: unknown): Promise<T> {
        initAuth();
        return api.post<T>(endpoint, body);
    },
    patch<T>(endpoint: string, body: unknown): Promise<T> {
        initAuth();
        return api.patch<T>(endpoint, body);
    },
    delete<T>(endpoint: string): Promise<T> {
        initAuth();
        return api.delete<T>(endpoint);
    },
};
