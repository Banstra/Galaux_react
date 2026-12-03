import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 1. Получаем токен из cookies (в идеале токен должен быть httpOnly, чтобы JS не мог его украсть)
    const token = request.cookies.get('access_token')?.value;

    // 2. Если мы пытаемся зайти на страницу логина, а токен УЖЕ есть — редиректим на дашборд
    if (pathname === '/login') {
        if (token) {
            return NextResponse.redirect(new URL('/', request.url));
        }
        return NextResponse.next();
    }

    // 3. Если токена нет и мы пытаемся зайти на любую другую страницу (защищенную) — редиректим на логин
    if (!token) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    // 4. Если токен есть, но пользователь пытается зайти на несуществующую страницу,
    // Next.js сам отдаст 404, а здесь мы просто пропускаем запрос.
    return NextResponse.next();
}

export const config = {
    // Применяем proxy ко всем страницам, кроме статики, API и фавиконки
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};