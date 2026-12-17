import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "./context/AuthContext";
import { MOCK_API_ENABLED } from "./mocks/mockFlag";

import "react-toastify/dist/ReactToastify.css";

// Modo demo: responde às chamadas do backend com dados fictícios. Desligado se VITE_MOCK_API não for "true".
// Import dinâmico para o código do mock não entrar no build de produção; o await garante que o
// fetch já está interceptado antes do AuthProvider validar o token.
if (MOCK_API_ENABLED && typeof window !== "undefined") {
  const { installMockApi } = await import("./mocks/mockApi");
  installMockApi(import.meta.env.VITE_BASE_URL ?? window.location.origin);
}

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Painel Administrador GIF" },
    { name: "description", content: "Bem-vindo ao Painel Administrador do GIF!" },
  ];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Outlet />
      <ToastContainer />
      {MOCK_API_ENABLED && (
        // Aba presa à borda de cima: no celular cai no espaço vazio da barra verde, no desktop no respiro do topo da página.
        <div
          role="note"
          className="pointer-events-none fixed left-1/2 top-0 z-[100] -translate-x-1/2 whitespace-nowrap rounded-b-md bg-tinta px-2.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-papel"
        >
          Modo demo · dados fictícios
        </div>
      )}
    </AuthProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}