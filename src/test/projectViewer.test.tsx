import { cleanup, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { usePermissions } from '@/hooks/usePermissions';
import type { AppRole } from '@/types/database';

let roles: AppRole[];

vi.mock('@/hooks/useAuth', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => ({
    user: { id: 'project-owner', email: 'visor@example.invalid' },
    loading: false,
    rolesLoaded: true,
    roles,
    signOut: vi.fn(),
  }),
}));
vi.mock('@/pages/Auth', () => ({ default: () => null }));
vi.mock('@/pages/Projects', () => ({ default: () => <h1>Consulta de proyectos</h1> }));
vi.mock('@/pages/Dashboard', () => ({ default: () => <h1>Panel de inicio</h1> }));
vi.mock('@/components/notifications/NotificationsBell', () => ({
  NotificationsBell: () => <button>Notificaciones</button>,
}));
vi.mock('@/components/chat/Chatbot', () => ({ default: () => null }));

afterEach(cleanup);

describe('Visor de proyectos', () => {
  it('permite consultar un proyecto propio sin habilitar cambios', () => {
    roles = ['viewer'];
    const project = { created_by: 'project-owner' };
    const { result } = renderHook(() => usePermissions());

    expect(result.current.canCreateProject).toBe(false);
    expect(result.current.canEditProject(project)).toBe(false);
    expect(result.current.canDeleteProject(project)).toBe(false);
    expect(result.current.canEditProjectPlanning).toBe(false);
  });

  it.each(['/', '/documentos', '/seguimientos'])('abre Proyectos al visitar %s', async (path) => {
    roles = ['viewer'];
    window.history.replaceState({}, '', path);
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Consulta de proyectos' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/proyectos');
    expect(screen.getAllByRole('link')).toEqual([screen.getByRole('link', { name: 'Proyectos' })]);
    expect(screen.queryByRole('button', { name: 'Notificaciones' })).not.toBeInTheDocument();
  });

  it('conserva los permisos de los otros roles asignados', async () => {
    roles = ['viewer', 'colaborador'];
    window.history.replaceState({}, '', '/');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Panel de inicio' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mis Seguimientos' })).toBeInTheDocument();
  });
});
